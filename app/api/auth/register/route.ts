import { NextRequest } from "next/server";
import bcrypt from "bcryptjs";
import prisma from "@/lib/prisma";
import { signToken } from "@/lib/jwt";
import { registerSchema } from "@/lib/validation";
import { successResponse, errorResponse } from "@/lib/response";

const TOKEN_MAX_AGE = 60 * 60 * 24 * 7;

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const parsed = registerSchema.safeParse(body);
    if (!parsed.success) {
      return errorResponse("Validation failed", 422, parsed.error.flatten().fieldErrors);
    }

    const { email, password, name } = parsed.data;

    const existingUser = await prisma.user.findFirst({
      where: { email, deletedAt: null },
    });
    if (existingUser) {
      return errorResponse("Email already registered", 409);
    }

    const hashedPassword = await bcrypt.hash(password, 12);

    const user = await prisma.user.create({
      data: {
        email,
        password: hashedPassword,
        name,
        role: "USER",
        subscription: {
          create: { plan: "FREE" },
        },
      },
      include: {
        subscription: {
          select: {
            plan: true,
          },
        },
      },
    });

    const token = signToken({ userId: user.id, email: user.email, role: user.role });

    const response = successResponse(
      {
        token,
        user: {
          id: user.id,
          email: user.email,
          name: user.name,
          role: user.role,
          subscription: { plan: user.subscription?.plan },
        },
      },
      "Registration successful",
      201
    );

    response.cookies.set("token", token, {
      path: "/",
      maxAge: TOKEN_MAX_AGE,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
    });

    return response;
  } catch (error) {
    console.error("Register error:", error);
    return errorResponse("Internal server error", 500);
  }
}
