import { convertToModelMessages, streamText } from "ai";
import { getSession } from "@/lib/auth";
import { AGENT_PRESETS, getAgentPrompt, normalizeModel, openrouter } from "@/lib/ai";
import { prisma } from "@/lib/db";
import { rateLimit } from "@/lib/rate-limit";
import { formatKnowledgeContext, retrieveContext } from "@/lib/rag";
import { chatRequestSchema, getRequestIdentity } from "@/lib/security";

export const runtime = "nodejs";

function estimateTokens(text: string) {
  return Math.ceil(text.length / 4);
}

export async function POST(request: Request) {
  const identity = getRequestIdentity(request);
  const limited = rateLimit(`chat:${identity}`, 60, 60_000);

  if (!limited.ok) {
    return Response.json({ error: "Rate limit exceeded" }, { status: 429 });
  }

  const session = await getSession();
  if (!session) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }
  const parsed = chatRequestSchema.safeParse(await request.json());

  if (!parsed.success) {
    return Response.json({ error: parsed.error.flatten() }, { status: 400 });
  }

  const body = parsed.data;
  const model = normalizeModel(body.model);
  const lastUserMessage = [...body.messages].reverse().find((message) => message.role === "user");
  const knowledge = lastUserMessage
    ? await retrieveContext(session.user.id, lastUserMessage.content)
    : [];
  const isPreset = body.agentId ? AGENT_PRESETS.some((p) => p.id === body.agentId) : true;
  let agentPrompt = "";
  if (isPreset) {
    agentPrompt = getAgentPrompt(body.agentId);
  } else if (body.agentId) {
    const dbAgent = await prisma.agent.findFirst({
      where: { id: body.agentId, userId: session.user.id },
    });
    agentPrompt = dbAgent?.systemPrompt ?? getAgentPrompt("general");
  } else {
    agentPrompt = getAgentPrompt("general");
  }

  const system = [agentPrompt, formatKnowledgeContext(knowledge)]
    .filter(Boolean)
    .join("\n\n");
  const promptTokens = body.messages.reduce(
    (total, message) => total + estimateTokens(message.content),
    0,
  );

  const todayCount = await getTodayMessageCount(session.user.id);
  if (todayCount >= 20 && session.user.role === "USER") {
    return Response.json(
      { error: "Free plan message limit reached. Upgrade to Pro for unlimited usage." },
      { status: 402 },
    );
  }

  const messages = await convertToModelMessages(
    body.messages.map((message) => ({
      id: crypto.randomUUID(),
      role: message.role,
      parts: [{ type: "text" as const, text: message.content }],
    })),
  );

  const result = streamText({
    model: openrouter.chat(model),
    system,
    messages,
    temperature: body.temperature,
    maxOutputTokens: body.maxTokens,
    onFinish: async ({ text, usage }) => {
      await persistChat({
        userId: session.user.id,
        conversationId: body.conversationId,
        model,
        messages: body.messages,
        assistantText: text,
        promptTokens,
        outputTokens: usage?.outputTokens ?? estimateTokens(text),
      });
    },
  });

  return result.toTextStreamResponse();
}

async function getTodayMessageCount(userId: string) {
  try {
    const since = new Date();
    since.setHours(0, 0, 0, 0);
    return await prisma.usageLog.count({ where: { userId, createdAt: { gte: since } } });
  } catch {
    return 0;
  }
}

async function persistChat(input: {
  userId: string;
  conversationId?: string;
  model: string;
  messages: Array<{ role: "user" | "assistant" | "system"; content: string }>;
  assistantText: string;
  promptTokens: number;
  outputTokens: number;
}) {
  try {
    const lastUserMessage = [...input.messages].reverse().find((item) => item.role === "user");
    const conversation = await prisma.conversation.upsert({
      where: { id: input.conversationId ?? crypto.randomUUID() },
      update: { model: input.model, updatedAt: new Date() },
      create: {
        id: input.conversationId,
        userId: input.userId,
        title: lastUserMessage?.content.slice(0, 80) || "New conversation",
        model: input.model,
      },
    });

    if (lastUserMessage) {
      await prisma.message.create({
        data: {
          conversationId: conversation.id,
          role: "user",
          content: lastUserMessage.content,
          tokenCount: estimateTokens(lastUserMessage.content),
        },
      });
    }

    await prisma.message.create({
      data: {
        conversationId: conversation.id,
        role: "assistant",
        content: input.assistantText,
        tokenCount: input.outputTokens,
      },
    });

    await prisma.usageLog.create({
      data: {
        userId: input.userId,
        conversationId: conversation.id,
        model: input.model,
        promptTokens: input.promptTokens,
        outputTokens: input.outputTokens,
        totalTokens: input.promptTokens + input.outputTokens,
      },
    });
  } catch {
    // Database persistence is best-effort in local development.
  }
}
