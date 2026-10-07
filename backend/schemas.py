from pydantic import BaseModel, EmailStr, Field
from typing import List, Optional
from datetime import datetime

# Auth Schemas
class GoogleAuthRequest(BaseModel):
    id_token: str = Field(..., description="Google ID Token from mobile client")

class UserProfileResponse(BaseModel):
    id: str
    email: EmailStr
    name: str
    created_at: datetime

    class Config:
        from_attributes = True

# Decision Intake
class DecisionCreateRequest(BaseModel):
    question: str = Field(..., min_length=1, max_length=1000)

# Perspective Card representation
class PerspectiveCardSchema(BaseModel):
    name: str  # 'Logic', 'Risk', 'Human', 'Growth'
    summary: str
    advice: str
    risk: str

    class Config:
        from_attributes = True

# Complete Council Verdict Structure
class CouncilResponseSchema(BaseModel):
    final_verdict: str
    confidence: float
    caution_note: Optional[str] = None
    perspectives: List[PerspectiveCardSchema]

    class Config:
        from_attributes = True

# Feedback Intake
class FeedbackCreateRequest(BaseModel):
    rating: bool  # True for helpful, False for unhelpful
    comment: Optional[str] = None

class FeedbackResponse(BaseModel):
    id: str
    decision_id: str
    rating: bool
    comment: Optional[str]
    created_at: datetime

    class Config:
        from_attributes = True

# Complete Decision Detail Output
class DecisionDetailResponse(BaseModel):
    id: str
    user_id: str
    question: str
    category: str
    created_at: datetime
    response: Optional[CouncilResponseSchema] = None
    feedback: Optional[FeedbackResponse] = None

    class Config:
        from_attributes = True

# Settings Schemas
class SettingsSchema(BaseModel):
    privacy_mode: bool = True
    theme_color: str = "deep-forest"
    confirm_on_reset: bool = True
    notifications_enabled: bool = False

class SettingsPatchRequest(BaseModel):
    privacy_mode: Optional[bool] = None
    theme_color: Optional[str] = None
    confirm_on_reset: Optional[bool] = None
    notifications_enabled: Optional[bool] = None
