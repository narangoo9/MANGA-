import { NextRequest } from "next/server";
import bcrypt from "bcryptjs";
import prisma from "@/lib/prisma";
import { signToken } from "@/lib/jwt";
import { loginSchema } from "@/lib/validation";
import { successResponse, errorResponse } from "@/lib/response";
import { checkRateLimit, resetRateLimit } from "@/lib/rateLimit";

const TOKEN_MAX_AGE = 60 * 60 * 24 * 7;

export async function POST(req: NextRequest) {
  try {
    const ip = req.headers.get("x-forwarded-for") || req.headers.get("x-real-ip") || "unknown";
    const rateLimitKey = `login:${ip}`;

    // Skip rate limiting in development
    if (process.env.NODE_ENV !== "production") {
      const rateCheck = { allowed: true };
    } else {
      const rateCheck = checkRateLimit(rateLimitKey);
      if (!rateCheck.allowed) {
        return errorResponse(
          `Too many login attempts. Please try again in ${rateCheck.retryAfter} seconds.`,
          429
        );
      }
    }

    const body = await req.json();
    const parsed = loginSchema.safeParse(body);
    if (!parsed.success) {
      return errorResponse("Validation failed", 422, parsed.error.flatten().fieldErrors);
    }

    const { email, password } = parsed.data;

    const user = await prisma.user.findFirst({
      where: { email, deletedAt: null },
      include: {
        subscription: {
          select: {
            plan: true,
          },
        },
      },
    });

    if (!user) {
      return errorResponse("Invalid email or password", 401);
    }

    const isPasswordValid = await bcrypt.compare(password, user.password);
    if (!isPasswordValid) {
      return errorResponse("Invalid email or password", 401);
    }

    // Reset rate limit on successful login
    resetRateLimit(rateLimitKey);

    const token = signToken({ userId: user.id, email: user.email, role: user.role });

    const response = successResponse(
      {
        token,
        user: {
          id: user.id,
          email: user.email,
          name: user.name,
          role: user.role,
          subscription: { plan: user.subscription?.plan || "FREE" },
        },
      },
      "Login successful"
    );

    response.cookies.set("token", token, {
      path: "/",
      maxAge: TOKEN_MAX_AGE,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
    });

    return response;
  } catch (error) {
    console.error("Login error:", error);
    return errorResponse("Internal server error", 500);
  }
}
