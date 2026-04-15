import type { Metadata } from "next";
import "./globals.css";
import GridBackground from "./components/GridBackground";
import CursorLight from "./components/Cursor";

export const metadata: Metadata = {
  title: "MangaVault - Curated Manga Reading",
  description:
    "Read iconic manga, preview chapters for free, and upgrade with Stripe when you want full access.",
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body style={{ position: "relative", minHeight: "100vh" }}>
        <GridBackground />
        <CursorLight />
        <div style={{ position: "relative", zIndex: 1 }}>{children}</div>
      </body>
    </html>
  );
}
