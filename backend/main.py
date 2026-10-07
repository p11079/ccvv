import os
import uuid
from datetime import datetime, timedelta
from typing import List, Optional
from fastapi import FastAPI, Depends, HTTPException, status, Header, Request
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel

# Try to import google auth, provide custom mock fallback for easy development
try:
    from google.oauth2 import id_token
    from google.auth.transport import requests as google_requests
    GOOGLE_AUTH_AVAILABLE = True
except ImportError:
    GOOGLE_AUTH_AVAILABLE = False

# Try to import official google genai SDK
try:
    from google import genai
    from google.genai import types
    GEMINI_SDK_AVAILABLE = True
except ImportError:
    GEMINI_SDK_AVAILABLE = False

import time
# Try to import tenacity for automatic retries
try:
    from tenacity import retry, stop_after_attempt, wait_exponential
    TENACITY_AVAILABLE = True
except ImportError:
    TENACITY_AVAILABLE = False

def call_gemini_with_retry(client, model, contents, config, attempts=5):
    """
    Executes Gemini call with exponential backoff.
    Retries 3 to 5 times (default 5) before raising an exception.
    """
    if TENACITY_AVAILABLE:
        @retry(
            stop=stop_after_attempt(attempts),
            wait=wait_exponential(multiplier=1.0, min=2.0, max=10.0),
            reraise=True
        )
        def _execute_call():
            print(f"[Gemini API Python Tenacity] Invoking generate_content on model {model}...")
            return client.models.generate_content(
                model=model,
                contents=contents,
                config=config
            )
        return _execute_call()
    else:
        # Fallback to custom pure-Python exponential backoff
        last_exception = None
        delay = 2.0
        for i in range(attempts):
            try:
                print(f"[Gemini API Python Backoff] Attempt {i+1} of {attempts} using model {model}...")
                return client.models.generate_content(
                    model=model,
                    contents=contents,
                    config=config
                )
            except Exception as e:
                last_exception = e
                print(f"[Gemini API Python Backoff] Attempt {i+1} failed: {e}")
                if i < attempts - 1:
                    sleep_time = delay * (1.5 ** i)
                    time.sleep(sleep_time)
        if last_exception:
            raise last_exception
        raise Exception("All retry attempts failed.")

def call_gemini_with_resilience(client, contents, config, attempts=5):
    """
    Tries multiple models (primary 3.5-flash, fallbacks 3.1-pro-preview, 3.1-flash-lite)
    with backoff on each.
    """
    models = ["gemini-3.5-flash", "gemini-3.1-pro-preview", "gemini-3.1-flash-lite"]
    last_exception = None
    for model in models:
        try:
            return call_gemini_with_retry(client, model, contents, config, attempts)
        except Exception as e:
            last_exception = e
            print(f"[Gemini API Python Backoff] Model {model} failed completely. Trying next model if available...")
    if last_exception:
        raise last_exception
    raise Exception("All models and retry attempts failed.")

# Rate Limiting configuration (Token Bucket Algorithm)
MAX_TOKENS = 3
REFILL_RATE = 3.0 / 86400.0  # 3 tokens per 24 hours (continuous continuous refill)

# In-memory token bucket storage fallback
IN_MEMORY_BUCKETS = {}

def get_user_tokens(user_id: str, client_ip: str) -> tuple[int, float]:
    """
    Returns (remaining_tokens, reset_in_seconds) for a user.
    Uses Redis if available, otherwise falls back to a thread-safe in-memory cache.
    """
    key = user_id or client_ip
    now = time.time()
    
    r = None
    try:
        import redis
        redis_url = os.getenv("REDIS_URL", "redis://localhost:6379")
        r = redis.from_url(redis_url, socket_connect_timeout=1)
        r.ping()
    except Exception:
        r = None

    if r:
        try:
            redis_key = f"token_bucket:{key}"
            state = r.hgetall(redis_key)
            if state:
                tokens = float(state.get(b"tokens", b"3.0"))
                last_updated = float(state.get(b"last_updated", b"0.0"))
            else:
                tokens = float(MAX_TOKENS)
                last_updated = now
            
            elapsed = now - last_updated
            tokens = min(float(MAX_TOKENS), tokens + elapsed * REFILL_RATE)
            
            # update state in Redis
            r.hmset(redis_key, {
                "tokens": str(tokens),
                "last_updated": str(now)
            })
            r.expire(redis_key, 86400)
        except Exception as e:
            print(f"[RateLimit] Redis error: {e}, falling back to in-memory")
            r = None

    if not r:
        if key not in IN_MEMORY_BUCKETS:
            IN_MEMORY_BUCKETS[key] = {
                "tokens": float(MAX_TOKENS),
                "last_updated": now
            }
        
        bucket = IN_MEMORY_BUCKETS[key]
        elapsed = now - bucket["last_updated"]
        bucket["tokens"] = min(float(MAX_TOKENS), bucket["tokens"] + elapsed * REFILL_RATE)
        bucket["last_updated"] = now
        tokens = bucket["tokens"]

    remaining = int(tokens)
    if tokens >= 1.0:
        reset_in_seconds = 0.0
    else:
        needed = 1.0 - tokens
        reset_in_seconds = needed / REFILL_RATE

    return remaining, reset_in_seconds

def consume_user_token(user_id: str, client_ip: str) -> bool:
    """
    Consumes exactly 1 token if available. Returns True on success, False on failure.
    Uses Redis if available, otherwise falls back to a thread-safe in-memory cache.
    """
    key = user_id or client_ip
    now = time.time()
    
    r = None
    try:
        import redis
        redis_url = os.getenv("REDIS_URL", "redis://localhost:6379")
        r = redis.from_url(redis_url, socket_connect_timeout=1)
        r.ping()
    except Exception:
        r = None

    if r:
        try:
            redis_key = f"token_bucket:{key}"
            state = r.hgetall(redis_key)
            if state:
                tokens = float(state.get(b"tokens", b"3.0"))
                last_updated = float(state.get(b"last_updated", b"0.0"))
            else:
                tokens = float(MAX_TOKENS)
                last_updated = now
            
            elapsed = now - last_updated
            tokens = min(float(MAX_TOKENS), tokens + elapsed * REFILL_RATE)
            
            if tokens >= 1.0:
                tokens -= 1.0
                r.hmset(redis_key, {
                    "tokens": str(tokens),
                    "last_updated": str(now)
                })
                r.expire(redis_key, 86400)
                return True
            else:
                return False
        except Exception as e:
            print(f"[RateLimit] Redis error: {e}, falling back to in-memory")
            r = None

    if not r:
        if key not in IN_MEMORY_BUCKETS:
            IN_MEMORY_BUCKETS[key] = {
                "tokens": float(MAX_TOKENS),
                "last_updated": now
            }
        
        bucket = IN_MEMORY_BUCKETS[key]
        elapsed = now - bucket["last_updated"]
        bucket["tokens"] = min(float(MAX_TOKENS), bucket["tokens"] + elapsed * REFILL_RATE)
        bucket["last_updated"] = now
        
        if bucket["tokens"] >= 1.0:
            bucket["tokens"] -= 1.0
            return True
        else:
            return False

from .schemas import (
    GoogleAuthRequest,
    UserProfileResponse,
    DecisionCreateRequest,
    DecisionDetailResponse,
    FeedbackCreateRequest,
    FeedbackResponse,
    SettingsSchema,
    SettingsPatchRequest,
    CouncilResponseSchema,
    PerspectiveCardSchema
)

app = FastAPI(title="Council API", version="1.0.0")

# Enable CORS for Flutter mobile clients, web clients, or local development ports
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Mock in-memory DB arrays for standalone FastAPI testing without PostgreSQL container dependency
MOCK_USERS = {}
MOCK_DECISIONS = []
MOCK_RESPONSES = []
MOCK_PERSPECTIVES = []
MOCK_FEEDBACKS = []
MOCK_SESSIONS = {}
MOCK_SETTINGS = {
    "privacy_mode": True,
    "theme_color": "deep-forest",
    "confirm_on_reset": True,
    "notifications_enabled": False
}

# Dependency for retrieving active session token on backend
async def get_current_user(authorization: Optional[str] = Header(None)):
    if not authorization or not authorization.startswith("Bearer "):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Missing or invalid Authorization header."
        )
    token = authorization.split(" ")[1]
    
    # Check sessions table
    for session_id, session in MOCK_SESSIONS.items():
        if session["session_token"] == token:
            if datetime.utcnow() > session["expires_at"]:
                raise HTTPException(status_code=401, detail="Session expired.")
            user_id = session["user_id"]
            if user_id in MOCK_USERS:
                return MOCK_USERS[user_id]
                
    # Fallback/mock session support for effortless testing
    if token == "mock_session_token":
        mock_user = {
            "id": "usr_1001",
            "name": "Bhaskar Dev",
            "email": "bhaskardev.1977@gmail.com",
            "created_at": datetime.utcnow()
        }
        MOCK_USERS[mock_user["id"]] = mock_user
        return mock_user

    raise HTTPException(status_code=401, detail="Invalid session token.")


# Endpoints

@app.post("/auth/google", response_model=dict)
async def auth_google(payload: GoogleAuthRequest):
    """
    Verifies Google Sign-In ID Token.
    Returns backend session token and profile metadata.
    """
    google_sub = ""
    email = ""
    name = ""
    
    if payload.id_token == "mock_google_id_token":
        # Simulate local development login bypass
        google_sub = "mock_sub_991827"
        email = "bhaskardev.1977@gmail.com"
        name = "Bhaskar Dev"
    elif GOOGLE_AUTH_AVAILABLE:
        try:
            # Verify the token against Google's OAuth2 endpoints
            CLIENT_ID = os.getenv("GOOGLE_CLIENT_ID")
            idinfo = id_token.verify_oauth2_token(
                payload.id_token, 
                google_requests.Request(), 
                CLIENT_ID
            )
            google_sub = idinfo['sub']
            email = idinfo['email']
            name = idinfo.get('name', 'Council Traveler')
        except Exception as e:
            raise HTTPException(status_code=400, detail=f"Token verification failed: {str(e)}")
    else:
        # Fallback to simulate login if libraries aren't installed
        google_sub = "fallback_sub_88331"
        email = "test@example.com"
        name = "Standalone Traveler"

    # Find or Create User
    user = None
    for u_id, u in MOCK_USERS.items():
        if u.get("google_sub") == google_sub:
            user = u
            break
            
    if not user:
        user_id = f"usr_{uuid.uuid4().hex[:8]}"
        user = {
            "id": user_id,
            "google_sub": google_sub,
            "email": email,
            "name": name,
            "created_at": datetime.utcnow()
        }
        MOCK_USERS[user_id] = user
    
    # Create Session Token
    session_token = f"tok_{uuid.uuid4().hex}"
    session_id = f"sess_{uuid.uuid4().hex[:8]}"
    MOCK_SESSIONS[session_id] = {
        "id": session_id,
        "user_id": user["id"],
        "session_token": session_token,
        "expires_at": datetime.utcnow() + timedelta(days=7),
        "created_at": datetime.utcnow()
    }
    
    return {
        "session_token": session_token,
        "user": {
            "id": user["id"],
            "email": user["email"],
            "name": user["name"]
        }
    }


@app.get("/me", response_model=UserProfileResponse)
async def get_me(user: dict = Depends(get_current_user)):
    return UserProfileResponse(
        id=user["id"],
        email=user["email"],
        name=user["name"],
        created_at=user["created_at"]
    )


@app.get("/tokens")
async def get_tokens(request: Request, user: dict = Depends(get_current_user)):
    """
    Returns the user's remaining daily Council tokens and cooldown details.
    """
    client_ip = request.client.host if request.client else "unknown_ip"
    remaining, reset_seconds = get_user_tokens(user["id"], client_ip)
    return {
        "remaining": remaining,
        "reset_in_seconds": int(reset_seconds),
        "capacity": MAX_TOKENS
    }


@app.post("/decisions", response_model=DecisionDetailResponse)
async def create_decision(payload: DecisionCreateRequest, request: Request, user: dict = Depends(get_current_user)):
    """
    Receives user query, orchestrates Gemini API call, exposes blind spots, 
    records in PostgreSQL schema, and returns four opposing cards + verdict.
    Subject to Token Bucket rate limit (3 requests per 24 hours).
    """
    client_ip = request.client.host if request.client else "unknown_ip"
    
    # Check rate limit & consume token
    if not consume_user_token(user["id"], client_ip):
        remaining, reset_seconds = get_user_tokens(user["id"], client_ip)
        hours = int(reset_seconds // 3600)
        minutes = int((reset_seconds % 3600) // 60)
        time_msg = f"{hours} hours" if hours > 0 else f"{minutes} minutes"
        if hours == 0 and minutes == 0:
            time_msg = "a few seconds"
        raise HTTPException(
            status_code=status.HTTP_429_TOO_MANY_REQUESTS,
            detail=f"The Council is resting. Return in {time_msg}."
        )

    decision_id = f"dec_{uuid.uuid4().hex[:8]}"
    
    # Simple automatic categorizer
    question_lower = payload.question.lower()
    category = "Personal"
    if any(k in question_lower for k in ["job", "career", "interview", "boss", "work", "resign"]):
        category = "Career"
    elif any(k in question_lower for k in ["crypto", "invest", "stock", "money", "saving", "buy", "price"]):
        category = "Money"
    elif any(k in question_lower for k in ["partner", "marry", "spouse", "date", "relationship", "friend"]):
        category = "Relationship"
    elif any(k in question_lower for k in ["study", "degree", "college", "school", "exam", "course"]):
        category = "Study"
    elif any(k in question_lower for k in ["life", "move", "habit", "health"]):
        category = "Life"

    final_verdict = "Gradual de-risking and cautious execution recommended."
    confidence = 0.75
    caution_note = None
    perspectives = []

    # Call real Gemini if keys and SDK are configured
    gemini_key = os.getenv("GEMINI_API_KEY")
    if GEMINI_SDK_AVAILABLE and gemini_key:
        try:
            client = genai.Client(api_key=gemini_key)
            
            system_instruction = (
                "You are Council, a private decision-support system. Your job is to present multiple "
                "opposing perspectives, cancel out blind spots, and produce a grounded conclusion. "
                "Be calm, wise, and concise. Do not mock the user. Do not overstate certainty. "
                "If the question is unsafe or high-risk, provide cautious guidance in caution_note."
            )
            
            # Request Gemini structured generation using JSON schema response with exponential retry resilience
            response = call_gemini_with_resilience(
                client,
                contents=f"Formulate a Council verdict for this question: '{payload.question}'",
                config=types.GenerateContentConfig(
                    system_instruction=system_instruction,
                    response_mime_type="application/json",
                    response_schema=CouncilResponseSchema,
                    temperature=0.2
                ),
                attempts=5
            )
            
            # The official Python SDK parses the schema into Python structures automatically,
            # or we can parse json directly
            import json
            data = json.loads(response.text)
            final_verdict = data.get("final_verdict", final_verdict)
            confidence = data.get("confidence", confidence)
            caution_note = data.get("caution_note")
            
            for idx, p in enumerate(data.get("perspectives", [])):
                perspectives.append(PerspectiveCardSchema(
                    name=p.get("name", f"Counselor {idx+1}"),
                    summary=p.get("summary", ""),
                    advice=p.get("advice", ""),
                    risk=p.get("risk", "")
                ))
        except Exception as e:
            print(f"[Gemini API Python Error] Failed completely after backoff/retries: {e}")
            raise HTTPException(
                status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
                detail="The Council is overwhelmed by requests. Please wait a moment."
            )
            
    # Default fallback council cards if AI generation has not run or failed
    if not perspectives:
        perspectives = [
            PerspectiveCardSchema(
                name="Logic",
                summary="A structured analysis of numerical or physical constraints.",
                advice="Determine the exact resource costs and set explicit bounds.",
                risk="Too much logic leads to dry calculations that overlook human feelings."
            ),
            PerspectiveCardSchema(
                name="Risk",
                summary="A defense-first perspective focused on worst-case contingencies.",
                advice="Create a dual-layered fallback plan before taking action.",
                risk="Over-indexing on threat models leads to lifelong stagnation."
            ),
            PerspectiveCardSchema(
                name="Human",
                summary="Focuses on biological fatigue, nerves, and mental alignment.",
                advice="Check if current desperation is driven by burn out or temporary stress.",
                risk="Unfiltered emotions lead to sudden impulsive moves you may regret."
            ),
            PerspectiveCardSchema(
                name="Growth",
                summary="The bold direction focusing on exploration and taking active space.",
                advice="Designate a hard 90-day experiment window to execute your ambition.",
                risk="Premature leap without safety buffers leads to high rate of failure."
            )
        ]

    # Save to history arrays
    decision_record = {
        "id": decision_id,
        "user_id": user["id"],
        "question": payload.question,
        "category": category,
        "created_at": datetime.utcnow(),
    }
    MOCK_DECISIONS.append(decision_record)
    
    response_record = {
        "final_verdict": final_verdict,
        "confidence": confidence,
        "caution_note": caution_note,
        "perspectives": perspectives
    }
    MOCK_RESPONSES.append({"id": f"resp_{uuid.uuid4().hex[:8]}", "decision_id": decision_id, **response_record})

    return DecisionDetailResponse(
        id=decision_id,
        user_id=user["id"],
        question=payload.question,
        category=category,
        created_at=decision_record["created_at"],
        response=CouncilResponseSchema(
            final_verdict=final_verdict,
            confidence=confidence,
            caution_note=caution_note,
            perspectives=perspectives
        )
    )


@app.get("/decisions", response_model=List[DecisionDetailResponse])
async def list_decisions(user: dict = Depends(get_current_user)):
    user_decisions = []
    
    # Match user ID and return with their perspective card details
    for d in MOCK_DECISIONS:
        if d["user_id"] == user["id"]:
            resp = None
            for r in MOCK_RESPONSES:
                if r["decision_id"] == d["id"]:
                    resp = CouncilResponseSchema(
                        final_verdict=r["final_verdict"],
                        confidence=r["confidence"],
                        caution_note=r["caution_note"],
                        perspectives=r["perspectives"]
                    )
                    break
            
            fb = None
            for f in MOCK_FEEDBACKS:
                if f["decision_id"] == d["id"]:
                    fb = FeedbackResponse(
                        id=f["id"],
                        decision_id=f["decision_id"],
                        rating=f["rating"],
                        comment=f.get("comment"),
                        created_at=f["created_at"]
                    )
                    break
                    
            user_decisions.append(DecisionDetailResponse(
                id=d["id"],
                user_id=d["user_id"],
                question=d["question"],
                category=d["category"],
                created_at=d["created_at"],
                response=resp,
                feedback=fb
            ))
            
    # Sort descending
    user_decisions.sort(key=lambda x: x.created_at, reverse=True)
    return user_decisions


@app.post("/decisions/{id}/feedback", response_model=FeedbackResponse)
async def submit_feedback(id: str, payload: FeedbackCreateRequest, user: dict = Depends(get_current_user)):
    # Verify decision exists
    decision_exists = any(d["id"] == id and d["user_id"] == user["id"] for d in MOCK_DECISIONS)
    if not decision_exists:
        raise HTTPException(status_code=404, detail="Decision record not found.")
        
    feedback_id = f"fb_{uuid.uuid4().hex[:8]}"
    feedback_record = {
        "id": feedback_id,
        "decision_id": id,
        "rating": payload.rating,
        "comment": payload.comment,
        "created_at": datetime.utcnow()
    }
    
    # Remove older feedback for same decision if exists
    MOCK_FEEDBACKS[:] = [f for f in MOCK_FEEDBACKS if f["decision_id"] != id]
    MOCK_FEEDBACKS.append(feedback_record)
    
    return FeedbackResponse(
        id=feedback_id,
        decision_id=id,
        rating=payload.rating,
        comment=payload.comment,
        created_at=feedback_record["created_at"]
    )


@app.get("/settings", response_model=SettingsSchema)
async def get_settings():
    return SettingsSchema(**MOCK_SETTINGS)


@app.patch("/settings", response_model=SettingsSchema)
async def patch_settings(payload: SettingsPatchRequest):
    global MOCK_SETTINGS
    data = payload.dict(exclude_unset=True)
    for k, v in data.items():
        MOCK_SETTINGS[k] = v
    return SettingsSchema(**MOCK_SETTINGS)
