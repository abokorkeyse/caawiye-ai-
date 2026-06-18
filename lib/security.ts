import { z } from "zod";

export const chatRequestSchema = z.object({
  conversationId: z.string().min(1).optional(),
  model: z.string().min(3),
  agentId: z.string().min(1).default("general"),
  temperature: z.number().min(0).max(1).default(0.4),
  maxTokens: z.number().int().min(128).max(8000).default(1200),
  messages: z
    .array(
      z.object({
        role: z.enum(["user", "assistant", "system"]),
        content: z.string().min(1).max(20000),
      }),
    )
    .min(1)
    .max(80),
});

export function getRequestIdentity(request: Request) {
  const forwardedFor = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim();
  return forwardedFor || request.headers.get("x-real-ip") || "anonymous";
}
