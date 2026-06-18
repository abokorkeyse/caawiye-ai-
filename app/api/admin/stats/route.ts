import { requireRole } from "@/lib/auth";
import { prisma } from "@/lib/db";

export const runtime = "nodejs";

export async function GET() {
  await requireRole(["ADMIN", "OWNER"]);

  try {
    const [users, conversations, usage, activeUsers, modelUsage] = await Promise.all([
      prisma.user.count(),
      prisma.conversation.count(),
      prisma.usageLog.aggregate({ _sum: { totalTokens: true, promptTokens: true, outputTokens: true } }),
      prisma.usageLog.groupBy({
        by: ["userId"],
        where: { createdAt: { gte: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000) } },
      }),
      prisma.usageLog.groupBy({
        by: ["model"],
        _sum: { totalTokens: true },
        _count: true,
        orderBy: { _count: { model: "desc" } },
        take: 10,
      }),
    ]);

    return Response.json({
      users,
      conversations,
      activeUsers: activeUsers.length,
      totalTokens: usage._sum.totalTokens ?? 0,
      promptTokens: usage._sum.promptTokens ?? 0,
      outputTokens: usage._sum.outputTokens ?? 0,
      revenue: 0,
      modelUsage,
    });
  } catch {
    return Response.json({
      users: 0,
      conversations: 0,
      activeUsers: 0,
      totalTokens: 0,
      promptTokens: 0,
      outputTokens: 0,
      revenue: 0,
      modelUsage: [],
    });
  }
}
