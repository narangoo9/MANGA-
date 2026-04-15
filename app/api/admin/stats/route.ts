import { NextRequest } from "next/server";
import prisma from "@/lib/prisma";
import { requireAdmin, AuthError } from "@/lib/auth";
import { successResponse, errorResponse } from "@/lib/response";

export async function GET(req: NextRequest) {
  try {
    requireAdmin(req);

    const [
      totalUsers, premiumUsers, freeUsers,
      totalManga, totalChapters, recentUsers
    ] = await Promise.all([
      prisma.user.count({ where: { deletedAt: null } }),
      prisma.subscription.count({ where: { plan: "PREMIUM" } }),
      prisma.subscription.count({ where: { plan: "FREE" } }),
      prisma.manga.count({ where: { deletedAt: null } }),
      prisma.chapter.count({ where: { deletedAt: null } }),
      prisma.user.findMany({
        where: { deletedAt: null },
        orderBy: { createdAt: "desc" },
        take: 5,
        select: { id: true, email: true, name: true, role: true, createdAt: true, subscription: { select: { plan: true } } },
      }),
    ]);

    return successResponse({
      users: { total: totalUsers, premium: premiumUsers, free: freeUsers },
      content: { manga: totalManga, chapters: totalChapters },
      recentUsers,
    });
  } catch (error) {
    if (error instanceof AuthError) return errorResponse(error.message, error.statusCode);
    return errorResponse("Internal server error", 500);
  }
}
