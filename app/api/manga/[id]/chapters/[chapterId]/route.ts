import { NextRequest } from "next/server";
import prisma from "@/lib/prisma";
import { requireAuth, requireAdmin, AuthError } from "@/lib/auth";
import { updateChapterSchema } from "@/lib/validation";
import { successResponse, errorResponse } from "@/lib/response";

type Params = { params: Promise<{ id: string; chapterId: string }> };

// GET /api/manga/:id/chapters/:chapterId - Get chapter detail (subscription check)
export async function GET(req: NextRequest, { params }: Params) {
  try {
    const currentUser = requireAuth(req);
    const { id: mangaId, chapterId } = await params;

    const manga = await prisma.manga.findFirst({ where: { id: mangaId, deletedAt: null } });
    if (!manga) return errorResponse("Manga not found", 404);

    const chapter = await prisma.chapter.findFirst({
      where: { id: chapterId, mangaId, deletedAt: null },
    });
    if (!chapter) return errorResponse("Chapter not found", 404);

    const isAdmin = currentUser.role === "ADMIN";

    if (!isAdmin) {
      const user = await prisma.user.findFirst({
        where: { id: currentUser.userId, deletedAt: null },
        include: {
          subscription: {
            select: {
              plan: true,
            },
          },
        },
      });
      const isPremium = user?.subscription?.plan === "PREMIUM";

      // FREE users can only read preview chapters
      if (!isPremium && !chapter.isPreview) {
        return errorResponse(
          "This chapter requires a PREMIUM subscription. Please upgrade to read.",
          403
        );
      }
    }

    return successResponse({
      id: chapter.id,
      title: chapter.title,
      content: chapter.content,
      orderIndex: chapter.orderIndex,
      isPreview: chapter.isPreview,
      mangaId: chapter.mangaId,
      manga: { id: manga.id, title: manga.title },
      createdAt: chapter.createdAt,
      updatedAt: chapter.updatedAt,
    });
  } catch (error) {
    if (error instanceof AuthError) return errorResponse(error.message, error.statusCode);
    return errorResponse("Internal server error", 500);
  }
}

// PUT /api/manga/:id/chapters/:chapterId - Update chapter (ADMIN only)
export async function PUT(req: NextRequest, { params }: Params) {
  try {
    requireAdmin(req);
    const { id: mangaId, chapterId } = await params;

    const chapter = await prisma.chapter.findFirst({
      where: { id: chapterId, mangaId, deletedAt: null },
    });
    if (!chapter) return errorResponse("Chapter not found", 404);

    const body = await req.json();
    const parsed = updateChapterSchema.safeParse(body);
    if (!parsed.success) {
      return errorResponse("Validation failed", 422, parsed.error.flatten().fieldErrors);
    }

    // Check orderIndex conflict
    if (parsed.data.orderIndex && parsed.data.orderIndex !== chapter.orderIndex) {
      const conflict = await prisma.chapter.findFirst({
        where: { mangaId, orderIndex: parsed.data.orderIndex, deletedAt: null, NOT: { id: chapterId } },
      });
      if (conflict) return errorResponse(`Chapter with orderIndex ${parsed.data.orderIndex} already exists`, 409);
    }

    const updated = await prisma.chapter.update({ where: { id: chapterId }, data: parsed.data });
    return successResponse(updated, "Chapter updated successfully");
  } catch (error) {
    if (error instanceof AuthError) return errorResponse(error.message, error.statusCode);
    return errorResponse("Internal server error", 500);
  }
}

// DELETE /api/manga/:id/chapters/:chapterId - Soft delete chapter (ADMIN only)
export async function DELETE(req: NextRequest, { params }: Params) {
  try {
    requireAdmin(req);
    const { id: mangaId, chapterId } = await params;

    const chapter = await prisma.chapter.findFirst({
      where: { id: chapterId, mangaId, deletedAt: null },
    });
    if (!chapter) return errorResponse("Chapter not found", 404);

    await prisma.chapter.update({ where: { id: chapterId }, data: { deletedAt: new Date() } });
    return successResponse(null, "Chapter deleted successfully");
  } catch (error) {
    if (error instanceof AuthError) return errorResponse(error.message, error.statusCode);
    return errorResponse("Internal server error", 500);
  }
}
