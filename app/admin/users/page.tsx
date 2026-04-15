"use client";
import { useEffect, useState, useCallback } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { clearToken, authHeaders } from "@/lib/clientAuth";
import { useProtectedRoute } from "@/lib/useProtectedRoute";

type User = {
  id: string;
  email: string;
  name: string | null;
  role: "USER" | "ADMIN";
  createdAt: string;
  subscription: { plan: string; startedAt: string } | null;
};

export default function AdminUsersPage() {
  const router = useRouter();
  const token = useProtectedRoute();
  const [users, setUsers] = useState<User[]>([]);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [accessError, setAccessError] = useState<string | null>(null);

  const [roleModal, setRoleModal] = useState<User | null>(null);
  const [newRole, setNewRole] = useState<"USER" | "ADMIN">("USER");
  const [submitting, setSubmitting] = useState(false);
  const [deleteConfirm, setDeleteConfirm] = useState<User | null>(null);

  const fetchUsers = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch(`/api/admin/users?page=${page}&limit=15`, { headers: authHeaders() });
      if (res.status === 401) { clearToken(); router.replace("/auth/login"); return; }
      if (res.status === 403) { setAccessError("Admin access required."); setLoading(false); return; }
      const data = await res.json();
      if (data.success) {
        setUsers(data.data);
        setTotalPages(data.pagination.totalPages);
        setTotal(data.pagination.total);
      }
    } finally {
      setLoading(false);
    }
  }, [page, router]);

  useEffect(() => {
    if (!token) return;
    fetchUsers();
  }, [fetchUsers, token]);

  function openRoleModal(user: User) {
    setRoleModal(user);
    setNewRole(user.role);
  }

  async function handleRoleChange() {
    if (!roleModal) return;
    setSubmitting(true);
    try {
      const res = await fetch(`/api/admin/users/${roleModal.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json", ...authHeaders() },
        body: JSON.stringify({ role: newRole }),
      });
      const data = await res.json();
      if (data.success) {
        setRoleModal(null);
        fetchUsers();
      }
    } finally {
      setSubmitting(false);
    }
  }

  async function handleDelete(userId: string) {
    try {
      const res = await fetch(`/api/admin/users/${userId}`, { method: "DELETE", headers: authHeaders() });
      const data = await res.json();
      if (data.success) { setDeleteConfirm(null); fetchUsers(); }
    } catch { /* ignore */ }
  }

  function logout() {
    fetch("/api/auth/logout", { method: "POST" }).finally(() => { clearToken(); router.push("/"); });
  }

  if (!token) return null;

  if (accessError) {
    return (
      <div style={{ minHeight: "100vh", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: "16px" }}>
        <p style={{ color: "var(--accent-red)" }}>{accessError}</p>
        <Link href="/manga" className="btn-secondary" style={{ textDecoration: "none" }}>Back to Library</Link>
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
          <Link href="/admin" className="nav-link">Dashboard</Link>
          <Link href="/admin/manga" className="nav-link">Manga</Link>
          <Link href="/manga" className="nav-link">Library</Link>
          <button onClick={logout} className="btn-secondary" style={{ padding: "6px 16px", fontSize: "11px" }}>Logout</button>
        </div>
      </nav>

      <main style={{ maxWidth: "1100px", margin: "0 auto", padding: "40px 24px" }}>
        <div style={{ marginBottom: "32px" }}>
          <h1 style={{ fontSize: "20px", marginBottom: "6px" }}>User Management</h1>
          <p style={{ color: "var(--text-secondary)", fontSize: "13px" }}>
            {total > 0 ? `${total} registered users` : "Loading..."}
          </p>
        </div>

        {loading ? (
          <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
            {Array.from({ length: 8 }).map((_, i) => <div key={i} className="skeleton" style={{ height: "64px" }} />)}
          </div>
        ) : users.length === 0 ? (
          <div style={{ textAlign: "center", padding: "80px 0", color: "var(--text-secondary)" }}>
            <p style={{ fontSize: "32px", marginBottom: "12px" }}>👥</p>
            <p>No users found.</p>
          </div>
        ) : (
          <>
            {/* Table header */}
            <div style={{ display: "grid", gridTemplateColumns: "1fr 120px 120px 140px auto", gap: "8px", padding: "8px 16px", marginBottom: "4px" }}>
              {["USER", "ROLE", "PLAN", "JOINED", "ACTIONS"].map(h => (
                <p key={h} style={{ fontSize: "10px", letterSpacing: "1px", color: "var(--text-secondary)", fontFamily: "Space Mono" }}>{h}</p>
              ))}
            </div>

            <div style={{ display: "flex", flexDirection: "column", gap: "2px", marginBottom: "24px" }}>
              {users.map(user => (
                <div key={user.id} style={{ display: "grid", gridTemplateColumns: "1fr 120px 120px 140px auto", gap: "8px", alignItems: "center", padding: "14px 16px", background: "var(--bg-card)", border: "1px solid var(--border)" }}>
                  <div style={{ minWidth: 0 }}>
                    <p style={{ fontSize: "13px", color: "var(--text-primary)", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{user.name ?? user.email}</p>
                    {user.name && <p style={{ fontSize: "11px", color: "var(--text-secondary)", fontFamily: "Space Mono", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{user.email}</p>}
                  </div>
                  <div>
                    {user.role === "ADMIN"
                      ? <span className="badge badge-admin">ADMIN</span>
                      : <span className="badge" style={{ color: "var(--text-secondary)", background: "rgba(139,139,167,0.1)" }}>USER</span>
                    }
                  </div>
                  <div>
                    <span className="badge" style={{
                      color: user.subscription?.plan === "PREMIUM" ? "var(--accent-gold)" : "var(--text-secondary)",
                      background: user.subscription?.plan === "PREMIUM" ? "rgba(255,209,102,0.1)" : "rgba(139,139,167,0.1)",
                      border: `1px solid ${user.subscription?.plan === "PREMIUM" ? "rgba(255,209,102,0.3)" : "rgba(139,139,167,0.2)"}`,
                    }}>
                      {user.subscription?.plan ?? "FREE"}
                    </span>
                  </div>
                  <p style={{ fontSize: "11px", color: "var(--text-secondary)", fontFamily: "Space Mono" }}>
                    {new Date(user.createdAt).toLocaleDateString()}
                  </p>
                  <div style={{ display: "flex", gap: "6px" }}>
                    <button
                      className="btn-secondary"
                      style={{ padding: "5px 12px", fontSize: "10px" }}
                      onClick={() => openRoleModal(user)}
                    >Role</button>
                    <button
                      style={{ padding: "5px 12px", fontSize: "10px", background: "rgba(230,57,70,0.1)", border: "1px solid rgba(230,57,70,0.4)", color: "var(--accent-red)", cursor: "pointer", fontFamily: "Space Mono", textTransform: "uppercase" }}
                      onClick={() => setDeleteConfirm(user)}
                    >Del</button>
                  </div>
                </div>
              ))}
            </div>

            {totalPages > 1 && (
              <div style={{ display: "flex", justifyContent: "center", gap: "12px" }}>
                <button className="btn-secondary" disabled={page <= 1} onClick={() => setPage(p => p - 1)} style={{ padding: "8px 20px", opacity: page <= 1 ? 0.3 : 1 }}>← Prev</button>
                <span style={{ fontFamily: "Space Mono", fontSize: "12px", color: "var(--text-secondary)", display: "flex", alignItems: "center" }}>{page} / {totalPages}</span>
                <button className="btn-secondary" disabled={page >= totalPages} onClick={() => setPage(p => p + 1)} style={{ padding: "8px 20px", opacity: page >= totalPages ? 0.3 : 1 }}>Next →</button>
              </div>
            )}
          </>
        )}
      </main>

      {/* Role Change Modal */}
      {roleModal && (
        <div style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.7)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 100, padding: "20px" }}>
          <div style={{ background: "var(--bg-card)", border: "1px solid var(--border)", padding: "36px", width: "100%", maxWidth: "400px" }}>
            <h2 style={{ fontSize: "16px", marginBottom: "8px" }}>Change Role</h2>
            <p style={{ color: "var(--text-secondary)", fontSize: "13px", marginBottom: "24px" }}>{roleModal.name ?? roleModal.email}</p>
            <div style={{ display: "flex", gap: "12px", marginBottom: "28px" }}>
              {(["USER", "ADMIN"] as const).map(r => (
                <button
                  key={r}
                  onClick={() => setNewRole(r)}
                  style={{
                    flex: 1, padding: "14px", border: `2px solid ${newRole === r ? (r === "ADMIN" ? "var(--accent-red)" : "var(--accent-teal)") : "var(--border)"}`,
                    background: newRole === r ? (r === "ADMIN" ? "rgba(230,57,70,0.1)" : "rgba(6,214,160,0.1)") : "transparent",
                    color: newRole === r ? (r === "ADMIN" ? "var(--accent-red)" : "var(--accent-teal)") : "var(--text-secondary)",
                    cursor: "pointer", fontFamily: "Space Mono", fontSize: "12px", letterSpacing: "1px",
                    transition: "all 0.2s",
                  }}
                >{r}</button>
              ))}
            </div>
            <div style={{ display: "flex", gap: "12px", justifyContent: "flex-end" }}>
              <button className="btn-secondary" onClick={() => setRoleModal(null)} style={{ padding: "10px 20px" }}>Cancel</button>
              <button className="btn-primary" onClick={handleRoleChange} disabled={submitting || newRole === roleModal.role} style={{ padding: "10px 24px", opacity: newRole === roleModal.role ? 0.5 : 1 }}>
                {submitting ? "Saving..." : "Save"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Delete Confirm */}
      {deleteConfirm && (
        <div style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.7)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 100, padding: "20px" }}>
          <div style={{ background: "var(--bg-card)", border: "1px solid var(--accent-red)", padding: "32px", width: "100%", maxWidth: "380px", textAlign: "center" }}>
            <p style={{ fontSize: "32px", marginBottom: "12px" }}>⚠️</p>
            <h2 style={{ fontSize: "16px", marginBottom: "8px" }}>Delete User?</h2>
            <p style={{ fontSize: "13px", color: "var(--accent-gold)", marginBottom: "8px", fontFamily: "Space Mono" }}>{deleteConfirm.email}</p>
            <p style={{ color: "var(--text-secondary)", fontSize: "13px", marginBottom: "24px" }}>The user account will be soft-deleted and access revoked.</p>
            <div style={{ display: "flex", gap: "12px", justifyContent: "center" }}>
              <button className="btn-secondary" onClick={() => setDeleteConfirm(null)} style={{ padding: "10px 20px" }}>Cancel</button>
              <button className="btn-primary" onClick={() => handleDelete(deleteConfirm.id)} style={{ padding: "10px 24px" }}>Delete</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
