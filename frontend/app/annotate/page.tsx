"use client";

import { useEffect, useState, useCallback } from "react";
import { useAuth } from "@clerk/nextjs";
import Header from "@/components/Header";
import AudioPlayer from "@/components/AudioPlayer";
import ClassifyActionGrid, { CLASSIFY_KEY_MAP } from "@/components/ClassifyActionGrid";
import MetadataPills from "@/components/MetadataPills";

const API = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000";

const GENDERS = [
  { value: "Male",      label: "Male" },
  { value: "Female",    label: "Female" },
  { value: "Ambiguous", label: "Ambiguous" },
] as const;

type Gender = typeof GENDERS[number]["value"];

interface RowData {
  done: boolean;
  index: number | null;
  audio_b64: string | null;
  total: number;
  annotated: number;
  meta?: Record<string, string>;
  previous_annotation?: string | null;
  previous_gender?: string | null;
}

export default function AnnotatePage() {
  const { getToken } = useAuth();
  const [row, setRow]           = useState<RowData | null>(null);
  const [loading, setLoading]   = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError]       = useState<string | null>(null);
  const [toast, setToast]       = useState<string | null>(null);
  const [gender, setGender]     = useState<Gender>("Male");

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 2500);
  };

  const loadRow = useCallback(async (index?: number) => {
    setLoading(true);
    setError(null);
    try {
      const token = await getToken();
      if (!token) throw new Error("Not authenticated");
      const url = index !== undefined ? `${API}/row?index=${index}` : `${API}/row`;
      const res = await fetch(url, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(typeof err.detail === "string" ? err.detail : "Could not load row.");
      }
      const data: RowData = await res.json();
      setRow(data);
      // Pre-fill gender from previous annotation if available
      const pg = data.previous_gender;
      if (pg && GENDERS.some(g => g.value === pg)) {
        setGender(pg as Gender);
      } else {
        setGender("Male");
      }
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : "Failed to load");
    } finally {
      setLoading(false);
    }
  }, [getToken]);

  useEffect(() => { void loadRow(); }, [loadRow]);

  const handleAnnotate = useCallback(
    async (label: string) => {
      if (!row || row.index === null || submitting) return;
      setSubmitting(true);
      try {
        const token = await getToken();
        if (!token) throw new Error("Not authenticated");
        const res = await fetch(`${API}/annotate`, {
          method: "POST",
          headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({ index: row.index, label, gender }),
        });
        if (!res.ok) {
          const err = await res.json().catch(() => ({}));
          throw new Error(typeof err.detail === "string" ? err.detail : "Save failed.");
        }
        showToast(`Saved as "${label}"`);
        void loadRow();
      } catch (e: unknown) {
        setError(e instanceof Error ? e.message : "Failed to save");
      } finally {
        setSubmitting(false);
      }
    },
    [row, submitting, gender, getToken, loadRow]
  );

  /* Keyboard shortcuts */
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (submitting || loading || !row || row.done) return;
      const t = e.target as HTMLElement;
      if (t.tagName === "INPUT" || t.tagName === "TEXTAREA" || t.isContentEditable) return;
      const label = CLASSIFY_KEY_MAP[e.key];
      if (label) { e.preventDefault(); void handleAnnotate(label); }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [submitting, loading, row, handleAnnotate]);

  const progress = row && row.total > 0 ? Math.round((row.annotated / row.total) * 100) : 0;
  const canGoPrev = !!row && row.index !== null && row.index > 0;

  return (
    <>
      <Header />
      <main className="app-main">
        {loading ? (
          <div className="workspace-card">
            <p className="workspace-status">Loading...</p>
          </div>
        ) : error ? (
          <div className="workspace-card">
            <p className="workspace-status workspace-error">{error}</p>
            <button className="retry-btn" onClick={() => void loadRow()}>Try again</button>
          </div>
        ) : !row || row.done ? (
          <div className="workspace-card">
            <p className="workspace-status">All files have been annotated.</p>
          </div>
        ) : (
          <div className="workspace-layout">

            {/* Top card — title + progress */}
            <div className="workspace-card workspace-card--top">
              <div className="workspace-header">
                <h1 className="workspace-title">Classify training data</h1>
                <p className="workspace-subtitle">
                  <strong>{row.annotated.toLocaleString()}</strong>
                  {" of "}
                  <strong>{row.total.toLocaleString()}</strong>
                  {" files"}
                </p>
              </div>
              <div className="progress-bar-track">
                <div className="progress-bar-fill" style={{ width: `${progress}%` }} />
              </div>
            </div>

            {/* Two cards side by side */}
            <div className="workspace-row">

              {/* Audio & Info card */}
              <div className="workspace-card">
                <p className="panel-label">Audio &amp; Info</p>
                {row.meta && Object.keys(row.meta).length > 0 && (
                  <MetadataPills meta={row.meta} />
                )}
                {row.audio_b64
                  ? <AudioPlayer audioB64={row.audio_b64} />
                  : <p className="workspace-status" style={{ padding: "32px 0" }}>No audio available.</p>
                }
              </div>

              {/* Options card */}
              <div className="workspace-card">
                <p className="panel-label">Options</p>
                <ClassifyActionGrid
                  onPick={(label) => void handleAnnotate(label)}
                  disabled={submitting}
                  selected={row.previous_annotation}
                />

                {/* Divider */}
                <div className="options-divider" />

                {/* Gender selector */}
                <div className="gender-section">
                  <p className="panel-label">Gender</p>
                  <div className="gender-btns">
                    {GENDERS.map(({ value: gv, label }) => (
                      <button
                        key={gv}
                        className={`gender-btn ${gender === gv ? "gender-btn--active" : ""}`}
                        onClick={() => setGender(gv)}
                      >
                        {label}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Divider */}
                <div className="options-divider" />

                {/* Previous button */}
                <button
                  className="prev-btn"
                  onClick={() => void loadRow((row.index as number) - 1)}
                  disabled={!canGoPrev || loading || submitting}
                >
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                    <path d="M19 12H5" />
                    <path d="M12 19l-7-7 7-7" />
                  </svg>
                  Previous file
                </button>
              </div>

            </div>

            {/* Toast */}
            {toast && <div className="workspace-toast-float">{toast}</div>}
          </div>
        )}
      </main>
    </>
  );
}
