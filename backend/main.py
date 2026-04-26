from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
import requests
import os
import hashlib
import hmac
import secrets
from dotenv import load_dotenv
from backend.database import Base, engine, ensure_schema_updates
from backend.database import SessionLocal
from fastapi import Depends
from sqlalchemy.orm import Session
from backend.database import Founder
import re
from backend.database import AppUser, FounderProfile, InvestmentPlan, Investor, InvestorProfile, ProgressUpdate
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
ENABLE_PROTOTYPE_ENDPOINTS = os.getenv("ENABLE_PROTOTYPE_ENDPOINTS", "false").lower() == "true"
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


VALID_ROLES = {"founder", "investor", "admin"}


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
        ],
    )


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
        "intro_angle": intro_angle,
        "investor_concerns": investor_concerns,
        "match_confidence": "High" if score >= 75 else "Medium" if score >= 45 else "Low",
        "founder_preparation": [
            "Prepare a short traction proof point.",
            "Clarify the funding ask and how it will be used.",
            "Address the top risk from the AI evaluation before outreach.",
        ],
    }


def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()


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
        raise HTTPException(status_code=400, detail="Role must be founder, investor, or admin")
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

    return user_payload(user)


@app.post("/auth/login")
def login(payload: LoginRequest, db: Session = Depends(get_db)):
    email = normalize_email(payload.email)
    user = db.query(AppUser).filter(AppUser.email == email).first()

    if not user or not verify_password(payload.password, user.password_hash):
        raise HTTPException(status_code=401, detail="Invalid email or password")

    return user_payload(user)


@app.get("/users/{user_id}/founder-profile")
def get_founder_profile(user_id: int, db: Session = Depends(get_db)):
    get_user_or_404(user_id, db)
    profile = db.query(FounderProfile).filter(FounderProfile.user_id == user_id).first()
    if not profile:
        return {"profile": None}

    return {"profile": founder_profile_payload(profile)}


@app.put("/users/{user_id}/founder-profile")
def save_founder_profile(
    user_id: int,
    payload: FounderProfileRequest,
    db: Session = Depends(get_db)
):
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
def get_investor_profile(user_id: int, db: Session = Depends(get_db)):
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
    db: Session = Depends(get_db)
):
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
    db: Session = Depends(get_db)
):
    get_user_or_404(user_id, db)
    plan = InvestmentPlan(user_id=user_id, **payload.model_dump())
    db.add(plan)
    db.commit()
    db.refresh(plan)

    return {
        "plan": investment_plan_payload(plan)
    }


@app.get("/screen")
def screen_founder(
    idea: str,
    experience: str,
    industry: str,
    stage: str,
    db: Session = Depends(get_db)   # ✅ STEP 6 ENABLED HERE
):
    if not ENABLE_PROTOTYPE_ENDPOINTS:
        raise HTTPException(status_code=404, detail="Prototype endpoint is disabled")

    prompt = f"""
You are an expert startup screening AI used by an accelerator fund.

Your job is to evaluate if a founder should get access to the program.

Return STRICTLY in this format:

Score: (0-10)
Decision: (Approved / Needs Improvement / Rejected)

Strengths:
- point 1
- point 2

Risks:
- point 1
- point 2

Recommendation:
- actionable advice

Founder Details:
Idea: {idea}
Experience: {experience}
Industry: {industry}
Stage: {stage}
"""

    result = query_hf(prompt)

    ai_response = extract_ai_content(result)
    if not ai_response:
        raise HTTPException(
            status_code=502,
            detail=result.get("error", "AI response could not be read")
        )

    # ----------------------------
    # 🧠 STEP 6: SAVE TO DATABASE
    # ----------------------------

    decision = "Pending"

    if "Approved" in ai_response:
        decision = "Approved"
    elif "Rejected" in ai_response:
        decision = "Rejected"
    elif "Needs Improvement" in ai_response:
        decision = "Needs Improvement"

    founder = Founder(
        idea=idea,
        experience=experience,
        industry=industry,
        stage=stage,
        score=ai_response,     # store full AI output for now
        decision=decision
    )

    db.add(founder)
    db.commit()
    db.refresh(founder)

    return {
        "response": ai_response,
        "saved_id": founder.id
    }
    
@app.get("/chat")
def chat(
    user_input: str,
    role: str | None = None,
    user_id: int | None = None,
    db: Session = Depends(get_db),
):
    return mentor_response(user_input, role, user_id, db)


@app.post("/chat")
def chat_post(payload: ChatRequest, db: Session = Depends(get_db)):
    return mentor_response(payload.user_input, payload.role, payload.user_id, db)


def mentor_response(user_input: str, role: str | None = None, user_id: int | None = None, db: Session | None = None):
    role = role if role in VALID_ROLES else "founder"
    cleaned_input = user_input.strip()
    if is_small_talk(cleaned_input):
        return {
            "response": small_talk_response(role)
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
You are an expert startup mentor and investor.

Your job:
- Answer general startup, investment and programme questions clearly
- Adapt your advice to the user's role
- Identify risks and suggest practical next steps
- Be practical and structured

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

Platform truth:
- FounderAI currently has founder profile and evaluation, progress updates, AI mentor, investor directory, founder opportunities, matching board, investor profile, investment plans, and admin command center.
- Do not invent tabs, tools, pages, scores, documents or workflows that do not exist in the app.
- If a useful feature does not exist yet, say it could be added later instead of pretending it exists.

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

    return {
        "response": ai_response
    }


def build_platform_ai_context(db: Session, role: str, user_id: int | None):
    founders = db.query(FounderProfile).all()
    investors = db.query(InvestorProfile).all()
    plans = db.query(InvestmentPlan).all()
    updates = db.query(ProgressUpdate).all()

    context = {
        "viewer_role": role,
        "counts": {
            "founders": len(founders),
            "investors": len(investors),
            "investment_plans": len(plans),
            "progress_updates": len(updates),
        },
    }

    if role == "founder" and user_id:
        own_profile = next((founder for founder in founders if founder.user_id == user_id), None)
        context["my_founder_profile"] = compact_founder_context(own_profile) if own_profile else None
        context["available_investors"] = [compact_investor_context(investor, plans) for investor in investors]
        context["my_progress_updates"] = [
            compact_progress_context(update)
            for update in updates
            if update.user_id == user_id
        ][-5:]

    if role == "investor" and user_id:
        own_profile = next((investor for investor in investors if investor.user_id == user_id), None)
        context["my_investor_profile"] = compact_investor_context(own_profile, plans) if own_profile else None
        context["available_founder_opportunities"] = [compact_founder_context(founder) for founder in founders]

    if role == "admin":
        context["founders"] = [compact_founder_context(founder) for founder in founders]
        context["investors"] = [compact_investor_context(investor, plans) for investor in investors]
        context["recent_progress_updates"] = [compact_progress_context(update) for update in updates[-10:]]
        context["review_queue"] = [
            compact_founder_context(founder)
            for founder in founders
            if (founder.human_review_required or "Yes").lower() == "yes"
            or founder.evaluation_decision != "Approved"
        ]

    return context


def compact_founder_context(founder):
    if not founder:
        return None
    return {
        "user_id": founder.user_id,
        "founder_name": founder.founder_name,
        "startup_name": founder.startup_name,
        "industry": founder.industry,
        "stage": founder.stage,
        "location": founder.location,
        "idea": founder.idea,
        "problem": founder.problem,
        "solution": founder.solution,
        "target_customer": founder.target_customer,
        "business_model": founder.business_model,
        "traction": founder.traction,
        "funding_need": founder.funding_need,
        "evaluation_decision": founder.evaluation_decision,
        "evaluation_score": founder.evaluation_score,
        "investment_readiness_score": founder.investment_readiness_score,
        "evaluation_summary": founder.evaluation_summary,
        "risks": founder.evaluation_risks,
        "next_steps": founder.evaluation_next_steps,
        "programme_track": founder.programme_track,
    }


def compact_investor_context(investor, plans):
    if not investor:
        return None
    return {
        "user_id": investor.user_id,
        "investor_name": investor.investor_name,
        "firm": investor.firm,
        "role_title": investor.role_title,
        "location": investor.location,
        "bio": investor.bio,
        "plans": [
            {
                "plan_name": plan.plan_name,
                "sectors": plan.sectors,
                "stages": plan.stages,
                "ticket_min": plan.ticket_min,
                "ticket_max": plan.ticket_max,
                "geography": plan.geography,
                "thesis": plan.thesis,
                "interest_level": plan.interest_level,
            }
            for plan in plans
            if plan.user_id == investor.user_id
        ],
    }


def compact_progress_context(update):
    return {
        "user_id": update.user_id,
        "title": update.title,
        "traction": update.traction,
        "blockers": update.blockers,
        "asks": update.asks,
        "next_milestone": update.next_milestone,
        "confidence": update.confidence,
        "created_at": update.created_at,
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
        "admin": "admin",
    }
    return f"Hi. I’m here to help with {labels.get(role, 'startup')} questions whenever you’re ready."

@app.get("/founders")
def get_founders(db: Session = Depends(get_db)):

    profiles = db.query(FounderProfile).all()

    founders = []
    for profile in profiles:
        payload = founder_profile_payload(profile)
        payload.update(
            {
            "id": profile.id,
            "user_id": profile.user_id,
            "score": profile.evaluation_result,
            "decision": profile.evaluation_decision or "Pending",
            "score_value": profile.evaluation_score or 0,
            "summary": profile.evaluation_summary,
            "strengths": profile.evaluation_strengths,
            "risks": profile.evaluation_risks,
            "next_steps": profile.evaluation_next_steps,
            }
        )
        founders.append(payload)

    return founders
@app.get("/investors")
def get_investors(db: Session = Depends(get_db)):

    profiles = db.query(InvestorProfile).all()

    investors = []

    for profile in profiles:
        plans = (
            db.query(InvestmentPlan)
            .filter(InvestmentPlan.user_id == profile.user_id)
            .all()
        )
        primary_plan = plans[0] if plans else None

        investors.append(
            {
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
                "plans": [
                    {
                        "id": plan.id,
                        "plan_name": plan.plan_name,
                        "sectors": plan.sectors,
                        "stages": plan.stages,
                        "ticket_min": plan.ticket_min,
                        "ticket_max": plan.ticket_max,
                        "geography": plan.geography,
                        "thesis": plan.thesis,
                        "interest_level": plan.interest_level,
                    }
                    for plan in plans
                ],
            }
        )

    return investors


@app.get("/users/{user_id}/progress-updates")
def get_progress_updates(user_id: int, db: Session = Depends(get_db)):
    get_user_or_404(user_id, db)
    updates = (
        db.query(ProgressUpdate)
        .filter(ProgressUpdate.user_id == user_id)
        .order_by(ProgressUpdate.created_at.desc())
        .all()
    )
    return {"updates": [progress_update_payload(update) for update in updates]}


@app.post("/users/{user_id}/progress-updates")
def create_progress_update(
    user_id: int,
    payload: ProgressUpdateRequest,
    db: Session = Depends(get_db),
):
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
):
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
def get_matches(user_id: int | None = None, db: Session = Depends(get_db)):
    founders = db.query(FounderProfile).all()
    investor_query = db.query(InvestorProfile)
    if user_id:
        get_user_or_404(user_id, db)
        investor_query = investor_query.filter(InvestorProfile.user_id == user_id)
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
                matches.append(best_match)

    matches = sorted(matches, key=lambda item: item["match_score"], reverse=True)
    return {"total_matches": len(matches), "matches": matches}


@app.get("/admin/impact")
def get_impact_dashboard(db: Session = Depends(get_db)):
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


@app.get("/prototype-investors")
def get_prototype_investors(db: Session = Depends(get_db)):
    if not ENABLE_PROTOTYPE_ENDPOINTS:
        raise HTTPException(status_code=404, detail="Prototype endpoint is disabled")

    investors = db.query(Investor).all()

    return [
        {
            "id": i.id,
            "name": i.name,
            "firm": i.firm,
            "sector": i.sector,
            "stage": i.stage,
            "interest": i.interest
        }
        for i in investors
    ]
@app.post("/investors")
def create_investor(
    name: str,
    firm: str,
    sector: str,
    stage: str,
    interest: str,
    db: Session = Depends(get_db)
):
    if not ENABLE_PROTOTYPE_ENDPOINTS:
        raise HTTPException(status_code=404, detail="Prototype endpoint is disabled")

    investor = Investor(
        name=name,
        firm=firm,
        sector=sector,
        stage=stage,
        interest=interest
    )

    db.add(investor)
    db.commit()
    db.refresh(investor)

    return {
        "message": "Investor created",
        "id": investor.id
    }
@app.get("/ai-match")
def ai_match_endpoint(user_id: int | None = None, db: Session = Depends(get_db)):
    return get_matches(user_id=user_id, db=db)
