"use client";

interface Props {
  meta: Record<string, string>;
}

const PILL_LABELS: Record<string, string> = {
  language:    "Language",
  gender_hint: "Gender",
};

/** Shown in hover tooltip only, not as pills */
function tooltipDetails(meta: Record<string, string>): { fileId: string; dataset: string } {
  const fileId =
    meta.file_full?.trim() ||
    meta.file?.trim() ||
    meta.call_id?.trim() ||
    meta.audio_id?.trim() ||
    "";
  const dataset = meta.dataset?.trim() || "";
  return { fileId, dataset };
}

export default function MetadataPills({ meta }: Props) {
  const { fileId, dataset } = tooltipDetails(meta);
  const hasTooltip = Boolean(fileId || dataset);

  const entries = Object.entries(meta).filter(([key]) => PILL_LABELS[key]);

  if (entries.length === 0 && !hasTooltip) return null;

  const tip = hasTooltip ? (
    <span className="meta-info-tip" tabIndex={-1}>
      <span className="meta-info-tip__icon" aria-hidden>
        <img
          src="/info-icon.png"
          alt=""
          width={14}
          height={14}
          className="meta-info-tip__img"
          draggable={false}
        />
      </span>
      <span className="meta-info-tip__panel" role="tooltip">
        <span className="meta-info-tip__row">
          <span className="meta-info-tip__k">File / call ID</span>
          <span className="meta-info-tip__v">{fileId || "—"}</span>
        </span>
        <span className="meta-info-tip__row">
          <span className="meta-info-tip__k">Dataset</span>
          <span className="meta-info-tip__v">{dataset || "—"}</span>
        </span>
      </span>
    </span>
  ) : null;

  return (
    <div className="pills-row">
      {entries.map(([key, value]) => (
        <span className="pill-with-tip" key={key}>
          <div className="pill">
            <span className="pill-label">{PILL_LABELS[key]}</span>
            <span className="pill-value">{value}</span>
          </div>
          {key === "language" && tip}
        </span>
      ))}
      {entries.every(([k]) => k !== "language") && tip}
    </div>
  );
}
