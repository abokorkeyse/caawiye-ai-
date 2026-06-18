import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { z } from "zod";

export const runtime = "nodejs";

const updateSchema = z.object({
  id: z.string().min(1),
  title: z.string().min(1).max(120),
});

export async function GET() {
  const session = await getSession();
  if (!session) return Response.json({ error: "Unauthorized" }, { status: 401 });

  try {
    const conversations = await prisma.conversation.findMany({
      where: { userId: session.user.id },
      include: { messages: { orderBy: { createdAt: "asc" }, take: 80 } },
      orderBy: { updatedAt: "desc" },
    });
    return Response.json({ conversations });
  } catch {
    return Response.json({ conversations: [] });
  }
}

export async function PATCH(request: Request) {
  const session = await getSession();
  if (!session) return Response.json({ error: "Unauthorized" }, { status: 401 });

  const parsed = updateSchema.safeParse(await request.json());
  if (!parsed.success) return Response.json({ error: parsed.error.flatten() }, { status: 400 });

  try {
    const conversation = await prisma.conversation.update({
      where: { id: parsed.data.id, userId: session.user.id },
      data: { title: parsed.data.title },
    });
    return Response.json({ conversation });
  } catch (err) {
    console.error("Failed to update conversation:", err);
    return Response.json({ error: "Failed to update conversation" }, { status: 500 });
  }
}

export async function DELETE(request: Request) {
  const session = await getSession();
  if (!session) return Response.json({ error: "Unauthorized" }, { status: 401 });

  const { searchParams } = new URL(request.url);
  const id = searchParams.get("id");
  const clearAll = searchParams.get("clearAll") === "true";

  if (clearAll) {
    try {
      await prisma.conversation.deleteMany({ where: { userId: session.user.id } });
      return Response.json({ ok: true });
    } catch (err) {
      console.error("Failed to clear conversations:", err);
      return Response.json({ error: "Failed to clear conversations" }, { status: 500 });
    }
  }

  if (!id) return Response.json({ error: "Missing id" }, { status: 400 });

  try {
    await prisma.conversation.delete({ where: { id, userId: session.user.id } });
    return Response.json({ ok: true });
  } catch (err) {
    console.error("Failed to delete conversation:", err);
    return Response.json({ error: "Failed to delete conversation" }, { status: 500 });
  }
}
