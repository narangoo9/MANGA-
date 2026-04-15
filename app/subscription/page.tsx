"use client";

import { Suspense, useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams, useRouter } from "next/navigation";
import { authHeaders, clearToken } from "@/lib/clientAuth";
import { useProtectedRoute } from "@/lib/useProtectedRoute";

type Subscription = {
  id: string;
  plan: "FREE" | "PREMIUM";
  startedAt: string;
  billing: {
    provider: "manual" | "stripe";
    checkoutEnabled: boolean;
    portalEnabled: boolean;
    managed: boolean;
    status: string | null;
    cancelAtPeriodEnd: boolean;
    currentPeriodEnd: string | null;
  };
};

type FlashMessage = {
  type: "success" | "error";
  text: string;
};

function SubscriptionPageContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const token = useProtectedRoute();

  const [subscription, setSubscription] = useState<Subscription | null>(null);
  const [loading, setLoading] = useState(true);
  const [checkoutLoading, setCheckoutLoading] = useState(false);
  const [portalLoading, setPortalLoading] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [message, setMessage] = useState<FlashMessage | null>(null);

  const fetchSubscription = useCallback(async () => {
    try {
      const res = await fetch("/api/subscription", {
        headers: authHeaders(),
      });

      if (res.status === 401) {
        clearToken();
        router.replace("/auth/login");
        return;
      }

      const data = await res.json();
      if (data.success) {
        setSubscription(data.data);
      } else {
        setMessage({
          type: "error",
          text: data.message ?? "Failed to load subscription.",
        });
      }
    } catch {
      setMessage({
        type: "error",
        text: "Network error while loading your subscription.",
      });
    } finally {
      setLoading(false);
    }
  }, [router]);

  useEffect(() => {
    if (!token) return;
    void fetchSubscription();
  }, [fetchSubscription, token]);

  useEffect(() => {
    if (!token) return;

    const checkoutState = searchParams.get("checkout");
    const sessionId = searchParams.get("session_id");

    if (!checkoutState) {
      return;
    }

    const clearCheckoutQuery = () => {
      const url = new URL(window.location.href);
      url.searchParams.delete("checkout");
      url.searchParams.delete("session_id");
      const nextUrl = `${url.pathname}${url.search}${url.hash}`;
      window.history.replaceState({}, "", nextUrl);
    };

    if (checkoutState === "cancelled") {
      setMessage({
        type: "error",
        text: "Checkout was cancelled. Your current plan was not changed.",
      });
      clearCheckoutQuery();
      return;
    }

    if (checkoutState !== "success" || !sessionId) {
      clearCheckoutQuery();
      return;
    }

    let active = true;

    const confirmCheckout = async () => {
      setConfirming(true);
      setMessage({
        type: "success",
        text: "Finalizing your premium access...",
      });

      try {
        const res = await fetch("/api/subscription/confirm", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            ...authHeaders(),
          },
          body: JSON.stringify({ sessionId }),
        });

        const data = await res.json();
        if (!active) return;

        if (res.status === 401) {
          clearToken();
          router.replace("/auth/login");
          return;
        }

        if (data.success) {
          setSubscription(data.data);
          setMessage({
            type: "success",
            text: "Premium billing is active.",
          });
        } else {
          setMessage({
            type: "error",
            text: data.message ?? "Checkout completed but billing sync failed.",
          });
        }
      } catch {
        if (!active) return;
        setMessage({
          type: "error",
          text: "Checkout completed but billing sync failed.",
        });
      } finally {
        if (active) {
          setConfirming(false);
        }
        clearCheckoutQuery();
      }
    };

    void confirmCheckout();

    return () => {
      active = false;
    };
  }, [router, searchParams, token]);

  async function changeManualPlan(plan: "FREE" | "PREMIUM") {
    setCheckoutLoading(plan === "PREMIUM");
    setPortalLoading(plan === "FREE");
    setMessage(null);

    try {
      const res = await fetch("/api/subscription/upgrade", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...authHeaders(),
        },
        body: JSON.stringify({ plan }),
      });

      const data = await res.json();
      if (data.success) {
        await fetchSubscription();
        setMessage({
          type: "success",
          text:
            plan === "PREMIUM"
              ? "Premium access enabled."
              : "Switched back to the free plan.",
        });
      } else {
        setMessage({
          type: "error",
          text: data.message ?? "Failed to update plan.",
        });
      }
    } catch {
      setMessage({
        type: "error",
        text: "Network error while updating your plan.",
      });
    } finally {
      setCheckoutLoading(false);
      setPortalLoading(false);
    }
  }

  async function startCheckout() {
    setCheckoutLoading(true);
    setMessage(null);

    try {
      const res = await fetch("/api/subscription/checkout", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...authHeaders(),
        },
        body: JSON.stringify({ plan: "PREMIUM" }),
      });

      const data = await res.json();
      if (!data.success || !data.data?.url) {
        setMessage({
          type: "error",
          text: data.message ?? "Failed to create Stripe checkout session.",
        });
        return;
      }

      window.location.assign(data.data.url);
    } catch {
      setMessage({
        type: "error",
        text: "Network error while opening Stripe checkout.",
      });
    } finally {
      setCheckoutLoading(false);
    }
  }

  async function openBillingPortal() {
    setPortalLoading(true);
    setMessage(null);

    try {
      const res = await fetch("/api/subscription/portal", {
        method: "POST",
        headers: authHeaders(),
      });

      const data = await res.json();
      if (!data.success || !data.data?.url) {
        setMessage({
          type: "error",
          text: data.message ?? "Failed to open the billing portal.",
        });
        return;
      }

      window.location.assign(data.data.url);
    } catch {
      setMessage({
        type: "error",
        text: "Network error while opening the billing portal.",
      });
    } finally {
      setPortalLoading(false);
    }
  }

  if (!token) return null;

  if (loading) {
    return (
      <div
        style={{
          minHeight: "100vh",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        <p
          style={{
            color: "var(--text-secondary)",
            fontFamily: "Space Mono",
            fontSize: "13px",
          }}
        >
          Loading billing...
        </p>
      </div>
    );
  }

  const isPremium = subscription?.plan === "PREMIUM";
  const isStripeManaged = subscription?.billing.provider === "stripe";
  const canOpenPortal = Boolean(subscription?.billing.portalEnabled);
  const checkoutEnabled = Boolean(subscription?.billing.checkoutEnabled);
  const renewalDate = subscription?.billing.currentPeriodEnd
    ? new Date(subscription.billing.currentPeriodEnd).toLocaleDateString()
    : null;
  const activeStep = confirming ? 3 : isPremium ? 4 : checkoutLoading ? 2 : 1;
  const billingSteps = [
    {
      step: "01",
      title: "Choose your plan",
      description:
        "Free keeps preview chapters open. Premium unlocks the full seeded catalog.",
      ready: true,
    },
    {
      step: "02",
      title: "Complete checkout",
      description: checkoutEnabled
        ? "Stripe opens a secure hosted checkout so payment details stay outside your app."
        : "This deployment is in manual mode until Stripe environment variables are configured.",
      ready: checkoutEnabled,
    },
    {
      step: "03",
      title: "Sync access",
      description:
        "After checkout returns, the subscription is confirmed locally and reading access updates automatically.",
      ready: true,
    },
    {
      step: "04",
      title: "Manage billing later",
      description: canOpenPortal
        ? "Use the billing portal for invoices, payment methods, renewals, and cancellation."
        : "Portal controls appear automatically after Stripe is fully connected for the subscription.",
      ready: canOpenPortal,
    },
  ];

  return (
    <div style={{ minHeight: "100vh", background: "var(--bg-primary)" }}>
      <nav
        style={{
          borderBottom: "1px solid var(--border)",
          padding: "16px 40px",
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          position: "sticky",
          top: 0,
          background: "rgba(10, 10, 15, 0.92)",
          backdropFilter: "blur(12px)",
          zIndex: 10,
        }}
      >
        <Link href="/manga" style={{ textDecoration: "none" }}>
          <span
            style={{
              fontSize: "14px",
              letterSpacing: "3px",
              color: "var(--accent-red)",
            }}
          >
            MANGA<span style={{ color: "var(--accent-gold)" }}>VAULT</span>
          </span>
        </Link>
        <Link
          href="/manga"
          style={{
            color: "var(--text-secondary)",
            fontFamily: "Space Mono",
            fontSize: "11px",
            letterSpacing: "1px",
            textDecoration: "none",
          }}
        >
          Back to Library
        </Link>
      </nav>

      <main style={{ maxWidth: "1100px", margin: "0 auto", padding: "60px 24px 80px" }}>
        <div style={{ marginBottom: "36px" }}>
          <p
            style={{
              color: "var(--accent-gold)",
              fontFamily: "Space Mono",
              fontSize: "11px",
              letterSpacing: "2px",
              textTransform: "uppercase",
              marginBottom: "10px",
            }}
          >
            Billing walkthrough
          </p>
          <h1 style={{ fontSize: "26px", marginBottom: "10px" }}>Manage your reading plan</h1>
          <p style={{ color: "var(--text-secondary)", fontSize: "14px", lineHeight: 1.7 }}>
            This page now shows the full billing flow step by step: pick a plan,
            complete checkout, let access sync, and return later to manage renewals.
          </p>
        </div>

        {message && (
          <div
            style={{
              padding: "12px 16px",
              marginBottom: "20px",
              background:
                message.type === "success"
                  ? "rgba(6,214,160,0.1)"
                  : "rgba(230,57,70,0.1)",
              border: `1px solid ${
                message.type === "success"
                  ? "var(--accent-teal)"
                  : "var(--accent-red)"
              }`,
              color:
                message.type === "success"
                  ? "var(--accent-teal)"
                  : "var(--accent-red)",
              fontSize: "13px",
            }}
          >
            {message.text}
          </div>
        )}

        {confirming && (
          <div
            style={{
              padding: "12px 16px",
              marginBottom: "20px",
              background: "rgba(255,209,102,0.08)",
              border: "1px solid rgba(255,209,102,0.3)",
              color: "var(--accent-gold)",
              fontSize: "13px",
            }}
          >
            Stripe checkout returned successfully. Waiting for local billing sync.
          </div>
        )}

        {subscription && (
          <div
            style={{
              background: "var(--bg-card)",
              border: "1px solid var(--border)",
              padding: "18px 20px",
              marginBottom: "28px",
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))",
              gap: "12px",
            }}
          >
            <div>
              <p
                style={{
                  fontSize: "10px",
                  letterSpacing: "1px",
                  color: "var(--text-secondary)",
                  fontFamily: "Space Mono",
                  marginBottom: "6px",
                }}
              >
                CURRENT PLAN
              </p>
              <p style={{ fontSize: "16px", color: "var(--text-primary)" }}>
                {subscription.plan}
              </p>
            </div>
            <div>
              <p
                style={{
                  fontSize: "10px",
                  letterSpacing: "1px",
                  color: "var(--text-secondary)",
                  fontFamily: "Space Mono",
                  marginBottom: "6px",
                }}
              >
                BILLING MODE
              </p>
              <p style={{ fontSize: "16px", color: "var(--text-primary)" }}>
                {isStripeManaged ? "Stripe" : "Manual"}
              </p>
            </div>
            <div>
              <p
                style={{
                  fontSize: "10px",
                  letterSpacing: "1px",
                  color: "var(--text-secondary)",
                  fontFamily: "Space Mono",
                  marginBottom: "6px",
                }}
              >
                STATUS
              </p>
              <p style={{ fontSize: "16px", color: "var(--text-primary)" }}>
                {subscription.billing.status ?? "not_started"}
              </p>
            </div>
            <div>
              <p
                style={{
                  fontSize: "10px",
                  letterSpacing: "1px",
                  color: "var(--text-secondary)",
                  fontFamily: "Space Mono",
                  marginBottom: "6px",
                }}
              >
                NEXT RENEWAL
              </p>
              <p style={{ fontSize: "16px", color: "var(--text-primary)" }}>
                {renewalDate ?? "-"}
              </p>
            </div>
          </div>
        )}

        <section style={{ marginBottom: "28px" }}>
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))",
              gap: "16px",
            }}
          >
            {billingSteps.map((item, index) => {
              const isCurrent = activeStep === index + 1;
              const isReached = activeStep > index + 1;

              return (
                <div
                  key={item.step}
                  style={{
                    background: "var(--bg-card)",
                    border: `1px solid ${
                      isCurrent
                        ? "var(--accent-gold)"
                        : isReached
                          ? "rgba(6,214,160,0.35)"
                          : "var(--border)"
                    }`,
                    padding: "18px",
                  }}
                >
                  <div
                    style={{
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "space-between",
                      marginBottom: "12px",
                    }}
                  >
                    <span
                      style={{
                        fontFamily: "Space Mono",
                        fontSize: "11px",
                        letterSpacing: "2px",
                        color: isCurrent
                          ? "var(--accent-gold)"
                          : isReached
                            ? "var(--accent-teal)"
                            : "var(--text-secondary)",
                      }}
                    >
                      STEP {item.step}
                    </span>
                    <span
                      style={{
                        fontFamily: "Space Mono",
                        fontSize: "10px",
                        letterSpacing: "1px",
                        color: item.ready ? "var(--accent-teal)" : "var(--text-secondary)",
                      }}
                    >
                      {item.ready ? (isCurrent ? "Current" : "Ready") : "Pending"}
                    </span>
                  </div>
                  <h2 style={{ fontSize: "15px", marginBottom: "8px" }}>{item.title}</h2>
                  <p style={{ color: "var(--text-secondary)", fontSize: "13px", lineHeight: 1.65 }}>
                    {item.description}
                  </p>
                </div>
              );
            })}
          </div>
        </section>

        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))",
            gap: "20px",
          }}
        >
          <div
            style={{
              background: "var(--bg-card)",
              border: `2px solid ${
                subscription?.plan === "FREE"
                  ? "var(--text-secondary)"
                  : "var(--border)"
              }`,
              padding: "28px",
            }}
          >
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "flex-start",
                marginBottom: "16px",
              }}
            >
              <h2 style={{ fontSize: "16px" }}>FREE</h2>
              {subscription?.plan === "FREE" && (
                <span
                  className="badge"
                  style={{
                    color: "var(--accent-teal)",
                    background: "rgba(6,214,160,0.1)",
                  }}
                >
                  Current
                </span>
              )}
            </div>
            <p style={{ fontSize: "28px", marginBottom: "8px" }}>
              $0
              <span style={{ fontSize: "14px", color: "var(--text-secondary)" }}>
                /mo
              </span>
            </p>
            <ul
              style={{
                listStyle: "none",
                marginBottom: "24px",
                display: "flex",
                flexDirection: "column",
                gap: "8px",
              }}
            >
              {[
                "Preview chapters only",
                "Browse the full manga catalog",
                "Upgrade any time",
              ].map((feature) => (
                <li
                  key={feature}
                  style={{
                    fontSize: "13px",
                    color: "var(--text-secondary)",
                    display: "flex",
                    gap: "8px",
                  }}
                >
                  <span style={{ color: "var(--accent-teal)" }}>+</span>
                  {feature}
                </li>
              ))}
            </ul>
            {subscription?.plan === "FREE" ? (
              <button
                className="btn-secondary"
                disabled
                style={{ width: "100%", opacity: 0.4 }}
              >
                Current Plan
              </button>
            ) : isStripeManaged ? (
              <button
                className="btn-secondary"
                disabled={!canOpenPortal || portalLoading}
                onClick={openBillingPortal}
                style={{ width: "100%", opacity: canOpenPortal ? 1 : 0.45 }}
              >
                {portalLoading ? "Opening..." : "Manage in Portal"}
              </button>
            ) : (
              <button
                className="btn-secondary"
                disabled={portalLoading}
                onClick={() => changeManualPlan("FREE")}
                style={{ width: "100%" }}
              >
                {portalLoading ? "Processing..." : "Switch to Free"}
              </button>
            )}
          </div>

          <div
            style={{
              background: "var(--bg-card)",
              border: `2px solid ${
                isPremium ? "var(--accent-gold)" : "var(--border)"
              }`,
              padding: "28px",
              position: "relative",
            }}
          >
            {!isPremium && (
              <div
                style={{
                  position: "absolute",
                  top: "-12px",
                  left: "50%",
                  transform: "translateX(-50%)",
                  background: "var(--accent-gold)",
                  color: "#000",
                  fontFamily: "Space Mono",
                  fontSize: "10px",
                  padding: "3px 10px",
                  letterSpacing: "1px",
                  whiteSpace: "nowrap",
                }}
              >
                RECOMMENDED
              </div>
            )}
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "flex-start",
                marginBottom: "16px",
              }}
            >
              <h2 style={{ fontSize: "16px", color: "var(--accent-gold)" }}>
                PREMIUM
              </h2>
              {isPremium && (
                <span
                  className="badge"
                  style={{
                    color: "var(--accent-gold)",
                    background: "rgba(255,209,102,0.1)",
                  }}
                >
                  Current
                </span>
              )}
            </div>
            <p style={{ fontSize: "28px", marginBottom: "8px" }}>
              $9
              <span style={{ fontSize: "14px", color: "var(--text-secondary)" }}>
                /mo
              </span>
            </p>
            <ul
              style={{
                listStyle: "none",
                marginBottom: "24px",
                display: "flex",
                flexDirection: "column",
                gap: "8px",
              }}
            >
              {[
                "All chapters unlocked",
                checkoutEnabled ? "Stripe hosted checkout" : "Manual upgrade fallback",
                "Automatic subscription sync",
                "Manage billing from one page",
              ].map((feature) => (
                <li
                  key={feature}
                  style={{
                    fontSize: "13px",
                    color: "var(--text-secondary)",
                    display: "flex",
                    gap: "8px",
                  }}
                >
                  <span style={{ color: "var(--accent-gold)" }}>+</span>
                  {feature}
                </li>
              ))}
            </ul>
            {isPremium ? (
              isStripeManaged ? (
                <button
                  className="btn-primary"
                  disabled={!canOpenPortal || portalLoading}
                  onClick={openBillingPortal}
                  style={{ width: "100%", opacity: canOpenPortal ? 1 : 0.45 }}
                >
                  {portalLoading ? "Opening..." : "Manage Billing"}
                </button>
              ) : (
                <button
                  className="btn-primary"
                  disabled
                  style={{ width: "100%", opacity: 0.45 }}
                >
                  Current Plan
                </button>
              )
            ) : isStripeManaged || checkoutEnabled ? (
              <button
                className="btn-primary"
                disabled={checkoutLoading}
                onClick={startCheckout}
                style={{ width: "100%" }}
              >
                {checkoutLoading ? "Redirecting..." : "Checkout with Stripe"}
              </button>
            ) : (
              <button
                className="btn-primary"
                disabled={checkoutLoading}
                onClick={() => changeManualPlan("PREMIUM")}
                style={{ width: "100%" }}
              >
                {checkoutLoading ? "Processing..." : "Enable Premium"}
              </button>
            )}
          </div>
        </div>

        {subscription && subscription.billing.cancelAtPeriodEnd && (
          <p
            style={{
              marginTop: "20px",
              fontSize: "12px",
              color: "var(--accent-gold)",
              fontFamily: "Space Mono",
            }}
          >
            Your Stripe subscription is set to cancel at the end of the current billing period.
          </p>
        )}

        {subscription && !checkoutEnabled && (
          <p
            style={{
              marginTop: "20px",
              fontSize: "12px",
              color: "var(--text-secondary)",
              fontFamily: "Space Mono",
              lineHeight: 1.7,
            }}
          >
            Stripe is not configured on this deployment yet. The page falls back to
            local plan switching until STRIPE_SECRET_KEY, STRIPE_PREMIUM_PRICE_ID,
            and STRIPE_WEBHOOK_SECRET are added.
          </p>
        )}
      </main>
    </div>
  );
}

function SubscriptionLoadingFallback() {
  return (
    <div
      style={{
        minHeight: "100vh",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
      }}
    >
      <p
        style={{
          color: "var(--text-secondary)",
          fontFamily: "Space Mono",
          fontSize: "13px",
        }}
      >
        Loading billing...
      </p>
    </div>
  );
}

export default function SubscriptionPage() {
  return (
    <Suspense fallback={<SubscriptionLoadingFallback />}>
      <SubscriptionPageContent />
    </Suspense>
  );
}
