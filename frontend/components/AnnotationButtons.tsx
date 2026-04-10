"use client";

interface AnnotationButtonsProps {
  onLabel: (label: string) => void;
  disabled: boolean;
}

const LABELS = [
  {
    value: "Complete",
    description: "Speaker has finished their turn",
    color: "var(--complete)",
    bg: "var(--complete-bg)",
    hoverBg: "#d1fae5",
    border: "#6ee7b7",
  },
  {
    value: "Incomplete",
    description: "Speaker is still talking",
    color: "var(--incomplete)",
    bg: "var(--incomplete-bg)",
    hoverBg: "#fef3c7",
    border: "#fcd34d",
  },
  {
    value: "Invalid",
    description: "Audio is unusable / corrupted",
    color: "var(--invalid)",
    bg: "var(--invalid-bg)",
    hoverBg: "#fee2e2",
    border: "#fca5a5",
  },
  {
    value: "Ambiguous",
    description: "Cannot clearly determine turn end",
    color: "var(--ambiguous)",
    bg: "var(--ambiguous-bg)",
    hoverBg: "#ede9fe",
    border: "#c4b5fd",
  },
];

export default function AnnotationButtons({ onLabel, disabled }: AnnotationButtonsProps) {
  return (
    <div className="grid grid-cols-2 gap-3">
      {LABELS.map(({ value, description, color, bg, hoverBg, border }) => (
        <button
          key={value}
          type="button"
          disabled={disabled}
          onClick={() => onLabel(value)}
          className="flex flex-col gap-1 rounded-lg px-4 py-3.5 text-left transition-colors disabled:cursor-not-allowed disabled:opacity-50"
          style={{
            background: bg,
            border: `1px solid ${border}`,
            color,
          }}
          onMouseEnter={(e) => {
            if (!disabled) e.currentTarget.style.background = hoverBg;
          }}
          onMouseLeave={(e) => {
            if (!disabled) e.currentTarget.style.background = bg;
          }}
        >
          <span className="font-semibold text-sm">{value}</span>
          <span className="text-xs" style={{ color: "var(--text-secondary)" }}>
            {description}
          </span>
        </button>
      ))}
    </div>
  );
}
