import base64
import io
import numpy as np


def extract_audio_b64(row) -> str:
    """
    Extract audio from a parquet row and return as a base64-encoded WAV string.
    Handles two common formats:
      1. HuggingFace audio dict: {"bytes": b"...", "sampling_rate": 16000}
      2. Raw bytes in a column named "audio" or "audio_bytes"
    """
    audio_col = None

    for col in ["audio", "audio_bytes", "wav_bytes"]:
        if col in row.index and row[col] is not None:
            audio_col = row[col]
            break

    if audio_col is None:
        raise ValueError("No audio column found in row. Expected 'audio', 'audio_bytes', or 'wav_bytes'.")

    if isinstance(audio_col, dict):
        raw_bytes = audio_col.get("bytes")
        sampling_rate = audio_col.get("sampling_rate", 16000)
        if raw_bytes:
            return base64.b64encode(raw_bytes).decode("utf-8")
        array = audio_col.get("array")
        if array is not None:
            return _array_to_wav_b64(np.array(array), sampling_rate)

    if isinstance(audio_col, (bytes, bytearray)):
        return base64.b64encode(audio_col).decode("utf-8")

    raise ValueError(f"Unrecognised audio format: {type(audio_col)}")


def _array_to_wav_b64(array: np.ndarray, sampling_rate: int) -> str:
    import soundfile as sf
    buf = io.BytesIO()
    sf.write(buf, array, sampling_rate, format="WAV", subtype="PCM_16")
    buf.seek(0)
    return base64.b64encode(buf.read()).decode("utf-8")
