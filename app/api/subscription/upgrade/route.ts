import { NextRequest } from "next/server";
import prisma from "@/lib/prisma";
import { requireAuth, AuthError } from "@/lib/auth";
import { upgradeSubscriptionSchema } from "@/lib/validation";
import { successResponse, errorResponse } from "@/lib/response";
import {
  ensureLocalSubscription,
  isStripeCheckoutConfigured,
} from "@/lib/billing";

// POST /api/subscription/upgrade - Upgrade or change subscription plan
export async function POST(req: NextRequest) {
  try {
    const currentUser = requireAuth(req);

    if (isStripeCheckoutConfigured()) {
      return errorResponse(
        "Stripe billing is enabled. Use checkout to upgrade or the billing portal to manage your plan.",
        409
      );
    }

    const body = await req.json();
    const parsed = upgradeSubscriptionSchema.safeParse(body);
    if (!parsed.success) {
      return errorResponse("Validation failed", 422, parsed.error.flatten().fieldErrors);
    }

    const { plan } = parsed.data;

    const existing = await ensureLocalSubscription(currentUser.userId);

    if (existing.plan === plan) {
      return errorResponse(`You are already on the ${plan} plan`, 400);
    }

    const updated = await prisma.subscription.update({
      where: { userId: currentUser.userId },
      data: { plan, startedAt: new Date() },
    });

    return successResponse(
      { plan: updated.plan, startedAt: updated.startedAt },
      `Successfully ${plan === "PREMIUM" ? "upgraded to PREMIUM" : "downgraded to FREE"}`
    );
  } catch (error) {
    if (error instanceof AuthError) return errorResponse(error.message, error.statusCode);
    return errorResponse("Internal server error", 500);
  }
}
