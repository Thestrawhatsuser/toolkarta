"use client";

const LABELS = [
  { key: "Complete",   description: "The bot should respond now",        variant: "green" },
  { key: "Incomplete", description: "The user has more to say",           variant: "red"   },
  { key: "Ambiguous",  description: "Unclear whether the user is done",   variant: "amber" },
  { key: "Invalid",    description: "Audio corrupted or sounds wrong",    variant: "muted" },
] as const;

interface Props {
  onPick: (label: string) => void;
  disabled: boolean;
  selected?: string | null;
}

export default function ClassifyActionGrid({ onPick, disabled, selected }: Props) {
  return (
    <div className="classify-grid">
      {LABELS.map(({ key, description, variant }) => (
        <button
          key={key}
          className={`classify-btn classify-btn--${variant}`}
          onClick={() => onPick(key)}
          disabled={disabled}
          style={selected === key ? { outline: "2px solid currentColor", outlineOffset: "2px" } : undefined}
        >
          <span className="classify-btn-label">{key}</span>
          <span className="classify-btn-desc">{description}</span>
        </button>
      ))}
    </div>
  );
}

export const CLASSIFY_KEY_MAP: Record<string, string> = {
  q: "Complete",
  Q: "Complete",
  e: "Incomplete",
  E: "Incomplete",
  a: "Ambiguous",
  A: "Ambiguous",
  d: "Invalid",
  D: "Invalid",
};
