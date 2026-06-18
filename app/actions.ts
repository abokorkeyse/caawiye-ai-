"use server";

import { revalidatePath } from "next/cache";
import { getSession, requireRole } from "@/lib/auth";
import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/db";
import { z } from "zod";

const agentSchema = z.object({
  name: z.string().min(2).max(80),
  description: z.string().min(5).max(300),
  systemPrompt: z.string().min(10).max(8000),
  isShared: z.boolean().default(false),
});

export async function createAgent(input: z.infer<typeof agentSchema>) {
  const session = await getSession();
  if (!session) {
    throw new Error("Unauthorized");
  }

  const data = agentSchema.parse(input);
  const slug = data.name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");

  const agent = await prisma.agent.create({
    data: {
      ...data,
      slug,
      userId: session.user.id,
    },
  });

  revalidatePath("/");
  return agent;
}

export async function audit(action: string, resource: string, metadata?: Record<string, unknown>) {
  const session = await getSession();
  const userId = session?.user.id ?? null;

  try {
    await prisma.auditLog.create({
      data: {
        userId,
        action,
        resource,
        metadata: metadata as Prisma.InputJsonValue | undefined,
      },
    });
  } catch (err) {
    console.error("Failed to create audit log:", err);
  }
}

export async function getAdminDashboardData() {
  await requireRole(["ADMIN", "OWNER"]);

  const [users, conversations, usageLogs, subscriptions] = await Promise.all([
    prisma.user.count(),
    prisma.conversation.count(),
    prisma.usageLog.aggregate({ _sum: { totalTokens: true } }),
    prisma.subscription.groupBy({ by: ["plan"], _count: true }),
  ]);

  return {
    users,
    conversations,
    totalTokens: usageLogs._sum.totalTokens ?? 0,
    subscriptions,
  };
}
