"use client";

import { useEffect, useRef, useState, useMemo } from "react";

interface Props {
  audioB64: string;
}

function fmt(seconds: number): string {
  const m = Math.floor(seconds / 60);
  const s = Math.floor(seconds % 60);
  return `${m}:${String(s).padStart(2, "0")}`;
}

/* Deterministic bar heights so they don't re-randomise on re-render */
const BAR_COUNT = 55;
const BAR_HEIGHTS = Array.from({ length: BAR_COUNT }, (_, i) => {
  const v = Math.sin(i * 0.4) * 0.4 + Math.sin(i * 1.1) * 0.3 + Math.sin(i * 2.7 + 1) * 0.3;
  return 12 + Math.round(((v + 1) / 2) * 72); // 12–84 %
});

export default function AudioPlayer({ audioB64 }: Props) {
  const audioRef = useRef<HTMLAudioElement>(null);
  const [playing, setPlaying]       = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration]     = useState(0);
  const [volume, setVolume]         = useState(1);

  const src = useMemo(() => `data:audio/wav;base64,${audioB64}`, [audioB64]);

  useEffect(() => {
    setPlaying(false);
    setCurrentTime(0);
    setDuration(0);
  }, [audioB64]);

  useEffect(() => {
    const el = audioRef.current;
    if (el) el.volume = volume;
  }, [volume]);

  const toggle = () => {
    const el = audioRef.current;
    if (!el) return;
    if (playing) { el.pause(); setPlaying(false); }
    else         { void el.play(); setPlaying(true); }
  };

  const replay = () => {
    const el = audioRef.current;
    if (!el) return;
    el.currentTime = 0;
    void el.play();
    setPlaying(true);
  };

  const handleSeek = (e: React.ChangeEvent<HTMLInputElement>) => {
    const el = audioRef.current;
    if (!el) return;
    const t = parseFloat(e.target.value);
    el.currentTime = t;
    setCurrentTime(t);
  };

  const pct = duration > 0 ? (currentTime / duration) * 100 : 0;

  return (
    <div className="ap">
      <audio
        ref={audioRef}
        src={src}
        onTimeUpdate={() => setCurrentTime(audioRef.current?.currentTime ?? 0)}
        onLoadedMetadata={() => setDuration(audioRef.current?.duration ?? 0)}
        onEnded={() => setPlaying(false)}
      />

      {/* ── Waveform ── */}
      <div className="ap-waveform" aria-hidden="true">
        {BAR_HEIGHTS.map((h, i) => {
          const barPct = (i / BAR_COUNT) * 100;
          return (
            <div
              key={i}
              className={`ap-bar ${barPct <= pct ? "ap-bar--played" : ""}`}
              style={{ height: `${h}%` }}
            />
          );
        })}
      </div>

      {/* ── Seek slider ── */}
      <div className="ap-seek-wrap">
        <input
          type="range"
          className="ap-seek"
          min={0}
          max={duration || 1}
          step={0.01}
          value={currentTime}
          onChange={handleSeek}
          aria-label="Seek"
          style={{
            backgroundImage: `linear-gradient(var(--accent), var(--accent))`,
            backgroundSize: `${pct}% 100%`,
          }}
        />
      </div>

      {/* ── Controls ── */}
      <div className="ap-controls">
        {/* Play / Pause */}
        <button className="ap-play" onClick={toggle} aria-label={playing ? "Pause" : "Play"}>
          {playing ? (
            <svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor">
              <rect x="3" y="2" width="4" height="12" rx="1.5" />
              <rect x="9" y="2" width="4" height="12" rx="1.5" />
            </svg>
          ) : (
            <svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor">
              <path d="M3 2.5l11 5.5-11 5.5V2.5z" />
            </svg>
          )}
        </button>

        {/* Time */}
        <span className="ap-time">{fmt(currentTime)} / {fmt(duration)}</span>

        {/* Volume */}
        <div className="ap-volume">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
            <path d="M11 5L6 9H2v6h4l5 4V5z" />
            {volume > 0.5 && <path d="M19.07 4.93a10 10 0 010 14.14M15.54 8.46a5 5 0 010 7.07" />}
            {volume > 0 && volume <= 0.5 && <path d="M15.54 8.46a5 5 0 010 7.07" />}
          </svg>
          <input
            type="range"
            className="ap-vol-slider"
            min={0} max={1} step={0.05}
            value={volume}
            onChange={e => setVolume(parseFloat(e.target.value))}
            aria-label="Volume"
          />
        </div>

        {/* Restart */}
        <button className="ap-ctrl" onClick={replay} aria-label="Restart">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8" />
            <path d="M3 3v5h5" />
          </svg>
        </button>
      </div>
    </div>
  );
}
