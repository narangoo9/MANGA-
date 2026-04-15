"use client";
import { useEffect, useState } from "react";
import { useRouter, useParams } from "next/navigation";
import Link from "next/link";
import { clearToken, authHeaders } from "@/lib/clientAuth";
import Navbar from "@/app/components/Navbar";
import { useProtectedRoute } from "@/lib/useProtectedRoute";

type Chapter = {
  id: string;
  title: string;
  orderIndex: number;
  isPreview: boolean;
};

type MangaDetail = {
  id: string;
  title: string;
  description: string | null;
  coverImage: string | null;
  author: string | null;
  genre: string | null;
  chapterCount: number;
};

type User = {
  role: string;
  subscription?: { plan: string };
};

export default function MangaDetailPage() {
  const router = useRouter();
  const params = useParams();
  const id = params.id as string;

  const token = useProtectedRoute();
  const [manga, setManga] = useState<MangaDetail | null>(null);
  const [user, setUser] = useState<User | null>(null);
  const [chapters, setChapters] = useState<Chapter[]>([]);
  const [accessLevel, setAccessLevel] = useState<"FULL" | "PREVIEW_ONLY">("PREVIEW_ONLY");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [hoveredChapterId, setHoveredChapterId] = useState<string | null>(null);

  useEffect(() => {
    if (!token) return;
    async function load() {
      try {
        const [mangaRes, chaptersRes, userRes] = await Promise.all([
          fetch(`/api/manga/${id}`, { headers: authHeaders() }),
          fetch(`/api/manga/${id}/chapters?limit=100`, { headers: authHeaders() }),
          fetch("/api/user/me", { headers: authHeaders() }),
        ]);
        if (mangaRes.status === 401) { clearToken(); router.replace("/auth/login"); return; }
        if (!mangaRes.ok) { setError("Manga not found."); setLoading(false); return; }
        const [mangaData, chaptersData, userData] = await Promise.all([
          mangaRes.json(), chaptersRes.json(), userRes.json(),
        ]);
        if (mangaData.success) setManga(mangaData.data);
        if (chaptersData.success) {
          setChapters(chaptersData.data.chapters ?? []);
          setAccessLevel(chaptersData.data.accessLevel ?? "PREVIEW_ONLY");
        }
        if (userData.success) setUser(userData.data);
      } catch {
        setError("Failed to load manga.");
      } finally {
        setLoading(false);
      }
    }
    load();
  }, [id, router, token]);

  function logout() {
    fetch("/api/auth/logout", { method: "POST" }).finally(() => { clearToken(); router.push("/"); });
  }

  if (!token) return null;

  /* ── Loading ── */
  if (loading) {
    return (
      <div style={{ minHeight: "100vh" }}>
        <Navbar user={null} onLogout={logout} />
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            justifyContent: "center",
            minHeight: "60vh",
            gap: "16px",
          }}
        >
          <div
            style={{
              width: "40px",
              height: "40px",
              border: "2px solid var(--border)",
              borderTop: "2px solid var(--accent-red)",
              borderRadius: "50%",
              animation: "spin-slow 0.8s linear infinite",
            }}
          />
          <p
            style={{
              color: "var(--text-secondary)",
              fontFamily: "'Space Mono', monospace",
              fontSize: "11px",
              letterSpacing: "3px",
            }}
          >
            LOADING...
          </p>
        </div>
      </div>
    );
  }

  /* ── Error ── */
  if (error || !manga) {
    return (
      <div style={{ minHeight: "100vh" }}>
        <Navbar user={null} onLogout={logout} />
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            justifyContent: "center",
            minHeight: "60vh",
            gap: "16px",
          }}
        >
          <div
            style={{
              fontFamily: "'Cinzel Decorative', cursive",
              fontSize: "80px",
              color: "rgba(230,57,70,0.15)",
              lineHeight: 1,
            }}
          >
            404
          </div>
          <p style={{ color: "var(--accent-red)", fontSize: "15px", fontFamily: "'Space Mono', monospace" }}>
            {error ?? "Not found"}
          </p>
          <Link
            href="/manga"
            style={{
              color: "var(--text-secondary)",
              textDecoration: "none",
              fontFamily: "'Space Mono', monospace",
              fontSize: "11px",
              letterSpacing: "2px",
              borderBottom: "1px solid var(--border)",
              paddingBottom: "2px",
            }}
          >
            ← BACK TO LIBRARY
          </Link>
        </div>
      </div>
    );
  }

  const plan = user?.subscription?.plan ?? "FREE";

  return (
    <div style={{ minHeight: "100vh", background: "transparent" }}>
      <Navbar user={user as Parameters<typeof Navbar>[0]["user"]} onLogout={logout} />

      {/* ════════════════════════════════
          HERO — blurred cover backdrop
      ════════════════════════════════ */}
      <div style={{ position: "relative", overflow: "hidden", minHeight: "340px" }}>

        {/* Blurred bg image */}
        {manga.coverImage && (
          <div
            style={{
              position: "absolute",
              inset: 0,
              backgroundImage: `url(${manga.coverImage})`,
              backgroundSize: "cover",
              backgroundPosition: "center 20%",
              filter: "blur(22px) brightness(0.25) saturate(0.6)",
              transform: "scale(1.12)",
            }}
          />
        )}

        {/* Gradient overlay */}
        <div
          style={{
            position: "absolute",
            inset: 0,
            background: manga.coverImage
              ? "linear-gradient(180deg, rgba(10,10,15,0.2) 0%, rgba(10,10,15,0.65) 60%, var(--bg-primary) 100%)"
              : "linear-gradient(180deg, rgba(230,57,70,0.04) 0%, var(--bg-primary) 100%)",
          }}
        />

        {/* Red tint overlay */}
        <div
          style={{
            position: "absolute",
            inset: 0,
            background: "radial-gradient(ellipse at 30% 60%, rgba(230,57,70,0.08) 0%, transparent 70%)",
          }}
        />

        {/* Hero content */}
        <div
          style={{
            position: "relative",
            zIndex: 1,
            maxWidth: "1000px",
            margin: "0 auto",
            padding: "48px 28px 52px",
            display: "flex",
            gap: "36px",
            alignItems: "flex-end",
          }}
        >
          {/* Cover card */}
          <div
            style={{
              width: "160px",
              height: "230px",
              flexShrink: 0,
              border: "2px solid rgba(230,57,70,0.4)",
              overflow: "hidden",
              boxShadow: "0 12px 50px rgba(230,57,70,0.25), 0 4px 20px rgba(0,0,0,0.6)",
              background: "var(--bg-elevated)",
              position: "relative",
            }}
          >
            {manga.coverImage ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={manga.coverImage}
                alt={manga.title}
                style={{ width: "100%", height: "100%", objectFit: "cover" }}
              />
            ) : (
              <div
                style={{
                  width: "100%",
                  height: "100%",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  fontFamily: "'Cinzel Decorative', cursive",
                  fontSize: "56px",
                  color: "rgba(255,255,255,0.1)",
                }}
              >
                {manga.title[0]}
              </div>
            )}

            {/* Cover corner accent */}
            <div
              style={{
                position: "absolute",
                top: 0,
                right: 0,
                width: "28px",
                height: "28px",
                borderBottom: "2px solid var(--accent-red)",
                borderLeft: "2px solid var(--accent-red)",
              }}
            />
          </div>

          {/* Meta */}
          <div style={{ flex: 1, minWidth: 0 }}>
            {/* Breadcrumb */}
            <Link
              href="/manga"
              style={{
                textDecoration: "none",
                fontFamily: "'Space Mono', monospace",
                fontSize: "10px",
                letterSpacing: "2px",
                color: "rgba(255,255,255,0.4)",
                display: "inline-flex",
                alignItems: "center",
                gap: "6px",
                marginBottom: "16px",
                transition: "color 0.2s",
              }}
            >
              ← LIBRARY
            </Link>

            {/* Genre tag */}
            {manga.genre && (
              <div style={{ marginBottom: "12px" }}>
                <span
                  className="tag"
                  style={{ fontSize: "10px", letterSpacing: "2px", paddingLeft: "14px" }}
                >
                  {manga.genre}
                </span>
              </div>
            )}

            {/* Title */}
            <h1
              style={{
                fontFamily: "'Cinzel Decorative', cursive",
                fontSize: "clamp(22px, 4.5vw, 44px)",
                lineHeight: 1.1,
                marginBottom: "10px",
                letterSpacing: "-0.5px",
                textShadow: "0 2px 20px rgba(0,0,0,0.8)",
              }}
            >
              {manga.title}
            </h1>

            {/* Author */}
            {manga.author && (
              <p
                style={{
                  color: "var(--text-secondary)",
                  fontSize: "13px",
                  marginBottom: "16px",
                  fontFamily: "'Space Mono', monospace",
                  letterSpacing: "0.5px",
                }}
              >
                by{" "}
                <span style={{ color: "var(--accent-gold)" }}>{manga.author}</span>
              </p>
            )}

            {/* Stat pills */}
            <div style={{ display: "flex", gap: "12px", flexWrap: "wrap" }}>
              <div
                style={{
                  background: "rgba(255,209,102,0.08)",
                  border: "1px solid rgba(255,209,102,0.2)",
                  padding: "8px 16px",
                  display: "flex",
                  flexDirection: "column",
                  gap: "2px",
                }}
              >
                <span
                  style={{
                    fontFamily: "'Space Mono', monospace",
                    fontSize: "9px",
                    letterSpacing: "2px",
                    color: "var(--text-secondary)",
                    textTransform: "uppercase",
                  }}
                >
                  Chapters
                </span>
                <span
                  style={{
                    fontFamily: "'Cinzel Decorative', cursive",
                    fontSize: "22px",
                    color: "var(--accent-gold)",
                    lineHeight: 1,
                  }}
                >
                  {manga.chapterCount}
                </span>
              </div>

              <div
                style={{
                  background:
                    accessLevel === "FULL"
                      ? "rgba(6,214,160,0.08)"
                      : "rgba(255,209,102,0.08)",
                  border: `1px solid ${accessLevel === "FULL" ? "rgba(6,214,160,0.2)" : "rgba(255,209,102,0.2)"}`,
                  padding: "8px 16px",
                  display: "flex",
                  flexDirection: "column",
                  gap: "2px",
                }}
              >
                <span
                  style={{
                    fontFamily: "'Space Mono', monospace",
                    fontSize: "9px",
                    letterSpacing: "2px",
                    color: "var(--text-secondary)",
                    textTransform: "uppercase",
                  }}
                >
                  Access
                </span>
                <span
                  style={{
                    fontFamily: "'Space Mono', monospace",
                    fontSize: "13px",
                    color: accessLevel === "FULL" ? "var(--accent-teal)" : "var(--accent-gold)",
                    lineHeight: 1.4,
                    fontWeight: 700,
                  }}
                >
                  {accessLevel === "FULL" ? "FULL" : "PREVIEW"}
                </span>
              </div>

              <div
                style={{
                  background: "rgba(230,57,70,0.06)",
                  border: "1px solid rgba(230,57,70,0.15)",
                  padding: "8px 16px",
                  display: "flex",
                  flexDirection: "column",
                  gap: "2px",
                }}
              >
                <span
                  style={{
                    fontFamily: "'Space Mono', monospace",
                    fontSize: "9px",
                    letterSpacing: "2px",
                    color: "var(--text-secondary)",
                    textTransform: "uppercase",
                  }}
                >
                  Plan
                </span>
                <span
                  style={{
                    fontFamily: "'Space Mono', monospace",
                    fontSize: "13px",
                    color: plan === "PREMIUM" ? "var(--accent-gold)" : "var(--text-secondary)",
                    lineHeight: 1.4,
                    fontWeight: 700,
                  }}
                >
                  {plan}
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* ════════════════════════════════
          BODY
      ════════════════════════════════ */}
      <div style={{ maxWidth: "1000px", margin: "0 auto", padding: "0 28px 80px" }}>

        {/* Description */}
        {manga.description && (
          <p
            style={{
              color: "var(--text-secondary)",
              fontSize: "14px",
              lineHeight: 1.8,
              maxWidth: "680px",
              marginBottom: "36px",
              borderLeft: "2px solid rgba(230,57,70,0.3)",
              paddingLeft: "16px",
            }}
          >
            {manga.description}
          </p>
        )}

        {/* Upgrade banner */}
        {accessLevel === "PREVIEW_ONLY" && (
          <div
            style={{
              background: "rgba(255,209,102,0.04)",
              border: "1px solid rgba(255,209,102,0.2)",
              borderLeft: "3px solid var(--accent-gold)",
              padding: "16px 20px",
              marginBottom: "36px",
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              flexWrap: "wrap",
              gap: "12px",
            }}
          >
            <p
              style={{
                fontSize: "13px",
                color: "var(--accent-gold)",
                fontFamily: "'Space Mono', monospace",
              }}
            >
              ⭐ Upgrade to unlock all {manga.chapterCount} chapters
            </p>
            <Link
              href="/subscription"
              className="btn-primary"
              style={{ textDecoration: "none", padding: "8px 20px", fontSize: "11px" }}
            >
              Upgrade to PREMIUM
            </Link>
          </div>
        )}

        {/* ── Chapter List ── */}
        <div>
          {/* Header */}
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: "16px",
              marginBottom: "20px",
            }}
          >
            <div
              style={{
                width: "3px",
                height: "20px",
                background: "var(--accent-red)",
                boxShadow: "0 0 8px var(--accent-red)",
              }}
            />
            <h2
              style={{
                fontFamily: "'Space Mono', monospace",
                fontSize: "11px",
                letterSpacing: "4px",
                color: "var(--text-secondary)",
                textTransform: "uppercase",
              }}
            >
              Chapters
              <span
                style={{
                  marginLeft: "12px",
                  color: "var(--accent-red)",
                  fontSize: "10px",
                }}
              >
                [{chapters.length}]
              </span>
            </h2>
          </div>

          {chapters.length === 0 ? (
            <p
              style={{
                color: "var(--text-secondary)",
                fontSize: "13px",
                fontFamily: "'Space Mono', monospace",
                padding: "40px 0",
                textAlign: "center",
              }}
            >
              No chapters yet.
            </p>
          ) : (
            <div style={{ display: "flex", flexDirection: "column", gap: "3px" }}>
              {chapters.map((ch) => {
                const locked = accessLevel === "PREVIEW_ONLY" && !ch.isPreview;
                const isHov = hoveredChapterId === ch.id;

                if (locked) {
                  return (
                    <div
                      key={ch.id}
                      style={{
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "space-between",
                        padding: "14px 18px",
                        background: "rgba(17,17,24,0.5)",
                        border: "1px solid rgba(42,42,62,0.5)",
                        opacity: 0.45,
                        position: "relative",
                        overflow: "hidden",
                      }}
                    >
                      {/* Left locked bar */}
                      <div
                        style={{
                          position: "absolute",
                          left: 0,
                          top: 0,
                          bottom: 0,
                          width: "2px",
                          background: "var(--accent-gold)",
                          opacity: 0.4,
                        }}
                      />
                      <div style={{ display: "flex", alignItems: "center", gap: "16px", paddingLeft: "8px" }}>
                        <span
                          style={{
                            fontFamily: "'Space Mono', monospace",
                            fontSize: "10px",
                            color: "var(--text-secondary)",
                            width: "30px",
                            letterSpacing: "1px",
                          }}
                        >
                          {String(ch.orderIndex).padStart(2, "0")}
                        </span>
                        <span style={{ fontSize: "13px", color: "var(--text-secondary)" }}>
                          {ch.title}
                        </span>
                      </div>
                      <span
                        style={{
                          fontFamily: "'Space Mono', monospace",
                          fontSize: "9px",
                          color: "var(--accent-gold)",
                          letterSpacing: "2px",
                          display: "flex",
                          alignItems: "center",
                          gap: "5px",
                        }}
                      >
                        ◈ PREMIUM
                      </span>
                    </div>
                  );
                }

                return (
                  <Link
                    key={ch.id}
                    href={`/manga/${manga.id}/chapters/${ch.id}`}
                    style={{ textDecoration: "none" }}
                    onMouseEnter={() => setHoveredChapterId(ch.id)}
                    onMouseLeave={() => setHoveredChapterId(null)}
                  >
                    <div
                      style={{
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "space-between",
                        padding: "14px 18px",
                        background: isHov
                          ? "rgba(230,57,70,0.06)"
                          : "var(--bg-card)",
                        border: `1px solid ${isHov ? "rgba(230,57,70,0.35)" : "var(--border)"}`,
                        transition: "background 0.18s, border-color 0.18s",
                        position: "relative",
                        overflow: "hidden",
                      }}
                    >
                      {/* Left accent bar */}
                      <div
                        style={{
                          position: "absolute",
                          left: 0,
                          top: 0,
                          bottom: 0,
                          width: "2px",
                          background: ch.isPreview ? "var(--accent-teal)" : "var(--accent-red)",
                          opacity: isHov ? 1 : 0,
                          transition: "opacity 0.18s",
                          boxShadow: isHov ? `0 0 8px ${ch.isPreview ? "var(--accent-teal)" : "var(--accent-red)"}` : "none",
                        }}
                      />

                      <div
                        style={{
                          display: "flex",
                          alignItems: "center",
                          gap: "16px",
                          paddingLeft: "8px",
                        }}
                      >
                        {/* Chapter number */}
                        <span
                          style={{
                            fontFamily: "'Space Mono', monospace",
                            fontSize: "10px",
                            color: isHov ? "var(--accent-red)" : "var(--text-secondary)",
                            width: "30px",
                            letterSpacing: "1px",
                            transition: "color 0.18s",
                          }}
                        >
                          {String(ch.orderIndex).padStart(2, "0")}
                        </span>

                        {/* Title */}
                        <span
                          style={{
                            fontSize: "13px",
                            color: isHov ? "var(--text-primary)" : "var(--text-primary)",
                            fontFamily: "'Noto Serif JP', serif",
                          }}
                        >
                          {ch.title}
                        </span>
                      </div>

                      <div
                        style={{
                          display: "flex",
                          alignItems: "center",
                          gap: "10px",
                        }}
                      >
                        {ch.isPreview && (
                          <span
                            style={{
                              fontFamily: "'Space Mono', monospace",
                              fontSize: "8px",
                              letterSpacing: "1.5px",
                              color: "var(--accent-teal)",
                              background: "rgba(6,214,160,0.08)",
                              border: "1px solid rgba(6,214,160,0.2)",
                              padding: "2px 7px",
                              textTransform: "uppercase",
                            }}
                          >
                            FREE
                          </span>
                        )}

                        <span
                          style={{
                            color: "var(--accent-red)",
                            fontSize: "16px",
                            opacity: isHov ? 1 : 0.3,
                            transition: "opacity 0.18s, transform 0.18s",
                            transform: isHov ? "translateX(3px)" : "translateX(0)",
                            display: "inline-block",
                          }}
                        >
                          →
                        </span>
                      </div>
                    </div>
                  </Link>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
