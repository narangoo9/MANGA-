import { NextRequest } from "next/server";
import prisma from "@/lib/prisma";
import { requireAuth, requireAdmin, AuthError } from "@/lib/auth";
import { createChapterSchema } from "@/lib/validation";
import { successResponse, errorResponse, paginatedResponse } from "@/lib/response";

type Params = { params: Promise<{ id: string }> };

// GET /api/manga/:id/chapters - List chapters (subscription aware)
export async function GET(req: NextRequest, { params }: Params) {
  try {
    const currentUser = requireAuth(req);
    const { id: mangaId } = await params;

    const manga = await prisma.manga.findFirst({ where: { id: mangaId, deletedAt: null } });
    if (!manga) return errorResponse("Manga not found", 404);

    const { searchParams } = new URL(req.url);
    const page = Math.max(1, parseInt(searchParams.get("page") || "1"));
    const limit = Math.min(50, Math.max(1, parseInt(searchParams.get("limit") || "10")));
    const skip = (page - 1) * limit;

    // Admins see all chapters
    const isAdmin = currentUser.role === "ADMIN";

    // Check subscription for non-admins
    let subscription = null;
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
      subscription = user?.subscription;
    }

    const isPremium = isAdmin || subscription?.plan === "PREMIUM";

    const where = {
      mangaId,
      deletedAt: null,
      ...(!isPremium && { isPreview: true }), // FREE users only see preview chapters
    };

    const [chapters, total] = await Promise.all([
      prisma.chapter.findMany({
        where,
        skip,
        take: limit,
        orderBy: { orderIndex: "asc" },
        select: {
          id: true,
          title: true,
          orderIndex: true,
          isPreview: true,
          createdAt: true,
          updatedAt: true,
        },
      }),
      prisma.chapter.count({ where }),
    ]);

    return paginatedResponse(
      { chapters, accessLevel: isPremium ? "FULL" : "PREVIEW_ONLY" },
      page,
      limit,
      total,
      "Chapters retrieved"
    );
  } catch (error) {
    if (error instanceof AuthError) {
      return errorResponse(error.message, error.statusCode);
    }
    return errorResponse("Internal server error", 500);
  }
}

// POST /api/manga/:id/chapters - Create chapter (ADMIN only)
export async function POST(req: NextRequest, { params }: Params) {
  try {
    requireAdmin(req);
    const { id: mangaId } = await params;

    const manga = await prisma.manga.findFirst({ where: { id: mangaId, deletedAt: null } });
    if (!manga) return errorResponse("Manga not found", 404);

    const body = await req.json();
    const parsed = createChapterSchema.safeParse(body);
    if (!parsed.success) {
      return errorResponse("Validation failed", 422, parsed.error.flatten().fieldErrors);
    }

    // Check duplicate orderIndex
    const existing = await prisma.chapter.findFirst({
      where: { mangaId, orderIndex: parsed.data.orderIndex, deletedAt: null },
    });
    if (existing) {
      return errorResponse(`Chapter with orderIndex ${parsed.data.orderIndex} already exists`, 409);
    }

    const chapter = await prisma.chapter.create({
      data: { ...parsed.data, mangaId },
    });

    return successResponse(chapter, "Chapter created successfully", 201);
  } catch (error) {
    if (error instanceof AuthError) {
      return errorResponse(error.message, error.statusCode);
    }
    return errorResponse("Internal server error", 500);
  }
}
