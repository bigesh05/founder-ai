from sqlalchemy import create_engine, Column, DateTime, ForeignKey, Integer, String, Text, UniqueConstraint, func, inspect, text
from sqlalchemy.orm import declarative_base, sessionmaker
from dotenv import load_dotenv
from pathlib import Path
import os
from urllib.parse import parse_qsl, urlencode, urlsplit, urlunsplit

BASE_DIR = Path(__file__).resolve().parent.parent
load_dotenv(BASE_DIR / ".env")

DATABASE_URL = os.getenv("DATABASE_URL")

if not DATABASE_URL:
    raise RuntimeError(
        "DATABASE_URL is required. Set it to your Supabase Postgres connection string."
    )


def ensure_sslmode(database_url):
    if not database_url.startswith(("postgresql://", "postgresql+psycopg2://")):
        return database_url

    parts = urlsplit(database_url)
    if "xxxxx" in (parts.hostname or ""):
        raise ValueError(
            "DATABASE_URL still contains the placeholder host "
            "'db.xxxxx.supabase.co'. Replace it with your real Supabase "
            "database connection string."
        )

    query = dict(parse_qsl(parts.query, keep_blank_values=True))
    query.setdefault("sslmode", "require")
    return urlunsplit((
        parts.scheme,
        parts.netloc,
        parts.path,
        urlencode(query),
        parts.fragment
    ))


def build_engine(database_url):
    database_url = ensure_sslmode(database_url)
    connect_args = {}
    engine_args = {}

    if database_url.startswith("sqlite"):
        connect_args = {"check_same_thread": False}
    else:
        engine_args = {"pool_pre_ping": True}

    return create_engine(
        database_url,
        connect_args=connect_args,
        **engine_args
    )


engine = build_engine(DATABASE_URL)

SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)

Base = declarative_base()


class AppUser(Base):
    __tablename__ = "app_users"
    __table_args__ = (UniqueConstraint("email", name="uq_app_users_email"),)

    id = Column(Integer, primary_key=True, index=True)
    email = Column(String, nullable=False, index=True)
    full_name = Column(String)
    password_hash = Column(String, nullable=False)
    role = Column(String, nullable=False)  # founder / investor / mentor / admin
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), server_default=func.now(), onupdate=func.now())


class FounderProfile(Base):
    __tablename__ = "founder_profiles"
    __table_args__ = (UniqueConstraint("user_id", name="uq_founder_profiles_user_id"),)

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("app_users.id"), nullable=False, index=True)
    founder_name = Column(String)
    startup_name = Column(String)
    experience = Column(String)
    industry = Column(String)
    stage = Column(String)
    idea = Column(Text)
    problem = Column(Text)
    solution = Column(Text)
    target_customer = Column(Text)
    business_model = Column(Text)
    traction = Column(Text)
    revenue = Column(String)
    team_size = Column(String)
    website = Column(String)
    pitch_deck_url = Column(String)
    location = Column(String)
    funding_need = Column(String)
    evaluation_result = Column(Text)
    evaluation_decision = Column(String)
    evaluation_score = Column(Integer)
    idea_score = Column(Integer)
    market_score = Column(Integer)
    team_score = Column(Integer)
    traction_score = Column(Integer)
    business_model_score = Column(Integer)
    investment_readiness_score = Column(Integer)
    evaluation_strengths = Column(Text)
    evaluation_risks = Column(Text)
    evaluation_next_steps = Column(Text)
    evaluation_summary = Column(Text)
    evaluation_confidence = Column(String)
    human_review_required = Column(String)
    fairness_note = Column(Text)
    programme_track = Column(String)
    seven_day_plan = Column(Text)
    thirty_day_plan = Column(Text)
    investor_readiness_checklist = Column(Text)
    escalation_reason = Column(Text)
    admin_review_status = Column(String)
    admin_review_note = Column(Text)
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), server_default=func.now(), onupdate=func.now())


class InvestorProfile(Base):
    __tablename__ = "investor_profiles"
    __table_args__ = (UniqueConstraint("user_id", name="uq_investor_profiles_user_id"),)

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("app_users.id"), nullable=False, index=True)
    investor_name = Column(String)
    firm = Column(String)
    role_title = Column(String)
    location = Column(String)
    bio = Column(Text)
    website = Column(String)
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), server_default=func.now(), onupdate=func.now())


class InvestmentPlan(Base):
    __tablename__ = "investment_plans"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("app_users.id"), nullable=False, index=True)
    plan_name = Column(String)
    sectors = Column(String)
    stages = Column(String)
    ticket_min = Column(String)
    ticket_max = Column(String)
    geography = Column(String)
    thesis = Column(Text)
    interest_level = Column(String)
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), server_default=func.now(), onupdate=func.now())


class MentorProfile(Base):
    __tablename__ = "mentor_profiles"
    __table_args__ = (UniqueConstraint("user_id", name="uq_mentor_profiles_user_id"),)

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("app_users.id"), nullable=False, index=True)
    mentor_name = Column(String)
    role_title = Column(String)
    company = Column(String)
    location = Column(String)
    bio = Column(Text)
    expertise = Column(Text)
    sectors = Column(String)
    stages = Column(String)
    experience_years = Column(String)
    availability = Column(String)
    session_style = Column(String)
    investor_network = Column(Text)
    website = Column(String)
    linkedin = Column(String)
    contact_email = Column(String)
    contact_note = Column(Text)
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), server_default=func.now(), onupdate=func.now())


class MentorRequest(Base):
    __tablename__ = "mentor_requests"
    __table_args__ = (
        UniqueConstraint("founder_user_id", "mentor_user_id", name="uq_mentor_requests_founder_mentor"),
    )

    id = Column(Integer, primary_key=True, index=True)
    founder_user_id = Column(Integer, ForeignKey("app_users.id"), nullable=False, index=True)
    mentor_user_id = Column(Integer, ForeignKey("app_users.id"), nullable=False, index=True)
    message = Column(Text)
    status = Column(String, default="Pending")
    mentor_response = Column(Text)
    meeting_link = Column(String)
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), server_default=func.now(), onupdate=func.now())


class InvestorRequest(Base):
    __tablename__ = "investor_requests"
    __table_args__ = (
        UniqueConstraint("founder_user_id", "investor_user_id", name="uq_investor_requests_founder_investor"),
    )

    id = Column(Integer, primary_key=True, index=True)
    founder_user_id = Column(Integer, ForeignKey("app_users.id"), nullable=False, index=True)
    investor_user_id = Column(Integer, ForeignKey("app_users.id"), nullable=False, index=True)
    message = Column(Text)
    status = Column(String, default="Pending")
    investor_response = Column(Text)
    meeting_link = Column(String)
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), server_default=func.now(), onupdate=func.now())


class ProgressUpdate(Base):
    __tablename__ = "progress_updates"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("app_users.id"), nullable=False, index=True)
    title = Column(String)
    traction = Column(Text)
    blockers = Column(Text)
    asks = Column(Text)
    next_milestone = Column(Text)
    confidence = Column(String)
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), server_default=func.now(), onupdate=func.now())


class SavedMatch(Base):
    __tablename__ = "saved_matches"
    __table_args__ = (
        UniqueConstraint(
            "user_id",
            "founder_user_id",
            "investor_user_id",
            "plan_id",
            name="uq_saved_matches_user_founder_investor_plan",
        ),
    )

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("app_users.id"), nullable=False, index=True)
    founder_user_id = Column(Integer, ForeignKey("app_users.id"), nullable=False, index=True)
    investor_user_id = Column(Integer, ForeignKey("app_users.id"), nullable=False, index=True)
    plan_id = Column(Integer, ForeignKey("investment_plans.id"), nullable=True, index=True)
    status = Column(String, default="Saved")
    notes = Column(Text)
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), server_default=func.now(), onupdate=func.now())


class ChatMessage(Base):
    __tablename__ = "chat_messages"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("app_users.id"), nullable=False, index=True)
    role = Column(String, nullable=False)
    content = Column(Text, nullable=False)
    created_at = Column(DateTime(timezone=True), server_default=func.now())


class DirectConversation(Base):
    __tablename__ = "direct_conversations"
    __table_args__ = (
        UniqueConstraint("user_one_id", "user_two_id", name="uq_direct_conversations_pair"),
    )

    id = Column(Integer, primary_key=True, index=True)
    user_one_id = Column(Integer, ForeignKey("app_users.id"), nullable=False, index=True)
    user_two_id = Column(Integer, ForeignKey("app_users.id"), nullable=False, index=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), server_default=func.now(), onupdate=func.now())


class DirectMessage(Base):
    __tablename__ = "direct_messages"

    id = Column(Integer, primary_key=True, index=True)
    conversation_id = Column(Integer, ForeignKey("direct_conversations.id"), nullable=False, index=True)
    sender_user_id = Column(Integer, ForeignKey("app_users.id"), nullable=False, index=True)
    content = Column(Text, nullable=False)
    created_at = Column(DateTime(timezone=True), server_default=func.now())


def ensure_schema_updates():
    inspector = inspect(engine)
    if "founder_profiles" not in inspector.get_table_names():
        return

    existing_columns = {
        column["name"] for column in inspector.get_columns("founder_profiles")
    }
    required_columns = {
        "problem": "TEXT",
        "solution": "TEXT",
        "target_customer": "TEXT",
        "business_model": "TEXT",
        "traction": "TEXT",
        "revenue": "VARCHAR",
        "team_size": "VARCHAR",
        "website": "VARCHAR",
        "pitch_deck_url": "VARCHAR",
        "evaluation_result": "TEXT",
        "evaluation_decision": "VARCHAR",
        "evaluation_score": "INTEGER",
        "idea_score": "INTEGER",
        "market_score": "INTEGER",
        "team_score": "INTEGER",
        "traction_score": "INTEGER",
        "business_model_score": "INTEGER",
        "investment_readiness_score": "INTEGER",
        "evaluation_strengths": "TEXT",
        "evaluation_risks": "TEXT",
        "evaluation_next_steps": "TEXT",
        "evaluation_summary": "TEXT",
        "evaluation_confidence": "VARCHAR",
        "human_review_required": "VARCHAR",
        "fairness_note": "TEXT",
        "programme_track": "VARCHAR",
        "seven_day_plan": "TEXT",
        "thirty_day_plan": "TEXT",
        "investor_readiness_checklist": "TEXT",
        "escalation_reason": "TEXT",
        "admin_review_status": "VARCHAR",
        "admin_review_note": "TEXT",
    }

    with engine.begin() as connection:
        for column_name, column_type in required_columns.items():
            if column_name not in existing_columns:
                connection.execute(
                    text(f"ALTER TABLE founder_profiles ADD COLUMN {column_name} {column_type}")
                )

    if "saved_matches" in inspector.get_table_names():
        existing_saved_match_columns = {
            column["name"] for column in inspector.get_columns("saved_matches")
        }
        saved_match_columns = {
            "status": "VARCHAR",
            "notes": "TEXT",
            "updated_at": "TIMESTAMP WITH TIME ZONE",
        }
        with engine.begin() as connection:
            for column_name, column_type in saved_match_columns.items():
                if column_name not in existing_saved_match_columns:
                    connection.execute(
                        text(f"ALTER TABLE saved_matches ADD COLUMN {column_name} {column_type}")
                    )
