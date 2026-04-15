"use client";
import Link from "next/link";

export interface NavUser {
  name?: string | null;
  email: string;
  role: string;
  subscription?: { plan: string };
}

interface NavbarProps {
  user?: NavUser | null;
  onLogout?: () => void;
}

export default function Navbar({ user, onLogout }: NavbarProps) {
  const plan = user?.subscription?.plan ?? "FREE";
  const isAdmin = user?.role === "ADMIN";
  const planColor = plan === "PREMIUM" ? "var(--accent-gold)" : "var(--text-secondary)";
  const initial = user ? (user.name ?? user.email)[0].toUpperCase() : null;

  return (
    <nav
      aria-label="Main navigation"
      style={{
        position: "sticky",
        top: 0,
        zIndex: 50,
        height: "62px",
        padding: "0 36px",
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between",
        background: "rgba(8, 8, 13, 0.88)",
        backdropFilter: "blur(24px)",
        borderBottom: "1px solid rgba(230, 57, 70, 0.18)",
        boxShadow: "0 2px 40px rgba(0,0,0,0.6), inset 0 -1px 0 rgba(230,57,70,0.08)",
      }}
    >
      {/* Left accent bar */}
      <div
        aria-hidden="true"
        style={{
          position: "absolute",
          left: 0,
          top: "18%",
          bottom: "18%",
          width: "3px",
          background: "linear-gradient(180deg, transparent, var(--accent-red) 50%, transparent)",
          borderRadius: "0 2px 2px 0",
        }}
      />

      {/* Corner grid decoration (top-left) */}
      <div
        aria-hidden="true"
        style={{
          position: "absolute",
          left: "8px",
          top: "8px",
          width: "12px",
          height: "12px",
          borderTop: "1px solid rgba(230,57,70,0.4)",
          borderLeft: "1px solid rgba(230,57,70,0.4)",
        }}
      />
      <div
        aria-hidden="true"
        style={{
          position: "absolute",
          right: "8px",
          top: "8px",
          width: "12px",
          height: "12px",
          borderTop: "1px solid rgba(230,57,70,0.4)",
          borderRight: "1px solid rgba(230,57,70,0.4)",
        }}
      />

      {/* Logo */}
      <Link href="/manga" style={{ textDecoration: "none", display: "flex", alignItems: "center", gap: "0" }}>
        <span
          className="glitch-text"
          style={{
            fontFamily: "'Cinzel Decorative', cursive",
            fontSize: "15px",
            letterSpacing: "4px",
            lineHeight: 1,
          }}
        >
          <span style={{ color: "var(--accent-red)" }}>MANGA</span>
          <span style={{ color: "var(--accent-gold)" }}>VAULT</span>
        </span>
      </Link>

      {/* Right side */}
      <div style={{ display: "flex", alignItems: "center", gap: "20px" }}>
        {user && (
          <>
            {/* Avatar + name + badges */}
            <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
              {/* Avatar circle */}
              <div
                style={{
                  width: "30px",
                  height: "30px",
                  borderRadius: "50%",
                  background: "rgba(230,57,70,0.12)",
                  border: "1px solid rgba(230,57,70,0.35)",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  fontFamily: "'Space Mono', monospace",
                  fontSize: "12px",
                  fontWeight: 700,
                  color: "var(--accent-red)",
                  flexShrink: 0,
                  boxShadow: "0 0 10px rgba(230,57,70,0.15)",
                }}
              >
                {initial}
              </div>

              {/* Name */}
              <span
                style={{
                  fontSize: "12px",
                  color: "var(--text-secondary)",
                  fontFamily: "'Space Mono', monospace",
                  maxWidth: "110px",
                  overflow: "hidden",
                  textOverflow: "ellipsis",
                  whiteSpace: "nowrap",
                }}
              >
                {user.name ?? user.email.split("@")[0]}
              </span>

              {/* Plan badge */}
              <span
                className="badge"
                style={{
                  color: planColor,
                  background: `${planColor}1a`,
                  border: `1px solid ${planColor}50`,
                  animation: plan === "PREMIUM" ? "neon-pulse 3s ease-in-out infinite" : "none",
                  fontSize: "9px",
                  letterSpacing: "1.5px",
                }}
              >
                {plan}
              </span>

              {/* Admin badge */}
              {isAdmin && (
                <span
                  className="badge badge-admin"
                  style={{ fontSize: "9px", letterSpacing: "1.5px", animation: "neon-pulse 2s ease-in-out infinite" }}
                >
                  ADMIN
                </span>
              )}
            </div>

            <div
              style={{
                width: "1px",
                height: "18px",
                background: "var(--border)",
              }}
            />
          </>
        )}

        {isAdmin && (
          <Link
            href="/admin"
            className="nav-link"
            style={{ color: "var(--accent-red)", fontSize: "11px" }}
          >
            Admin
          </Link>
        )}

        <Link href="/subscription" className="nav-link" style={{ fontSize: "11px" }}>
          Subscription
        </Link>

        {onLogout && (
          <button
            onClick={onLogout}
            className="btn-secondary"
            style={{ padding: "5px 14px", fontSize: "10px", letterSpacing: "1.5px" }}
          >
            Logout
          </button>
        )}
      </div>
    </nav>
  );
}
