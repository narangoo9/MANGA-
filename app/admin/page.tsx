"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { clearToken, authHeaders } from "@/lib/clientAuth";
import { useProtectedRoute } from "@/lib/useProtectedRoute";

type Stats = {
  users: { total: number; premium: number; free: number };
  content: { manga: number; chapters: number };
  recentUsers: Array<{
    id: string;
    email: string;
    name: string | null;
    role: string;
    createdAt: string;
    subscription: { plan: string } | null;
  }>;
};

export default function AdminDashboard() {
  const router = useRouter();
  const token = useProtectedRoute();
  const [stats, setStats] = useState<Stats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!token) return;
    fetch("/api/admin/stats", { headers: authHeaders() })
      .then(async res => {
        if (res.status === 401) { clearToken(); router.replace("/auth/login"); return; }
        if (res.status === 403) { setError("Access denied — Admin only."); setLoading(false); return; }
        const data = await res.json();
        if (data.success) setStats(data.data);
        else setError(data.message ?? "Failed to load stats.");
      })
      .catch(() => setError("Network error."))
      .finally(() => setLoading(false));
  }, [router, token]);

  function logout() {
    fetch("/api/auth/logout", { method: "POST" }).finally(() => {
      clearToken();
      router.push("/");
    });
  }

  if (!token) return null;

  if (loading) {
    return (
      <div style={{ minHeight: "100vh", display: "flex", alignItems: "center", justifyContent: "center" }}>
        <p style={{ color: "var(--text-secondary)", fontFamily: "Space Mono", fontSize: "13px" }}>Loading dashboard...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div style={{ minHeight: "100vh", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: "16px" }}>
        <p style={{ color: "var(--accent-red)", fontSize: "16px" }}>{error}</p>
        <Link href="/manga" className="btn-secondary" style={{ textDecoration: "none" }}>← Back to Library</Link>
      </div>
    );
  }

  return (
    <div style={{ minHeight: "100vh", background: "var(--bg-primary)" }}>
      {/* Nav */}
      <nav style={{ borderBottom: "1px solid var(--border)", padding: "16px 40px", display: "flex", alignItems: "center", justifyContent: "space-between", position: "sticky", top: 0, background: "var(--bg-primary)", zIndex: 10 }}>
        <Link href="/manga" style={{ textDecoration: "none" }}>
          <span style={{ fontSize: "14px", letterSpacing: "3px", color: "var(--accent-red)" }}>MANGA<span style={{ color: "var(--accent-gold)" }}>VAULT</span></span>
        </Link>
        <div style={{ display: "flex", alignItems: "center", gap: "20px" }}>
          <span className="badge badge-admin">ADMIN</span>
          <Link href="/admin/manga" className="nav-link">Manga</Link>
          <Link href="/admin/users" className="nav-link">Users</Link>
          <Link href="/manga" className="nav-link">Library</Link>
          <button onClick={logout} className="btn-secondary" style={{ padding: "6px 16px", fontSize: "11px" }}>Logout</button>
        </div>
      </nav>

      <main style={{ maxWidth: "1100px", margin: "0 auto", padding: "40px 24px" }}>
        <div style={{ marginBottom: "40px" }}>
          <h1 style={{ fontSize: "20px", marginBottom: "6px" }}>Admin Dashboard</h1>
          <p style={{ color: "var(--text-secondary)", fontSize: "13px" }}>Platform overview and management</p>
        </div>

        {/* Stats Grid */}
        {stats && (
          <>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))", gap: "16px", marginBottom: "40px" }}>
              {[
                { label: "TOTAL USERS", value: stats.users.total, color: "var(--accent-teal)" },
                { label: "PREMIUM", value: stats.users.premium, color: "var(--accent-gold)" },
                { label: "FREE", value: stats.users.free, color: "var(--text-secondary)" },
                { label: "MANGA", value: stats.content.manga, color: "var(--accent-red)" },
                { label: "CHAPTERS", value: stats.content.chapters, color: "var(--accent-red)" },
              ].map(s => (
                <div key={s.label} style={{ background: "var(--bg-card)", border: "1px solid var(--border)", padding: "20px 24px" }}>
                  <p style={{ fontSize: "10px", letterSpacing: "2px", color: "var(--text-secondary)", fontFamily: "Space Mono", marginBottom: "8px" }}>{s.label}</p>
                  <p style={{ fontSize: "32px", color: s.color, fontFamily: "Space Mono" }}>{s.value}</p>
                </div>
              ))}
            </div>

            {/* Quick Actions */}
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "16px", marginBottom: "40px" }}>
              <Link href="/admin/manga" style={{ textDecoration: "none" }}>
                <div className="card" style={{ padding: "24px", cursor: "pointer" }}>
                  <p style={{ fontSize: "24px", marginBottom: "10px" }}>📚</p>
                  <h3 style={{ fontSize: "13px", letterSpacing: "2px", color: "var(--accent-gold)", marginBottom: "6px" }}>MANGA MANAGEMENT</h3>
                  <p style={{ color: "var(--text-secondary)", fontSize: "13px" }}>Create, edit, and delete manga. Manage chapters.</p>
                </div>
              </Link>
              <Link href="/admin/users" style={{ textDecoration: "none" }}>
                <div className="card" style={{ padding: "24px", cursor: "pointer" }}>
                  <p style={{ fontSize: "24px", marginBottom: "10px" }}>👥</p>
                  <h3 style={{ fontSize: "13px", letterSpacing: "2px", color: "var(--accent-gold)", marginBottom: "6px" }}>USER MANAGEMENT</h3>
                  <p style={{ color: "var(--text-secondary)", fontSize: "13px" }}>View users, change roles, manage accounts.</p>
                </div>
              </Link>
            </div>

            {/* Recent Users */}
            <div>
              <h2 style={{ fontSize: "11px", letterSpacing: "3px", color: "var(--text-secondary)", marginBottom: "16px", borderBottom: "1px solid var(--border)", paddingBottom: "12px" }}>RECENT REGISTRATIONS</h2>
              <div style={{ display: "flex", flexDirection: "column", gap: "2px" }}>
                {stats.recentUsers.map(u => (
                  <div key={u.id} style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "12px 16px", background: "var(--bg-card)", border: "1px solid var(--border)" }}>
                    <div>
                      <p style={{ fontSize: "13px", color: "var(--text-primary)" }}>{u.name ?? u.email}</p>
                      {u.name && <p style={{ fontSize: "11px", color: "var(--text-secondary)", fontFamily: "Space Mono" }}>{u.email}</p>}
                    </div>
                    <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                      {u.role === "ADMIN" && <span className="badge badge-admin">ADMIN</span>}
                      <span className="badge" style={{
                        color: u.subscription?.plan === "PREMIUM" ? "var(--accent-gold)" : "var(--text-secondary)",
                        background: u.subscription?.plan === "PREMIUM" ? "rgba(255,209,102,0.1)" : "rgba(139,139,167,0.1)",
                        border: `1px solid ${u.subscription?.plan === "PREMIUM" ? "rgba(255,209,102,0.3)" : "rgba(139,139,167,0.2)"}`,
                      }}>{u.subscription?.plan ?? "FREE"}</span>
                      <span style={{ fontSize: "11px", color: "var(--text-secondary)", fontFamily: "Space Mono" }}>
                        {new Date(u.createdAt).toLocaleDateString()}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </>
        )}
      </main>
    </div>
  );
}
