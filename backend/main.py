import os
import jwt
import httpx
from fastapi import FastAPI, HTTPException, Depends, Security, File, UploadFile
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from dotenv import load_dotenv

import pandas as pd
from utils.parquet_io import get_next_unannotated, save_annotation, get_progress, row_metadata, get_row_by_index
from utils.audio import extract_audio_b64
from utils.smart_turn import predict_audio_blob

load_dotenv()

CLERK_PUBLISHABLE_KEY = os.getenv("CLERK_PUBLISHABLE_KEY", "")
CLERK_SECRET_KEY = os.getenv("CLERK_SECRET_KEY", "")

app = FastAPI(title="Audio Annotation API")

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:3000",
        "http://localhost:3001",
        "http://127.0.0.1:3000",
        "http://127.0.0.1:3001",
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

bearer_scheme = HTTPBearer()

_jwks_cache: dict | None = None


async def _get_jwks() -> dict:
    global _jwks_cache
    if _jwks_cache:
        return _jwks_cache
    # Derive JWKS URL from publishable key (clerk format: pk_test_<domain-b64>)
    # Fallback: use the Clerk frontend API endpoint
    issuer = _clerk_issuer()
    url = f"{issuer}/.well-known/jwks.json"
    async with httpx.AsyncClient() as client:
        resp = await client.get(url)
        resp.raise_for_status()
        _jwks_cache = resp.json()
    return _jwks_cache


def _clerk_issuer() -> str:
    """Derive the Clerk issuer URL from the secret key or env."""
    issuer = os.getenv("CLERK_ISSUER", "")
    if issuer:
        return issuer
    # Parse from publishable key: pk_test_<base64url encoded domain>
    import base64
    try:
        parts = CLERK_PUBLISHABLE_KEY.split("_")
        encoded = parts[2].rstrip("$")
        padded = encoded + "=" * (-len(encoded) % 4)
        domain = base64.urlsafe_b64decode(padded).decode().rstrip("\x00")
        return f"https://{domain}"
    except Exception:
        return ""


async def verify_clerk_token(credentials: HTTPAuthorizationCredentials = Security(bearer_scheme)):
    token = credentials.credentials
    try:
        jwks = await _get_jwks()
        public_keys = {}
        for jwk in jwks.get("keys", []):
            kid = jwk["kid"]
            public_keys[kid] = jwt.algorithms.RSAAlgorithm.from_jwk(jwk)

        header = jwt.get_unverified_header(token)
        kid = header.get("kid")
        if kid not in public_keys:
            raise HTTPException(status_code=401, detail="Unknown signing key")

        payload = jwt.decode(
            token,
            public_keys[kid],
            algorithms=["RS256"],
            options={"verify_aud": False},
        )
        return payload
    except jwt.ExpiredSignatureError:
        raise HTTPException(status_code=401, detail="Token expired")
    except jwt.InvalidTokenError as e:
        raise HTTPException(status_code=401, detail=f"Invalid token: {e}")


@app.get("/health")
async def health():
    return {"status": "ok"}


@app.get("/row")
async def get_row(index: int | None = None, payload: dict = Depends(verify_clerk_token)):
    if index is not None:
        result = get_row_by_index(index)
    else:
        result = get_next_unannotated()

    if result is None:
        return {"done": True, "index": None, "audio_b64": None, "total": 0, "annotated": 0}

    row = result["row"]
    audio_b64 = extract_audio_b64(row)
    
    ha = row.get("human_annotation")
    hg = row.get("human_gender")
    prev_label = str(ha) if pd.notna(ha) else None
    prev_gender = str(hg) if pd.notna(hg) else None

    return {
        "done": False,
        "index": result["index"],
        "audio_b64": audio_b64,
        "total": result["total"],
        "annotated": result["annotated"],
        "meta": row_metadata(row),
        "previous_annotation": prev_label,
        "previous_gender": prev_gender,
    }


class AnnotateRequest(BaseModel):
    index: int
    label: str
    gender: str


@app.post("/annotate")
async def annotate(body: AnnotateRequest, payload: dict = Depends(verify_clerk_token)):
    try:
        stats = save_annotation(body.index, body.label, body.gender)
        return {"success": True, **stats}
    except (ValueError, IndexError) as e:
        raise HTTPException(status_code=400, detail=str(e))


@app.get("/progress")
async def progress(payload: dict = Depends(verify_clerk_token)):
    return get_progress()


@app.post("/smart-turn/predict")
async def predict_smart_turn(audio: UploadFile = File(...), payload: dict = Depends(verify_clerk_token)):
    try:
        audio_bytes = await audio.read()
        result = predict_audio_blob(audio_bytes)
        return {"success": True, "result": result}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

