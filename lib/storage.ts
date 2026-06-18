import { createClient } from "@supabase/supabase-js";

export function getSupabaseStorage() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!url || !serviceRoleKey) {
    throw new Error("Supabase storage is not configured.");
  }

  return createClient(url, serviceRoleKey, {
    auth: { persistSession: false },
  }).storage;
}

export async function uploadKnowledgeAsset(path: string, body: Buffer, contentType: string) {
  const bucket = process.env.SUPABASE_KNOWLEDGE_BUCKET ?? "knowledge-base";
  const storage = getSupabaseStorage();
  const result = await storage.from(bucket).upload(path, body, {
    contentType,
    upsert: true,
  });

  if (result.error) throw result.error;
  return result.data.path;
}
