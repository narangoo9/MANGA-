"use client";

import { useCallback, useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import Navbar from "@/app/components/Navbar";
import { authHeaders, clearToken } from "@/lib/clientAuth";
import { useProtectedRoute } from "@/lib/useProtectedRoute";

type Manga = {
  id: string;
  title: string;
  description: string | null;
  coverImage: string | null;
  author: string | null;
  genre: string | null;
  chapterCount: number;
};

type Pagination = {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
  hasNextPage: boolean;
  hasPrevPage: boolean;
};

type User = {
  id: string;
  email: string;
  name: string | null;
  role: string;
  subscription?: { plan: string };
};

const GENRES = [
  "",
  "Action",
  "Adventure",
  "Comedy",
  "Drama",
  "Fantasy",
  "Horror",
  "Mystery",
  "Romance",
  "Sci-Fi",
  "Slice of Life",
  "Sports",
  "Supernatural",
  "Thriller",
];

const COVER_PALETTES = [
  ["#e63946", "#2a0a10"],
  ["#ffd166", "#1a1200"],
  ["#06d6a0", "#001a12"],
  ["#a855f7", "#12001a"],
  ["#38bdf8", "#001220"],
  ["#fb923c", "#1a0a00"],
];

function getCoverGradient(title: string) {
  const idx =
    (title.charCodeAt(0) + title.charCodeAt(title.length - 1)) %
    COVER_PALETTES.length;
  const [hi, lo] = COVER_PALETTES[idx];
  return `linear-gradient(150deg, ${hi}30 0%, ${lo} 60%, #0a0a0f 100%)`;
}

export default function MangaListPage() {
  const router = useRouter();
  const token = useProtectedRoute();
  const [user, setUser] = useState<User | null>(null);
  const [mangas, setMangas] = useState<Manga[]>([]);
  const [pagination, setPagination] = useState<Pagination | null>(null);
  const [search, setSearch] = useState("");
  const [genre, setGenre] = useState("");
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!token) return;
    fetch("/api/user/me", { headers: authHeaders() })
      .then((response) => response.json())
      .then((data) => {
        if (data.success) {
          setUser(data.data);
        }
      })
      .catch(() => {});
  }, [token]);

  const fetchMangas = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({
        page: String(page),
        limit: "12",
      });

      if (search) params.set("search", search);
      if (genre) params.set("genre", genre);

      const res = await fetch(`/api/manga?${params}`, {
        headers: authHeaders(),
      });

      if (res.status === 401) {
        clearToken();
        router.replace("/auth/login");
        return;
      }

      const data = await res.json();
      if (data.success) {
        setMangas(data.data);
        setPagination(data.pagination);
      }
    } finally {
      setLoading(false);
    }
  }, [genre, page, router, search]);

  useEffect(() => {
    if (!token) return;
    void fetchMangas();
  }, [fetchMangas, token]);

  function handleSearchSubmit(event: React.FormEvent) {
    event.preventDefault();
    setPage(1);
  }

  function logout() {
    fetch("/api/auth/logout", { method: "POST" }).finally(() => {
      clearToken();
      router.push("/");
    });
  }

  if (!token) return null;

  const plan = user?.subscription?.plan ?? "FREE";

  return (
    <div style={{ minHeight: "100vh", background: "transparent" }}>
      <Navbar user={user} onLogout={logout} />

      <main style={{ maxWidth: "1280px", margin: "0 auto", padding: "0 28px 80px" }}>
        <div
          style={{
            padding: "56px 0 40px",
            borderBottom: "1px solid var(--border)",
            marginBottom: "40px",
            position: "relative",
          }}
        >
          <div
            aria-hidden
            style={{
              position: "absolute",
              right: 0,
              top: "20px",
              fontFamily: "'Cinzel Decorative', cursive",
              fontSize: "clamp(80px, 14vw, 160px)",
              color: "rgba(230,57,70,0.04)",
              letterSpacing: "-4px",
              lineHeight: 1,
              userSelect: "none",
              pointerEvents: "none",
            }}
          >
            LIBRARY
          </div>

          <div
            style={{
              display: "flex",
              alignItems: "flex-end",
              justifyContent: "space-between",
              flexWrap: "wrap",
              gap: "24px",
            }}
          >
            <div>
              <div
                style={{
                  fontFamily: "'Space Mono', monospace",
                  fontSize: "10px",
                  letterSpacing: "4px",
                  color: "var(--accent-red)",
                  marginBottom: "10px",
                  textTransform: "uppercase",
                }}
              >
                MangaVault / Library
              </div>
              <h1
                style={{
                  fontFamily: "'Cinzel Decorative', cursive",
                  fontSize: "clamp(28px, 5vw, 52px)",
                  lineHeight: 1,
                  letterSpacing: "-1px",
                }}
              >
                THE{" "}
                <span
                  className="glitch-text neon-red"
                  style={{ color: "var(--accent-red)", display: "inline-block" }}
                >
                  LIBRARY
                </span>
              </h1>
              <p
                style={{
                  color: "var(--text-secondary)",
                  fontSize: "13px",
                  marginTop: "10px",
                  fontFamily: "'Space Mono', monospace",
                  letterSpacing: "1px",
                }}
              >
                {pagination ? `${pagination.total} titles available` : "Loading collection..."}
                {plan === "FREE" && (
                  <span style={{ color: "var(--accent-gold)", marginLeft: "14px" }}>
                    FREE plan - previews only
                  </span>
                )}
              </p>
            </div>

            <form
              onSubmit={handleSearchSubmit}
              style={{ display: "flex", gap: "8px", flexWrap: "wrap", alignItems: "center" }}
            >
              <label htmlFor="genre-select" style={{ position: "absolute", width: 1, height: 1, overflow: "hidden", clip: "rect(0,0,0,0)", whiteSpace: "nowrap" }}>
                Genre
              </label>
              <select
                id="genre-select"
                value={genre}
                onChange={(event) => {
                  setGenre(event.target.value);
                  setPage(1);
                }}
                style={{
                  background: "var(--bg-elevated)",
                  border: "1px solid var(--border)",
                  color: genre ? "var(--text-primary)" : "var(--text-secondary)",
                  padding: "10px 14px",
                  fontFamily: "'Space Mono', monospace",
                  fontSize: "11px",
                  letterSpacing: "0.5px",
                  outline: "none",
                  height: "42px",
                  cursor: "pointer",
                }}
              >
                <option value="">All Genres</option>
                {GENRES.filter(Boolean).map((item) => (
                  <option key={item} value={item}>
                    {item}
                  </option>
                ))}
              </select>

              <label htmlFor="search-input" style={{ position: "absolute", width: 1, height: 1, overflow: "hidden", clip: "rect(0,0,0,0)", whiteSpace: "nowrap" }}>
                Search manga titles
              </label>
              <input
                id="search-input"
                className="input-field"
                type="search"
                placeholder="Search titles..."
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                style={{ width: "200px", height: "42px", padding: "0 14px" }}
              />

              <button className="btn-primary" type="submit" style={{ padding: "0 18px", height: "42px" }}>
                Search
              </button>

              {(search || genre) && (
                <button
                  type="button"
                  className="btn-secondary"
                  onClick={() => {
                    setSearch("");
                    setGenre("");
                    setPage(1);
                  }}
                  style={{ padding: "0 14px", height: "42px", fontSize: "11px" }}
                >
                  Clear
                </button>
              )}
            </form>
          </div>
        </div>

        {plan === "FREE" && (
          <div
            style={{
              background: "rgba(255,209,102,0.04)",
              border: "1px solid rgba(255,209,102,0.18)",
              borderLeft: "3px solid var(--accent-gold)",
              padding: "14px 20px",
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
              FREE plan - only preview chapters unlocked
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

        {loading ? (
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fill, minmax(220px, 1fr))",
              gap: "24px",
            }}
          >
            {Array.from({ length: 12 }).map((_, index) => (
              <div key={index} className="skeleton" style={{ height: "320px", borderRadius: "0" }} />
            ))}
          </div>
        ) : mangas.length === 0 ? (
          <div
            style={{
              textAlign: "center",
              padding: "100px 0",
              position: "relative",
            }}
          >
            <div
              style={{
                fontFamily: "'Cinzel Decorative', cursive",
                fontSize: "clamp(40px, 10vw, 100px)",
                color: "rgba(230,57,70,0.06)",
                lineHeight: 1,
                marginBottom: "24px",
                letterSpacing: "-2px",
              }}
            >
              404
            </div>
            <p
              style={{
                fontFamily: "'Cinzel Decorative', cursive",
                fontSize: "18px",
                color: "var(--text-primary)",
                marginBottom: "8px",
              }}
            >
              No Manga Found
            </p>
            <p style={{ color: "var(--text-secondary)", fontSize: "13px", marginBottom: "24px" }}>
              {search ? `No results for "${search}"` : ""}
              {genre ? ` in ${genre}` : ""}
            </p>
            {(search || genre) && (
              <button
                className="btn-secondary"
                onClick={() => {
                  setSearch("");
                  setGenre("");
                  setPage(1);
                }}
              >
                Clear Filters
              </button>
            )}
          </div>
        ) : (
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fill, minmax(220px, 1fr))",
              gap: "24px",
            }}
          >
            {mangas.map((manga) => (
              <Link
                key={manga.id}
                href={`/manga/${manga.id}`}
                style={{ textDecoration: "none" }}
              >
                <div className="manga-card">
                  <div
                    style={{
                      height: "240px",
                      position: "relative",
                      overflow: "hidden",
                      background: getCoverGradient(manga.title),
                    }}
                  >
                    {manga.coverImage ? (
                      <Image
                        src={manga.coverImage}
                        alt={manga.title}
                        fill
                        className="manga-cover-img"
                        sizes="(max-width: 720px) 100vw, (max-width: 1200px) 50vw, 220px"
                        style={{ objectFit: "cover" }}
                      />
                    ) : (
                      <div
                        style={{
                          width: "100%",
                          height: "100%",
                          display: "flex",
                          flexDirection: "column",
                          alignItems: "center",
                          justifyContent: "center",
                          gap: "8px",
                        }}
                      >
                        <div
                          style={{
                            fontFamily: "'Cinzel Decorative', cursive",
                            fontSize: "72px",
                            color: "rgba(255,255,255,0.08)",
                            lineHeight: 1,
                            userSelect: "none",
                          }}
                        >
                          {manga.title[0]}
                        </div>
                        <div
                          style={{
                            fontFamily: "'Space Mono', monospace",
                            fontSize: "9px",
                            letterSpacing: "3px",
                            color: "rgba(255,255,255,0.2)",
                          }}
                        >
                          NO COVER
                        </div>
                      </div>
                    )}

                    {manga.genre && (
                      <span
                        style={{
                          position: "absolute",
                          top: "10px",
                          left: "10px",
                          background: "rgba(0,0,0,0.75)",
                          color: "var(--accent-teal)",
                          border: "1px solid rgba(6,214,160,0.35)",
                          fontFamily: "'Space Mono', monospace",
                          fontSize: "9px",
                          letterSpacing: "1px",
                          padding: "3px 8px",
                          textTransform: "uppercase",
                          backdropFilter: "blur(6px)",
                        }}
                      >
                        {manga.genre}
                      </span>
                    )}

                    <span
                      style={{
                        position: "absolute",
                        top: "10px",
                        right: "10px",
                        background: "rgba(0,0,0,0.75)",
                        color: "var(--accent-gold)",
                        fontFamily: "'Space Mono', monospace",
                        fontSize: "9px",
                        letterSpacing: "1px",
                        padding: "3px 8px",
                        backdropFilter: "blur(6px)",
                        border: "1px solid rgba(255,209,102,0.2)",
                      }}
                    >
                      {manga.chapterCount} CH
                    </span>

                    <div
                      className="manga-overlay"
                      style={{
                        position: "absolute",
                        inset: 0,
                        background:
                          "linear-gradient(180deg, rgba(0,0,0,0.1) 0%, rgba(10,10,15,0.92) 100%)",
                        display: "flex",
                        flexDirection: "column",
                        justifyContent: "flex-end",
                        padding: "16px",
                      }}
                    >
                      {manga.description && (
                        <p
                          style={{
                            fontSize: "11px",
                            color: "rgba(240,239,244,0.8)",
                            lineHeight: 1.6,
                            marginBottom: "10px",
                            display: "-webkit-box",
                            WebkitLineClamp: 3,
                            WebkitBoxOrient: "vertical",
                            overflow: "hidden",
                          }}
                        >
                          {manga.description}
                        </p>
                      )}
                      <div
                        style={{
                          fontFamily: "'Space Mono', monospace",
                          fontSize: "10px",
                          color: "var(--accent-red)",
                          letterSpacing: "2px",
                          display: "flex",
                          alignItems: "center",
                          gap: "6px",
                        }}
                      >
                        READ NOW
                        <span style={{ fontSize: "14px" }}>-&gt;</span>
                      </div>
                    </div>

                    <div
                      className="manga-glow-bar"
                      style={{
                        position: "absolute",
                        bottom: 0,
                        left: 0,
                        right: 0,
                        height: "2px",
                        background: "var(--accent-red)",
                        boxShadow: "0 0 8px var(--accent-red)",
                      }}
                    />
                  </div>

                  <div style={{ padding: "14px 16px 16px" }}>
                    <h3
                      style={{
                        fontSize: "13px",
                        lineHeight: 1.35,
                        color: "var(--text-primary)",
                        fontFamily: "'Noto Serif JP', serif",
                        marginBottom: "5px",
                        overflow: "hidden",
                        textOverflow: "ellipsis",
                        whiteSpace: "nowrap",
                      }}
                    >
                      {manga.title}
                    </h3>
                    {manga.author && (
                      <p
                        style={{
                          fontSize: "11px",
                          color: "var(--text-secondary)",
                          fontFamily: "'Space Mono', monospace",
                          overflow: "hidden",
                          textOverflow: "ellipsis",
                          whiteSpace: "nowrap",
                        }}
                      >
                        {manga.author}
                      </p>
                    )}
                  </div>
                </div>
              </Link>
            ))}
          </div>
        )}

        {pagination && pagination.totalPages > 1 && (
          <div
            style={{
              display: "flex",
              justifyContent: "center",
              alignItems: "center",
              gap: "16px",
              marginTop: "60px",
            }}
          >
            <button
              className="btn-secondary"
              disabled={!pagination.hasPrevPage}
              aria-label="Go to previous page"
              onClick={() => setPage((current) => current - 1)}
              style={{ padding: "10px 24px", opacity: pagination.hasPrevPage ? 1 : 0.3 }}
            >
              &lt; Prev
            </button>

            <div style={{ textAlign: "center" }}>
              <span
                aria-live="polite"
                aria-label={`Page ${pagination.page} of ${pagination.totalPages}`}
                style={{
                  fontFamily: "'Space Mono', monospace",
                  fontSize: "11px",
                  color: "var(--text-secondary)",
                  letterSpacing: "2px",
                }}
              >
                {pagination.page} / {pagination.totalPages}
              </span>
            </div>

            <button
              className="btn-secondary"
              disabled={!pagination.hasNextPage}
              aria-label="Go to next page"
              onClick={() => setPage((current) => current + 1)}
              style={{ padding: "10px 24px", opacity: pagination.hasNextPage ? 1 : 0.3 }}
            >
              Next &gt;
            </button>
          </div>
        )}
      </main>
    </div>
  );
}
