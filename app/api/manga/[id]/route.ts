import { NextRequest } from "next/server";
import prisma from "@/lib/prisma";
import { requireAuth, requireAdmin, AuthError } from "@/lib/auth";
import { updateMangaSchema } from "@/lib/validation";
import { successResponse, errorResponse } from "@/lib/response";

type Params = { params: Promise<{ id: string }> };

// GET /api/manga/:id - Get manga detail
export async function GET(req: NextRequest, { params }: Params) {
  try {
    requireAuth(req);
    const { id } = await params;

    const manga = await prisma.manga.findFirst({
      where: { id, deletedAt: null },
      include: {
        chapters: {
          where: { deletedAt: null },
          select: {
            id: true,
            title: true,
            orderIndex: true,
            isPreview: true,
            createdAt: true,
          },
          orderBy: { orderIndex: "asc" },
        },
        _count: { select: { chapters: { where: { deletedAt: null } } } },
      },
    });

    if (!manga) return errorResponse("Manga not found", 404);

    return successResponse({
      id: manga.id,
      title: manga.title,
      description: manga.description,
      coverImage: manga.coverImage,
      author: manga.author,
      genre: manga.genre,
      chapters: manga.chapters,
      chapterCount: manga._count.chapters,
      createdAt: manga.createdAt,
      updatedAt: manga.updatedAt,
    });
  } catch (error) {
    if (error instanceof AuthError) {
      return errorResponse(error.message, error.statusCode);
    }
    return errorResponse("Internal server error", 500);
  }
}

// PUT /api/manga/:id - Update manga (ADMIN only)
export async function PUT(req: NextRequest, { params }: Params) {
  try {
    requireAdmin(req);
    const { id } = await params;

    const existing = await prisma.manga.findFirst({ where: { id, deletedAt: null } });
    if (!existing) return errorResponse("Manga not found", 404);

    const body = await req.json();
    const parsed = updateMangaSchema.safeParse(body);
    if (!parsed.success) {
      return errorResponse("Validation failed", 422, parsed.error.flatten().fieldErrors);
    }

    const manga = await prisma.manga.update({ where: { id }, data: parsed.data });
    return successResponse(manga, "Manga updated successfully");
  } catch (error) {
    if (error instanceof AuthError) {
      return errorResponse(error.message, error.statusCode);
    }
    return errorResponse("Internal server error", 500);
  }
}

// DELETE /api/manga/:id - Soft delete manga (ADMIN only)
export async function DELETE(req: NextRequest, { params }: Params) {
  try {
    requireAdmin(req);
    const { id } = await params;

    const existing = await prisma.manga.findFirst({ where: { id, deletedAt: null } });
    if (!existing) return errorResponse("Manga not found", 404);

    await prisma.manga.update({ where: { id }, data: { deletedAt: new Date() } });
    return successResponse(null, "Manga deleted successfully");
  } catch (error) {
    if (error instanceof AuthError) {
      return errorResponse(error.message, error.statusCode);
    }
    return errorResponse("Internal server error", 500);
  }
}
