import { NextRequest } from "next/server";
import prisma from "@/lib/prisma";
import { requireAuth, AuthError } from "@/lib/auth";
import { successResponse, errorResponse } from "@/lib/response";

export async function GET(req: NextRequest) {
  try {
    const currentUser = requireAuth(req);

    const user = await prisma.user.findFirst({
      where: { id: currentUser.userId, deletedAt: null },
      include: {
        subscription: {
          select: {
            plan: true,
            startedAt: true,
          },
        },
      },
    });

    if (!user) {
      return errorResponse("User not found", 404);
    }

    return successResponse({
      id: user.id,
      email: user.email,
      name: user.name,
      role: user.role,
      subscription: {
        plan: user.subscription?.plan || "FREE",
        startedAt: user.subscription?.startedAt,
      },
      createdAt: user.createdAt,
    });
  } catch (error) {
    if (error instanceof AuthError) {
      return errorResponse(error.message, error.statusCode);
    }
    console.error("Get profile error:", error);
    return errorResponse("Internal server error", 500);
  }
}
