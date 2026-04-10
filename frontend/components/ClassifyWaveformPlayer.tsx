"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";

interface Props {
  audioB64: string;
}

function peaksFromBuffer(buffer: AudioBuffer, barCount: number): number[] {
  const data = buffer.getChannelData(0);
  const block = Math.max(1, Math.floor(data.length / barCount));
  const peaks: number[] = [];
  for (let i = 0; i < barCount; i++) {
    let max = 0;
    const start = i * block;
    const end = Math.min(start + block, data.length);
    for (let j = start; j < end; j++) {
      const v = Math.abs(data[j]);
      if (v > max) max = v;
    }
    peaks.push(max);
  }
  return peaks;
}

export default function ClassifyWaveformPlayer({ audioB64 }: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const audioRef = useRef<HTMLAudioElement>(null);
  const [playing, setPlaying] = useState(false);
  const [progress, setProgress] = useState(0);
  const [duration, setDuration] = useState(0);
  const [peaks, setPeaks] = useState<number[] | null>(null);
  const [decodeError, setDecodeError] = useState(false);

  const src = useMemo(() => {
    const t = audioB64?.trim();
    if (!t) return undefined;
    return `data:audio/wav;base64,${t}`;
  }, [audioB64]);

  const drawWaveform = useCallback(
    (currentTime: number, dur: number) => {
      const canvas = canvasRef.current;
      if (!canvas || !peaks?.length) return;
      const ctx = canvas.getContext("2d");
      if (!ctx) return;
      const dpr = typeof window !== "undefined" ? window.devicePixelRatio || 1 : 1;
      const rect = canvas.getBoundingClientRect();
      const cssW = rect.width || canvas.offsetWidth || 400;
      const cssH = rect.height || canvas.offsetHeight || 120;
      canvas.width = Math.max(1, Math.floor(cssW * dpr));
      canvas.height = Math.max(1, Math.floor(cssH * dpr));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, cssW, cssH);
      const barW = cssW / peaks.length;
      const playX = dur > 0 ? (currentTime / dur) * cssW : 0;
      peaks.forEach((p, i) => {
        const x = i * barW;
        const bh = Math.max(2, p * cssH * 0.85);
        const y = (cssH - bh) / 2;
        const played = x + barW * 0.5 < playX;
        ctx.fillStyle = played ? "rgba(124, 108, 245, 0.9)" : "rgba(139, 146, 168, 0.32)";
        ctx.fillRect(x + barW * 0.15, y, Math.max(1, barW * 0.7), bh);
      });
    },
    [peaks]
  );

  useEffect(() => {
    if (!audioB64?.trim()) {
      setPeaks(null);
      setDecodeError(false);
      return;
    }
    let cancelled = false;
    (async () => {
      try {
        const binary = atob(audioB64.trim());
        const len = binary.length;
        const bytes = new Uint8Array(len);
        for (let i = 0; i < len; i++) bytes[i] = binary.charCodeAt(i);
        const ctx = new AudioContext();
        const buffer = await ctx.decodeAudioData(bytes.buffer.slice(0));
        if (cancelled) return;
        const n = Math.min(180, Math.max(48, Math.floor(buffer.duration * 12)));
        setPeaks(peaksFromBuffer(buffer, n));
        setDecodeError(false);
        ctx.close();
      } catch {
        if (!cancelled) {
          setPeaks(null);
          setDecodeError(true);
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [audioB64]);

  useEffect(() => {
    drawWaveform(progress, duration);
  }, [peaks, progress, duration, drawWaveform]);

  useEffect(() => {
    const onResize = () => drawWaveform(progress, duration);
    window.addEventListener("resize", onResize);
    const parent = canvasRef.current?.parentElement;
    let ro: ResizeObserver | null = null;
    if (parent && typeof ResizeObserver !== "undefined") {
      ro = new ResizeObserver(() => drawWaveform(progress, duration));
      ro.observe(parent);
    }
    return () => {
      window.removeEventListener("resize", onResize);
      if (ro) ro.disconnect();
    };
  }, [drawWaveform, progress, duration]);

  useEffect(() => {
    setPlaying(false);
    setProgress(0);
    setDuration(0);
  }, [audioB64]);

  useEffect(() => {
    const el = audioRef.current;
    if (!el || !src) return;
    const onLoaded = () => {
      setDuration(el.duration);
      drawWaveform(el.currentTime, el.duration);
    };
    const onTime = () => {
      setProgress(el.currentTime);
      drawWaveform(el.currentTime, el.duration || 1);
    };
    const onEnded = () => setPlaying(false);
    el.addEventListener("loadedmetadata", onLoaded);
    el.addEventListener("timeupdate", onTime);
    el.addEventListener("ended", onEnded);
    return () => {
      el.removeEventListener("loadedmetadata", onLoaded);
      el.removeEventListener("timeupdate", onTime);
      el.removeEventListener("ended", onEnded);
    };
  }, [src, drawWaveform]);

  const togglePlay = () => {
    const el = audioRef.current;
    if (!el || !src) return;
    if (playing) {
      el.pause();
      setPlaying(false);
    } else {
      void el.play();
      setPlaying(true);
    }
  };

  const fmt = (s: number) => {
    if (!Number.isFinite(s)) return "0:00";
    const m = Math.floor(s / 60);
    const sec = Math.floor(s % 60);
    return `${m}:${sec.toString().padStart(2, "0")}`;
  };

  return (
    <div
      className="rounded-xl overflow-hidden"
      style={{
        background: "var(--st-elevated)",
        border: "1px solid var(--st-border)",
      }}
    >
      <div className="relative w-full h-[120px] md:h-[140px] bg-[#0d0f16]">
        <canvas
          ref={canvasRef}
          className="absolute inset-0 w-full h-full"
          style={{ width: "100%", height: "100%" }}
          aria-hidden
        />
        {!peaks && !decodeError && (
          <div
            className="absolute inset-0 flex items-center justify-center text-xs"
            style={{ color: "var(--st-muted)" }}
          >
            Loading waveform…
          </div>
        )}
        {decodeError && (
          <div
            className="absolute inset-0 flex items-center justify-center text-xs px-4 text-center"
            style={{ color: "var(--st-muted)" }}
          >
            Waveform preview unavailable — use play below
          </div>
        )}
      </div>

      {src ? <audio ref={audioRef} src={src} preload="metadata" className="hidden" /> : null}

      <div
        className="flex items-center gap-4 px-4 py-3"
        style={{ borderTop: "1px solid var(--st-border)" }}
      >
        <button
          type="button"
          onClick={togglePlay}
          disabled={!src}
          className="flex items-center justify-center w-11 h-11 rounded-full shrink-0 transition-transform hover:scale-105 disabled:opacity-40"
          style={{ background: "var(--st-accent)", color: "#fff" }}
          aria-label={playing ? "Pause" : "Play"}
        >
          {playing ? (
            <svg width="16" height="16" viewBox="0 0 14 14" fill="currentColor">
              <rect x="2" y="1" width="3.5" height="12" rx="1" />
              <rect x="8.5" y="1" width="3.5" height="12" rx="1" />
            </svg>
          ) : (
            <svg width="16" height="16" viewBox="0 0 14 14" fill="currentColor">
              <path d="M2 1.5L12 7L2 12.5V1.5Z" />
            </svg>
          )}
        </button>
        <div className="flex-1 min-w-0">
          <div
            className="text-sm tabular-nums font-medium"
            style={{ color: "var(--st-text)" }}
          >
            {fmt(progress)} <span style={{ color: "var(--st-muted)" }}>/</span> {fmt(duration)}
          </div>
        </div>
      </div>
    </div>
  );
}
