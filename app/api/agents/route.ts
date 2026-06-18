import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { z } from "zod";

export const runtime = "nodejs";

const createSchema = z.object({
  name: z.string().min(1).max(200),
  description: z.string().min(1).max(1000),
  systemPrompt: z.string().min(1).max(16000),
});

export async function GET() {
  const session = await getSession();
  if (!session) return Response.json({ error: "Unauthorized" }, { status: 401 });

  try {
    const agents = await prisma.agent.findMany({
      where: { userId: session.user.id },
      orderBy: { createdAt: "desc" },
    });
    return Response.json({ agents });
  } catch (err) {
    console.error("Failed to fetch agents:", err);
    return Response.json({ error: "Failed to fetch agents" }, { status: 500 });
  }
}

export async function POST(request: Request) {
  const session = await getSession();
  if (!session) return Response.json({ error: "Unauthorized" }, { status: 401 });

  const parsed = createSchema.safeParse(await request.json());
  if (!parsed.success) {
    console.error("Agent validation failed:", parsed.error.format());
    return Response.json({ error: parsed.error.flatten() }, { status: 400 });
  }

  const { name, description, systemPrompt } = parsed.data;

  // Generate slug
  let slug = name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");

  if (!slug) slug = "custom-agent";

  // Check unique constraint for slug per user
  try {
    let uniqueSlug = slug;
    let counter = 1;
    while (true) {
      const existing = await prisma.agent.findFirst({
        where: { userId: session.user.id, slug: uniqueSlug },
      });
      if (!existing) break;
      uniqueSlug = `${slug}-${counter}`;
      counter++;
    }

    const agent = await prisma.agent.create({
      data: {
        userId: session.user.id,
        name,
        slug: uniqueSlug,
        description,
        systemPrompt,
      },
    });

    return Response.json({ agent });
  } catch (err) {
    console.error("Failed to create agent:", err);
    return Response.json({ error: "Failed to create agent" }, { status: 500 });
  }
}

export async function DELETE(request: Request) {
  const session = await getSession();
  if (!session) return Response.json({ error: "Unauthorized" }, { status: 401 });

  const { searchParams } = new URL(request.url);
  const id = searchParams.get("id");

  if (!id) {
    return Response.json({ error: "Missing id parameter" }, { status: 400 });
  }

  try {
    await prisma.agent.delete({
      where: {
        id,
        userId: session.user.id,
      },
    });
    return Response.json({ ok: true });
  } catch (err) {
    console.error("Failed to delete agent:", err);
    return Response.json({ error: "Failed to delete agent" }, { status: 500 });
  }
}
