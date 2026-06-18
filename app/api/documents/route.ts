import mammoth from "mammoth";
import Papa from "papaparse";
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { createLocalEmbedding } from "@/lib/rag";

export const runtime = "nodejs";

const supportedTypes = new Set([
  "application/pdf",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  "text/plain",
  "text/csv",
]);

export async function POST(request: Request) {
  const session = await getSession();
  if (!session) return Response.json({ error: "Unauthorized" }, { status: 401 });
  const formData = await request.formData();
  const file = formData.get("file");

  if (!(file instanceof File)) {
    return Response.json({ error: "Upload a file field named file." }, { status: 400 });
  }

  if (!supportedTypes.has(file.type)) {
    return Response.json({ error: "Supported uploads: PDF, DOCX, TXT, CSV." }, { status: 415 });
  }

  const buffer = Buffer.from(await file.arrayBuffer());
  const text = await extractText(file, buffer);
  const chunks = chunkText(text);
  const embeddings = chunks.map((chunk) => ({ chunk, vector: createLocalEmbedding(chunk) }));

  try {
    const document = await prisma.document.create({
      data: {
        userId: session.user.id,
        title: file.name,
        mimeType: file.type,
        text,
        metadata: { size: file.size },
        embeddings: { create: embeddings },
      },
      include: { embeddings: true },
    });
    return Response.json({ document });
  } catch {
    return Response.json({ title: file.name, chunks: embeddings.length, text });
  }
}

export async function GET() {
  const session = await getSession();
  if (!session) return Response.json({ error: "Unauthorized" }, { status: 401 });

  try {
    const documents = await prisma.document.findMany({
      where: { userId: session.user.id },
      select: {
        id: true,
        title: true,
        mimeType: true,
        createdAt: true,
        metadata: true,
      },
      orderBy: { createdAt: "desc" },
    });
    return Response.json({ documents });
  } catch (err) {
    console.error("Failed to fetch documents:", err);
    return Response.json({ documents: [] });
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
    await prisma.document.delete({
      where: {
        id,
        userId: session.user.id,
      },
    });
    return Response.json({ ok: true });
  } catch (err) {
    console.error("Failed to delete document:", err);
    return Response.json({ error: "Failed to delete document" }, { status: 500 });
  }
}

async function extractText(file: File, buffer: Buffer) {
  if (file.type === "application/vnd.openxmlformats-officedocument.wordprocessingml.document") {
    const result = await mammoth.extractRawText({ buffer });
    return result.value;
  }

  const raw = buffer.toString("utf8");

  if (file.type === "text/csv") {
    const parsed = Papa.parse<string[]>(raw);
    return parsed.data.map((row) => row.join(" | ")).join("\n");
  }

  if (file.type === "application/pdf") {
    return raw.replace(/[^\x09\x0A\x0D\x20-\x7E]+/g, " ").slice(0, 200000);
  }

  return raw;
}

function chunkText(text: string) {
  const chunks: string[] = [];
  for (let index = 0; index < text.length; index += 1600) {
    chunks.push(text.slice(index, index + 2000));
  }
  return chunks.filter(Boolean).slice(0, 200);
}
