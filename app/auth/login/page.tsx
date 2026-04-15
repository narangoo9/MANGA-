"use client";
import { useState } from "react";
import Link from "next/link";
import { loginSchema } from "@/lib/validation";
import { setToken } from "@/lib/clientAuth";

type ApiErrorResponse = {
  message?: string;
  errors?: Record<string, string[] | undefined>;
};

type AuthApiResponse =
  | { success: true; data: { token: string; user: { role: string } } }
  | ({ success: false } & ApiErrorResponse);

function getApiErrorMessage(data: ApiErrorResponse) {
  const fieldErrors = data?.errors;
  if (fieldErrors) {
    for (const value of Object.values(fieldErrors)) {
      if (Array.isArray(value) && typeof value[0] === "string") return value[0];
    }
  }
  return data?.message || "Request failed";
}

export default function LoginPage() {
  const [form, setForm] = useState({ email: "", password: "" });
  const [status, setStatus] = useState<{ type: "success" | "error"; msg: string } | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (loading) return;
    setLoading(true);
    setStatus(null);

    const payload = { email: form.email.trim(), password: form.password };
    const parsed = loginSchema.safeParse(payload);
    if (!parsed.success) {
      const msg = Object.values(parsed.error.flatten().fieldErrors).flat()[0] ?? "Please check your input";
      setStatus({ type: "error", msg });
      setLoading(false);
      return;
    }

    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = (await res.json()) as AuthApiResponse;
      if (data.success) {
        setToken(data.data.token);
        window.location.replace("/manga");
      } else {
        setStatus({ type: "error", msg: getApiErrorMessage(data) });
      }
    } catch {
      setStatus({ type: "error", msg: "Network error" });
    } finally {
      setLoading(false);
    }
  }

  return (
    <main
      style={{
        minHeight: "100vh",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        padding: "40px 20px",
        position: "relative",
      }}
    >
      {/* Decorative background blobs */}
      <div
        style={{
          position: "fixed",
          top: "-10%",
          left: "-10%",
          width: "600px",
          height: "600px",
          borderRadius: "50%",
          background: "radial-gradient(circle, rgba(230,57,70,0.06) 0%, transparent 70%)",
          pointerEvents: "none",
        }}
      />
      <div
        style={{
          position: "fixed",
          bottom: "-10%",
          right: "-10%",
          width: "500px",
          height: "500px",
          borderRadius: "50%",
          background: "radial-gradient(circle, rgba(255,209,102,0.04) 0%, transparent 70%)",
          pointerEvents: "none",
        }}
      />

      {/* Logo */}
      <Link href="/" style={{ marginBottom: "48px", textDecoration: "none" }}>
        <div className="glitch-text" style={{ textAlign: "center" }}>
          <span
            style={{
              fontFamily: "'Cinzel Decorative', cursive",
              fontSize: "22px",
              letterSpacing: "6px",
            }}
          >
            <span style={{ color: "var(--accent-red)" }}>MANGA</span>
            <span style={{ color: "var(--accent-gold)" }}>VAULT</span>
          </span>
        </div>
      </Link>

      {/* Card */}
      <div style={{ width: "100%", maxWidth: "440px", position: "relative" }}>
        {/* Targeting corner brackets */}
        {[
          { top: "-8px", left: "-8px", borderTop: true, borderLeft: true },
          { top: "-8px", right: "-8px", borderTop: true, borderRight: true },
          { bottom: "-8px", left: "-8px", borderBottom: true, borderLeft: true },
          { bottom: "-8px", right: "-8px", borderBottom: true, borderRight: true },
        ].map((pos, i) => (
          <div
            key={i}
            style={{
              position: "absolute",
              width: "20px",
              height: "20px",
              ...(pos.top !== undefined ? { top: pos.top } : {}),
              ...(pos.bottom !== undefined ? { bottom: pos.bottom } : {}),
              ...(pos.left !== undefined ? { left: pos.left } : {}),
              ...(pos.right !== undefined ? { right: pos.right } : {}),
              borderTop: pos.borderTop ? "2px solid var(--accent-red)" : undefined,
              borderBottom: pos.borderBottom ? "2px solid var(--accent-red)" : undefined,
              borderLeft: pos.borderLeft ? "2px solid var(--accent-red)" : undefined,
              borderRight: pos.borderRight ? "2px solid var(--accent-red)" : undefined,
              pointerEvents: "none",
            }}
          />
        ))}

        {/* Main card */}
        <div
          className="neon-pulse"
          style={{
            background: "rgba(17, 17, 24, 0.95)",
            border: "1px solid rgba(230,57,70,0.3)",
            padding: "44px 40px",
            backdropFilter: "blur(10px)",
          }}
        >
          {/* Header */}
          <div style={{ marginBottom: "32px" }}>
            <div
              style={{
                fontFamily: "'Space Mono', monospace",
                fontSize: "10px",
                letterSpacing: "4px",
                color: "var(--accent-red)",
                marginBottom: "8px",
                textTransform: "uppercase",
              }}
            >
              ◈ Access Terminal
            </div>
            <h2
              style={{
                fontSize: "26px",
                lineHeight: 1.1,
                marginBottom: "6px",
                letterSpacing: "-0.5px",
              }}
            >
              Enter the Vault
            </h2>
            <p style={{ color: "var(--text-secondary)", fontSize: "13px" }}>
              Sign in to access your manga library
            </p>
          </div>

          {/* Left accent bar */}
          <div
            style={{
              position: "absolute",
              left: 0,
              top: "30%",
              bottom: "30%",
              width: "2px",
              background: "linear-gradient(180deg, transparent, var(--accent-red), transparent)",
            }}
          />

          <form onSubmit={handleSubmit} style={{ display: "flex", flexDirection: "column", gap: "18px" }}>
            <div>
              <label
                style={{
                  display: "block",
                  fontSize: "10px",
                  letterSpacing: "2px",
                  color: "var(--accent-red)",
                  marginBottom: "8px",
                  fontFamily: "'Space Mono', monospace",
                  textTransform: "uppercase",
                }}
              >
                Email Address
              </label>
              <input
                className="input-field"
                type="email"
                value={form.email}
                onChange={(e) => setForm((p) => ({ ...p, email: e.target.value }))}
                placeholder="you@example.com"
                required
                style={{ fontSize: "14px" }}
              />
            </div>

            <div>
              <label
                style={{
                  display: "block",
                  fontSize: "10px",
                  letterSpacing: "2px",
                  color: "var(--accent-red)",
                  marginBottom: "8px",
                  fontFamily: "'Space Mono', monospace",
                  textTransform: "uppercase",
                }}
              >
                Password
              </label>
              <input
                className="input-field"
                type="password"
                value={form.password}
                onChange={(e) => setForm((p) => ({ ...p, password: e.target.value }))}
                placeholder="••••••••"
                required
                style={{ fontSize: "14px" }}
              />
            </div>

            {status && (
              <div
                style={{
                  padding: "12px 16px",
                  background:
                    status.type === "error"
                      ? "rgba(230,57,70,0.08)"
                      : "rgba(6,214,160,0.08)",
                  border: `1px solid ${status.type === "error" ? "rgba(230,57,70,0.4)" : "rgba(6,214,160,0.4)"}`,
                  fontSize: "12px",
                  color:
                    status.type === "error"
                      ? "var(--accent-red)"
                      : "var(--accent-teal)",
                  fontFamily: "'Space Mono', monospace",
                  letterSpacing: "0.5px",
                }}
              >
                {status.type === "error" ? "⚠ " : "✓ "}
                {status.msg}
              </div>
            )}

            <button
              className="btn-primary"
              type="submit"
              disabled={loading}
              style={{
                marginTop: "8px",
                padding: "14px",
                fontSize: "12px",
                letterSpacing: "3px",
                width: "100%",
                clipPath: "none",
                position: "relative",
              }}
            >
              {loading ? (
                <span style={{ opacity: 0.7 }}>AUTHENTICATING...</span>
              ) : (
                "SIGN IN →"
              )}
            </button>
          </form>
        </div>

        {/* Footer link */}
        <p
          style={{
            textAlign: "center",
            marginTop: "24px",
            fontSize: "12px",
            color: "var(--text-secondary)",
            fontFamily: "'Space Mono', monospace",
            letterSpacing: "0.5px",
          }}
        >
          No account?{" "}
          <Link
            href="/auth/register"
            style={{
              color: "var(--accent-red)",
              textDecoration: "none",
              borderBottom: "1px solid rgba(230,57,70,0.4)",
              paddingBottom: "1px",
            }}
          >
            Register
          </Link>
        </p>
      </div>
    </main>
  );
}
