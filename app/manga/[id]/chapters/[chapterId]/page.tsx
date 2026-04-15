"use client";
import { useEffect, useState } from "react";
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
  manga: { id: string; title: string };
};

type ChapterListItem = {
  id: string;
  title: string;
  orderIndex: number;
  isPreview: boolean;
};

export default function ChapterPage() {
  const router = useRouter();
  const params = useParams();
  const mangaId = params.id as string;
  const chapterId = params.chapterId as string;

  const token = useProtectedRoute();
  const [chapter, setChapter] = useState<Chapter | null>(null);
  const [allChapters, setAllChapters] = useState<ChapterListItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!token) return;

    async function load() {
      try {
        const [chapterRes, listRes] = await Promise.all([
          fetch(`/api/manga/${mangaId}/chapters/${chapterId}`, { headers: authHeaders() }),
          fetch(`/api/manga/${mangaId}/chapters?limit=100`, { headers: authHeaders() }),
        ]);

        if (chapterRes.status === 401) { clearToken(); router.replace("/auth/login"); return; }
        if (chapterRes.status === 403) { setError("This chapter requires a PREMIUM subscription."); setLoading(false); return; }
        if (!chapterRes.ok) { setError("Chapter not found."); setLoading(false); return; }

        const [chapterData, listData] = await Promise.all([chapterRes.json(), listRes.json()]);

        if (chapterData.success) setChapter(chapterData.data);
        else setError(chapterData.message ?? "Failed to load chapter.");

        if (listData.success) {
          setAllChapters(listData.data.chapters ?? []);
        }
      } catch {
        setError("Network error.");
      } finally {
        setLoading(false);
      }
    }
    load();
  }, [chapterId, mangaId, router, token]);

  if (!token) return null;

  if (loading) {
    return (
      <div style={{ minHeight: "100vh", display: "flex", alignItems: "center", justifyContent: "center" }}>
        <p style={{ color: "var(--text-secondary)", fontFamily: "Space Mono", fontSize: "13px" }}>Loading chapter...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div style={{ minHeight: "100vh", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: "20px", padding: "40px" }}>
        <p style={{ fontSize: "32px" }}>🔒</p>
        <p style={{ color: "var(--accent-red)", fontSize: "16px", textAlign: "center" }}>{error}</p>
        <div style={{ display: "flex", gap: "12px", flexWrap: "wrap", justifyContent: "center" }}>
          <Link href={`/manga/${mangaId}`} className="btn-secondary" style={{ textDecoration: "none" }}>← Back to Manga</Link>
          <Link href="/subscription" className="btn-primary" style={{ textDecoration: "none" }}>Upgrade to PREMIUM</Link>
        </div>
      </div>
    );
  }

  if (!chapter) return null;

  // Compute prev / next from the accessible chapter list
  const sortedChapters = [...allChapters].sort((a, b) => a.orderIndex - b.orderIndex);
  const currentIdx = sortedChapters.findIndex(c => c.id === chapterId);
  const prevChapter = currentIdx > 0 ? sortedChapters[currentIdx - 1] : null;
  const nextChapter = currentIdx !== -1 && currentIdx < sortedChapters.length - 1 ? sortedChapters[currentIdx + 1] : null;

  return (
    <div style={{ minHeight: "100vh", background: "var(--bg-primary)" }}>
      <nav style={{ borderBottom: "1px solid var(--border)", padding: "14px 40px", display: "flex", alignItems: "center", justifyContent: "space-between", position: "sticky", top: 0, background: "var(--bg-primary)", zIndex: 10 }}>
        <Link href={`/manga/${mangaId}`} style={{ textDecoration: "none", display: "flex", alignItems: "center", gap: "8px", color: "var(--text-secondary)", fontFamily: "Space Mono", fontSize: "11px", letterSpacing: "1px" }}>
          ← {chapter.manga.title}
        </Link>
        <Link href="/manga" style={{ textDecoration: "none" }}>
          <span style={{ fontSize: "13px", letterSpacing: "3px", color: "var(--accent-red)" }}>MANGA<span style={{ color: "var(--accent-gold)" }}>VAULT</span></span>
        </Link>
      </nav>

      <main style={{ maxWidth: "720px", margin: "0 auto", padding: "48px 24px 80px" }}>
        <div style={{ marginBottom: "40px", borderBottom: "1px solid var(--border)", paddingBottom: "24px" }}>
          <div style={{ display: "flex", alignItems: "center", gap: "10px", marginBottom: "10px" }}>
            <span style={{ fontFamily: "Space Mono", fontSize: "11px", color: "var(--text-secondary)", letterSpacing: "1px" }}>CHAPTER {chapter.orderIndex}</span>
            {chapter.isPreview && (
              <span className="badge" style={{ color: "var(--accent-teal)", background: "rgba(6,214,160,0.1)" }}>FREE PREVIEW</span>
            )}
          </div>
          <h1 style={{ fontSize: "clamp(18px, 4vw, 28px)", lineHeight: 1.3 }}>{chapter.title}</h1>
        </div>

        <div style={{ fontSize: "16px", lineHeight: 1.9, color: "var(--text-primary)", whiteSpace: "pre-wrap", wordBreak: "break-word" }}>
          {chapter.content}
        </div>

        {/* Prev / Next navigation */}
        <div style={{ marginTop: "60px", paddingTop: "24px", borderTop: "1px solid var(--border)" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "12px" }}>
            <div style={{ flex: 1 }}>
              {prevChapter ? (
                <Link href={`/manga/${mangaId}/chapters/${prevChapter.id}`} className="btn-secondary" style={{ textDecoration: "none", display: "inline-block", maxWidth: "100%" }}>
                  ← Ch.{prevChapter.orderIndex}
                </Link>
              ) : (
                <Link href={`/manga/${mangaId}`} className="btn-secondary" style={{ textDecoration: "none", display: "inline-block" }}>
                  ← All Chapters
                </Link>
              )}
            </div>

            <span style={{ fontFamily: "Space Mono", fontSize: "11px", color: "var(--text-secondary)", textAlign: "center", flexShrink: 0 }}>
              {currentIdx + 1} / {sortedChapters.length}
            </span>

            <div style={{ flex: 1, textAlign: "right" }}>
              {nextChapter ? (
                <Link href={`/manga/${mangaId}/chapters/${nextChapter.id}`} className="btn-primary" style={{ textDecoration: "none", display: "inline-block" }}>
                  Ch.{nextChapter.orderIndex} →
                </Link>
              ) : (
                <Link href={`/manga/${mangaId}`} className="btn-secondary" style={{ textDecoration: "none", display: "inline-block" }}>
                  Finished →
                </Link>
              )}
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
