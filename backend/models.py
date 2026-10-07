from datetime import datetime
from typing import List, Optional
from sqlalchemy import Column, String, Integer, Float, DateTime, ForeignKey, Boolean, Text
from sqlalchemy.orm import declarative_base, relationship

Base = declarative_base()

class User(Base):
    __tablename__ = "users"
    
    id = Column(String, primary_key=True, index=True)
    google_sub = Column(String, unique=True, index=True, nullable=False)
    email = Column(String, unique=True, index=True, nullable=False)
    name = Column(String, nullable=False)
    created_at = Column(DateTime, default=datetime.utcnow)
    
    decisions = relationship("Decision", back_populates="user", cascade="all, delete-orphan")
    sessions = relationship("Session", back_populates="user", cascade="all, delete-orphan")


class Decision(Base):
    __tablename__ = "decisions"
    
    id = Column(String, primary_key=True, index=True)
    user_id = Column(String, ForeignKey("users.id", ondelete="CASCADE"), nullable=False)
    question = Column(Text, nullable=False)
    category = Column(String, nullable=False)
    created_at = Column(DateTime, default=datetime.utcnow)
    
    user = relationship("User", back_populates="decisions")
    response = relationship("CouncilResponse", uselist=False, back_populates="decision", cascade="all, delete-orphan")
    feedback = relationship("Feedback", uselist=False, back_populates="decision", cascade="all, delete-orphan")


class CouncilResponse(Base):
    __tablename__ = "council_responses"
    
    id = Column(String, primary_key=True, index=True)
    decision_id = Column(String, ForeignKey("decisions.id", ondelete="CASCADE"), unique=True, nullable=False)
    final_verdict = Column(Text, nullable=False)
    confidence = Column(Float, nullable=False)
    caution_note = Column(Text, nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)
    
    decision = relationship("Decision", back_populates="response")
    perspectives = relationship("PerspectiveCard", back_populates="council_response", cascade="all, delete-orphan")


class PerspectiveCard(Base):
    __tablename__ = "perspective_cards"
    
    id = Column(String, primary_key=True, index=True)
    council_response_id = Column(String, ForeignKey("council_responses.id", ondelete="CASCADE"), nullable=False)
    name = Column(String, nullable=False)  # Logic, Risk, Human, Growth
    summary = Column(Text, nullable=False)
    advice = Column(Text, nullable=False)
    risk = Column(Text, nullable=False)
    
    council_response = relationship("CouncilResponse", back_populates="perspectives")


class Feedback(Base):
    __tablename__ = "feedback"
    
    id = Column(String, primary_key=True, index=True)
    decision_id = Column(String, ForeignKey("decisions.id", ondelete="CASCADE"), unique=True, nullable=False)
    rating = Column(Boolean, nullable=False)  # True = helpful, False = unhelpful
    comment = Column(Text, nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)
    
    decision = relationship("Decision", back_populates="feedback")


class Session(Base):
    __tablename__ = "sessions"
    
    id = Column(String, primary_key=True, index=True)
    user_id = Column(String, ForeignKey("users.id", ondelete="CASCADE"), nullable=False)
    session_token = Column(String, unique=True, index=True, nullable=False)
    expires_at = Column(DateTime, nullable=False)
    created_at = Column(DateTime, default=datetime.utcnow)
    
    user = relationship("User", back_populates="sessions")
