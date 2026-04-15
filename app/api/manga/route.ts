import { NextRequest } from "next/server";
import prisma from "@/lib/prisma";
import { requireAuth, requireAdmin, AuthError } from "@/lib/auth";
import { createMangaSchema } from "@/lib/validation";
import { successResponse, errorResponse, paginatedResponse } from "@/lib/response";

// GET /api/manga - List all manga with pagination
export async function GET(req: NextRequest) {
  try {
    requireAuth(req);

    const { searchParams } = new URL(req.url);
    const page = Math.max(1, parseInt(searchParams.get("page") || "1"));
    const limit = Math.min(50, Math.max(1, parseInt(searchParams.get("limit") || "10")));
    const search = searchParams.get("search") || "";
    const genre = searchParams.get("genre") || "";
    const skip = (page - 1) * limit;

    const where = {
      deletedAt: null,
      ...(search && {
        OR: [
          { title: { contains: search } },
          { author: { contains: search } },
          { description: { contains: search } },
        ],
      }),
      ...(genre && { genre: { contains: genre } }),
    };

    const [mangas, total] = await Promise.all([
      prisma.manga.findMany({
        where,
        skip,
        take: limit,
        orderBy: { createdAt: "desc" },
        include: {
          _count: { select: { chapters: { where: { deletedAt: null } } } },
        },
      }),
      prisma.manga.count({ where }),
    ]);

    const data = mangas.map((m) => ({
      id: m.id,
      title: m.title,
      description: m.description,
      coverImage: m.coverImage,
      author: m.author,
      genre: m.genre,
      chapterCount: m._count.chapters,
      createdAt: m.createdAt,
      updatedAt: m.updatedAt,
    }));

    return paginatedResponse(data, page, limit, total, "Manga list retrieved");
  } catch (error) {
    if (error instanceof AuthError) {
      return errorResponse(error.message, error.statusCode);
    }
    console.error("List manga error:", error);
    return errorResponse("Internal server error", 500);
  }
}

// POST /api/manga - Create manga (ADMIN only)
export async function POST(req: NextRequest) {
  try {
    requireAdmin(req);

    const body = await req.json();
    const parsed = createMangaSchema.safeParse(body);
    if (!parsed.success) {
      return errorResponse("Validation failed", 422, parsed.error.flatten().fieldErrors);
    }

    const manga = await prisma.manga.create({ data: parsed.data });

    return successResponse(manga, "Manga created successfully", 201);
  } catch (error) {
    if (error instanceof AuthError) {
      return errorResponse(error.message, error.statusCode);
    }
    console.error("Create manga error:", error);
    return errorResponse("Internal server error", 500);
  }
}
