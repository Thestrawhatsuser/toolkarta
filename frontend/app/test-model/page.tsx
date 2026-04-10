"use client";

import { useState, useRef } from "react";
import { useAuth } from "@clerk/nextjs";

const API = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000";

export default function TestModelPage() {
  const { getToken } = useAuth();
  const [recording, setRecording] = useState(false);
  const [analyzing, setAnalyzing] = useState(false);
  const [result, setResult] = useState<{ prediction: string; probability: number } | null>(null);
  const [error, setError] = useState<string>("");

  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<BlobPart[]>([]);

  const toggleRecording = async () => {
    if (recording) {
      // Stop
      mediaRecorderRef.current?.stop();
      setRecording(false);
    } else {
      // Start
      try {
        setResult(null);
        setError("");

        const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        // Using common mime type. Backend fallback handles varying formats
        const mediaRecorder = new MediaRecorder(stream);
        mediaRecorderRef.current = mediaRecorder;
        audioChunksRef.current = [];

        mediaRecorder.ondataavailable = (event) => {
          if (event.data.size > 0) {
            audioChunksRef.current.push(event.data);
          }
        };

        mediaRecorder.onstop = async () => {
          setAnalyzing(true);
          const audioBlob = new Blob(audioChunksRef.current, { type: mediaRecorder.mimeType });
          stream.getTracks().forEach((track) => track.stop());

          await submitAudio(audioBlob);
        };

        mediaRecorder.start(200); // chunk every 200ms
        setRecording(true);
      } catch (err) {
        console.error(err);
        setError("Microphone access denied or unavailable.");
      }
    }
  };

  const submitAudio = async (blob: Blob) => {
    try {
      const token = await getToken();
      const formData = new FormData();
      formData.append("audio", blob, "recording.raw");

      const res = await fetch(`${API}/smart-turn/predict`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
        },
        body: formData,
      });

      if (!res.ok) {
        const txt = await res.text();
        throw new Error(txt || "Failed to process prediction");
      }

      const data = await res.json();
      setResult(data.result);
    } catch (err: any) {
      setError(err.message || "An error occurred while connecting to backend.");
    } finally {
      setAnalyzing(false);
    }
  };

  return (
    <div
      className="min-h-screen flex flex-col items-center justify-center p-6 transition-colors duration-500 relative overflow-hidden"
      style={{ background: recording ? "var(--st-surface)" : "var(--st-bg)", color: "var(--st-text)" }}
    >
      {/* Dynamic background glow based on state */}
      <div 
        className="absolute w-[80vw] h-[80vw] max-w-[600px] max-h-[600px] rounded-full blur-[100px] opacity-10 pointer-events-none transition-all duration-1000 ease-in-out"
        style={{
          background: recording 
            ? "var(--st-incomplete)" // Active reddish glow
            : analyzing 
              ? "var(--st-accent)" // Processing bluish glow
              : "transparent"
        }}
        aria-hidden
      />

      <div className="z-10 flex flex-col items-center max-w-lg w-full">
        <div className="text-center mb-12">
          <h1 className="text-3xl md:text-4xl font-bold tracking-tight mb-3">Live Smart Turn Test</h1>
          <p className="text-sm md:text-base opacity-70">
            Press the button, speak naturally, and press again to stop. The AI model will predict if you reached a conversational endpoint.
          </p>
        </div>

        <button
          type="button"
          onClick={toggleRecording}
          disabled={analyzing}
          className={`
            relative flex items-center justify-center rounded-full w-32 h-32 md:w-40 md:h-40 transition-transform duration-300
            ${recording ? 'scale-110' : 'hover:scale-105 active:scale-95'}
            ${analyzing ? 'opacity-50 cursor-not-allowed' : ''}
          `}
          style={{
            background: recording ? "rgba(248, 113, 113, 0.15)" : "var(--st-elevated)",
            border: `2px solid ${recording ? "var(--st-incomplete)" : "var(--st-border)"}`,
            boxShadow: recording ? "0 0 40px rgba(248, 113, 113, 0.3)" : "0 10px 30px rgba(0,0,0,0.2)"
          }}
        >
          {recording ? (
            <div className="flex flex-col items-center gap-2">
              <div className="w-8 h-8 rounded-sm bg-[#f87171] animate-pulse" />
              <span className="text-[#f87171] font-semibold text-sm tracking-widest uppercase">Recording</span>
            </div>
          ) : (
             <div className="flex flex-col items-center gap-2">
               {/* Microphone Icon SVG inside button */}
               <svg xmlns="http://www.w3.org/2000/svg" className="h-10 w-10 opacity-80" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M12 2a3 3 0 0 0-3 3v7a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3Z"/>
                <path d="M19 10v2a7 7 0 0 1-14 0v-2"/>
                <line x1="12" x2="12" y1="19" y2="22"/>
              </svg>
              <span className="font-medium opacity-80 text-sm tracking-wider uppercase">Tap to Speak</span>
             </div>
          )}
        </button>

        <div className="mt-16 w-full min-h-[140px] flex flex-col items-center justify-center">
          {analyzing && (
            <div className="flex flex-col items-center gap-4 animate-pulse">
              <div
                className="w-8 h-8 rounded-full border-2 border-t-transparent animate-spin"
                style={{ borderColor: "var(--st-border)", borderTopColor: "var(--st-accent)" }}
              />
              <span className="text-sm font-medium tracking-wide uppercase opacity-70">Running Inference...</span>
            </div>
          )}

          {error && (
            <div className="bg-[rgba(248,113,113,0.1)] text-[#f87171] px-5 py-4 rounded-xl border border-[rgba(248,113,113,0.2)] text-center text-sm w-full">
              {error}
            </div>
          )}

          {result && !analyzing && !error && (
            <div 
              className="flex flex-col items-center w-full p-6 rounded-2xl animate-fade-in"
              style={{
                background: result.prediction === "Complete" ? "rgba(52, 211, 153, 0.05)" : "rgba(251, 191, 36, 0.05)",
                border: `1px solid ${result.prediction === "Complete" ? "rgba(52, 211, 153, 0.2)" : "rgba(251, 191, 36, 0.2)"}`
              }}
            >
              <span className="text-xs uppercase tracking-[0.2em] opacity-60 mb-2">Endpoint Prediction</span>
              <span 
                className="text-3xl font-bold mb-3"
                style={{
                  color: result.prediction === "Complete" ? "var(--st-complete)" : "var(--st-ambiguous)"
                }}
              >
                {result.prediction}
              </span>
              <div className="w-full bg-black/20 rounded-full h-2 mb-2 overflow-hidden border" style={{ borderColor: 'var(--st-border)' }}>
                <div 
                  className="h-full rounded-full transition-all duration-1000 ease-out"
                  style={{ 
                    width: `${result.probability * 100}%`,
                    background: result.prediction === "Complete" ? "var(--st-complete)" : "var(--st-ambiguous)"
                  }}
                />
              </div>
              <span className="text-[11px] font-mono opacity-50">Score: {(result.probability * 100).toFixed(1)}%</span>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
