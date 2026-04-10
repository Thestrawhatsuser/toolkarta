import pandas as pd
import threading
import os

PARQUET_PATH = os.path.join(os.path.dirname(__file__), "..", "data", "dataset_0001.parquet")

_lock = threading.Lock()
_df: pd.DataFrame | None = None


def _ensure_columns(df: pd.DataFrame) -> None:
    if "human_annotation" not in df.columns:
        df["human_annotation"] = None
    if "human_gender" not in df.columns:
        df["human_gender"] = None


def _load() -> pd.DataFrame:
    global _df
    if _df is None:
        _df = pd.read_parquet(PARQUET_PATH)
        _ensure_columns(_df)
    return _df


def row_metadata(row) -> dict:
    """Best-effort metadata for UI pills from common dataset column names."""
    meta: dict[str, str] = {}

    def pick(*keys: str) -> str | None:
        for k in keys:
            if k in row.index and pd.notna(row[k]):
                v = row[k]
                if isinstance(v, (bytes,)):
                    return None
                s = str(v).strip()
                if s:
                    return s[:96]
        return None

    fid = pick("file_id", "id", "filename", "file", "audio_id", "utterance_id")
    if fid:
        short = fid if len(fid) <= 20 else f"{fid[:8]}…{fid[-4:]}" if len(fid) > 12 else fid
        meta["file"] = short
        meta["file_full"] = fid
    lang = pick("language", "lang", "locale")
    if lang:
        meta["language"] = lang
    ds = pick("dataset", "dataset_name", "source", "split")
    if ds:
        meta["dataset"] = ds
    g = pick("gender", "speaker_gender", "annotated_gender")
    if g:
        meta["gender_hint"] = g
    return meta


def get_next_unannotated() -> dict | None:
    """Return the index and row data for the next unannotated row."""
    with _lock:
        df = _load()
        unannotated = df[df["human_annotation"].isna()]
        if unannotated.empty:
            return None
        idx = int(unannotated.index[0])
        row = df.iloc[idx]
        return {"index": idx, "row": row, "total": len(df), "annotated": int(df["human_annotation"].notna().sum())}


def get_row_by_index(idx: int) -> dict | None:
    """Return the index and row data for the specified row index."""
    with _lock:
        df = _load()
        if idx < 0 or idx >= len(df):
            return None
        row = df.iloc[idx]
        return {"index": idx, "row": row, "total": len(df), "annotated": int(df["human_annotation"].notna().sum())}

def save_annotation(idx: int, label: str, gender: str) -> dict:
    """Write turn label and gender to the parquet file."""
    valid_labels = {"Complete", "Incomplete", "Invalid", "Ambiguous"}
    if label not in valid_labels:
        raise ValueError(f"Invalid label '{label}'. Must be one of {valid_labels}")
    valid_genders = {"Male", "Female", "Other", "Unknown"}
    if gender not in valid_genders:
        raise ValueError(f"Invalid gender '{gender}'. Must be one of {valid_genders}")

    with _lock:
        df = _load()
        if idx < 0 or idx >= len(df):
            raise IndexError(f"Row index {idx} out of range")
        df.at[idx, "human_annotation"] = label
        df.at[idx, "human_gender"] = gender
        df.to_parquet(PARQUET_PATH, index=False)
        return {
            "annotated": int(df["human_annotation"].notna().sum()),
            "total": len(df),
        }


def get_progress() -> dict:
    with _lock:
        df = _load()
        annotated = int(df["human_annotation"].notna().sum())
        total = len(df)
        sub = df[df["human_annotation"].notna()][["human_annotation", "human_gender"]].tail(5)
        sub = sub.reset_index().rename(columns={"index": "row_index"})
        recent = []
        for _, r in sub.iterrows():
            g = r["human_gender"]
            recent.append(
                {
                    "row_index": int(r["row_index"]),
                    "human_annotation": r["human_annotation"],
                    "human_gender": None if pd.isna(g) else str(g),
                }
            )
        return {"annotated": annotated, "total": total, "recent": recent}
