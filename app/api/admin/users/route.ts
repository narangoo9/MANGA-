import { NextRequest } from "next/server";
import prisma from "@/lib/prisma";
import { requireAdmin, AuthError } from "@/lib/auth";
import { paginatedResponse, errorResponse } from "@/lib/response";

// GET /api/admin/users - List all users (ADMIN only)
export async function GET(req: NextRequest) {
  try {
    requireAdmin(req);

    const { searchParams } = new URL(req.url);
    const page = Math.max(1, parseInt(searchParams.get("page") || "1"));
    const limit = Math.min(50, Math.max(1, parseInt(searchParams.get("limit") || "10")));
    const skip = (page - 1) * limit;

    const where = { deletedAt: null };

    const [users, total] = await Promise.all([
      prisma.user.findMany({
        where,
        skip,
        take: limit,
        orderBy: { createdAt: "desc" },
        select: {
          id: true,
          email: true,
          name: true,
          role: true,
          createdAt: true,
          subscription: { select: { plan: true, startedAt: true } },
        },
      }),
      prisma.user.count({ where }),
    ]);

    return paginatedResponse(users, page, limit, total, "Users retrieved");
  } catch (error) {
    if (error instanceof AuthError) return errorResponse(error.message, error.statusCode);
    return errorResponse("Internal server error", 500);
  }
}
