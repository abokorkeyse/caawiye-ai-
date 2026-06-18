import { getSession } from "@/lib/auth";
import { retrieveContext } from "@/lib/rag";

export const runtime = "nodejs";

export async function GET(request: Request) {
  const session = await getSession();
  if (!session) return Response.json({ error: "Unauthorized" }, { status: 401 });

  const { searchParams } = new URL(request.url);
  const query = searchParams.get("q");

  if (!query) return Response.json({ error: "Missing q" }, { status: 400 });

  const results = await retrieveContext(session.user.id, query, 10);
  return Response.json({ results });
}
