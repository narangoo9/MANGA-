"use client";
import { useEffect, useState, useCallback } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { clearToken, authHeaders } from "@/lib/clientAuth";
import ImageUpload from "@/app/components/ImageUpload";
import { useProtectedRoute } from "@/lib/useProtectedRoute";

type Manga = {
  id: string;
  title: string;
  description: string | null;
  coverImage: string | null;
  author: string | null;
  genre: string | null;
  chapterCount: number;
  createdAt: string;
};

type FormState = {
  title: string;
  description: string;
  coverImage: string;
  author: string;
  genre: string;
};

const EMPTY_FORM: FormState = { title: "", description: "", coverImage: "", author: "", genre: "" };

export default function AdminMangaPage() {
  const router = useRouter();
  const token = useProtectedRoute();
  const [mangas, setMangas] = useState<Manga[]>([]);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [accessError, setAccessError] = useState<string | null>(null);

  // Modal state
  const [modal, setModal] = useState<"create" | "edit" | null>(null);
  const [editTarget, setEditTarget] = useState<Manga | null>(null);
  const [form, setForm] = useState<FormState>(EMPTY_FORM);
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [deleteConfirm, setDeleteConfirm] = useState<string | null>(null);

  const fetchMangas = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch(`/api/manga?page=${page}&limit=15`, { headers: authHeaders() });
      if (res.status === 401) { clearToken(); router.replace("/auth/login"); return; }
      if (res.status === 403) { setAccessError("Admin access required."); setLoading(false); return; }
      const data = await res.json();
      if (data.success) {
        setMangas(data.data);
        setTotalPages(data.pagination.totalPages);
      }
    } finally {
      setLoading(false);
    }
  }, [page, router]);

  useEffect(() => {
    if (!token) return;
    fetchMangas();
  }, [fetchMangas, token]);

  function openCreate() {
    setForm(EMPTY_FORM);
    setFormError(null);
    setModal("create");
  }

  function openEdit(manga: Manga) {
    setEditTarget(manga);
    setForm({
      title: manga.title,
      description: manga.description ?? "",
      coverImage: manga.coverImage ?? "",
      author: manga.author ?? "",
      genre: manga.genre ?? "",
    });
    setFormError(null);
    setModal("edit");
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!form.title.trim()) { setFormError("Title is required."); return; }
    setSubmitting(true);
    setFormError(null);
    try {
      const body: Record<string, string> = { title: form.title };
      if (form.description) body.description = form.description;
      if (form.coverImage) body.coverImage = form.coverImage;
      if (form.author) body.author = form.author;
      if (form.genre) body.genre = form.genre;

      const url = modal === "edit" && editTarget ? `/api/manga/${editTarget.id}` : "/api/manga";
      const method = modal === "edit" ? "PUT" : "POST";
      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json", ...authHeaders() },
        body: JSON.stringify(body),
      });
      const data = await res.json();
      if (data.success) {
        setModal(null);
        fetchMangas();
      } else {
        setFormError(data.message ?? "Failed.");
      }
    } catch {
      setFormError("Network error.");
    } finally {
      setSubmitting(false);
    }
  }

  async function handleDelete(id: string) {
    try {
      const res = await fetch(`/api/manga/${id}`, { method: "DELETE", headers: authHeaders() });
      const data = await res.json();
      if (data.success) { setDeleteConfirm(null); fetchMangas(); }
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
          <Link href="/admin/users" className="nav-link">Users</Link>
          <Link href="/manga" className="nav-link">Library</Link>
          <button onClick={logout} className="btn-secondary" style={{ padding: "6px 16px", fontSize: "11px" }}>Logout</button>
        </div>
      </nav>

      <main style={{ maxWidth: "1100px", margin: "0 auto", padding: "40px 24px" }}>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: "32px" }}>
          <div>
            <h1 style={{ fontSize: "20px", marginBottom: "6px" }}>Manga Management</h1>
            <p style={{ color: "var(--text-secondary)", fontSize: "13px" }}>Create, edit, and manage manga series</p>
          </div>
          <button className="btn-primary" onClick={openCreate}>+ New Manga</button>
        </div>

        {loading ? (
          <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
            {Array.from({ length: 6 }).map((_, i) => <div key={i} className="skeleton" style={{ height: "64px" }} />)}
          </div>
        ) : mangas.length === 0 ? (
          <div style={{ textAlign: "center", padding: "80px 0", color: "var(--text-secondary)" }}>
            <p style={{ fontSize: "32px", marginBottom: "12px" }}>📚</p>
            <p>No manga yet. Create your first one!</p>
          </div>
        ) : (
          <>
            <div style={{ display: "flex", flexDirection: "column", gap: "2px", marginBottom: "24px" }}>
              {mangas.map(manga => (
                <div key={manga.id} style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "14px 16px", background: "var(--bg-card)", border: "1px solid var(--border)", gap: "12px" }}>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <p style={{ fontSize: "14px", color: "var(--text-primary)", marginBottom: "2px", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{manga.title}</p>
                    <p style={{ fontSize: "11px", color: "var(--text-secondary)", fontFamily: "Space Mono" }}>
                      {manga.author && <span>{manga.author} · </span>}
                      {manga.genre && <span>{manga.genre} · </span>}
                      <span>{manga.chapterCount} chapter{manga.chapterCount !== 1 ? "s" : ""}</span>
                    </p>
                  </div>
                  <div style={{ display: "flex", gap: "8px", flexShrink: 0 }}>
                    <Link
                      href={`/admin/manga/${manga.id}`}
                      className="btn-secondary"
                      style={{ textDecoration: "none", padding: "6px 14px", fontSize: "10px" }}
                    >Chapters</Link>
                    <button
                      className="btn-secondary"
                      style={{ padding: "6px 14px", fontSize: "10px" }}
                      onClick={() => openEdit(manga)}
                    >Edit</button>
                    <button
                      style={{ padding: "6px 14px", fontSize: "10px", background: "rgba(230,57,70,0.1)", border: "1px solid rgba(230,57,70,0.4)", color: "var(--accent-red)", cursor: "pointer", fontFamily: "Space Mono", textTransform: "uppercase", letterSpacing: "0.5px" }}
                      onClick={() => setDeleteConfirm(manga.id)}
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

      {/* Create / Edit Modal */}
      {modal && (
        <div style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.7)", display: "flex", alignItems: "flex-start", justifyContent: "center", zIndex: 100, padding: "24px 20px", overflowY: "auto" }}>
          <div style={{ background: "var(--bg-card)", border: "1px solid var(--border)", padding: "40px", width: "100%", maxWidth: "520px", maxHeight: "calc(100vh - 48px)", overflowY: "auto", margin: "auto", overscrollBehavior: "contain" }}>
            <h2 style={{ fontSize: "16px", marginBottom: "24px" }}>{modal === "create" ? "Create New Manga" : "Edit Manga"}</h2>
            <form onSubmit={handleSubmit} style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
              {[
                { key: "title", label: "TITLE *", placeholder: "Manga title", required: true },
                { key: "author", label: "AUTHOR", placeholder: "Author name" },
                { key: "genre", label: "GENRE", placeholder: "Action, Romance, Sci-Fi..." },
              ].map(f => (
                <div key={f.key}>
                  <label style={{ display: "block", fontSize: "10px", letterSpacing: "1px", color: "var(--text-secondary)", marginBottom: "6px", fontFamily: "Space Mono" }}>{f.label}</label>
                  <input
                    className="input-field"
                    type="text"
                    placeholder={f.placeholder}
                    value={form[f.key as keyof FormState]}
                    onChange={e => setForm(p => ({ ...p, [f.key]: e.target.value }))}
                    required={!!f.required}
                  />
                </div>
              ))}
              <div>
                <label style={{ display: "block", fontSize: "10px", letterSpacing: "1px", color: "var(--text-secondary)", marginBottom: "8px", fontFamily: "Space Mono" }}>COVER IMAGE</label>
                <ImageUpload
                  value={form.coverImage}
                  onChange={url => setForm(p => ({ ...p, coverImage: url }))}
                />
              </div>
              <div>
                <label style={{ display: "block", fontSize: "10px", letterSpacing: "1px", color: "var(--text-secondary)", marginBottom: "6px", fontFamily: "Space Mono" }}>DESCRIPTION</label>
                <textarea
                  className="input-field"
                  rows={3}
                  placeholder="Brief description..."
                  value={form.description}
                  onChange={e => setForm(p => ({ ...p, description: e.target.value }))}
                  style={{ resize: "vertical" }}
                />
              </div>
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

      {/* Delete Confirm Modal */}
      {deleteConfirm && (
        <div style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.7)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 100, padding: "20px" }}>
          <div style={{ background: "var(--bg-card)", border: "1px solid var(--accent-red)", padding: "32px", width: "100%", maxWidth: "400px", textAlign: "center" }}>
            <p style={{ fontSize: "32px", marginBottom: "12px" }}>⚠️</p>
            <h2 style={{ fontSize: "16px", marginBottom: "12px" }}>Delete Manga?</h2>
            <p style={{ color: "var(--text-secondary)", fontSize: "14px", marginBottom: "24px" }}>This will soft-delete the manga and all its chapters. This action can be undone by database admin.</p>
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
