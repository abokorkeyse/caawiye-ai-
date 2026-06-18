import { prisma } from "@/lib/db";
import { createSession, hashPassword } from "@/lib/session";
import { z } from "zod";

const signupSchema = z.object({
  email: z.string().email().min(3).max(120),
  password: z.string().min(6).max(100),
  name: z.string().min(1).max(100).optional(),
});

export async function POST(request: Request) {
  try {
    const json = await request.json();
    const parsed = signupSchema.safeParse(json);

    if (!parsed.success) {
      return Response.json({ error: parsed.error.flatten() }, { status: 400 });
    }

    const { email, password, name } = parsed.data;
    const normalizedEmail = email.toLowerCase().trim();

    // Check if user already exists
    const existingUser = await prisma.user.findUnique({
      where: { email: normalizedEmail },
    });

    if (existingUser) {
      return Response.json({ error: "Email is already registered" }, { status: 400 });
    }

    // Hash password
    const passwordHash = hashPassword(password);

    // Create user and default subscription
    const user = await prisma.user.create({
      data: {
        email: normalizedEmail,
        name: name || normalizedEmail.split("@")[0],
        passwordHash,
        role: "USER",
        subscriptions: {
          create: {
            plan: "FREE",
            status: "ACTIVE",
          },
        },
      },
    });

    // Create session cookie
    await createSession(user.id);

    return Response.json({
      ok: true,
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
        role: user.role,
      },
    });
  } catch (err) {
    console.error("Signup error:", err);
    return Response.json({ error: "Internal server error during registration" }, { status: 500 });
  }
}
