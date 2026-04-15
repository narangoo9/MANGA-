import { NextRequest } from "next/server";
import { requireAuth, AuthError } from "@/lib/auth";
import { errorResponse, successResponse } from "@/lib/response";
import {
  createBillingPortalSession,
  createStripeCustomerForUser,
  getSubscriptionWithUser,
  isStripePortalConfigured,
  resolveAppUrl,
} from "@/lib/billing";

export const runtime = "nodejs";

export async function POST(req: NextRequest) {
  try {
    const currentUser = requireAuth(req);

    if (!isStripePortalConfigured()) {
      return errorResponse(
        "Stripe billing portal is not configured. Add STRIPE_SECRET_KEY.",
        503
      );
    }

    const subscription = await getSubscriptionWithUser(currentUser.userId);
    const customerId =
      subscription?.stripeCustomerId ||
      (await createStripeCustomerForUser(currentUser.userId));

    const session = await createBillingPortalSession({
      customerId,
      returnUrl: `${resolveAppUrl(req)}/subscription`,
    });

    return successResponse({
      url: session.url,
    });
  } catch (error) {
    if (error instanceof AuthError) {
      return errorResponse(error.message, error.statusCode);
    }

    return errorResponse(
      error instanceof Error ? error.message : "Failed to open billing portal",
      500
    );
  }
}
