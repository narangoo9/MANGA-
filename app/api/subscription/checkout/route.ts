import { NextRequest } from "next/server";
import { requireAuth, AuthError } from "@/lib/auth";
import { billingCheckoutSchema } from "@/lib/validation";
import { errorResponse, successResponse } from "@/lib/response";
import {
  createCheckoutSession,
  createStripeCustomerForUser,
  ensureLocalSubscription,
  isStripeCheckoutConfigured,
  resolveAppUrl,
} from "@/lib/billing";
import prisma from "@/lib/prisma";

export const runtime = "nodejs";

export async function POST(req: NextRequest) {
  try {
    const currentUser = requireAuth(req);

    if (!isStripeCheckoutConfigured()) {
      return errorResponse(
        "Stripe checkout is not configured. Add STRIPE_SECRET_KEY and STRIPE_PREMIUM_PRICE_ID.",
        503
      );
    }

    const body = await req.json().catch(() => ({}));
    const parsed = billingCheckoutSchema.safeParse(body);
    if (!parsed.success) {
      return errorResponse("Validation failed", 422, parsed.error.flatten().fieldErrors);
    }

    const subscription = await ensureLocalSubscription(currentUser.userId);
    if (subscription.plan === "PREMIUM" && subscription.stripeSubscriptionId) {
      return errorResponse(
        "You already have an active premium billing record. Open the billing portal instead.",
        409
      );
    }

    const customerId = await createStripeCustomerForUser(currentUser.userId);
    const appUrl = resolveAppUrl(req);
    const session = await createCheckoutSession({
      userId: currentUser.userId,
      customerId,
      successUrl: `${appUrl}/subscription?checkout=success&session_id={CHECKOUT_SESSION_ID}`,
      cancelUrl: `${appUrl}/subscription?checkout=cancelled`,
    });

    await prisma.subscription.update({
      where: { userId: currentUser.userId },
      data: {
        lastCheckoutSessionId: session.id,
        stripeCustomerId: customerId,
      },
    });

    return successResponse({
      url: session.url,
      sessionId: session.id,
    });
  } catch (error) {
    if (error instanceof AuthError) {
      return errorResponse(error.message, error.statusCode);
    }

    return errorResponse(
      error instanceof Error ? error.message : "Failed to create checkout session",
      500
    );
  }
}
