import Link from "next/link";

const HERO_STATS = [
  { value: "20", label: "Iconic manga titles" },
  { value: "80", label: "Demo chapters" },
  { value: "2", label: "Reading plans" },
];

const READER_BENEFITS = [
  {
    index: "01",
    title: "Real all-time manga picks",
    description:
      "Browse a curated shelf built from real classics and modern favorites instead of filler demo titles.",
    accent: "var(--accent-red)",
  },
  {
    index: "02",
    title: "Preview before you upgrade",
    description:
      "Free users can sample preview chapters first, then decide whether the full library is worth unlocking.",
    accent: "var(--accent-gold)",
  },
  {
    index: "03",
    title: "Premium unlocks the catalog",
    description:
      "One upgrade opens every seeded title and keeps the experience simple instead of splitting features across pages.",
    accent: "var(--accent-teal)",
  },
  {
    index: "04",
    title: "Fast search and genre filters",
    description:
      "Jump into action, sports, mystery, romance, fantasy, and more without digging through cluttered menus.",
    accent: "var(--accent-red)",
  },
  {
    index: "05",
    title: "Cleaner reading flow",
    description:
      "The homepage, library, and billing flow now focus on reading and account actions rather than project showcase details.",
    accent: "var(--accent-gold)",
  },
  {
    index: "06",
    title: "Billing you can manage",
    description:
      "The subscription page now explains each billing step clearly and supports Stripe checkout plus portal management.",
    accent: "var(--accent-teal)",
  },
];

export default function HomePage() {
  return (
    <main style={{ minHeight: "100vh", background: "transparent" }}>
      <nav
        aria-label="Main navigation"
        style={{
          borderBottom: "1px solid var(--border)",
          padding: "20px 40px",
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          background: "rgba(10, 10, 15, 0.78)",
          backdropFilter: "blur(12px)",
          position: "sticky",
          top: 0,
          zIndex: 50,
        }}
      >
        <span
          className="glitch-text"
          style={{ fontSize: "16px", letterSpacing: "4px", display: "inline-block", fontFamily: "'Cinzel Decorative', cursive" }}
        >
          <span style={{ color: "var(--accent-red)" }}>MANGA</span>
          <span style={{ color: "var(--accent-gold)" }}>VAULT</span>
        </span>

        <div style={{ display: "flex", gap: "32px", alignItems: "center" }}>
          <Link href="/auth/login" className="nav-link">
            Login
          </Link>
          <Link
            href="/auth/register"
            className="btn-primary"
            style={{ textDecoration: "none", display: "inline-block" }}
          >
            Create Account
          </Link>
        </div>
      </nav>

      <section
        style={{
          padding: "130px 40px 90px",
          maxWidth: "960px",
          margin: "0 auto",
          textAlign: "center",
          position: "relative",
        }}
      >
        <div
          aria-hidden="true"
          style={{
            position: "absolute",
            top: "60px",
            left: "0",
            width: "80px",
            height: "80px",
            borderTop: "2px solid rgba(230, 57, 70, 0.3)",
            borderLeft: "2px solid rgba(230, 57, 70, 0.3)",
            pointerEvents: "none",
          }}
        />
        <div
          aria-hidden="true"
          style={{
            position: "absolute",
            top: "60px",
            right: "0",
            width: "80px",
            height: "80px",
            borderTop: "2px solid rgba(230, 57, 70, 0.3)",
            borderRight: "2px solid rgba(230, 57, 70, 0.3)",
            pointerEvents: "none",
          }}
        />
        <div
          aria-hidden="true"
          style={{
            position: "absolute",
            bottom: "30px",
            left: "0",
            width: "80px",
            height: "80px",
            borderBottom: "2px solid rgba(255, 209, 102, 0.2)",
            borderLeft: "2px solid rgba(255, 209, 102, 0.2)",
            pointerEvents: "none",
          }}
        />
        <div
          aria-hidden="true"
          style={{
            position: "absolute",
            bottom: "30px",
            right: "0",
            width: "80px",
            height: "80px",
            borderBottom: "2px solid rgba(255, 209, 102, 0.2)",
            borderRight: "2px solid rgba(255, 209, 102, 0.2)",
            pointerEvents: "none",
          }}
        />

        <div className="reveal" style={{ marginBottom: "20px" }}>
          <span className="tag" style={{ fontSize: "11px" }}>
            Curated all-time manga library
          </span>
        </div>

        <h1
          className="reveal-delay-1"
          style={{
            fontSize: "clamp(34px, 6.5vw, 76px)",
            lineHeight: 1.08,
            marginBottom: "28px",
          }}
        >
          Real Manga.
          <br />
          <span
            className="glitch-text neon-red"
            style={{ color: "var(--accent-red)", display: "inline-block" }}
          >
            Better Reading Flow.
          </span>
        </h1>

        <p
          className="reveal-delay-2"
          style={{
            color: "var(--text-secondary)",
            fontSize: "18px",
            lineHeight: 1.75,
            maxWidth: "660px",
            margin: "0 auto 52px",
          }}
        >
          Start with free preview chapters, explore a real top-manga catalog with
          actual titles and cover art, then move to premium only when you want the
          full library unlocked.
        </p>

        <div
          className="reveal-delay-3"
          style={{
            display: "flex",
            gap: "16px",
            justifyContent: "center",
            flexWrap: "wrap",
          }}
        >
          <Link href="/auth/register" className="btn-primary" style={{ textDecoration: "none" }}>
            Start Reading
          </Link>
          <Link href="/auth/login" className="btn-secondary" style={{ textDecoration: "none" }}>
            Sign In
          </Link>
        </div>

        <div
          className="reveal-delay-3"
          style={{
            display: "flex",
            gap: "40px",
            justifyContent: "center",
            marginTop: "60px",
            flexWrap: "wrap",
          }}
        >
          {HERO_STATS.map((item) => (
            <div key={item.label} style={{ textAlign: "center" }}>
              <div
                className="neon-red"
                style={{
                  fontFamily: "'Space Mono', monospace",
                  fontSize: "26px",
                  fontWeight: 700,
                  color: "var(--accent-red)",
                  letterSpacing: "2px",
                }}
              >
                {item.value}
              </div>
              <div
                style={{
                  color: "var(--text-secondary)",
                  fontSize: "11px",
                  letterSpacing: "2px",
                  marginTop: "4px",
                  textTransform: "uppercase",
                  fontFamily: "'Space Mono', monospace",
                }}
              >
                {item.label}
              </div>
            </div>
          ))}
        </div>
      </section>

      <div
        style={{
          position: "relative",
          maxWidth: "1100px",
          margin: "0 auto",
          padding: "0 40px",
        }}
      >
        <div style={{ borderTop: "1px solid var(--border)", position: "relative" }}>
          <span
            style={{
              position: "absolute",
              left: "50%",
              top: "50%",
              transform: "translate(-50%, -50%)",
              background: "var(--bg-primary)",
              padding: "0 16px",
              color: "var(--accent-red)",
              fontFamily: "'Space Mono', monospace",
              fontSize: "10px",
              letterSpacing: "3px",
            }}
          >
            WHY READERS USE IT
          </span>
        </div>
      </div>

      <section style={{ padding: "60px 40px 80px", maxWidth: "1100px", margin: "0 auto" }}>
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(260px, 1fr))",
            gap: "24px",
          }}
        >
          {READER_BENEFITS.map((benefit, index) => (
            <div
              key={benefit.title}
              className="card fade-in"
              style={{ padding: "28px", animationDelay: `${index * 0.08}s` }}
            >
              <div
                style={{
                  fontSize: "22px",
                  marginBottom: "14px",
                  color: benefit.accent,
                  fontFamily: "'Space Mono', monospace",
                  textShadow: `0 0 12px ${benefit.accent}`,
                }}
              >
                {benefit.index}
              </div>
              <h2
                style={{
                  fontSize: "12px",
                  letterSpacing: "2px",
                  marginBottom: "10px",
                  color: "var(--accent-gold)",
                  fontFamily: "'Space Mono', monospace",
                  textTransform: "uppercase",
                }}
              >
                {benefit.title}
              </h2>
              <p style={{ color: "var(--text-secondary)", fontSize: "14px", lineHeight: 1.65 }}>
                {benefit.description}
              </p>
              <div
                style={{
                  marginTop: "20px",
                  height: "1px",
                  background: `linear-gradient(90deg, ${benefit.accent}, transparent)`,
                  opacity: 0.4,
                }}
              />
            </div>
          ))}
        </div>
      </section>

      <footer
        style={{
          borderTop: "1px solid var(--border)",
          padding: "28px 40px",
          textAlign: "center",
          background: "rgba(10, 10, 15, 0.6)",
          backdropFilter: "blur(8px)",
        }}
      >
        <div
          aria-hidden="true"
          className="flicker-text"
          style={{
            fontFamily: "'Cinzel Decorative', cursive",
            fontSize: "13px",
            letterSpacing: "5px",
            color: "rgba(230, 57, 70, 0.25)",
            marginBottom: "10px",
          }}
        >
          MANGAVAULT
        </div>
        <p
          className="font-mono"
          style={{ fontSize: "11px", color: "var(--text-secondary)", letterSpacing: "1px" }}
        >
          Preview free. Upgrade only when you want the full catalog.
        </p>
      </footer>
    </main>
  );
}
