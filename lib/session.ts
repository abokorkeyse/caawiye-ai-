import { cookies } from "next/headers";
import crypto from "crypto";

const SESSION_COOKIE = "agentworks_session";
const SESSION_SECRET = process.env.SESSION_SECRET || "agentworks-default-secret-32-chars-long!"; // Must be at least 32 bytes

/**
 * Hash a password using PBKDF2
 */
export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString("hex");
  const hash = crypto.pbkdf2Sync(password, salt, 1000, 64, "sha512").toString("hex");
  return `${salt}:${hash}`;
}

/**
 * Verify a password against a stored hash
 */
export function verifyPassword(password: string, stored: string): boolean {
  try {
    const [salt, hash] = stored.split(":");
    if (!salt || !hash) return false;
    const checkHash = crypto.pbkdf2Sync(password, salt, 1000, 64, "sha512").toString("hex");
    return hash === checkHash;
  } catch {
    return false;
  }
}

/**
 * Create a new encrypted session and set it as a cookie
 */
export async function createSession(userId: string) {
  const payload = JSON.stringify({ userId, expires: Date.now() + 7 * 24 * 60 * 60 * 1000 });
  
  // Encrypt
  const iv = crypto.randomBytes(16);
  const cipher = crypto.createCipheriv("aes-256-cbc", Buffer.from(SESSION_SECRET.slice(0, 32)), iv);
  let encrypted = cipher.update(payload, "utf8", "hex");
  encrypted += cipher.final("hex");
  
  const token = `${iv.toString("hex")}:${encrypted}`;
  
  const cookieStore = await cookies();
  cookieStore.set(SESSION_COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    maxAge: 7 * 24 * 60 * 60, // 7 days
    path: "/",
  });
}

/**
 * Retrieve the active user ID from the session cookie
 */
export async function getSessionUser(): Promise<string | null> {
  try {
    const cookieStore = await cookies();
    const token = cookieStore.get(SESSION_COOKIE)?.value;
    if (!token) return null;

    const [ivHex, encrypted] = token.split(":");
    if (!ivHex || !encrypted) return null;

    const iv = Buffer.from(ivHex, "hex");
    const decipher = crypto.createDecipheriv("aes-256-cbc", Buffer.from(SESSION_SECRET.slice(0, 32)), iv);
    let decrypted = decipher.update(encrypted, "hex", "utf8");
    decrypted += decipher.final("utf8");

    const session = JSON.parse(decrypted);
    if (session.expires < Date.now()) {
      return null;
    }
    return session.userId;
  } catch (err) {
    console.error("Session verification failed:", err);
    return null;
  }
}

/**
 * Delete the session cookie
 */
export async function deleteSession() {
  const cookieStore = await cookies();
  cookieStore.delete(SESSION_COOKIE);
}
