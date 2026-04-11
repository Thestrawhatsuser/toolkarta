"use client";

import { useEffect, useState, useCallback, useRef } from "react";
import { useAuth } from "@clerk/nextjs";
import Header from "@/components/Header";
import AudioPlayer from "@/components/AudioPlayer";
import ClassifyActionGrid, { CLASSIFY_KEY_MAP } from "@/components/ClassifyActionGrid";
import MetadataPills from "@/components/MetadataPills";
import { GENDERS, GENDER_KEY_MAP, type Gender, getInitialGender } from "./gender";
import { getNavigationState } from "./navigation";
import { getVisibleProgress } from "./progress";

const API = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000";

const VALID_TURN_LABELS = ["Complete", "Incomplete", "Ambiguous", "Invalid"] as const;
type TurnLabel = (typeof VALID_TURN_LABELS)[number];

function initialTurnLabel(previous: string | null | undefined): TurnLabel | null {
  if (!previous) return null;
  return (VALID_TURN_LABELS as readonly string[]).includes(previous)
    ? (previous as TurnLabel)
    : null;
}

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
  /** After first row loads, further navigations use this instead of full-page loading */
  const [rowFetching, setRowFetching] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError]       = useState<string | null>(null);
  /** Shown inside the options card (never replaces the whole page) */
  const [annotateNotice, setAnnotateNotice] = useState<string | null>(null);
  const [toast, setToast]       = useState<string | null>(null);
  const [gender, setGender]     = useState<Gender | null>(null);
  /** Local turn status; saved with gender only when user clicks Next */
  const [selectedLabel, setSelectedLabel] = useState<TurnLabel | null>(null);
  const hasLoadedOnceRef = useRef(false);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 2500);
  };

  const loadRow = useCallback(async (index?: number) => {
    const firstPaint = !hasLoadedOnceRef.current;
    if (firstPaint) setLoading(true);
    else setRowFetching(true);
    setError(null);
    setAnnotateNotice(null);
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
      setSelectedLabel(initialTurnLabel(data.previous_annotation));
      hasLoadedOnceRef.current = true;
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : "Failed to load");
    } finally {
      if (firstPaint) setLoading(false);
      else setRowFetching(false);
    }
  }, [getToken]);

  useEffect(() => { void loadRow(); }, [loadRow]);

  /** POST annotation + gender, then go to next row by index */
  const commitAndGoNext = useCallback(async () => {
    if (!row || row.index === null || submitting) return;
    const nav = getNavigationState(row.index, row.total);
    if (!selectedLabel || !gender || nav.nextIndex === null) return;

    setAnnotateNotice(null);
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
        body: JSON.stringify({ index: row.index, label: selectedLabel, gender }),
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(typeof err.detail === "string" ? err.detail : "Save failed.");
      }
      showToast(`Saved as "${selectedLabel}"`);
      await loadRow(nav.nextIndex);
    } catch (e: unknown) {
      setAnnotateNotice(e instanceof Error ? e.message : "Failed to save");
    } finally {
      setSubmitting(false);
    }
  }, [row, submitting, selectedLabel, gender, getToken, loadRow]);

  /* Keyboard shortcuts: Q/E/A/D classify, M/F/C gender, Enter next row */
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (submitting || loading || rowFetching || !row || row.done) return;
      const t = e.target as HTMLElement;
      if (t.tagName === "INPUT" || t.tagName === "TEXTAREA" || t.isContentEditable) return;

      const nav = getNavigationState(row.index, row.total);

      if (e.key === "Enter") {
        const ready =
          nav.canGoNext &&
          nav.nextIndex !== null &&
          selectedLabel !== null &&
          gender !== null;
        if (ready) {
          e.preventDefault();
          void commitAndGoNext();
        }
        return;
      }

      const g = GENDER_KEY_MAP[e.key];
      if (g) {
        e.preventDefault();
        setAnnotateNotice(null);
        setGender(g);
        return;
      }

      const label = CLASSIFY_KEY_MAP[e.key];
      if (label && (VALID_TURN_LABELS as readonly string[]).includes(label)) {
        e.preventDefault();
        setAnnotateNotice(null);
        setSelectedLabel(label as TurnLabel);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [submitting, loading, row, rowFetching, gender, selectedLabel, commitAndGoNext, loadRow]);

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

  const navBusy = submitting || rowFetching;
  const canCommitNext =
    row !== null &&
    navigation.canGoNext &&
    navigation.nextIndex !== null &&
    selectedLabel !== null &&
    gender !== null;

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
          <div className={`workspace-layout${rowFetching ? " workspace-layout--busy" : ""}`}>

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
                  onPick={(label) => {
                    setAnnotateNotice(null);
                    setSelectedLabel(label as TurnLabel);
                  }}
                  disabled={navBusy}
                  selected={selectedLabel}
                />

                {annotateNotice && (
                  <p className="annotate-inline-notice" role="alert">
                    {annotateNotice}
                  </p>
                )}

                {/* Divider */}
                <div className="options-divider" />

                {/* Gender selector */}
                <div className="gender-section">
                  <p className="panel-label">Gender</p>
                  <div className="gender-btns">
                    {GENDERS.map(({ value: gv, label }) => (
                      <button
                        key={gv}
                        type="button"
                        className={`gender-btn ${gender === gv ? "gender-btn--active" : ""}`}
                        disabled={navBusy}
                        onClick={() => {
                          setGender(gv);
                          setAnnotateNotice(null);
                        }}
                      >
                        {label}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Divider */}
                <div className="options-divider" />

                <div className="nav-btn-row nav-btn-row--three">
                  <button
                    type="button"
                    className="prev-btn prev-btn--compact"
                    onClick={() => navigation.prevIndex !== null && void loadRow(navigation.prevIndex)}
                    disabled={!navigation.canGoPrev || loading || navBusy}
                  >
                    Previous
                  </button>

                  <button
                    type="button"
                    className="skip-btn"
                    onClick={() => navigation.nextIndex !== null && void loadRow(navigation.nextIndex)}
                    disabled={!navigation.canGoNext || loading || navBusy}
                    title="Go to next file without requiring annotation"
                  >
                    Skip
                  </button>

                  <button
                    type="button"
                    className="next-btn"
                    onClick={() => void commitAndGoNext()}
                    disabled={!canCommitNext || loading || navBusy}
                    title={
                      !selectedLabel || gender === null
                        ? "Choose turn status and gender, then save and go to the next file"
                        : undefined
                    }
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
