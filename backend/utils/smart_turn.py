import numpy as np
import onnxruntime as ort
from transformers import WhisperFeatureExtractor
from huggingface_hub import hf_hub_download
import librosa
import io
import soundfile as sf
import os

_session = None
_feature_extractor = None

def load_model():
    """Loads the Smart Turn model weights from HuggingFace."""
    global _session, _feature_extractor
    if _session is not None:
        return

    print("Loading Smart Turn model... (this may take a moment to download on first run)")
    onnx_path = hf_hub_download(repo_id="pipecat-ai/smart-turn-v3", filename="smart-turn-v3.1.onnx")
    
    so = ort.SessionOptions()
    so.execution_mode = ort.ExecutionMode.ORT_SEQUENTIAL
    so.inter_op_num_threads = 1
    so.graph_optimization_level = ort.GraphOptimizationLevel.ORT_ENABLE_ALL
    _session = ort.InferenceSession(onnx_path, sess_options=so)
    
    _feature_extractor = WhisperFeatureExtractor(chunk_length=8)
    print("Smart Turn model loaded successfully!")

def truncate_audio_to_last_n_seconds(audio_array, n_seconds=8, sample_rate=16000):
    max_samples = n_seconds * sample_rate
    if len(audio_array) > max_samples:
        return audio_array[-max_samples:]
    return audio_array

def predict_audio_blob(audio_bytes: bytes):
    """Processes an audio blob uploaded from the frontend and returns inference results."""
    # Ensure model is strictly loaded
    load_model()
    
    try:
        # First attempt to read using soundfile natively (works for standard WAV/FLAC)
        audio, sr = sf.read(io.BytesIO(audio_bytes))
        if len(audio.shape) > 1:
            audio = audio.mean(axis=1) # convert to mono
    except Exception as e:
        # Fallback to librosa/audioread for webm/opus etc. Requires ffmpeg installed on user system
        try:
            audio, sr = librosa.load(io.BytesIO(audio_bytes), sr=None, mono=True)
        except Exception as e2:
            raise Exception("Failed to decode audio. Please ensure FFmpeg is installed on your system if uploading webm. error: " + str(e2))
    
    # Needs to be exactly 16000 Hz
    if sr != 16000:
        audio = librosa.resample(audio, orig_sr=sr, target_sr=16000)
    
    if audio.dtype != np.float32:
        audio = audio.astype(np.float32)
    
    if np.max(np.abs(audio)) > 1.0:
        audio = audio / np.max(np.abs(audio))
        
    audio = truncate_audio_to_last_n_seconds(audio, n_seconds=8, sample_rate=16000)
    
    inputs = _feature_extractor(
        audio,
        sampling_rate=16000,
        return_tensors="np",
        padding="max_length",
        max_length=8 * 16000,
        truncation=True,
        do_normalize=True,
    )
    
    input_features = inputs.input_features.squeeze(0).astype(np.float32)
    input_features = np.expand_dims(input_features, axis=0)  # Add batch dimension
    
    outputs = _session.run(None, {"input_features": input_features})
    probability = outputs[0][0].item()
    prediction = "Complete" if probability > 0.5 else "Incomplete"
    
    return {
        "prediction": prediction,
        "probability": probability
    }
