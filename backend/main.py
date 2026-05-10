from fastapi import FastAPI, Header, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
import requests
import os
import hashlib
import hmac
import secrets
import base64
import time
from dotenv import load_dotenv
from backend.database import Base, engine, ensure_schema_updates
from backend.database import SessionLocal
from fastapi import Depends
from sqlalchemy import func, or_
from sqlalchemy.orm import Session
import re
from backend.database import AppUser, ChatMessage, DirectConversation, DirectMessage, FounderProfile, InvestmentPlan, InvestorProfile, InvestorRequest, MentorProfile, MentorRequest, ProgressUpdate, SavedMatch
import json

load_dotenv()


API_URL = "https://router.huggingface.co/v1/chat/completions"
HF_TOKEN = os.getenv("HF_TOKEN")
ENVIRONMENT = os.getenv("ENVIRONMENT", "development").lower()
ALLOWED_ORIGINS = [
    origin.strip()
    for origin in os.getenv(
        "ALLOWED_ORIGINS",
        "http://localhost:3000,http://127.0.0.1:3000",
    ).split(",")
    if origin.strip()
]
ALLOW_ADMIN_SIGNUP = os.getenv("ALLOW_ADMIN_SIGNUP", "false").lower() == "true"
AUTH_SECRET = os.getenv("AUTH_SECRET", "founder-ai-development-auth-secret")
AUTH_TOKEN_TTL_SECONDS = int(os.getenv("AUTH_TOKEN_TTL_SECONDS", str(60 * 60 * 24 * 7)))
headers = {
    "Authorization": f"Bearer {HF_TOKEN}",
    "Content-Type": "application/json"
}


class SignupRequest(BaseModel):
    email: str
    password: str
    full_name: str | None = None
    role: str


class LoginRequest(BaseModel):
    email: str
    password: str


class FounderProfileRequest(BaseModel):
    founder_name: str | None = None
    startup_name: str | None = None
    experience: str | None = None
    industry: str | None = None
    stage: str | None = None
    idea: str | None = None
    problem: str | None = None
    solution: str | None = None
    target_customer: str | None = None
    business_model: str | None = None
    traction: str | None = None
    revenue: str | None = None
    team_size: str | None = None
    website: str | None = None
    pitch_deck_url: str | None = None
    location: str | None = None
    funding_need: str | None = None


class InvestorProfileRequest(BaseModel):
    investor_name: str | None = None
    firm: str | None = None
    role_title: str | None = None
    location: str | None = None
    bio: str | None = None
    website: str | None = None


class InvestmentPlanRequest(BaseModel):
    plan_name: str | None = None
    sectors: str | None = None
    stages: str | None = None
    ticket_min: str | None = None
    ticket_max: str | None = None
    geography: str | None = None
    thesis: str | None = None
    interest_level: str | None = None


class MentorProfileRequest(BaseModel):
    mentor_name: str | None = None
    role_title: str | None = None
    company: str | None = None
    location: str | None = None
    bio: str | None = None
    expertise: str | None = None
    sectors: str | None = None
    stages: str | None = None
    experience_years: str | None = None
    availability: str | None = None
    session_style: str | None = None
    investor_network: str | None = None
    website: str | None = None
    linkedin: str | None = None
    contact_email: str | None = None
    contact_note: str | None = None


class MentorRequestCreate(BaseModel):
    mentor_user_id: int
    message: str | None = None


class MentorRequestUpdate(BaseModel):
    status: str
    mentor_response: str | None = None
    meeting_link: str | None = None


class InvestorRequestCreate(BaseModel):
    investor_user_id: int
    message: str | None = None


class InvestorRequestUpdate(BaseModel):
    status: str
    investor_response: str | None = None
    meeting_link: str | None = None


class ProgressUpdateRequest(BaseModel):
    title: str | None = None
    traction: str | None = None
    blockers: str | None = None
    asks: str | None = None
    next_milestone: str | None = None
    confidence: str | None = None


class ChatRequest(BaseModel):
    user_input: str
    user_id: int | None = None
    role: str | None = None


class DirectConversationRequest(BaseModel):
    participant_user_id: int


class DirectMessageRequest(BaseModel):
    content: str


class SavedMatchRequest(BaseModel):
    founder_user_id: int
    investor_user_id: int
    plan_id: int | None = None
    status: str | None = None
    notes: str | None = None


class SavedMatchUpdateRequest(BaseModel):
    status: str | None = None
    notes: str | None = None


class AdminFounderReviewRequest(BaseModel):
    admin_review_status: str | None = None
    admin_review_note: str | None = None
    evaluation_decision: str | None = None


VALID_ROLES = {"founder", "investor", "mentor", "admin"}


def normalize_email(email):
    return email.strip().lower()


def hash_password(password, salt=None):
    salt = salt or secrets.token_hex(16)
    password_hash = hashlib.pbkdf2_hmac(
        "sha256",
        password.encode("utf-8"),
        salt.encode("utf-8"),
        100_000,
    ).hex()
    return f"{salt}${password_hash}"


def verify_password(password, stored_hash):
    try:
        salt, expected_hash = stored_hash.split("$", 1)
    except ValueError:
        return False

    candidate_hash = hash_password(password, salt).split("$", 1)[1]
    return hmac.compare_digest(candidate_hash, expected_hash)


def user_payload(user):
    return {
        "id": user.id,
        "email": user.email,
        "full_name": user.full_name,
        "role": user.role,
    }


def auth_payload(user):
    return {**user_payload(user), "token": create_auth_token(user)}


def create_auth_token(user):
    payload = {
        "sub": user.id,
        "role": user.role,
        "exp": int(time.time()) + AUTH_TOKEN_TTL_SECONDS,
    }
    payload_bytes = json.dumps(payload, separators=(",", ":"), sort_keys=True).encode("utf-8")
    payload_part = base64.urlsafe_b64encode(payload_bytes).decode("utf-8").rstrip("=")
    signature = hmac.new(AUTH_SECRET.encode("utf-8"), payload_part.encode("utf-8"), hashlib.sha256).digest()
    signature_part = base64.urlsafe_b64encode(signature).decode("utf-8").rstrip("=")
    return f"{payload_part}.{signature_part}"


def decode_auth_token(token):
    try:
        payload_part, signature_part = token.split(".", 1)
        expected_signature = hmac.new(
            AUTH_SECRET.encode("utf-8"),
            payload_part.encode("utf-8"),
            hashlib.sha256,
        ).digest()
        actual_signature = base64.urlsafe_b64decode(signature_part + "=" * (-len(signature_part) % 4))
        if not hmac.compare_digest(actual_signature, expected_signature):
            raise ValueError("Invalid signature")

        payload_bytes = base64.urlsafe_b64decode(payload_part + "=" * (-len(payload_part) % 4))
        payload = json.loads(payload_bytes.decode("utf-8"))
        if int(payload.get("exp", 0)) < int(time.time()):
            raise ValueError("Token expired")
        return payload
    except (ValueError, json.JSONDecodeError, TypeError):
        raise HTTPException(status_code=401, detail="Invalid or expired session")


def model_payload(model, fields):
    return {"id": model.id, **{field: getattr(model, field) for field in fields}}


def founder_profile_payload(profile):
    return model_payload(
        profile,
        [
            "user_id",
            "founder_name",
            "startup_name",
            "experience",
            "industry",
            "stage",
            "idea",
            "problem",
            "solution",
            "target_customer",
            "business_model",
            "traction",
            "revenue",
            "team_size",
            "website",
            "pitch_deck_url",
            "location",
            "funding_need",
            "evaluation_result",
            "evaluation_decision",
            "evaluation_score",
            "idea_score",
            "market_score",
            "team_score",
            "traction_score",
            "business_model_score",
            "investment_readiness_score",
            "evaluation_strengths",
            "evaluation_risks",
            "evaluation_next_steps",
            "evaluation_summary",
            "evaluation_confidence",
            "human_review_required",
            "fairness_note",
            "programme_track",
            "seven_day_plan",
            "thirty_day_plan",
            "investor_readiness_checklist",
            "escalation_reason",
            "admin_review_status",
            "admin_review_note",
        ],
    )


def founder_public_payload(profile):
    payload = model_payload(
        profile,
        [
            "user_id",
            "founder_name",
            "startup_name",
            "industry",
            "stage",
            "idea",
            "problem",
            "solution",
            "target_customer",
            "business_model",
            "traction",
            "location",
            "funding_need",
            "website",
            "evaluation_score",
            "investment_readiness_score",
            "evaluation_summary",
        ],
    )
    payload.update(
        {
            "decision": profile.evaluation_decision or "Pending",
            "score_value": profile.evaluation_score or 0,
            "summary": profile.evaluation_summary,
        }
    )
    return payload


def investment_plan_payload(plan):
    return model_payload(
        plan,
        [
            "user_id",
            "plan_name",
            "sectors",
            "stages",
            "ticket_min",
            "ticket_max",
            "geography",
            "thesis",
            "interest_level",
        ],
    )


def investment_plan_public_payload(plan):
    return model_payload(
        plan,
        [
            "plan_name",
            "sectors",
            "stages",
            "ticket_min",
            "ticket_max",
            "geography",
            "thesis",
            "interest_level",
        ],
    )


def investor_public_payload(profile, plans, request=None):
    primary_plan = plans[0] if plans else None
    payload = {
        "id": profile.id,
        "user_id": profile.user_id,
        "name": profile.investor_name,
        "firm": profile.firm,
        "role_title": profile.role_title,
        "location": profile.location,
        "bio": profile.bio,
        "website": profile.website,
        "sector": primary_plan.sectors if primary_plan else "",
        "stage": primary_plan.stages if primary_plan else "",
        "interest": primary_plan.interest_level if primary_plan else "",
        "plans": [investment_plan_public_payload(plan) for plan in plans],
    }
    payload["request"] = investor_request_payload(request) if request else None
    return payload


def investor_request_payload(request, founder=None, investor=None, plans=None):
    payload = {
        "id": request.id,
        "founder_user_id": request.founder_user_id,
        "investor_user_id": request.investor_user_id,
        "message": request.message,
        "status": request.status or "Pending",
        "investor_response": request.investor_response,
        "meeting_link": request.meeting_link,
        "created_at": request.created_at,
        "updated_at": request.updated_at,
    }
    if founder:
        payload["founder"] = founder_public_payload(founder)
    if investor:
        payload["investor"] = investor_public_payload(investor, plans or [])
    return payload


def mentor_profile_payload(profile, include_contact=False, request=None):
    payload = model_payload(
        profile,
        [
            "user_id",
            "mentor_name",
            "role_title",
            "company",
            "location",
            "bio",
            "expertise",
            "sectors",
            "stages",
            "experience_years",
            "availability",
            "session_style",
            "investor_network",
            "website",
            "linkedin",
        ],
    )
    payload["request"] = mentor_request_payload(request) if request else None
    payload["contact_visible"] = include_contact
    if include_contact:
        payload["contact_email"] = profile.contact_email
        payload["contact_note"] = profile.contact_note
    return payload


def mentor_request_payload(request, founder=None, mentor=None, include_contact=False):
    payload = {
        "id": request.id,
        "founder_user_id": request.founder_user_id,
        "mentor_user_id": request.mentor_user_id,
        "message": request.message,
        "status": request.status or "Pending",
        "mentor_response": request.mentor_response,
        "meeting_link": request.meeting_link,
        "created_at": request.created_at,
        "updated_at": request.updated_at,
    }
    if founder:
        payload["founder"] = founder_public_payload(founder)
    if mentor:
        payload["mentor"] = mentor_profile_payload(mentor, include_contact=include_contact)
    return payload


def progress_update_payload(update):
    return model_payload(
        update,
        [
            "user_id",
            "title",
            "traction",
            "blockers",
            "asks",
            "next_milestone",
            "confidence",
            "created_at",
        ],
    )


def get_user_or_404(user_id, db):
    user = db.query(AppUser).filter(AppUser.id == user_id).first()
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    return user


def direct_pair(user_id: int, participant_user_id: int):
    if user_id == participant_user_id:
        raise HTTPException(status_code=400, detail="You cannot create a chat with yourself")
    return tuple(sorted([user_id, participant_user_id]))


def user_display_payload(user, db: Session):
    payload = user_payload(user)
    if user.role == "founder":
        profile = db.query(FounderProfile).filter(FounderProfile.user_id == user.id).first()
        payload["display_name"] = profile.startup_name or profile.founder_name or user.full_name or user.email if profile else user.full_name or user.email
        payload["headline"] = "Founder"
        payload["detail"] = profile.industry if profile else None
    elif user.role == "investor":
        profile = db.query(InvestorProfile).filter(InvestorProfile.user_id == user.id).first()
        payload["display_name"] = profile.firm or profile.investor_name or user.full_name or user.email if profile else user.full_name or user.email
        payload["headline"] = "Investor"
        payload["detail"] = profile.role_title if profile else None
    elif user.role == "mentor":
        profile = db.query(MentorProfile).filter(MentorProfile.user_id == user.id).first()
        payload["display_name"] = profile.mentor_name or user.full_name or user.email if profile else user.full_name or user.email
        payload["headline"] = "Mentor"
        payload["detail"] = profile.role_title if profile else None
    else:
        payload["display_name"] = user.full_name or user.email
        payload["headline"] = "Admin"
        payload["detail"] = None
    return payload


def accepted_mentor_request_exists(founder_user_id: int, mentor_user_id: int, db: Session):
    return (
        db.query(MentorRequest)
        .filter(
            MentorRequest.founder_user_id == founder_user_id,
            MentorRequest.mentor_user_id == mentor_user_id,
            MentorRequest.status == "Accepted",
        )
        .first()
        is not None
    )


def accepted_investor_request_exists(founder_user_id: int, investor_user_id: int, db: Session):
    return (
        db.query(InvestorRequest)
        .filter(
            InvestorRequest.founder_user_id == founder_user_id,
            InvestorRequest.investor_user_id == investor_user_id,
            InvestorRequest.status == "Accepted",
        )
        .first()
        is not None
    )


def can_start_direct_chat(current_user, participant, db: Session):
    if current_user.role == "admin" or participant.role == "admin":
        return False

    pair = {current_user.role, participant.role}
    if current_user.role == "mentor" and participant.role in {"founder", "investor"}:
        return True
    if current_user.role == "investor" and participant.role == "mentor":
        return True
    if current_user.role == "investor" and participant.role == "founder":
        return accepted_investor_request_exists(participant.id, current_user.id, db)
    if current_user.role == "founder" and participant.role == "mentor":
        return accepted_mentor_request_exists(current_user.id, participant.id, db)
    if current_user.role == "founder" and participant.role == "investor":
        return accepted_investor_request_exists(current_user.id, participant.id, db)
    return False


def can_view_direct_conversation(current_user, participant, db: Session):
    if current_user.role == "admin" or participant.role == "admin":
        return False

    pair = {current_user.role, participant.role}
    if pair == {"founder", "investor"}:
        founder_id = current_user.id if current_user.role == "founder" else participant.id
        investor_id = current_user.id if current_user.role == "investor" else participant.id
        return accepted_investor_request_exists(founder_id, investor_id, db)

    return pair in [{"founder", "mentor"}, {"investor", "mentor"}]


def require_conversation_participant(conversation, current_user):
    if current_user.id not in {conversation.user_one_id, conversation.user_two_id}:
        raise HTTPException(status_code=403, detail="You do not have access to this chat")


def require_conversation_visible(conversation, current_user, db: Session):
    participant_id = conversation.user_two_id if conversation.user_one_id == current_user.id else conversation.user_one_id
    participant = get_user_or_404(participant_id, db)
    if not can_view_direct_conversation(current_user, participant, db):
        raise HTTPException(status_code=403, detail="This chat is not available yet")


def direct_message_payload(message):
    return {
        "id": message.id,
        "conversation_id": message.conversation_id,
        "sender_user_id": message.sender_user_id,
        "content": message.content,
        "created_at": message.created_at,
    }


def direct_conversation_payload(conversation, current_user, db: Session):
    participant_id = conversation.user_two_id if conversation.user_one_id == current_user.id else conversation.user_one_id
    participant = db.query(AppUser).filter(AppUser.id == participant_id).first()
    latest = (
        db.query(DirectMessage)
        .filter(DirectMessage.conversation_id == conversation.id)
        .order_by(DirectMessage.created_at.desc(), DirectMessage.id.desc())
        .first()
    )
    return {
        "id": conversation.id,
        "participant": user_display_payload(participant, db) if participant else None,
        "latest_message": direct_message_payload(latest) if latest else None,
        "created_at": conversation.created_at,
        "updated_at": conversation.updated_at,
    }


def extract_ai_content(result):
    try:
        return result["choices"][0]["message"]["content"]
    except (KeyError, IndexError, TypeError):
        return None


def parse_json_response(content):
    try:
        return json.loads(content)
    except (json.JSONDecodeError, TypeError):
        pass

    match = re.search(r"\{.*\}", content or "", re.DOTALL)
    if not match:
        return None

    try:
        return json.loads(match.group(0))
    except json.JSONDecodeError:
        return None


def fallback_founder_evaluation(profile):
    required_fields = [
        profile.idea,
        profile.problem,
        profile.solution,
        profile.target_customer,
        profile.business_model,
        profile.traction,
        profile.revenue,
        profile.team_size,
    ]
    completeness = sum(1 for field in required_fields if field)
    traction_signal = bool(profile.traction or profile.revenue)
    team_signal = bool(profile.team_size and profile.team_size.strip() not in {"0", "1"})

    overall = min(10, 3 + completeness)
    traction_score = 6 if traction_signal else 2
    team_score = 6 if team_signal else 4
    readiness = min(10, round((overall + traction_score + team_score) / 3))
    decision = "Approved" if readiness >= 8 else "Needs Improvement" if readiness >= 4 else "Rejected"

    return {
        "overall_score": overall,
        "idea_score": 7 if profile.idea else 3,
        "market_score": 6 if profile.target_customer else 3,
        "team_score": team_score,
        "traction_score": traction_score,
        "business_model_score": 6 if profile.business_model else 3,
        "investment_readiness_score": readiness,
        "decision": decision,
        "summary": f"{profile.startup_name or 'This startup'} has enough profile data for an initial review, but should keep strengthening evidence before major investor outreach.",
        "strengths": [
            "Founder has described the core problem and solution.",
            "The profile gives enough context for programme triage.",
        ],
        "risks": [
            "Investor readiness depends on clearer traction evidence.",
            "Human review should check assumptions before any final decision.",
        ],
        "next_steps": [
            "Interview 5 target customers and write down repeated pain points.",
            "Turn the current business model into a simple pricing test.",
            "Prepare a one-page investor narrative with problem, traction and ask.",
        ],
        "confidence": "Medium",
        "human_review_required": "Yes",
        "fairness_note": "Human review should focus on venture evidence and avoid over-weighting background, network or credentials.",
        "programme_track": "Investor readiness sprint" if readiness >= 6 else "Validation sprint",
        "seven_day_plan": [
            "Define one measurable validation question.",
            "Speak with 5 target customers.",
            "Update the founder profile with evidence and objections.",
        ],
        "thirty_day_plan": [
            "Run a small acquisition or waitlist test.",
            "Create a lightweight pitch deck.",
            "Request mentor review before investor introductions.",
        ],
        "investor_readiness_checklist": [
            "Clear customer pain",
            "Evidence of demand",
            "Simple business model",
            "Specific funding ask",
            "Risks and mitigations",
        ],
        "escalation_reason": "Human mentor review recommended before investment decision.",
    }


def ai_match(founder, investor):

    prompt = f"""
You are an expert startup investment matching AI.

Decide how well this founder matches this investor.

Return ONLY valid JSON:

{{
  "match_score": number (0-100),
  "reason": "short explanation",
  "decision": "Strong Match / Good Match / Weak Match"
}}

---

Founder:
Idea: {founder.idea}
Industry: {founder.industry}
Stage: {founder.stage}
AI Score: {founder.score}

---

Investor:
Name: {investor.name}
Firm: {investor.firm}
Sector: {investor.sector}
Stage preference: {investor.stage}
Interest level: {investor.interest}
"""

    result = query_hf(prompt)

    content = extract_ai_content(result)
    match = parse_json_response(content)

    try:
        score = int(match.get("match_score", 0))
    except (AttributeError, TypeError, ValueError):
        score = 0

    if not match:
        return {
            "match_score": 0,
            "reason": "AI parsing failed",
            "decision": "Weak Match"
        }

    return {
        "match_score": max(0, min(score, 100)),
        "reason": match.get("reason", "No reason provided"),
        "decision": match.get("decision", "Weak Match")
    }


def extract_score(text):
    try:
        match = re.search(r"Score:\s*(\d+)", text or "")
        return int(match.group(1)) if match else 0
    except (AttributeError, ValueError):
        return 0


def extract_decision(text):
    if "Approved" in (text or ""):
        return "Approved"
    if "Rejected" in (text or ""):
        return "Rejected"
    if "Needs Improvement" in (text or ""):
        return "Needs Improvement"
    return "Pending"


def evaluate_founder_profile(profile):
    prompt = f"""
You are an expert startup mentor and investor-readiness evaluator.

Evaluate this founder and startup for both startup quality and investor readiness.

Return ONLY valid JSON in this exact shape:

{{
  "overall_score": number from 0 to 10,
  "idea_score": number from 0 to 10,
  "market_score": number from 0 to 10,
  "team_score": number from 0 to 10,
  "traction_score": number from 0 to 10,
  "business_model_score": number from 0 to 10,
  "investment_readiness_score": number from 0 to 10,
  "decision": "Approved" or "Needs Improvement" or "Rejected",
  "summary": "short summary",
  "strengths": ["point 1", "point 2"],
  "risks": ["point 1", "point 2"],
  "next_steps": ["action 1", "action 2", "action 3"],
  "confidence": "High" or "Medium" or "Low",
  "human_review_required": "Yes" or "No",
  "fairness_note": "short note on what a human should check so the AI does not over-weight background, network, school, accent, geography or privilege signals",
  "programme_track": "Validation sprint" or "Product sprint" or "Investor readiness sprint" or "Growth sprint",
  "seven_day_plan": ["specific action 1", "specific action 2", "specific action 3"],
  "thirty_day_plan": ["specific milestone 1", "specific milestone 2", "specific milestone 3"],
  "investor_readiness_checklist": ["check 1", "check 2", "check 3", "check 4"],
  "escalation_reason": "why a human mentor/admin should review, or 'No escalation needed'"
}}

Founder Details:
Founder: {profile.founder_name}
Startup: {profile.startup_name}
Idea: {profile.idea}
Problem: {profile.problem}
Solution: {profile.solution}
Target Customer: {profile.target_customer}
Experience: {profile.experience}
Industry: {profile.industry}
Stage: {profile.stage}
Business Model: {profile.business_model}
Traction: {profile.traction}
Revenue: {profile.revenue}
Team Size: {profile.team_size}
Location: {profile.location}
Funding Need: {profile.funding_need}
Website: {profile.website}
Pitch Deck: {profile.pitch_deck_url}
"""

    result = query_hf(prompt)
    ai_response = extract_ai_content(result)

    if not ai_response:
        return json.dumps(fallback_founder_evaluation(profile), indent=2)

    return ai_response


def clamp_score(value):
    try:
        score = int(round(float(value)))
    except (TypeError, ValueError):
        return 0
    return max(0, min(score, 10))


def normalize_list(value):
    if isinstance(value, list):
        return "\n".join(f"- {item}" for item in value)
    return value or ""


def apply_structured_evaluation(profile, ai_response):
    evaluation = parse_json_response(ai_response) or {}

    if not evaluation:
        profile.evaluation_result = ai_response
        profile.evaluation_decision = extract_decision(ai_response)
        profile.evaluation_score = extract_score(ai_response)
        return

    profile.evaluation_result = json.dumps(evaluation, indent=2)
    profile.evaluation_decision = evaluation.get("decision", "Pending")
    profile.evaluation_score = clamp_score(evaluation.get("overall_score"))
    profile.idea_score = clamp_score(evaluation.get("idea_score"))
    profile.market_score = clamp_score(evaluation.get("market_score"))
    profile.team_score = clamp_score(evaluation.get("team_score"))
    profile.traction_score = clamp_score(evaluation.get("traction_score"))
    profile.business_model_score = clamp_score(evaluation.get("business_model_score"))
    profile.investment_readiness_score = clamp_score(evaluation.get("investment_readiness_score"))
    profile.evaluation_summary = evaluation.get("summary", "")
    profile.evaluation_strengths = normalize_list(evaluation.get("strengths"))
    profile.evaluation_risks = normalize_list(evaluation.get("risks"))
    profile.evaluation_next_steps = normalize_list(evaluation.get("next_steps"))
    profile.evaluation_confidence = evaluation.get("confidence", "Medium")
    profile.human_review_required = evaluation.get("human_review_required", "Yes")
    profile.fairness_note = evaluation.get(
        "fairness_note",
        "Human review should confirm the recommendation is based on venture evidence, not privilege signals.",
    )
    profile.programme_track = evaluation.get("programme_track", "Validation sprint")
    profile.seven_day_plan = normalize_list(evaluation.get("seven_day_plan"))
    profile.thirty_day_plan = normalize_list(evaluation.get("thirty_day_plan"))
    profile.investor_readiness_checklist = normalize_list(evaluation.get("investor_readiness_checklist"))
    profile.escalation_reason = evaluation.get("escalation_reason", "Human mentor review recommended.")


def split_terms(value):
    return {
        item.strip().lower()
        for item in re.split(r"[,/;|]", value or "")
        if item.strip()
    }


def text_contains_any(text, terms):
    haystack = (text or "").lower()
    return any(term and term in haystack for term in terms)


def parse_money(value):
    if not value:
        return None

    match = re.search(r"(\d+(?:\.\d+)?)", value.replace(",", ""))
    if not match:
        return None

    amount = float(match.group(1))
    lowered = value.lower()
    if "m" in lowered or "million" in lowered:
        amount *= 1_000_000
    elif "k" in lowered or "thousand" in lowered:
        amount *= 1_000
    return amount


def plan_match_score(founder, plan):
    score = 0
    reasons = []
    sector_terms = split_terms(plan.sectors)
    stage_terms = split_terms(plan.stages)
    geography_terms = split_terms(plan.geography)
    founder_text = " ".join(
        [
            founder.industry or "",
            founder.idea or "",
            founder.problem or "",
            founder.solution or "",
            founder.target_customer or "",
        ]
    )

    if sector_terms and text_contains_any(founder_text, sector_terms):
        score += 30
        reasons.append("Sector focus overlaps with the founder profile.")
    if stage_terms and text_contains_any(founder.stage, stage_terms):
        score += 20
        reasons.append("Stage preference fits the startup stage.")
    if geography_terms and (
        "anywhere" in geography_terms
        or "uk" in geography_terms
        or text_contains_any(founder.location, geography_terms)
    ):
        score += 15
        reasons.append("Geography is compatible.")

    funding_need = parse_money(founder.funding_need)
    ticket_min = parse_money(plan.ticket_min)
    ticket_max = parse_money(plan.ticket_max)
    if funding_need and (ticket_min or ticket_max):
        lower_ok = ticket_min is None or funding_need >= ticket_min
        upper_ok = ticket_max is None or funding_need <= ticket_max
        if lower_ok and upper_ok:
            score += 15
            reasons.append("Funding need is in the investment ticket range.")

    readiness = founder.investment_readiness_score or founder.evaluation_score or 0
    score += min(readiness * 2, 20)
    if readiness >= 7:
        reasons.append("AI evaluation shows strong investor readiness.")
    elif readiness:
        reasons.append("Founder has partial readiness evidence but may need preparation.")

    if not reasons:
        reasons.append("No strong thesis overlap yet; review manually if the founder is strategically relevant.")

    return min(score, 100), reasons


def match_decision(score):
    if score >= 80:
        return "Strong Match"
    if score >= 60:
        return "Good Match"
    if score >= 40:
        return "Possible Match"
    return "Low Match"


def build_match_payload(founder, investor, plan, score, reasons):
    intro_angle = (
        f"Lead with {founder.startup_name or 'the startup'}'s {founder.industry or 'sector'} focus, "
        f"then address traction and readiness gaps directly."
    )
    investor_concerns = []
    if (founder.traction_score or 0) < 5:
        investor_concerns.append("Traction evidence may be too light for immediate investment.")
    if (founder.business_model_score or 0) < 5:
        investor_concerns.append("Business model needs clearer pricing or revenue logic.")
    if not investor_concerns:
        investor_concerns.append("Investor should still validate market evidence and founder execution capacity.")

    categories = build_match_categories(founder, plan, reasons)
    improvement_tips = build_match_improvement_tips(founder, plan, categories, investor_concerns)

    return {
        "founder": founder_profile_payload(founder),
        "investor": {
            "id": investor.id,
            "user_id": investor.user_id,
            "name": investor.investor_name,
            "firm": investor.firm,
            "role_title": investor.role_title,
            "location": investor.location,
            "bio": investor.bio,
            "website": investor.website,
        },
        "plan": None if not plan else investment_plan_payload(plan),
        "match_score": score,
        "match_percentage": score,
        "decision": match_decision(score),
        "reasons": reasons,
        "reason": " ".join(reasons),
        "match_categories": categories,
        "intro_angle": intro_angle,
        "investor_concerns": investor_concerns,
        "match_confidence": "High" if score >= 75 else "Medium" if score >= 45 else "Low",
        "founder_preparation": [
            "Prepare a short traction proof point.",
            "Clarify the funding ask and how it will be used.",
            "Address the top risk from the AI evaluation before outreach.",
        ],
        "improvement_tips": improvement_tips,
    }


def match_payload_for_role(match, current_user_role, founder, investor, plans):
    if current_user_role == "admin":
        return match

    match = {**match}
    match["founder"] = founder_public_payload(founder)
    match["investor"] = investor_public_payload(investor, plans)
    return match


def build_match_categories(founder, plan, reasons):
    if not plan:
        readiness = founder.investment_readiness_score or founder.evaluation_score or 0
        return [
            {
                "label": "Investor plan",
                "status": "Needs data",
                "detail": "Investor has not added a plan yet, so the match is ranked mostly by founder readiness.",
            },
            {
                "label": "Readiness",
                "status": "Strong" if readiness >= 7 else "Developing",
                "detail": f"Founder readiness score is {readiness}/10.",
            },
        ]

    sector_terms = split_terms(plan.sectors)
    stage_terms = split_terms(plan.stages)
    geography_terms = split_terms(plan.geography)
    founder_text = " ".join(
        [
            founder.industry or "",
            founder.idea or "",
            founder.problem or "",
            founder.solution or "",
            founder.target_customer or "",
        ]
    )
    funding_need = parse_money(founder.funding_need)
    ticket_min = parse_money(plan.ticket_min)
    ticket_max = parse_money(plan.ticket_max)
    readiness = founder.investment_readiness_score or founder.evaluation_score or 0

    sector_ok = bool(sector_terms and text_contains_any(founder_text, sector_terms))
    stage_ok = bool(stage_terms and text_contains_any(founder.stage, stage_terms))
    geography_ok = bool(
        geography_terms
        and (
            "anywhere" in geography_terms
            or "uk" in geography_terms
            or text_contains_any(founder.location, geography_terms)
        )
    )
    ticket_ok = bool(
        funding_need
        and (ticket_min or ticket_max)
        and (ticket_min is None or funding_need >= ticket_min)
        and (ticket_max is None or funding_need <= ticket_max)
    )

    return [
        {
            "label": "Sector fit",
            "status": "Aligned" if sector_ok else "Check fit",
            "detail": "Founder market and investor sector focus overlap." if sector_ok else "Sector overlap is not clear from the saved profile.",
        },
        {
            "label": "Stage fit",
            "status": "Aligned" if stage_ok else "Check fit",
            "detail": "Startup stage matches the investor plan." if stage_ok else "Stage preference may not match the current startup stage.",
        },
        {
            "label": "Geography",
            "status": "Aligned" if geography_ok else "Check fit",
            "detail": "Investor geography is compatible." if geography_ok else "Geography fit is missing or uncertain.",
        },
        {
            "label": "Ticket size",
            "status": "Aligned" if ticket_ok else "Check fit",
            "detail": "Funding need sits inside the ticket range." if ticket_ok else "Funding need may be outside the saved ticket range.",
        },
        {
            "label": "Readiness",
            "status": "Strong" if readiness >= 7 else "Developing" if readiness else "Missing",
            "detail": f"Founder readiness score is {readiness}/10." if readiness else "Readiness score is not available yet.",
        },
    ]


def build_match_improvement_tips(founder, plan, categories, investor_concerns):
    tips = []
    for category in categories:
        if category["status"] in {"Check fit", "Needs data", "Developing", "Missing"}:
            if category["label"] == "Sector fit":
                tips.append("Make the industry, customer and use case clearer in the founder profile.")
            elif category["label"] == "Stage fit":
                tips.append("Clarify the current company stage and what evidence proves progress.")
            elif category["label"] == "Geography":
                tips.append("Add a precise location or market focus so geography fit can be judged.")
            elif category["label"] == "Ticket size":
                tips.append("State the funding ask and how the capital will be used.")
            elif category["label"] == "Readiness":
                tips.append("Improve traction, business model clarity and investor-readiness evidence.")
            elif category["label"] == "Investor plan":
                tips.append("Investor should add sectors, stages, geography and ticket range to improve matching.")

    if (founder.traction_score or 0) < 6:
        tips.append("Add stronger traction proof before outreach.")
    if (founder.business_model_score or 0) < 6:
        tips.append("Explain pricing, revenue logic or business model assumptions more clearly.")

    tips.extend(investor_concerns[:1])
    return list(dict.fromkeys(tips))[:5]


def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()


def get_current_user(
    authorization: str | None = Header(default=None),
    db: Session = Depends(get_db),
):
    if not authorization or not authorization.lower().startswith("bearer "):
        raise HTTPException(status_code=401, detail="Authentication required")

    token = authorization.split(" ", 1)[1].strip()
    payload = decode_auth_token(token)
    user = db.query(AppUser).filter(AppUser.id == payload.get("sub")).first()
    if not user:
        raise HTTPException(status_code=401, detail="User session no longer exists")
    return user


def require_self_or_admin(user_id: int, current_user):
    if current_user.role == "admin" or current_user.id == user_id:
        return
    raise HTTPException(status_code=403, detail="You do not have access to this record")


def require_roles(current_user, roles):
    if current_user.role not in roles:
        raise HTTPException(status_code=403, detail="You do not have permission to use this feature")


Base.metadata.create_all(bind=engine)
ensure_schema_updates()
app = FastAPI()

app.add_middleware(
    CORSMiddleware,
    allow_origins=ALLOWED_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


def query_hf(prompt):
    if not HF_TOKEN:
        return {"error": "HF_TOKEN is not configured"}

    try:
        payload = {
            "model": "meta-llama/Meta-Llama-3-8B-Instruct",
            "messages": [
                {
                    "role": "user",
                    "content": prompt
                }
            ]
        }

        response = requests.post(API_URL, headers=headers, json=payload, timeout=60)
        response.raise_for_status()
        return response.json()

    except requests.RequestException as e:
        return {"error": str(e)}
    except ValueError:
        return {"error": "AI provider returned invalid JSON"}


@app.get("/")
def home():
    return {"message": "FounderAI backend running 🚀"}


@app.get("/health")
def health():
    return {
        "status": "ok",
        "service": "founder-ai-api",
        "environment": ENVIRONMENT,
    }


@app.post("/auth/signup")
def signup(payload: SignupRequest, db: Session = Depends(get_db)):
    email = normalize_email(payload.email)

    if payload.role not in VALID_ROLES:
        raise HTTPException(status_code=400, detail="Role must be founder, investor, mentor, or admin")
    if payload.role == "admin" and not ALLOW_ADMIN_SIGNUP:
        raise HTTPException(status_code=403, detail="Admin signup is disabled")
    if len(payload.password) < 8:
        raise HTTPException(status_code=400, detail="Password must be at least 8 characters")

    existing_user = db.query(AppUser).filter(AppUser.email == email).first()
    if existing_user:
        raise HTTPException(status_code=409, detail="An account with this email already exists")

    user = AppUser(
        email=email,
        full_name=payload.full_name,
        password_hash=hash_password(payload.password),
        role=payload.role,
    )
    db.add(user)
    db.commit()
    db.refresh(user)

    return auth_payload(user)


@app.post("/auth/login")
def login(payload: LoginRequest, db: Session = Depends(get_db)):
    email = normalize_email(payload.email)
    user = db.query(AppUser).filter(AppUser.email == email).first()

    if not user or not verify_password(payload.password, user.password_hash):
        raise HTTPException(status_code=401, detail="Invalid email or password")

    return auth_payload(user)


@app.get("/users/{user_id}/founder-profile")
def get_founder_profile(
    user_id: int,
    db: Session = Depends(get_db),
    current_user: AppUser = Depends(get_current_user),
):
    require_self_or_admin(user_id, current_user)
    get_user_or_404(user_id, db)
    profile = db.query(FounderProfile).filter(FounderProfile.user_id == user_id).first()
    if not profile:
        return {"profile": None}

    return {"profile": founder_profile_payload(profile)}


@app.put("/users/{user_id}/founder-profile")
def save_founder_profile(
    user_id: int,
    payload: FounderProfileRequest,
    db: Session = Depends(get_db),
    current_user: AppUser = Depends(get_current_user),
):
    require_self_or_admin(user_id, current_user)
    require_roles(current_user, {"founder", "admin"})
    get_user_or_404(user_id, db)
    profile = db.query(FounderProfile).filter(FounderProfile.user_id == user_id).first()
    data = payload.model_dump()

    if profile:
        for key, value in data.items():
            setattr(profile, key, value)
    else:
        profile = FounderProfile(user_id=user_id, **data)
        db.add(profile)

    db.commit()
    db.refresh(profile)

    required_for_evaluation = [
        profile.founder_name,
        profile.startup_name,
        profile.experience,
        profile.industry,
        profile.stage,
        profile.idea,
        profile.problem,
        profile.solution,
        profile.target_customer,
        profile.business_model,
    ]

    evaluation_error = None

    if all(required_for_evaluation):
        try:
            ai_response = evaluate_founder_profile(profile)
            apply_structured_evaluation(profile, ai_response)
            db.commit()
            db.refresh(profile)
        except HTTPException as exc:
            evaluation_error = exc.detail

    return {
        "profile": founder_profile_payload(profile),
        "evaluation_error": evaluation_error,
    }


@app.get("/users/{user_id}/investor-profile")
def get_investor_profile(
    user_id: int,
    db: Session = Depends(get_db),
    current_user: AppUser = Depends(get_current_user),
):
    require_self_or_admin(user_id, current_user)
    get_user_or_404(user_id, db)
    profile = db.query(InvestorProfile).filter(InvestorProfile.user_id == user_id).first()
    plans = db.query(InvestmentPlan).filter(InvestmentPlan.user_id == user_id).all()

    return {
        "profile": None if not profile else model_payload(
            profile,
            [
                "user_id",
                "investor_name",
                "firm",
                "role_title",
                "location",
                "bio",
                "website",
            ],
        ),
        "plans": [investment_plan_payload(plan) for plan in plans],
    }


@app.put("/users/{user_id}/investor-profile")
def save_investor_profile(
    user_id: int,
    payload: InvestorProfileRequest,
    db: Session = Depends(get_db),
    current_user: AppUser = Depends(get_current_user),
):
    require_self_or_admin(user_id, current_user)
    require_roles(current_user, {"investor", "admin"})
    get_user_or_404(user_id, db)
    profile = db.query(InvestorProfile).filter(InvestorProfile.user_id == user_id).first()
    data = payload.model_dump()

    if profile:
        for key, value in data.items():
            setattr(profile, key, value)
    else:
        profile = InvestorProfile(user_id=user_id, **data)
        db.add(profile)

    db.commit()
    db.refresh(profile)

    return {
        "profile": model_payload(
            profile,
            [
                "user_id",
                "investor_name",
                "firm",
                "role_title",
                "location",
                "bio",
                "website",
            ],
        )
    }


@app.post("/users/{user_id}/investment-plans")
def create_investment_plan(
    user_id: int,
    payload: InvestmentPlanRequest,
    db: Session = Depends(get_db),
    current_user: AppUser = Depends(get_current_user),
):
    require_self_or_admin(user_id, current_user)
    require_roles(current_user, {"investor", "admin"})
    get_user_or_404(user_id, db)
    plan = InvestmentPlan(user_id=user_id, **payload.model_dump())
    db.add(plan)
    db.commit()
    db.refresh(plan)

    return {
        "plan": investment_plan_payload(plan)
    }


@app.get("/users/{user_id}/mentor-profile")
def get_mentor_profile(
    user_id: int,
    db: Session = Depends(get_db),
    current_user: AppUser = Depends(get_current_user),
):
    require_self_or_admin(user_id, current_user)
    get_user_or_404(user_id, db)
    profile = db.query(MentorProfile).filter(MentorProfile.user_id == user_id).first()
    return {"profile": None if not profile else mentor_profile_payload(profile, include_contact=True)}


@app.put("/users/{user_id}/mentor-profile")
def save_mentor_profile(
    user_id: int,
    payload: MentorProfileRequest,
    db: Session = Depends(get_db),
    current_user: AppUser = Depends(get_current_user),
):
    require_self_or_admin(user_id, current_user)
    require_roles(current_user, {"mentor", "admin"})
    get_user_or_404(user_id, db)
    profile = db.query(MentorProfile).filter(MentorProfile.user_id == user_id).first()
    data = payload.model_dump()

    if profile:
        for key, value in data.items():
            setattr(profile, key, value)
    else:
        profile = MentorProfile(user_id=user_id, **data)
        db.add(profile)

    db.commit()
    db.refresh(profile)
    return {"profile": mentor_profile_payload(profile, include_contact=True)}


@app.get("/chat")
def chat(
    user_input: str,
    role: str | None = None,
    user_id: int | None = None,
    db: Session = Depends(get_db),
    current_user: AppUser = Depends(get_current_user),
):
    return mentor_response(user_input, current_user.role, current_user.id, db)


@app.get("/users/{user_id}/chat-history")
def get_chat_history(
    user_id: int,
    db: Session = Depends(get_db),
    current_user: AppUser = Depends(get_current_user),
):
    require_self_or_admin(user_id, current_user)
    messages = (
        db.query(ChatMessage)
        .filter(ChatMessage.user_id == user_id)
        .order_by(ChatMessage.created_at.asc(), ChatMessage.id.asc())
        .limit(100)
        .all()
    )
    return {"messages": [chat_message_payload(message) for message in messages]}


@app.delete("/users/{user_id}/chat-history")
def clear_chat_history(
    user_id: int,
    db: Session = Depends(get_db),
    current_user: AppUser = Depends(get_current_user),
):
    require_self_or_admin(user_id, current_user)
    db.query(ChatMessage).filter(ChatMessage.user_id == user_id).delete()
    db.commit()
    return {"deleted": True}


@app.get("/direct-chat/contacts")
def get_direct_chat_contacts(
    db: Session = Depends(get_db),
    current_user: AppUser = Depends(get_current_user),
):
    require_roles(current_user, {"founder", "investor", "mentor"})
    users = db.query(AppUser).filter(AppUser.id != current_user.id, AppUser.role != "admin").all()
    contacts = []
    for user in users:
        allowed = can_start_direct_chat(current_user, user, db)
        if allowed:
            payload = user_display_payload(user, db)
            payload["can_start_chat"] = True
            contacts.append(payload)
    return {"contacts": contacts}


@app.get("/direct-chat/conversations")
def get_direct_conversations(
    db: Session = Depends(get_db),
    current_user: AppUser = Depends(get_current_user),
):
    require_roles(current_user, {"founder", "investor", "mentor"})
    conversations = (
        db.query(DirectConversation)
        .filter(or_(DirectConversation.user_one_id == current_user.id, DirectConversation.user_two_id == current_user.id))
        .order_by(DirectConversation.updated_at.desc(), DirectConversation.id.desc())
        .all()
    )
    visible = []
    for conversation in conversations:
        participant_id = conversation.user_two_id if conversation.user_one_id == current_user.id else conversation.user_one_id
        participant = db.query(AppUser).filter(AppUser.id == participant_id).first()
        if participant and can_view_direct_conversation(current_user, participant, db):
            visible.append(conversation)
    return {"conversations": [direct_conversation_payload(conversation, current_user, db) for conversation in visible]}


@app.post("/direct-chat/conversations")
def create_direct_conversation(
    payload: DirectConversationRequest,
    db: Session = Depends(get_db),
    current_user: AppUser = Depends(get_current_user),
):
    require_roles(current_user, {"founder", "investor", "mentor"})
    participant = get_user_or_404(payload.participant_user_id, db)
    if not can_start_direct_chat(current_user, participant, db):
        raise HTTPException(status_code=403, detail="You cannot start a chat with this user yet")

    user_one_id, user_two_id = direct_pair(current_user.id, participant.id)
    conversation = (
        db.query(DirectConversation)
        .filter(DirectConversation.user_one_id == user_one_id, DirectConversation.user_two_id == user_two_id)
        .first()
    )
    if not conversation:
        conversation = DirectConversation(user_one_id=user_one_id, user_two_id=user_two_id)
        db.add(conversation)
        db.commit()
        db.refresh(conversation)

    return {"conversation": direct_conversation_payload(conversation, current_user, db)}


@app.get("/direct-chat/conversations/{conversation_id}/messages")
def get_direct_messages(
    conversation_id: int,
    db: Session = Depends(get_db),
    current_user: AppUser = Depends(get_current_user),
):
    require_roles(current_user, {"founder", "investor", "mentor"})
    conversation = db.query(DirectConversation).filter(DirectConversation.id == conversation_id).first()
    if not conversation:
        raise HTTPException(status_code=404, detail="Chat not found")
    require_conversation_participant(conversation, current_user)
    require_conversation_visible(conversation, current_user, db)
    messages = (
        db.query(DirectMessage)
        .filter(DirectMessage.conversation_id == conversation.id)
        .order_by(DirectMessage.created_at.asc(), DirectMessage.id.asc())
        .all()
    )
    return {"messages": [direct_message_payload(message) for message in messages]}


@app.post("/direct-chat/conversations/{conversation_id}/messages")
def send_direct_message(
    conversation_id: int,
    payload: DirectMessageRequest,
    db: Session = Depends(get_db),
    current_user: AppUser = Depends(get_current_user),
):
    require_roles(current_user, {"founder", "investor", "mentor"})
    content = payload.content.strip()
    if not content:
        raise HTTPException(status_code=400, detail="Message cannot be empty")

    conversation = db.query(DirectConversation).filter(DirectConversation.id == conversation_id).first()
    if not conversation:
        raise HTTPException(status_code=404, detail="Chat not found")
    require_conversation_participant(conversation, current_user)
    require_conversation_visible(conversation, current_user, db)

    message = DirectMessage(conversation_id=conversation.id, sender_user_id=current_user.id, content=content)
    conversation.updated_at = func.now()
    db.add(message)
    db.commit()
    db.refresh(message)
    return {"message": direct_message_payload(message)}


@app.post("/chat")
def chat_post(
    payload: ChatRequest,
    db: Session = Depends(get_db),
    current_user: AppUser = Depends(get_current_user),
):
    return mentor_response(payload.user_input, current_user.role, current_user.id, db)


def mentor_response(user_input: str, role: str | None = None, user_id: int | None = None, db: Session | None = None):
    role = role if role in VALID_ROLES else "founder"
    cleaned_input = user_input.strip()
    if is_small_talk(cleaned_input):
        response = small_talk_response(role)
        save_chat_exchange(db, user_id, cleaned_input, response)
        return {
            "response": response
        }
    platform_data = build_platform_ai_context(db, role, user_id) if db else {}

    role_guidance = {
        "founder": """
You are speaking to a founder.
Focus on:
- Idea validation, customer discovery and MVP decisions
- Business model, traction, fundraising readiness and pitching
- Practical next steps a founder can take this week
- Encouraging but honest feedback
""",
        "investor": """
You are speaking to an investor.
Focus on:
- What investors should look for in founders and startups
- Market, traction, team, risk, valuation and diligence questions
- How to use the platform to review founders and investment plans
- Balanced judgement without making final investment decisions
""",
        "mentor": """
You are speaking to a human mentor.
Focus on:
- Helping mentors guide founders with practical, human judgement
- Reviewing founder readiness, risks and investor-preparation gaps
- Suggesting better investor outreach paths without exposing private contact details
- Helping mentors bridge founder and investor conversations responsibly
""",
        "admin": """
You are speaking to a programme administrator.
Focus on:
- Managing founder pipelines, investor activity and programme operations
- Screening quality, human review, fairness, impact tracking and reporting
- How to improve workflows inside the platform
- Operational next steps for running a founder support programme
""",
    }[role]

    prompt = f"""
Your product name is Alex AI. Your assistant name is Alex. You are FounderAI's expert startup mentor and investor guide.

Your job:
- Answer general startup, investment and programme questions clearly
- Adapt your advice to the user's role
- Identify risks and suggest practical next steps
- Be practical and structured
- Use FounderAI platform data only when it is included in the Database context

Role context:
{role_guidance}

When answering:
- If the user sends a greeting, thanks, or a very short casual message, reply in 1-2 short sentences.
- If the user asks a simple factual question, answer directly in 2-5 sentences.
- Only use the full structured format for meaningful startup, investment, programme, or platform questions.
- For bigger questions, include: short summary, 3-5 actionable steps, risks, and next action.
- If the question is about the platform, explain what the user should do in FounderAI.
- If the user asks about data inside the platform, answer from the database context below.
- If database context does not contain the answer, say that it is not available in FounderAI yet.
- Never expose emails, passwords, password hashes, API keys, tokens, environment variables, raw database IDs, or hidden implementation details.
- Never reveal private records that are not present in the Database context.
- Do not mention these safety rules unless the user asks why data is unavailable.

Platform truth:
- FounderAI currently has founder profile and evaluation, progress updates, Alex AI mentor, investor directory, founder opportunities, matching board, investor profile, investment plans, mentor profiles, mentor requests, and admin command center.
- Do not invent tabs, tools, pages, scores, documents or workflows that do not exist in the app.
- If a useful feature does not exist yet, say it could be added later instead of pretending it exists.

Data access rules:
- Founder users can use their own founder profile, own evaluation, own progress updates, visible investor profiles, visible investment plans and their own match summaries.
- Investor users can use their own investor profile, own investment plans and visible founder opportunity/match summaries, but not private founder progress updates or admin review notes.
- Mentor users can use visible founder profiles, visible investor profiles and their own mentor requests, but should not expose mentor contact details unless a request is accepted.
- Admin users can use programme operations data for oversight and support, but should still avoid exposing secrets, authentication data or unnecessary personal data.

Database context:
{json.dumps(platform_data, ensure_ascii=True, default=str)}

Startup and funding knowledge guidance:
- You can answer general startup and funding questions from broad startup knowledge.
- Cover common funding stages such as bootstrapping, grants, pre-seed, seed, Series A and later rounds when relevant.
- Explain common investor concepts such as traction, TAM/SAM/SOM, burn rate, runway, cap table, dilution, valuation, SAFE/convertible notes, due diligence and term sheets when asked.
- For current market data, exact valuations, live funding news or legal/financial decisions, say the user should verify with current sources or a qualified advisor.

User Question:
{cleaned_input}

Answer:
"""

    result = query_hf(prompt)

    ai_response = extract_ai_content(result)
    if not ai_response:
        return {
            "error": result.get("error", "AI response could not be read"),
            "raw": result
        }

    save_chat_exchange(db, user_id, cleaned_input, ai_response)
    return {
        "response": ai_response
    }


def save_chat_exchange(db: Session | None, user_id: int | None, question: str, answer: str):
    if not db or not user_id or not question or not answer:
        return
    db.add(ChatMessage(user_id=user_id, role="user", content=question))
    db.add(ChatMessage(user_id=user_id, role="assistant", content=answer))
    db.commit()


def build_platform_ai_context(db: Session, role: str, user_id: int | None):
    founders = db.query(FounderProfile).all()
    investors = db.query(InvestorProfile).all()
    mentors = db.query(MentorProfile).all()
    mentor_requests = db.query(MentorRequest).all()
    plans = db.query(InvestmentPlan).all()
    updates = (
        db.query(ProgressUpdate)
        .order_by(ProgressUpdate.created_at.desc())
        .all()
    )

    context = {
        "viewer_role": role,
        "privacy_boundary": (
            "This context is already filtered for the signed-in role. "
            "Do not reveal data that is not present here."
        ),
        "counts": {
            "founders": len(founders),
            "investors": len(investors),
            "mentors": len(mentors),
            "mentor_requests": len(mentor_requests),
            "investment_plans": len(plans),
            "progress_updates": len(updates),
        },
    }

    if role == "founder" and user_id:
        own_profile = next((founder for founder in founders if founder.user_id == user_id), None)
        context["my_founder_profile"] = compact_private_founder_context(own_profile) if own_profile else None
        context["visible_investors"] = [
            compact_public_investor_context(investor, plans)
            for investor in investors
        ][:10]
        context["my_top_matches"] = build_context_matches(
            db,
            founder_user_id=user_id,
            audience="founder",
            limit=5,
        )
        context["my_progress_updates"] = [
            compact_progress_context(update)
            for update in updates
            if update.user_id == user_id
        ][:5]
        context["visible_mentors"] = [compact_public_mentor_context(mentor) for mentor in mentors][:10]
        context["my_mentor_requests"] = [
            compact_mentor_request_context(request)
            for request in mentor_requests
            if request.founder_user_id == user_id
        ][:10]

    if role == "investor" and user_id:
        own_profile = next((investor for investor in investors if investor.user_id == user_id), None)
        context["my_investor_profile"] = compact_private_investor_context(own_profile, plans) if own_profile else None
        context["my_top_founder_matches"] = build_context_matches(
            db,
            investor_user_id=user_id,
            audience="investor",
            limit=10,
        )
        context["visible_founder_opportunities"] = [
            compact_public_founder_context(founder)
            for founder in founders
        ][:10]

    if role == "mentor" and user_id:
        own_profile = next((mentor for mentor in mentors if mentor.user_id == user_id), None)
        context["my_mentor_profile"] = compact_private_mentor_context(own_profile) if own_profile else None
        context["visible_founders"] = [compact_public_founder_context(founder) for founder in founders][:15]
        context["visible_investors"] = [compact_public_investor_context(investor, plans) for investor in investors][:15]
        context["my_mentor_requests"] = [
            compact_mentor_request_context(request)
            for request in mentor_requests
            if request.mentor_user_id == user_id
        ][:10]

    if role == "admin":
        context["founders"] = [compact_private_founder_context(founder) for founder in founders][:25]
        context["investors"] = [compact_private_investor_context(investor, plans) for investor in investors][:25]
        context["mentors"] = [compact_private_mentor_context(mentor) for mentor in mentors][:25]
        context["mentor_requests"] = [compact_mentor_request_context(request) for request in mentor_requests][:25]
        context["top_matches"] = build_context_matches(db, audience="admin", limit=20)
        context["recent_progress_updates"] = [compact_progress_context(update) for update in updates[:10]]
        context["review_queue"] = [
            compact_admin_review_context(founder)
            for founder in founders
            if (founder.human_review_required or "Yes").lower() == "yes"
            or founder.evaluation_decision != "Approved"
        ][:10]

    if role in {"founder", "investor", "mentor"} and not user_id:
        context["permission_note"] = "No signed-in user id was supplied, so only general role guidance is available."

    return context


def safe_text(value, max_chars: int = 500):
    if value is None:
        return None
    text = str(value).strip()
    if not text:
        return None
    if len(text) <= max_chars:
        return text
    return f"{text[:max_chars].rstrip()}..."


def compact_private_founder_context(founder):
    if not founder:
        return None
    return {
        "founder_name": safe_text(founder.founder_name, 120),
        "startup_name": safe_text(founder.startup_name, 120),
        "industry": safe_text(founder.industry, 120),
        "stage": safe_text(founder.stage, 80),
        "location": safe_text(founder.location, 120),
        "idea": safe_text(founder.idea),
        "problem": safe_text(founder.problem),
        "solution": safe_text(founder.solution),
        "target_customer": safe_text(founder.target_customer),
        "business_model": safe_text(founder.business_model),
        "traction": safe_text(founder.traction),
        "funding_need": safe_text(founder.funding_need, 120),
        "revenue": safe_text(founder.revenue, 120),
        "team_size": safe_text(founder.team_size, 80),
        "evaluation_decision": founder.evaluation_decision,
        "evaluation_score": founder.evaluation_score,
        "investment_readiness_score": founder.investment_readiness_score,
        "evaluation_summary": safe_text(founder.evaluation_summary),
        "strengths": safe_text(founder.evaluation_strengths),
        "risks": safe_text(founder.evaluation_risks),
        "next_steps": safe_text(founder.evaluation_next_steps),
        "programme_track": founder.programme_track,
        "seven_day_plan": safe_text(founder.seven_day_plan),
        "thirty_day_plan": safe_text(founder.thirty_day_plan),
        "investor_readiness_checklist": safe_text(founder.investor_readiness_checklist),
    }


def compact_public_founder_context(founder):
    if not founder:
        return None
    return {
        "startup_name": safe_text(founder.startup_name, 120),
        "industry": safe_text(founder.industry, 120),
        "stage": safe_text(founder.stage, 80),
        "location": safe_text(founder.location, 120),
        "idea": safe_text(founder.idea, 280),
        "problem": safe_text(founder.problem, 280),
        "solution": safe_text(founder.solution, 280),
        "target_customer": safe_text(founder.target_customer, 220),
        "business_model": safe_text(founder.business_model, 220),
        "traction": safe_text(founder.traction, 220),
        "funding_need": safe_text(founder.funding_need, 120),
        "evaluation_decision": founder.evaluation_decision,
        "evaluation_score": founder.evaluation_score,
        "investment_readiness_score": founder.investment_readiness_score,
        "evaluation_summary": safe_text(founder.evaluation_summary, 280),
        "visible_note": "Founder opportunity summary only. Private progress updates and admin review data are excluded.",
    }


def compact_admin_review_context(founder):
    if not founder:
        return None
    return {
        "startup_name": safe_text(founder.startup_name, 120),
        "founder_name": safe_text(founder.founder_name, 120),
        "decision": founder.evaluation_decision or "Pending",
        "score": founder.evaluation_score or 0,
        "human_review_required": founder.human_review_required,
        "fairness_note": safe_text(founder.fairness_note),
        "escalation_reason": safe_text(founder.escalation_reason),
        "summary": safe_text(founder.evaluation_summary),
    }


def compact_private_investor_context(investor, plans):
    if not investor:
        return None
    return {
        "investor_name": safe_text(investor.investor_name, 120),
        "firm": safe_text(investor.firm, 120),
        "role_title": safe_text(investor.role_title, 120),
        "location": safe_text(investor.location, 120),
        "bio": safe_text(investor.bio),
        "website": safe_text(investor.website, 180),
        "plans": [
            compact_investment_plan_context(plan)
            for plan in plans
            if plan.user_id == investor.user_id
        ],
    }


def compact_public_investor_context(investor, plans):
    if not investor:
        return None
    return {
        "investor_name": safe_text(investor.investor_name, 120),
        "firm": safe_text(investor.firm, 120),
        "role_title": safe_text(investor.role_title, 120),
        "location": safe_text(investor.location, 120),
        "bio": safe_text(investor.bio, 280),
        "plans": [
            compact_investment_plan_context(plan)
            for plan in plans
            if plan.user_id == investor.user_id
        ],
    }


def compact_investment_plan_context(plan):
    if not plan:
        return None
    return {
        "plan_name": safe_text(plan.plan_name, 120),
        "sectors": safe_text(plan.sectors, 160),
        "stages": safe_text(plan.stages, 120),
        "ticket_min": safe_text(plan.ticket_min, 80),
        "ticket_max": safe_text(plan.ticket_max, 80),
        "geography": safe_text(plan.geography, 160),
        "thesis": safe_text(plan.thesis, 320),
        "interest_level": safe_text(plan.interest_level, 80),
    }


def compact_public_mentor_context(mentor):
    if not mentor:
        return None
    return {
        "mentor_name": safe_text(mentor.mentor_name, 120),
        "role_title": safe_text(mentor.role_title, 120),
        "company": safe_text(mentor.company, 120),
        "location": safe_text(mentor.location, 120),
        "bio": safe_text(mentor.bio, 280),
        "expertise": safe_text(mentor.expertise, 320),
        "sectors": safe_text(mentor.sectors, 160),
        "stages": safe_text(mentor.stages, 160),
        "availability": safe_text(mentor.availability, 160),
        "session_style": safe_text(mentor.session_style, 160),
        "investor_network": safe_text(mentor.investor_network, 280),
    }


def compact_private_mentor_context(mentor):
    data = compact_public_mentor_context(mentor)
    if not data or not mentor:
        return data
    data.update(
        {
            "contact_email": safe_text(mentor.contact_email, 160),
            "contact_note": safe_text(mentor.contact_note, 280),
            "linkedin": safe_text(mentor.linkedin, 160),
            "website": safe_text(mentor.website, 160),
        }
    )
    return data


def compact_mentor_request_context(request):
    if not request:
        return None
    return {
        "founder_user_id": request.founder_user_id,
        "mentor_user_id": request.mentor_user_id,
        "status": request.status,
        "message": safe_text(request.message, 320),
        "mentor_response": safe_text(request.mentor_response, 320),
        "meeting_link_available": bool(request.meeting_link),
    }


def build_context_matches(
    db: Session,
    investor_user_id: int | None = None,
    founder_user_id: int | None = None,
    audience: str = "founder",
    limit: int = 5,
):
    founder_query = db.query(FounderProfile)
    investor_query = db.query(InvestorProfile)

    if founder_user_id:
        founder_query = founder_query.filter(FounderProfile.user_id == founder_user_id)
    if investor_user_id:
        investor_query = investor_query.filter(InvestorProfile.user_id == investor_user_id)

    matches = []
    for investor in investor_query.all():
        plans = (
            db.query(InvestmentPlan)
            .filter(InvestmentPlan.user_id == investor.user_id)
            .all()
        ) or [None]

        for founder in founder_query.all():
            best_match = None
            for plan in plans:
                if plan:
                    score, reasons = plan_match_score(founder, plan)
                else:
                    score = min((founder.investment_readiness_score or founder.evaluation_score or 0) * 2, 20)
                    reasons = ["Investor has not added an investment plan yet, so this is ranked mostly by founder readiness."]

                candidate = build_match_payload(founder, investor, plan, score, reasons)
                if not best_match or candidate["match_score"] > best_match["match_score"]:
                    best_match = candidate

            if best_match:
                matches.append(compact_match_context(best_match, audience))

    return sorted(matches, key=lambda item: item["match_percentage"], reverse=True)[:limit]


def compact_match_context(match, audience: str):
    founder = match.get("founder") or {}
    investor = match.get("investor") or {}
    plan = match.get("plan") or {}

    payload = {
        "match_percentage": match.get("match_percentage"),
        "decision": match.get("decision"),
        "reasons": match.get("reasons", [])[:3],
        "match_confidence": match.get("match_confidence"),
    }

    if audience in {"founder", "admin"}:
        payload["investor"] = {
            "name": safe_text(investor.get("name"), 120),
            "firm": safe_text(investor.get("firm"), 120),
            "role_title": safe_text(investor.get("role_title"), 120),
            "location": safe_text(investor.get("location"), 120),
            "plan": {
                "plan_name": safe_text(plan.get("plan_name"), 120),
                "sectors": safe_text(plan.get("sectors"), 160),
                "stages": safe_text(plan.get("stages"), 120),
                "ticket_min": safe_text(plan.get("ticket_min"), 80),
                "ticket_max": safe_text(plan.get("ticket_max"), 80),
                "geography": safe_text(plan.get("geography"), 160),
            } if plan else None,
        }
        payload["founder_preparation"] = match.get("founder_preparation", [])[:3]

    if audience in {"investor", "admin"}:
        payload["founder_opportunity"] = {
            "startup_name": safe_text(founder.get("startup_name"), 120),
            "industry": safe_text(founder.get("industry"), 120),
            "stage": safe_text(founder.get("stage"), 80),
            "location": safe_text(founder.get("location"), 120),
            "problem": safe_text(founder.get("problem"), 220),
            "solution": safe_text(founder.get("solution"), 220),
            "traction": safe_text(founder.get("traction"), 220),
            "funding_need": safe_text(founder.get("funding_need"), 120),
            "evaluation_score": founder.get("evaluation_score"),
            "investment_readiness_score": founder.get("investment_readiness_score"),
            "evaluation_summary": safe_text(founder.get("evaluation_summary"), 260),
        }
        payload["investor_concerns"] = match.get("investor_concerns", [])[:3]

    return payload


def compact_progress_context(update):
    return {
        "title": safe_text(update.title, 160),
        "traction": safe_text(update.traction),
        "blockers": safe_text(update.blockers),
        "asks": safe_text(update.asks),
        "next_milestone": safe_text(update.next_milestone),
        "confidence": safe_text(update.confidence, 80),
        "created_at": update.created_at,
    }


def progress_metrics(updates):
    total = len(updates)
    confidence_values = {"low": 1, "medium": 2, "high": 3}
    confidence_score = 0
    if total:
        raw = [
            confidence_values.get((update.confidence or "").strip().lower(), 0)
            for update in updates
        ]
        confidence_score = round((sum(raw) / (total * 3)) * 100)

    traction_updates = sum(1 for update in updates if update.traction)
    blockers_open = sum(1 for update in updates if update.blockers)
    asks_open = sum(1 for update in updates if update.asks)

    return {
        "total_updates": total,
        "traction_updates": traction_updates,
        "blockers_open": blockers_open,
        "asks_open": asks_open,
        "confidence_score": confidence_score,
        "latest_update": progress_update_payload(updates[0]) if updates else None,
    }


def saved_match_payload(saved_match):
    return {
        "id": saved_match.id,
        "user_id": saved_match.user_id,
        "founder_user_id": saved_match.founder_user_id,
        "investor_user_id": saved_match.investor_user_id,
        "plan_id": saved_match.plan_id,
        "status": saved_match.status or "Saved",
        "notes": saved_match.notes,
        "created_at": saved_match.created_at,
        "updated_at": saved_match.updated_at,
    }


def chat_message_payload(message):
    return {
        "id": message.id,
        "user_id": message.user_id,
        "role": message.role,
        "content": message.content,
        "created_at": message.created_at,
    }


def is_small_talk(user_input: str):
    normalized = re.sub(r"[^a-zA-Z\s]", "", user_input).strip().lower()
    return normalized in {
        "hi",
        "hello",
        "hey",
        "yo",
        "thanks",
        "thank you",
        "ok",
        "okay",
        "cool",
        "nice",
    }


def small_talk_response(role: str):
    labels = {
        "founder": "founder",
        "investor": "investor",
        "mentor": "mentor",
        "admin": "admin",
    }
    return f"Hi, I’m Alex, your AI mentor. I’m here to help with {labels.get(role, 'startup')} questions whenever you’re ready."

@app.get("/founders")
def get_founders(
    db: Session = Depends(get_db),
    current_user: AppUser = Depends(get_current_user),
):
    require_roles(current_user, {"investor", "mentor", "admin"})

    profiles = db.query(FounderProfile).all()

    founders = []
    for profile in profiles:
        if current_user.role == "admin":
            payload = founder_profile_payload(profile)
            payload.update(
                {
                    "score": profile.evaluation_result,
                    "decision": profile.evaluation_decision or "Pending",
                    "score_value": profile.evaluation_score or 0,
                    "summary": profile.evaluation_summary,
                    "strengths": profile.evaluation_strengths,
                    "risks": profile.evaluation_risks,
                    "next_steps": profile.evaluation_next_steps,
                }
            )
        else:
            payload = founder_public_payload(profile)
        founders.append(payload)

    return founders
@app.get("/investors")
def get_investors(
    db: Session = Depends(get_db),
    current_user: AppUser = Depends(get_current_user),
):
    require_roles(current_user, {"founder", "mentor", "admin"})

    profiles = db.query(InvestorProfile).all()

    investors = []
    requests_by_investor = {}
    if current_user.role == "founder":
        requests = (
            db.query(InvestorRequest)
            .filter(InvestorRequest.founder_user_id == current_user.id)
            .all()
        )
        requests_by_investor = {request.investor_user_id: request for request in requests}

    for profile in profiles:
        plans = (
            db.query(InvestmentPlan)
            .filter(InvestmentPlan.user_id == profile.user_id)
            .all()
        )
        investors.append(investor_public_payload(profile, plans, request=requests_by_investor.get(profile.user_id)))

    return investors


@app.get("/mentors")
def get_mentors(
    db: Session = Depends(get_db),
    current_user: AppUser = Depends(get_current_user),
):
    require_roles(current_user, {"founder", "investor", "mentor", "admin"})
    profiles = db.query(MentorProfile).all()

    requests_by_mentor = {}
    if current_user.role == "founder":
        requests = (
            db.query(MentorRequest)
            .filter(MentorRequest.founder_user_id == current_user.id)
            .all()
        )
        requests_by_mentor = {request.mentor_user_id: request for request in requests}

    mentors = []
    for profile in profiles:
        request = requests_by_mentor.get(profile.user_id)
        include_contact = (
            current_user.role == "admin"
            or current_user.id == profile.user_id
            or (request is not None and request.status == "Accepted")
        )
        mentors.append(mentor_profile_payload(profile, include_contact=include_contact, request=request))

    return mentors


@app.post("/mentor-requests")
def create_mentor_request(
    payload: MentorRequestCreate,
    db: Session = Depends(get_db),
    current_user: AppUser = Depends(get_current_user),
):
    require_roles(current_user, {"founder", "admin"})
    mentor_user = get_user_or_404(payload.mentor_user_id, db)
    if mentor_user.role != "mentor":
        raise HTTPException(status_code=400, detail="Requests can only be sent to mentor accounts")

    existing = (
        db.query(MentorRequest)
        .filter(
            MentorRequest.founder_user_id == current_user.id,
            MentorRequest.mentor_user_id == payload.mentor_user_id,
        )
        .first()
    )
    if existing:
        existing.message = payload.message
        existing.status = "Pending"
        existing.mentor_response = None
        existing.meeting_link = None
        request = existing
    else:
        request = MentorRequest(
            founder_user_id=current_user.id,
            mentor_user_id=payload.mentor_user_id,
            message=payload.message,
            status="Pending",
        )
        db.add(request)

    db.commit()
    db.refresh(request)
    return {"request": mentor_request_payload(request)}


@app.get("/mentor-requests")
def get_mentor_requests(
    db: Session = Depends(get_db),
    current_user: AppUser = Depends(get_current_user),
):
    require_roles(current_user, {"founder", "mentor", "admin"})
    query = db.query(MentorRequest)
    if current_user.role == "founder":
        query = query.filter(MentorRequest.founder_user_id == current_user.id)
    elif current_user.role == "mentor":
        query = query.filter(MentorRequest.mentor_user_id == current_user.id)

    requests = query.order_by(MentorRequest.created_at.desc()).all()
    results = []
    for request in requests:
        founder = db.query(FounderProfile).filter(FounderProfile.user_id == request.founder_user_id).first()
        mentor = db.query(MentorProfile).filter(MentorProfile.user_id == request.mentor_user_id).first()
        include_contact = current_user.role == "admin" or request.status == "Accepted"
        results.append(mentor_request_payload(request, founder=founder, mentor=mentor, include_contact=include_contact))
    return {"requests": results}


@app.put("/mentor-requests/{request_id}")
def update_mentor_request(
    request_id: int,
    payload: MentorRequestUpdate,
    db: Session = Depends(get_db),
    current_user: AppUser = Depends(get_current_user),
):
    require_roles(current_user, {"mentor", "admin"})
    request = db.query(MentorRequest).filter(MentorRequest.id == request_id).first()
    if not request:
        raise HTTPException(status_code=404, detail="Mentor request not found")
    if current_user.role == "mentor" and request.mentor_user_id != current_user.id:
        raise HTTPException(status_code=403, detail="You can only manage your own mentor requests")
    if payload.status not in {"Pending", "Accepted", "Rejected"}:
        raise HTTPException(status_code=400, detail="Status must be Pending, Accepted, or Rejected")

    request.status = payload.status
    request.mentor_response = payload.mentor_response
    request.meeting_link = payload.meeting_link
    db.commit()
    db.refresh(request)
    founder = db.query(FounderProfile).filter(FounderProfile.user_id == request.founder_user_id).first()
    mentor = db.query(MentorProfile).filter(MentorProfile.user_id == request.mentor_user_id).first()
    return {"request": mentor_request_payload(request, founder=founder, mentor=mentor, include_contact=request.status == "Accepted")}


@app.post("/investor-requests")
def create_investor_request(
    payload: InvestorRequestCreate,
    db: Session = Depends(get_db),
    current_user: AppUser = Depends(get_current_user),
):
    require_roles(current_user, {"founder"})
    investor_user = get_user_or_404(payload.investor_user_id, db)
    if investor_user.role != "investor":
        raise HTTPException(status_code=400, detail="Requests can only be sent to investor accounts")

    existing = (
        db.query(InvestorRequest)
        .filter(
            InvestorRequest.founder_user_id == current_user.id,
            InvestorRequest.investor_user_id == payload.investor_user_id,
        )
        .first()
    )
    if existing:
        existing.message = payload.message
        existing.status = "Pending"
        existing.investor_response = None
        existing.meeting_link = None
        request = existing
    else:
        request = InvestorRequest(
            founder_user_id=current_user.id,
            investor_user_id=payload.investor_user_id,
            message=payload.message,
            status="Pending",
        )
        db.add(request)

    db.commit()
    db.refresh(request)
    return {"request": investor_request_payload(request)}


@app.get("/investor-requests")
def get_investor_requests(
    db: Session = Depends(get_db),
    current_user: AppUser = Depends(get_current_user),
):
    require_roles(current_user, {"founder", "investor", "admin"})
    query = db.query(InvestorRequest)
    if current_user.role == "founder":
        query = query.filter(InvestorRequest.founder_user_id == current_user.id)
    elif current_user.role == "investor":
        query = query.filter(InvestorRequest.investor_user_id == current_user.id)

    requests = query.order_by(InvestorRequest.created_at.desc()).all()
    results = []
    for request in requests:
        founder = db.query(FounderProfile).filter(FounderProfile.user_id == request.founder_user_id).first()
        investor = db.query(InvestorProfile).filter(InvestorProfile.user_id == request.investor_user_id).first()
        plans = db.query(InvestmentPlan).filter(InvestmentPlan.user_id == request.investor_user_id).all()
        results.append(investor_request_payload(request, founder=founder, investor=investor, plans=plans))
    return {"requests": results}


@app.put("/investor-requests/{request_id}")
def update_investor_request(
    request_id: int,
    payload: InvestorRequestUpdate,
    db: Session = Depends(get_db),
    current_user: AppUser = Depends(get_current_user),
):
    require_roles(current_user, {"investor", "admin"})
    request = db.query(InvestorRequest).filter(InvestorRequest.id == request_id).first()
    if not request:
        raise HTTPException(status_code=404, detail="Investor request not found")
    if current_user.role == "investor" and request.investor_user_id != current_user.id:
        raise HTTPException(status_code=403, detail="You can only manage your own investor requests")
    if payload.status not in {"Pending", "Accepted", "Rejected"}:
        raise HTTPException(status_code=400, detail="Status must be Pending, Accepted, or Rejected")

    request.status = payload.status
    request.investor_response = payload.investor_response
    request.meeting_link = payload.meeting_link
    db.commit()
    db.refresh(request)
    founder = db.query(FounderProfile).filter(FounderProfile.user_id == request.founder_user_id).first()
    investor = db.query(InvestorProfile).filter(InvestorProfile.user_id == request.investor_user_id).first()
    plans = db.query(InvestmentPlan).filter(InvestmentPlan.user_id == request.investor_user_id).all()
    return {"request": investor_request_payload(request, founder=founder, investor=investor, plans=plans)}


@app.get("/users/{user_id}/progress-updates")
def get_progress_updates(
    user_id: int,
    db: Session = Depends(get_db),
    current_user: AppUser = Depends(get_current_user),
):
    require_self_or_admin(user_id, current_user)
    get_user_or_404(user_id, db)
    updates = (
        db.query(ProgressUpdate)
        .filter(ProgressUpdate.user_id == user_id)
        .order_by(ProgressUpdate.created_at.desc())
        .all()
    )
    return {"updates": [progress_update_payload(update) for update in updates]}


@app.get("/users/{user_id}/progress-summary")
def get_progress_summary(
    user_id: int,
    db: Session = Depends(get_db),
    current_user: AppUser = Depends(get_current_user),
):
    require_self_or_admin(user_id, current_user)
    get_user_or_404(user_id, db)
    updates = (
        db.query(ProgressUpdate)
        .filter(ProgressUpdate.user_id == user_id)
        .order_by(ProgressUpdate.created_at.desc())
        .all()
    )
    return {"metrics": progress_metrics(updates)}


@app.post("/users/{user_id}/progress-updates")
def create_progress_update(
    user_id: int,
    payload: ProgressUpdateRequest,
    db: Session = Depends(get_db),
    current_user: AppUser = Depends(get_current_user),
):
    require_self_or_admin(user_id, current_user)
    require_roles(current_user, {"founder", "admin"})
    get_user_or_404(user_id, db)
    update = ProgressUpdate(user_id=user_id, **payload.model_dump())
    db.add(update)
    db.commit()
    db.refresh(update)
    return {"update": progress_update_payload(update)}


@app.put("/users/{user_id}/progress-updates/{update_id}")
def update_progress_update(
    user_id: int,
    update_id: int,
    payload: ProgressUpdateRequest,
    db: Session = Depends(get_db),
    current_user: AppUser = Depends(get_current_user),
):
    require_self_or_admin(user_id, current_user)
    require_roles(current_user, {"founder", "admin"})
    get_user_or_404(user_id, db)
    update = (
        db.query(ProgressUpdate)
        .filter(ProgressUpdate.user_id == user_id, ProgressUpdate.id == update_id)
        .first()
    )
    if not update:
        raise HTTPException(status_code=404, detail="Progress update not found")

    for key, value in payload.model_dump().items():
        setattr(update, key, value)

    db.commit()
    db.refresh(update)
    return {"update": progress_update_payload(update)}


@app.get("/matches")
def get_matches(
    user_id: int | None = None,
    db: Session = Depends(get_db),
    current_user: AppUser = Depends(get_current_user),
):
    founder_query = db.query(FounderProfile)
    investor_query = db.query(InvestorProfile)

    if current_user.role == "founder":
        founder_query = founder_query.filter(FounderProfile.user_id == current_user.id)
    elif current_user.role == "investor":
        if user_id and user_id != current_user.id:
            raise HTTPException(status_code=403, detail="You can only view your own matches")
        investor_query = investor_query.filter(InvestorProfile.user_id == current_user.id)
    elif current_user.role in {"admin", "mentor"}:
        if user_id:
            get_user_or_404(user_id, db)
            investor_query = investor_query.filter(InvestorProfile.user_id == user_id)
    else:
        raise HTTPException(status_code=403, detail="You do not have permission to view matches")

    if user_id and current_user.role not in {"investor", "admin", "mentor"}:
        get_user_or_404(user_id, db)

    founders = founder_query.all()
    investors = investor_query.all()

    matches = []
    for investor in investors:
        plans = (
            db.query(InvestmentPlan)
            .filter(InvestmentPlan.user_id == investor.user_id)
            .all()
        )
        if not plans:
            plans = [None]

        for founder in founders:
            best_match = None
            for plan in plans:
                if plan:
                    score, reasons = plan_match_score(founder, plan)
                else:
                    score = min((founder.investment_readiness_score or founder.evaluation_score or 0) * 2, 20)
                    reasons = ["Investor has not added an investment plan yet, so this is ranked mostly by founder readiness."]

                candidate = build_match_payload(founder, investor, plan, score, reasons)
                if not best_match or candidate["match_score"] > best_match["match_score"]:
                    best_match = candidate

            if best_match:
                matches.append(match_payload_for_role(best_match, current_user.role, founder, investor, plans))

    matches = sorted(matches, key=lambda item: item["match_score"], reverse=True)
    return {"total_matches": len(matches), "matches": matches}


@app.get("/users/{user_id}/saved-matches")
def get_saved_matches(
    user_id: int,
    db: Session = Depends(get_db),
    current_user: AppUser = Depends(get_current_user),
):
    require_self_or_admin(user_id, current_user)
    get_user_or_404(user_id, db)
    saved_matches = (
        db.query(SavedMatch)
        .filter(SavedMatch.user_id == user_id)
        .order_by(SavedMatch.created_at.desc())
        .all()
    )
    return {"saved_matches": [saved_match_payload(item) for item in saved_matches]}


@app.post("/users/{user_id}/saved-matches")
def save_match(
    user_id: int,
    payload: SavedMatchRequest,
    db: Session = Depends(get_db),
    current_user: AppUser = Depends(get_current_user),
):
    require_self_or_admin(user_id, current_user)
    get_user_or_404(user_id, db)
    founder = db.query(FounderProfile).filter(FounderProfile.user_id == payload.founder_user_id).first()
    investor = db.query(InvestorProfile).filter(InvestorProfile.user_id == payload.investor_user_id).first()
    if not founder or not investor:
        raise HTTPException(status_code=404, detail="Founder or investor profile not found")

    if payload.plan_id is not None:
        plan = (
            db.query(InvestmentPlan)
            .filter(InvestmentPlan.id == payload.plan_id, InvestmentPlan.user_id == payload.investor_user_id)
            .first()
        )
        if not plan:
            raise HTTPException(status_code=404, detail="Investment plan not found")

    saved_match = (
        db.query(SavedMatch)
        .filter(
            SavedMatch.user_id == user_id,
            SavedMatch.founder_user_id == payload.founder_user_id,
            SavedMatch.investor_user_id == payload.investor_user_id,
            SavedMatch.plan_id == payload.plan_id,
        )
        .first()
    )
    if not saved_match:
        saved_match = SavedMatch(
            user_id=user_id,
            founder_user_id=payload.founder_user_id,
            investor_user_id=payload.investor_user_id,
            plan_id=payload.plan_id,
            status=payload.status or "Saved",
            notes=payload.notes,
        )
        db.add(saved_match)
        db.commit()
        db.refresh(saved_match)

    return {"saved_match": saved_match_payload(saved_match)}


@app.put("/users/{user_id}/saved-matches/{saved_match_id}")
def update_saved_match(
    user_id: int,
    saved_match_id: int,
    payload: SavedMatchUpdateRequest,
    db: Session = Depends(get_db),
    current_user: AppUser = Depends(get_current_user),
):
    require_self_or_admin(user_id, current_user)
    saved_match = (
        db.query(SavedMatch)
        .filter(SavedMatch.user_id == user_id, SavedMatch.id == saved_match_id)
        .first()
    )
    if not saved_match:
        raise HTTPException(status_code=404, detail="Saved match not found")

    if payload.status is not None:
        saved_match.status = payload.status
    if payload.notes is not None:
        saved_match.notes = payload.notes

    db.commit()
    db.refresh(saved_match)
    return {"saved_match": saved_match_payload(saved_match)}


@app.delete("/users/{user_id}/saved-matches/{saved_match_id}")
def delete_saved_match(
    user_id: int,
    saved_match_id: int,
    db: Session = Depends(get_db),
    current_user: AppUser = Depends(get_current_user),
):
    require_self_or_admin(user_id, current_user)
    get_user_or_404(user_id, db)
    saved_match = (
        db.query(SavedMatch)
        .filter(SavedMatch.user_id == user_id, SavedMatch.id == saved_match_id)
        .first()
    )
    if not saved_match:
        raise HTTPException(status_code=404, detail="Saved match not found")

    db.delete(saved_match)
    db.commit()
    return {"deleted": True}


@app.get("/admin/impact")
def get_impact_dashboard(
    db: Session = Depends(get_db),
    current_user: AppUser = Depends(get_current_user),
):
    require_roles(current_user, {"admin"})
    founders = db.query(FounderProfile).all()
    investors = db.query(InvestorProfile).all()
    plans = db.query(InvestmentPlan).all()
    updates = db.query(ProgressUpdate).all()

    evaluated = [founder for founder in founders if founder.evaluation_result]
    ready = [founder for founder in founders if (founder.evaluation_score or 0) >= 7]
    review_needed = [
        founder for founder in founders
        if (founder.human_review_required or "Yes").lower() == "yes"
        or founder.evaluation_decision != "Approved"
    ]
    avg_score = (
        round(sum(founder.evaluation_score or 0 for founder in founders) / len(founders), 1)
        if founders else 0
    )

    return {
        "metrics": {
            "founders": len(founders),
            "investors": len(investors),
            "investment_plans": len(plans),
            "progress_updates": len(updates),
            "evaluated_founders": len(evaluated),
            "ready_founders": len(ready),
            "review_needed": len(review_needed),
            "average_score": avg_score,
        },
        "review_queue": [
            {
                "id": founder.id,
                "user_id": founder.user_id,
                "startup_name": founder.startup_name,
                "founder_name": founder.founder_name,
                "decision": founder.evaluation_decision or "Pending",
                "score": founder.evaluation_score or 0,
                "fairness_note": founder.fairness_note,
                "summary": founder.evaluation_summary,
            }
            for founder in review_needed
        ],
        "recent_updates": [progress_update_payload(update) for update in updates[-8:]],
    }


@app.put("/admin/founders/{user_id}/review")
def update_admin_founder_review(
    user_id: int,
    payload: AdminFounderReviewRequest,
    db: Session = Depends(get_db),
    current_user: AppUser = Depends(get_current_user),
):
    require_roles(current_user, {"admin"})
    profile = db.query(FounderProfile).filter(FounderProfile.user_id == user_id).first()
    if not profile:
        raise HTTPException(status_code=404, detail="Founder profile not found")

    for field in ["admin_review_status", "admin_review_note", "evaluation_decision"]:
        value = getattr(payload, field)
        if value is not None:
            setattr(profile, field, value)

    db.commit()
    db.refresh(profile)
    return {"profile": founder_profile_payload(profile)}


@app.get("/ai-match")
def ai_match_endpoint(
    user_id: int | None = None,
    db: Session = Depends(get_db),
    current_user: AppUser = Depends(get_current_user),
):
    return get_matches(user_id=user_id, db=db, current_user=current_user)
