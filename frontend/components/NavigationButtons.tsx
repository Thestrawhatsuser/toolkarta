"use client";

import { Button } from "@/components/ui/button";

interface NavigationButtonsProps {
  onPrevious: () => void;
  onNext: () => void;
  canGoPrevious: boolean;
  canGoNext: boolean;
  loading: boolean;
  submitting: boolean;
  /** Square icon buttons for file-details column */
  variant?: "default" | "compact";
}

export default function NavigationButtons({
  onPrevious,
  onNext,
  canGoPrevious,
  canGoNext,
  loading,
  submitting,
  variant = "default",
}: NavigationButtonsProps) {
  const isDisabled = loading || submitting;

  if (variant === "compact") {
    return (
      <div className="flex items-center gap-2">
        <Button
          type="button"
          variant="outline"
          size="icon"
          onClick={onPrevious}
          disabled={!canGoPrevious || isDisabled}
          className="h-9 w-9 border-slate-600 bg-[#0f1419] text-slate-200 hover:bg-slate-800"
          aria-label="Previous file"
        >
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M15 19l-7-7 7-7" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </Button>
        <Button
          type="button"
          variant="outline"
          size="icon"
          onClick={onNext}
          disabled={!canGoNext || isDisabled}
          className="h-9 w-9 border-slate-600 bg-[#0f1419] text-slate-200 hover:bg-slate-800"
          aria-label="Next file"
        >
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M9 19l7-7-7-7" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </Button>
      </div>
    );
  }

  return (
    <div className="flex items-center gap-2">
      <Button
        variant="outline"
        size="sm"
        onClick={onPrevious}
        disabled={!canGoPrevious || isDisabled}
        className="border-[#2a3142] bg-[#121421] text-[#94a3b8] hover:border-[#3d4659] hover:bg-[#1a1f2e] hover:text-white"
      >
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
          <path d="M15 19l-7-7 7-7" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
        <span className="ml-2">Previous</span>
      </Button>

      <Button
        variant="outline"
        size="sm"
        onClick={onNext}
        disabled={!canGoNext || isDisabled}
        className="border-[#2a3142] bg-[#121421] text-[#94a3b8] hover:border-[#3d4659] hover:bg-[#1a1f2e] hover:text-white"
      >
        <span>Next</span>
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="ml-2">
          <path d="M9 19l7-7-7-7" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </Button>
    </div>
  );
}
