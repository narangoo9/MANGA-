import crypto from "node:crypto";
import type { Subscription, User } from "@prisma/client";
import prisma from "@/lib/prisma";

const STRIPE_API_BASE = "https://api.stripe.com/v1";
const STRIPE_SIGNATURE_TOLERANCE_SECONDS = 300;
const PREMIUM_STATUSES = new Set(["active", "trialing", "past_due"]);

type StripeCustomer = {
  id: string;
};

export type StripeCheckoutSession = {
  id: string;
  url: string | null;
  status: string | null;
  payment_status: string | null;
  customer: string | null;
  subscription: string | StripeSubscription | null;
  client_reference_id: string | null;
  metadata?: Record<string, string>;
};

export type StripeSubscription = {
  id: string;
  customer: string;
  status: string;
  cancel_at_period_end: boolean;
  current_period_end?: number | null;
  start_date?: number | null;
  created?: number | null;
  metadata?: Record<string, string>;
  items?: {
    data: Array<{
      price?: {
        id?: string | null;
      } | null;
    }>;
  };
};

export type StripeWebhookEvent = {
  id: string;
  type: string;
  data: {
    object: Record<string, unknown>;
  };
};

type SubscriptionRecord = Subscription & {
  user?: Pick<User, "id" | "email" | "name" | "role">;
};

export function getStripeConfig() {
  return {
    secretKey: process.env.STRIPE_SECRET_KEY?.trim() ?? "",
    webhookSecret: process.env.STRIPE_WEBHOOK_SECRET?.trim() ?? "",
    premiumPriceId: process.env.STRIPE_PREMIUM_PRICE_ID?.trim() ?? "",
  };
}

export function isStripeCheckoutConfigured() {
  const config = getStripeConfig();
  return Boolean(config.secretKey && config.premiumPriceId);
}

export function isStripePortalConfigured() {
  return Boolean(getStripeConfig().secretKey);
}

export function isStripeWebhookConfigured() {
  const config = getStripeConfig();
  return Boolean(config.secretKey && config.webhookSecret);
}

export async function ensureLocalSubscription(userId: string) {
  const existing = await prisma.subscription.findUnique({
    where: { userId },
  });

  if (existing) {
    return existing;
  }

  return prisma.subscription.create({
    data: {
      userId,
      plan: "FREE",
    },
  });
}

export async function getSubscriptionWithUser(userId: string) {
  await ensureLocalSubscription(userId);

  return prisma.subscription.findUnique({
    where: { userId },
    include: {
      user: {
        select: {
          id: true,
          email: true,
          name: true,
          role: true,
        },
      },
    },
  });
}

export function serializeSubscription(subscription: SubscriptionRecord) {
  return {
    id: subscription.id,
    plan: subscription.plan,
    startedAt: subscription.startedAt,
    createdAt: subscription.createdAt,
    updatedAt: subscription.updatedAt,
    billing: {
      provider: isStripeCheckoutConfigured() ? "stripe" : "manual",
      checkoutEnabled: isStripeCheckoutConfigured(),
      portalEnabled:
        isStripePortalConfigured() && Boolean(subscription.stripeCustomerId),
      managed: Boolean(
        subscription.stripeCustomerId || subscription.stripeSubscriptionId
      ),
      status: subscription.stripeStatus,
      cancelAtPeriodEnd: subscription.cancelAtPeriodEnd,
      currentPeriodEnd: subscription.currentPeriodEnd,
    },
    user: subscription.user,
  };
}

export function resolveAppUrl(request: Request) {
  return (
    process.env.APP_URL?.trim() ||
    process.env.NEXT_PUBLIC_APP_URL?.trim() ||
    new URL(request.url).origin
  );
}

export async function createStripeCustomerForUser(userId: string) {
  const subscription = await ensureLocalSubscription(userId);
  if (subscription.stripeCustomerId) {
    return subscription.stripeCustomerId;
  }

  const user = await prisma.user.findFirst({
    where: {
      id: userId,
      deletedAt: null,
    },
    select: {
      id: true,
      email: true,
      name: true,
    },
  });

  if (!user) {
    throw new Error("User not found");
  }

  const body = new URLSearchParams();
  body.set("email", user.email);
  body.set("metadata[userId]", user.id);

  if (user.name) {
    body.set("name", user.name);
  }

  const customer = await stripeRequest<StripeCustomer>("/customers", {
    method: "POST",
    form: body,
  });

  await prisma.subscription.update({
    where: { userId },
    data: {
      stripeCustomerId: customer.id,
    },
  });

  return customer.id;
}

export async function createCheckoutSession(options: {
  userId: string;
  customerId: string;
  successUrl: string;
  cancelUrl: string;
}) {
  const { premiumPriceId } = getStripeConfig();
  const body = new URLSearchParams();

  body.set("mode", "subscription");
  body.set("customer", options.customerId);
  body.set("client_reference_id", options.userId);
  body.set("success_url", options.successUrl);
  body.set("cancel_url", options.cancelUrl);
  body.set("allow_promotion_codes", "true");
  body.set("line_items[0][price]", premiumPriceId);
  body.set("line_items[0][quantity]", "1");
  body.set("metadata[userId]", options.userId);
  body.set("subscription_data[metadata][userId]", options.userId);

  return stripeRequest<StripeCheckoutSession>("/checkout/sessions", {
    method: "POST",
    form: body,
  });
}

export async function createBillingPortalSession(options: {
  customerId: string;
  returnUrl: string;
}) {
  const body = new URLSearchParams();
  body.set("customer", options.customerId);
  body.set("return_url", options.returnUrl);

  return stripeRequest<{ id: string; url: string }>("/billing_portal/sessions", {
    method: "POST",
    form: body,
  });
}

export async function fetchCheckoutSession(sessionId: string) {
  const search = new URLSearchParams();
  search.append("expand[]", "subscription");

  return stripeRequest<StripeCheckoutSession>(
    `/checkout/sessions/${sessionId}`,
    { search }
  );
}

export async function fetchStripeSubscription(subscriptionId: string) {
  return stripeRequest<StripeSubscription>(`/subscriptions/${subscriptionId}`);
}

export async function verifyStripeWebhookSignature(
  payload: string,
  signatureHeader: string | null
) {
  const { webhookSecret } = getStripeConfig();

  if (!webhookSecret || !signatureHeader) {
    return false;
  }

  const pairs = signatureHeader.split(",").map((part) => part.trim());
  const timestamp = pairs.find((part) => part.startsWith("t="))?.slice(2);
  const signatures = pairs
    .filter((part) => part.startsWith("v1="))
    .map((part) => part.slice(3));

  if (!timestamp || signatures.length === 0) {
    return false;
  }

  const age = Math.floor(Date.now() / 1000) - Number(timestamp);
  if (!Number.isFinite(age) || age > STRIPE_SIGNATURE_TOLERANCE_SECONDS) {
    return false;
  }

  const expectedSignature = crypto
    .createHmac("sha256", webhookSecret)
    .update(`${timestamp}.${payload}`, "utf8")
    .digest("hex");

  return signatures.some((signature) =>
    safeCompareSignature(signature, expectedSignature)
  );
}

export async function syncLocalSubscriptionFromStripe(
  stripeSubscription: StripeSubscription,
  userIdHint?: string
) {
  const userId =
    userIdHint || (await resolveUserIdFromStripeSubscription(stripeSubscription));

  if (!userId) {
    return null;
  }

  const existing = await ensureLocalSubscription(userId);
  const priceId = stripeSubscription.items?.data?.[0]?.price?.id ?? null;
  const isPremium = PREMIUM_STATUSES.has(stripeSubscription.status);
  const currentPeriodEnd =
    typeof stripeSubscription.current_period_end === "number"
      ? new Date(stripeSubscription.current_period_end * 1000)
      : null;
  const startedAtUnix =
    stripeSubscription.start_date ?? stripeSubscription.created ?? null;

  return prisma.subscription.update({
    where: { userId },
    data: {
      plan: isPremium ? "PREMIUM" : "FREE",
      stripeCustomerId: stripeSubscription.customer || existing.stripeCustomerId,
      stripeSubscriptionId: stripeSubscription.id,
      stripePriceId: priceId,
      stripeStatus: stripeSubscription.status,
      cancelAtPeriodEnd: Boolean(stripeSubscription.cancel_at_period_end),
      currentPeriodEnd,
      startedAt: startedAtUnix
        ? new Date(startedAtUnix * 1000)
        : existing.startedAt,
    },
  });
}

async function resolveUserIdFromStripeSubscription(
  stripeSubscription: StripeSubscription
) {
  const metadataUserId = stripeSubscription.metadata?.userId;
  if (metadataUserId) {
    return metadataUserId;
  }

  const byStripeSubscriptionId = await prisma.subscription.findFirst({
    where: {
      stripeSubscriptionId: stripeSubscription.id,
    },
    select: {
      userId: true,
    },
  });

  if (byStripeSubscriptionId?.userId) {
    return byStripeSubscriptionId.userId;
  }

  const byCustomerId = await prisma.subscription.findFirst({
    where: {
      stripeCustomerId: stripeSubscription.customer,
    },
    select: {
      userId: true,
    },
  });

  return byCustomerId?.userId ?? null;
}

async function stripeRequest<T>(
  path: string,
  options?: {
    method?: "GET" | "POST";
    form?: URLSearchParams;
    search?: URLSearchParams;
  }
) {
  const { secretKey } = getStripeConfig();
  if (!secretKey) {
    throw new Error("Stripe secret key is not configured");
  }

  const url = new URL(`${STRIPE_API_BASE}${path}`);
  if (options?.search) {
    url.search = options.search.toString();
  }

  const response = await fetch(url, {
    method: options?.method ?? "GET",
    headers: {
      Authorization: `Bearer ${secretKey}`,
      ...(options?.form
        ? { "Content-Type": "application/x-www-form-urlencoded" }
        : {}),
    },
    body: options?.form?.toString(),
  });

  const payload = (await response.json()) as
    | T
    | {
        error?: {
          message?: string;
        };
      };

  if (!response.ok) {
    const message =
      typeof payload === "object" &&
      payload &&
      "error" in payload &&
      payload.error?.message
        ? payload.error.message
        : `Stripe request failed with status ${response.status}`;

    throw new Error(message);
  }

  return payload as T;
}

function safeCompareSignature(received: string, expected: string) {
  const receivedBuffer = Buffer.from(received);
  const expectedBuffer = Buffer.from(expected);

  if (receivedBuffer.length !== expectedBuffer.length) {
    return false;
  }

  return crypto.timingSafeEqual(receivedBuffer, expectedBuffer);
}
