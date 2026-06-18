import { prisma } from "@/lib/db";

export type KnowledgeHit = {
  documentTitle: string;
  chunk: string;
  score: number;
};

export async function retrieveContext(userId: string, query: string, limit = 5) {
  const queryVector = createLocalEmbedding(query);

  try {
    const rows = await prisma.embedding.findMany({
      where: { document: { userId } },
      include: { document: { select: { title: true } } },
      take: 500,
      orderBy: { createdAt: "desc" },
    });

    return rows
      .map((row) => ({
        documentTitle: row.document.title,
        chunk: row.chunk,
        score: cosineSimilarity(queryVector, row.vector as number[]),
      }))
      .sort((a, b) => b.score - a.score)
      .slice(0, limit)
      .filter((hit) => hit.score > 0.15);
  } catch {
    return [] satisfies KnowledgeHit[];
  }
}

export function formatKnowledgeContext(hits: KnowledgeHit[]) {
  if (!hits.length) return "";

  return [
    "Relevant knowledge base context:",
    ...hits.map(
      (hit, index) =>
        `[${index + 1}] ${hit.documentTitle} (score ${hit.score.toFixed(2)})\n${hit.chunk}`,
    ),
  ].join("\n\n");
}

function cosineSimilarity(a: number[], b: number[]) {
  const length = Math.min(a.length, b.length);
  let dot = 0;
  let aMag = 0;
  let bMag = 0;

  for (let index = 0; index < length; index += 1) {
    dot += a[index] * b[index];
    aMag += a[index] * a[index];
    bMag += b[index] * b[index];
  }

  return dot / ((Math.sqrt(aMag) || 1) * (Math.sqrt(bMag) || 1));
}

export function createLocalEmbedding(text: string) {
  const vector = new Array(64).fill(0);
  for (let index = 0; index < text.length; index += 1) {
    vector[index % vector.length] += text.charCodeAt(index) / 255;
  }
  const magnitude = Math.hypot(...vector) || 1;
  return vector.map((value) => Number((value / magnitude).toFixed(6)));
}
