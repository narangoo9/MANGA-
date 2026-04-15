"use client";
import { useRef, useState, useCallback } from "react";
import { authHeaders } from "@/lib/clientAuth";

interface ImageUploadProps {
  value: string;          // current cover URL (empty string = no image)
  onChange: (url: string) => void;
}

export default function ImageUpload({ value, onChange }: ImageUploadProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [dragOver, setDragOver] = useState(false);

  const upload = useCallback(
    async (file: File) => {
      setError(null);

      if (!file.type.startsWith("image/")) {
        setError("Only image files are allowed.");
        return;
      }
      if (file.size > 5 * 1024 * 1024) {
        setError("File must be under 5 MB.");
        return;
      }

      setUploading(true);
      setProgress(10);

      try {
        const fd = new FormData();
        fd.append("file", file);

        // Simulate progress ticks while waiting
        const ticker = setInterval(() => {
          setProgress((p) => Math.min(p + 8, 88));
        }, 200);

        const res = await fetch("/api/upload", {
          method: "POST",
          headers: authHeaders(), // Authorization only — browser sets multipart boundary
          body: fd,
        });

        clearInterval(ticker);
        setProgress(100);

        const data = await res.json();
        if (data.success) {
          onChange(data.data.url);
        } else {
          setError(data.message ?? "Upload failed.");
        }
      } catch {
        setError("Network error. Try again.");
      } finally {
        setUploading(false);
        setTimeout(() => setProgress(0), 600);
      }
    },
    [onChange]
  );

  function handleFiles(files: FileList | null) {
    if (!files || files.length === 0) return;
    upload(files[0]);
  }

  function handleDrop(e: React.DragEvent) {
    e.preventDefault();
    setDragOver(false);
    handleFiles(e.dataTransfer.files);
  }

  function handleDragOver(e: React.DragEvent) {
    e.preventDefault();
    setDragOver(true);
  }

  function handleDragLeave() {
    setDragOver(false);
  }

  function clearImage() {
    onChange("");
    setError(null);
    if (inputRef.current) inputRef.current.value = "";
  }

  const hasCover = Boolean(value);

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
      {/* ── Drop zone / preview ── */}
      <div
        onClick={() => !uploading && inputRef.current?.click()}
        onDrop={handleDrop}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        style={{
          position: "relative",
          width: "100%",
          height: hasCover ? "200px" : "140px",
          border: `2px dashed ${dragOver ? "var(--accent-red)" : hasCover ? "rgba(230,57,70,0.4)" : "var(--border)"}`,
          background: dragOver
            ? "rgba(230,57,70,0.06)"
            : hasCover
            ? "var(--bg-elevated)"
            : "var(--bg-elevated)",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          overflow: "hidden",
          transition: "border-color 0.2s, background 0.2s",
          boxShadow: dragOver ? "0 0 20px rgba(230,57,70,0.2)" : "none",
        }}
      >
        {/* Cover preview */}
        {hasCover && !uploading && (
          <>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={value}
              alt="Cover preview"
              style={{
                width: "100%",
                height: "100%",
                objectFit: "cover",
                opacity: dragOver ? 0.4 : 1,
                transition: "opacity 0.2s",
              }}
            />
            {/* Overlay on hover */}
            <div
              style={{
                position: "absolute",
                inset: 0,
                background: "rgba(10,10,15,0.55)",
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                justifyContent: "center",
                gap: "6px",
                opacity: dragOver ? 1 : 0,
                transition: "opacity 0.2s",
              }}
            >
              <span style={{ fontSize: "22px", color: "var(--accent-red)" }}>⟳</span>
              <span
                style={{
                  fontFamily: "'Space Mono', monospace",
                  fontSize: "10px",
                  color: "var(--text-secondary)",
                  letterSpacing: "2px",
                }}
              >
                DROP TO REPLACE
              </span>
            </div>
          </>
        )}

        {/* Upload in progress */}
        {uploading && (
          <div
            style={{
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              gap: "14px",
              width: "80%",
            }}
          >
            {/* Spinner */}
            <div
              style={{
                width: "36px",
                height: "36px",
                border: "2px solid var(--border)",
                borderTop: "2px solid var(--accent-red)",
                borderRadius: "50%",
                animation: "spin-slow 0.7s linear infinite",
              }}
            />
            {/* Progress bar */}
            <div
              style={{
                width: "100%",
                height: "2px",
                background: "var(--border)",
                position: "relative",
                overflow: "hidden",
              }}
            >
              <div
                style={{
                  position: "absolute",
                  top: 0,
                  left: 0,
                  height: "100%",
                  width: `${progress}%`,
                  background: "var(--accent-red)",
                  boxShadow: "0 0 8px var(--accent-red)",
                  transition: "width 0.2s",
                }}
              />
            </div>
            <span
              style={{
                fontFamily: "'Space Mono', monospace",
                fontSize: "10px",
                color: "var(--text-secondary)",
                letterSpacing: "2px",
              }}
            >
              UPLOADING {progress}%
            </span>
          </div>
        )}

        {/* Empty state (no cover, not uploading) */}
        {!hasCover && !uploading && (
          <div
            style={{
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              gap: "10px",
              pointerEvents: "none",
            }}
          >
            {/* Upload icon */}
            <svg
              width="32"
              height="32"
              viewBox="0 0 24 24"
              fill="none"
              stroke={dragOver ? "var(--accent-red)" : "var(--text-secondary)"}
              strokeWidth="1.5"
              style={{ transition: "stroke 0.2s" }}
            >
              <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
              <polyline points="17 8 12 3 7 8" />
              <line x1="12" y1="3" x2="12" y2="15" />
            </svg>
            <div style={{ textAlign: "center" }}>
              <p
                style={{
                  fontFamily: "'Space Mono', monospace",
                  fontSize: "11px",
                  color: dragOver ? "var(--accent-red)" : "var(--text-secondary)",
                  letterSpacing: "1px",
                  marginBottom: "4px",
                  transition: "color 0.2s",
                }}
              >
                {dragOver ? "DROP IMAGE HERE" : "DRAG & DROP OR CLICK"}
              </p>
              <p style={{ fontSize: "11px", color: "var(--text-secondary)", opacity: 0.6 }}>
                JPG, PNG, WEBP · max 5 MB
              </p>
            </div>
          </div>
        )}

        {/* Hidden input */}
        <input
          ref={inputRef}
          type="file"
          accept="image/*"
          style={{ display: "none" }}
          onChange={(e) => handleFiles(e.target.files)}
        />
      </div>

      {/* ── Error ── */}
      {error && (
        <p
          style={{
            fontSize: "12px",
            color: "var(--accent-red)",
            fontFamily: "'Space Mono', monospace",
            background: "rgba(230,57,70,0.08)",
            border: "1px solid rgba(230,57,70,0.25)",
            padding: "8px 12px",
            letterSpacing: "0.5px",
          }}
        >
          ⚠ {error}
        </p>
      )}

      {/* ── Action buttons ── */}
      <div style={{ display: "flex", gap: "8px" }}>
        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          disabled={uploading}
          className="btn-secondary"
          style={{ padding: "7px 14px", fontSize: "10px", letterSpacing: "1px", flex: 1 }}
        >
          {hasCover ? "Replace Image" : "Choose File"}
        </button>

        {hasCover && (
          <button
            type="button"
            onClick={clearImage}
            disabled={uploading}
            style={{
              padding: "7px 14px",
              fontSize: "10px",
              fontFamily: "'Space Mono', monospace",
              letterSpacing: "1px",
              textTransform: "uppercase",
              background: "rgba(230,57,70,0.08)",
              border: "1px solid rgba(230,57,70,0.3)",
              color: "var(--accent-red)",
            }}
          >
            Remove
          </button>
        )}
      </div>

      {/* ── Current URL (read-only display) ── */}
      {hasCover && (
        <p
          style={{
            fontSize: "10px",
            color: "var(--text-secondary)",
            fontFamily: "'Space Mono', monospace",
            overflow: "hidden",
            textOverflow: "ellipsis",
            whiteSpace: "nowrap",
            opacity: 0.6,
          }}
          title={value}
        >
          {value}
        </p>
      )}
    </div>
  );
}
