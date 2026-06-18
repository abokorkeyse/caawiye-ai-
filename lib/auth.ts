import { prisma } from "@/lib/db";
import { getSessionUser } from "@/lib/session";

export type AppSession = {
  user: {
    id: string;
    email: string;
    name: string;
    role: "USER" | "ADMIN" | "OWNER";
    plan: "FREE" | "PRO" | "BUSINESS";
  };
};

export async function getSession(): Promise<AppSession | null> {
  const userId = await getSessionUser();
  if (!userId) return null;

  try {
    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        email: true,
        name: true,
        role: true,
        subscriptions: {
          orderBy: { createdAt: "desc" },
          take: 1,
        },
      },
    });

    if (!user) return null;

    const activePlan = user.subscriptions?.[0]?.plan ?? "FREE";

    return {
      user: {
        id: user.id,
        email: user.email,
        name: user.name ?? user.email.split("@")[0],
        role: user.role,
        plan: activePlan,
      },
    };
  } catch (err) {
    console.error("Failed to load user session:", err);
    return null;
  }
}

export async function requireRole(roles: AppSession["user"]["role"][]) {
  const session = await getSession();
  if (!session || !roles.includes(session.user.role)) {
    throw new Error("Forbidden");
  }
  return session;
}
