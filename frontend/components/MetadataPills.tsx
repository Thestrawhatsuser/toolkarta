"use client";

interface Props {
  meta: Record<string, string>;
}

const PILL_LABELS: Record<string, string> = {
  file:        "File",
  language:    "Language",
  dataset:     "Dataset",
  gender_hint: "Gender",
};

export default function MetadataPills({ meta }: Props) {
  const entries = Object.entries(meta).filter(([key]) => PILL_LABELS[key]);

  if (entries.length === 0) return null;

  return (
    <div className="pills-row">
      {entries.map(([key, value]) => (
        <div className="pill" key={key}>
          <span className="pill-label">{PILL_LABELS[key]}</span>
          <span className="pill-value">{value}</span>
        </div>
      ))}
    </div>
  );
}
