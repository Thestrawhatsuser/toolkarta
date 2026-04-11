"use client";

import { useEffect, useState, useCallback } from "react";
import { useAuth } from "@clerk/nextjs";
import Header from "@/components/Header";
import AudioPlayer from "@/components/AudioPlayer";
import ClassifyActionGrid, { CLASSIFY_KEY_MAP } from "@/components/ClassifyActionGrid";
import MetadataPills from "@/components/MetadataPills";
import { GENDERS, type Gender, getInitialGender } from "./gender";
import { getNavigationState } from "./navigation";
import { getVisibleProgress } from "./progress";

const API = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000";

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
  const [gender, setGender]     = useState<Gender | null>(null);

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
      setGender(getInitialGender(data.previous_gender));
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
      if (!gender) {
        setError("Select a gender before saving.");
        return;
      }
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

  const visibleProgress = row
    ? getVisibleProgress({
        index: row.index,
        total: row.total,
        annotated: row.annotated,
      })
    : { current: 0, total: 0, percent: 0 };
  const navigation = row
    ? getNavigationState(row.index, row.total)
    : { canGoPrev: false, canGoNext: false, prevIndex: null, nextIndex: null };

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

            {/* Top card — title only */}
            <div className="workspace-card workspace-card--top">
              <h1 className="workspace-title">Classify training data</h1>
            </div>

            {/* Two cards side by side */}
            <div className="workspace-row">

              {/* Audio & Info card */}
              <div className="workspace-card audio-card">
                <p className="panel-label">Audio &amp; Info</p>
                <div className="audio-card-body">
                  <div className="audio-card-progress">
                    <p className="workspace-subtitle">
                      <strong>{visibleProgress.current.toLocaleString()}</strong>
                      {" of "}
                      <strong>{visibleProgress.total.toLocaleString()}</strong>
                      {" files"}
                    </p>
                    <div className="progress-bar-track">
                      <div className="progress-bar-fill" style={{ width: `${visibleProgress.percent}%` }} />
                    </div>
                  </div>
                  {row.meta && Object.keys(row.meta).length > 0 && (
                    <MetadataPills meta={row.meta} />
                  )}
                  <div className="audio-card-player">
                    {row.audio_b64
                      ? <AudioPlayer audioB64={row.audio_b64} />
                      : <p className="workspace-status" style={{ padding: "32px 0" }}>No audio available.</p>
                    }
                  </div>
                </div>
              </div>

              {/* Options card */}
              <div className="workspace-card">
                <p className="panel-label">Turn Status</p>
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

                <div className="nav-btn-row">
                  <button
                    type="button"
                    className="prev-btn prev-btn--compact"
                    onClick={() => navigation.prevIndex !== null && void loadRow(navigation.prevIndex)}
                    disabled={!navigation.canGoPrev || loading || submitting}
                  >
                    Previous
                  </button>

                  <button
                    type="button"
                    className="next-btn"
                    onClick={() => navigation.nextIndex !== null && void loadRow(navigation.nextIndex)}
                    disabled={!navigation.canGoNext || loading || submitting}
                  >
                    Next
                  </button>
                </div>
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
