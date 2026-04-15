import { NextRequest } from "next/server";
import prisma from "@/lib/prisma";
import { requireAdmin, AuthError } from "@/lib/auth";
import { successResponse, errorResponse } from "@/lib/response";
import { z } from "zod";

type Params = { params: Promise<{ userId: string }> };

const updateUserSchema = z.object({
  role: z.enum(["USER", "ADMIN"]).optional(),
  name: z.string().min(2).optional(),
});

// GET /api/admin/users/:userId
export async function GET(req: NextRequest, { params }: Params) {
  try {
    requireAdmin(req);
    const { userId } = await params;

    const user = await prisma.user.findFirst({
      where: { id: userId, deletedAt: null },
      select: {
        id: true, email: true, name: true, role: true, createdAt: true, updatedAt: true,
        subscription: {
          select: {
            plan: true,
            startedAt: true,
          },
        },
      },
    });

    if (!user) return errorResponse("User not found", 404);
    return successResponse(user);
  } catch (error) {
    if (error instanceof AuthError) return errorResponse(error.message, error.statusCode);
    return errorResponse("Internal server error", 500);
  }
}

// PUT /api/admin/users/:userId - Update user role
export async function PUT(req: NextRequest, { params }: Params) {
  try {
    requireAdmin(req);
    const { userId } = await params;

    const user = await prisma.user.findFirst({ where: { id: userId, deletedAt: null } });
    if (!user) return errorResponse("User not found", 404);

    const body = await req.json();
    const parsed = updateUserSchema.safeParse(body);
    if (!parsed.success) {
      return errorResponse("Validation failed", 422, parsed.error.flatten().fieldErrors);
    }

    const updated = await prisma.user.update({ where: { id: userId }, data: parsed.data });
    return successResponse({ id: updated.id, email: updated.email, role: updated.role, name: updated.name }, "User updated");
  } catch (error) {
    if (error instanceof AuthError) return errorResponse(error.message, error.statusCode);
    return errorResponse("Internal server error", 500);
  }
}

// DELETE /api/admin/users/:userId - Soft delete
export async function DELETE(req: NextRequest, { params }: Params) {
  try {
    const admin = requireAdmin(req);
    const { userId } = await params;

    if (admin.userId === userId) return errorResponse("Cannot delete your own account", 400);

    const user = await prisma.user.findFirst({ where: { id: userId, deletedAt: null } });
    if (!user) return errorResponse("User not found", 404);

    await prisma.user.update({ where: { id: userId }, data: { deletedAt: new Date() } });
    return successResponse(null, "User deleted successfully");
  } catch (error) {
    if (error instanceof AuthError) return errorResponse(error.message, error.statusCode);
    return errorResponse("Internal server error", 500);
  }
}
