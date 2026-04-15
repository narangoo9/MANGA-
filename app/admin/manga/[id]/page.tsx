"use client";
import { useEffect, useState, useCallback } from "react";
import { useRouter, useParams } from "next/navigation";
import Link from "next/link";
import { clearToken, authHeaders } from "@/lib/clientAuth";
import { useProtectedRoute } from "@/lib/useProtectedRoute";

type Chapter = {
  id: string;
  title: string;
  content: string;
  orderIndex: number;
  isPreview: boolean;
  createdAt: string;
};

type Manga = {
  id: string;
  title: string;
};

type ChapterForm = {
  title: string;
  content: string;
  orderIndex: string;
  isPreview: boolean;
};

const EMPTY_FORM: ChapterForm = { title: "", content: "", orderIndex: "", isPreview: false };

export default function AdminChaptersPage() {
  const router = useRouter();
  const params = useParams();
  const mangaId = params.id as string;

  const token = useProtectedRoute();
  const [manga, setManga] = useState<Manga | null>(null);
  const [chapters, setChapters] = useState<Chapter[]>([]);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [accessError, setAccessError] = useState<string | null>(null);

  const [modal, setModal] = useState<"create" | "edit" | null>(null);
  const [editTarget, setEditTarget] = useState<Chapter | null>(null);
  const [form, setForm] = useState<ChapterForm>(EMPTY_FORM);
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [deleteConfirm, setDeleteConfirm] = useState<string | null>(null);

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const [mangaRes, chaptersRes] = await Promise.all([
        fetch(`/api/manga/${mangaId}`, { headers: authHeaders() }),
        fetch(`/api/manga/${mangaId}/chapters?page=${page}&limit=20`, { headers: authHeaders() }),
      ]);
      if (mangaRes.status === 401) { clearToken(); router.replace("/auth/login"); return; }
      if (mangaRes.status === 403) { setAccessError("Admin access required."); setLoading(false); return; }
      if (!mangaRes.ok) { setAccessError("Manga not found."); setLoading(false); return; }

      const [mangaData, chaptersData] = await Promise.all([mangaRes.json(), chaptersRes.json()]);
      if (mangaData.success) setManga({ id: mangaData.data.id, title: mangaData.data.title });

      if (chaptersData.success) {
        // Admin sees all chapters - fetch directly without subscription filter
        setChapters(chaptersData.data.chapters ?? []);
        setTotalPages(chaptersData.pagination?.totalPages ?? 1);
      }
    } finally {
      setLoading(false);
    }
  }, [mangaId, page, router]);

  useEffect(() => {
    if (!token) return;
    fetchData();
  }, [fetchData, token]);

  function openCreate() {
    const nextOrder = chapters.length > 0 ? Math.max(...chapters.map(c => c.orderIndex)) + 1 : 1;
    setForm({ ...EMPTY_FORM, orderIndex: String(nextOrder) });
    setFormError(null);
    setModal("create");
  }

  function openEdit(chapter: Chapter) {
    setEditTarget(chapter);
    setForm({
      title: chapter.title,
      content: chapter.content,
      orderIndex: String(chapter.orderIndex),
      isPreview: chapter.isPreview,
    });
    setFormError(null);
    setModal("edit");
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!form.title.trim()) { setFormError("Title is required."); return; }
    if (!form.content.trim()) { setFormError("Content is required."); return; }
    const orderIndex = parseInt(form.orderIndex);
    if (!orderIndex || orderIndex < 1) { setFormError("Order index must be a positive integer."); return; }

    setSubmitting(true);
    setFormError(null);
    try {
      const body = { title: form.title, content: form.content, orderIndex, isPreview: form.isPreview };
      const url = modal === "edit" && editTarget
        ? `/api/manga/${mangaId}/chapters/${editTarget.id}`
        : `/api/manga/${mangaId}/chapters`;
      const method = modal === "edit" ? "PUT" : "POST";

      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json", ...authHeaders() },
        body: JSON.stringify(body),
      });
      const data = await res.json();
      if (data.success) {
        setModal(null);
        fetchData();
      } else {
        setFormError(data.message ?? "Failed.");
      }
    } catch {
      setFormError("Network error.");
    } finally {
      setSubmitting(false);
    }
  }

  async function handleDelete(chapterId: string) {
    try {
      const res = await fetch(`/api/manga/${mangaId}/chapters/${chapterId}`, {
        method: "DELETE",
        headers: authHeaders(),
      });
      const data = await res.json();
      if (data.success) { setDeleteConfirm(null); fetchData(); }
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
        <Link href="/admin/manga" className="btn-secondary" style={{ textDecoration: "none" }}>← Back</Link>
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
          <Link href="/admin/users" className="nav-link">Users</Link>
          <button onClick={logout} className="btn-secondary" style={{ padding: "6px 16px", fontSize: "11px" }}>Logout</button>
        </div>
      </nav>

      <main style={{ maxWidth: "900px", margin: "0 auto", padding: "40px 24px" }}>
        <Link href="/admin/manga" style={{ textDecoration: "none", display: "inline-flex", alignItems: "center", gap: "6px", color: "var(--text-secondary)", fontFamily: "Space Mono", fontSize: "11px", letterSpacing: "1px", marginBottom: "24px" }}>
          ← MANGA LIST
        </Link>

        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: "32px" }}>
          <div>
            <h1 style={{ fontSize: "20px", marginBottom: "6px" }}>
              {manga ? manga.title : "Loading..."}
            </h1>
            <p style={{ color: "var(--text-secondary)", fontSize: "13px" }}>Chapter management</p>
          </div>
          <button className="btn-primary" onClick={openCreate}>+ New Chapter</button>
        </div>

        {loading ? (
          <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
            {Array.from({ length: 5 }).map((_, i) => <div key={i} className="skeleton" style={{ height: "60px" }} />)}
          </div>
        ) : chapters.length === 0 ? (
          <div style={{ textAlign: "center", padding: "80px 0", color: "var(--text-secondary)" }}>
            <p style={{ fontSize: "32px", marginBottom: "12px" }}>📄</p>
            <p>No chapters yet. Add the first one!</p>
          </div>
        ) : (
          <>
            <div style={{ display: "flex", flexDirection: "column", gap: "2px", marginBottom: "24px" }}>
              {chapters.map(ch => (
                <div key={ch.id} style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "14px 16px", background: "var(--bg-card)", border: "1px solid var(--border)", gap: "12px" }}>
                  <div style={{ display: "flex", alignItems: "center", gap: "12px", flex: 1, minWidth: 0 }}>
                    <span style={{ fontFamily: "Space Mono", fontSize: "11px", color: "var(--text-secondary)", width: "32px", flexShrink: 0 }}>#{ch.orderIndex}</span>
                    <div style={{ minWidth: 0 }}>
                      <p style={{ fontSize: "14px", color: "var(--text-primary)", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{ch.title}</p>
                    </div>
                    {ch.isPreview && (
                      <span className="badge" style={{ color: "var(--accent-teal)", background: "rgba(6,214,160,0.1)", flexShrink: 0 }}>FREE</span>
                    )}
                  </div>
                  <div style={{ display: "flex", gap: "8px", flexShrink: 0 }}>
                    <button
                      className="btn-secondary"
                      style={{ padding: "6px 14px", fontSize: "10px" }}
                      onClick={() => openEdit(ch)}
                    >Edit</button>
                    <button
                      style={{ padding: "6px 14px", fontSize: "10px", background: "rgba(230,57,70,0.1)", border: "1px solid rgba(230,57,70,0.4)", color: "var(--accent-red)", cursor: "pointer", fontFamily: "Space Mono", textTransform: "uppercase", letterSpacing: "0.5px" }}
                      onClick={() => setDeleteConfirm(ch.id)}
                    >Delete</button>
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

      {/* Chapter Form Modal */}
      {modal && (
        <div style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.75)", display: "flex", alignItems: "flex-start", justifyContent: "center", zIndex: 100, padding: "24px 20px", overflowY: "auto" }}>
          <div style={{ background: "var(--bg-card)", border: "1px solid var(--border)", padding: "40px", width: "100%", maxWidth: "600px", maxHeight: "calc(100vh - 48px)", overflowY: "auto", margin: "auto", overscrollBehavior: "contain" }}>
            <h2 style={{ fontSize: "16px", marginBottom: "24px" }}>{modal === "create" ? "Create Chapter" : "Edit Chapter"}</h2>
            <form onSubmit={handleSubmit} style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
              <div style={{ display: "grid", gridTemplateColumns: "1fr auto", gap: "16px" }}>
                <div>
                  <label style={{ display: "block", fontSize: "10px", letterSpacing: "1px", color: "var(--text-secondary)", marginBottom: "6px", fontFamily: "Space Mono" }}>TITLE *</label>
                  <input className="input-field" type="text" placeholder="Chapter title" value={form.title} onChange={e => setForm(p => ({ ...p, title: e.target.value }))} required />
                </div>
                <div>
                  <label style={{ display: "block", fontSize: "10px", letterSpacing: "1px", color: "var(--text-secondary)", marginBottom: "6px", fontFamily: "Space Mono" }}>ORDER #</label>
                  <input className="input-field" type="number" min="1" placeholder="1" value={form.orderIndex} onChange={e => setForm(p => ({ ...p, orderIndex: e.target.value }))} style={{ width: "80px" }} required />
                </div>
              </div>
              <div>
                <label style={{ display: "block", fontSize: "10px", letterSpacing: "1px", color: "var(--text-secondary)", marginBottom: "6px", fontFamily: "Space Mono" }}>CONTENT *</label>
                <textarea
                  className="input-field"
                  rows={8}
                  placeholder="Chapter content or image URL..."
                  value={form.content}
                  onChange={e => setForm(p => ({ ...p, content: e.target.value }))}
                  required
                  style={{ resize: "vertical" }}
                />
              </div>
              <label style={{ display: "flex", alignItems: "center", gap: "10px", cursor: "pointer" }}>
                <input
                  type="checkbox"
                  checked={form.isPreview}
                  onChange={e => setForm(p => ({ ...p, isPreview: e.target.checked }))}
                  style={{ width: "16px", height: "16px", accentColor: "var(--accent-teal)" }}
                />
                <span style={{ fontSize: "13px", color: "var(--text-secondary)" }}>Free preview (visible to FREE users)</span>
              </label>
              {formError && (
                <p style={{ fontSize: "13px", color: "var(--accent-red)", background: "rgba(230,57,70,0.08)", padding: "10px", border: "1px solid rgba(230,57,70,0.3)" }}>{formError}</p>
              )}
              <div style={{ display: "flex", gap: "12px", justifyContent: "flex-end", marginTop: "8px" }}>
                <button type="button" className="btn-secondary" onClick={() => setModal(null)} style={{ padding: "10px 20px" }}>Cancel</button>
                <button type="submit" className="btn-primary" disabled={submitting} style={{ padding: "10px 24px" }}>
                  {submitting ? "Saving..." : modal === "create" ? "Create" : "Save Changes"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Confirm */}
      {deleteConfirm && (
        <div style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.7)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 100, padding: "20px" }}>
          <div style={{ background: "var(--bg-card)", border: "1px solid var(--accent-red)", padding: "32px", width: "100%", maxWidth: "380px", textAlign: "center" }}>
            <p style={{ fontSize: "32px", marginBottom: "12px" }}>⚠️</p>
            <h2 style={{ fontSize: "16px", marginBottom: "12px" }}>Delete Chapter?</h2>
            <p style={{ color: "var(--text-secondary)", fontSize: "14px", marginBottom: "24px" }}>This chapter will be soft-deleted and no longer visible to readers.</p>
            <div style={{ display: "flex", gap: "12px", justifyContent: "center" }}>
              <button className="btn-secondary" onClick={() => setDeleteConfirm(null)} style={{ padding: "10px 20px" }}>Cancel</button>
              <button className="btn-primary" onClick={() => handleDelete(deleteConfirm)} style={{ padding: "10px 24px" }}>Delete</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
