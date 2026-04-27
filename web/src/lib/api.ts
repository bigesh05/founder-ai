export type UserRole = "founder" | "investor" | "admin";

export type AuthUser = {
  id: number;
  email: string;
  full_name?: string | null;
  role: UserRole;
};

export type Founder = {
  id: number;
  user_id: number;
  founder_name?: string | null;
  startup_name?: string | null;
  idea?: string | null;
  industry?: string | null;
  stage?: string | null;
  experience?: string | null;
  decision?: string | null;
  score_value?: number;
  evaluation_score?: number;
  idea_score?: number;
  market_score?: number;
  team_score?: number;
  traction_score?: number;
  business_model_score?: number;
  investment_readiness_score?: number;
  summary?: string | null;
  strengths?: string | null;
  risks?: string | null;
  next_steps?: string | null;
  evaluation_confidence?: string | null;
  human_review_required?: string | null;
  fairness_note?: string | null;
  programme_track?: string | null;
  seven_day_plan?: string | null;
  thirty_day_plan?: string | null;
  investor_readiness_checklist?: string | null;
  escalation_reason?: string | null;
  location?: string | null;
  funding_need?: string | null;
  problem?: string | null;
  solution?: string | null;
  target_customer?: string | null;
  business_model?: string | null;
  traction?: string | null;
  revenue?: string | null;
  team_size?: string | null;
  website?: string | null;
  pitch_deck_url?: string | null;
  score?: string | null;
};

export type Investor = {
  id: number;
  user_id: number;
  name?: string | null;
  firm?: string | null;
  role_title?: string | null;
  location?: string | null;
  bio?: string | null;
  website?: string | null;
  sector?: string | null;
  stage?: string | null;
  interest?: string | null;
  plans?: InvestmentPlan[];
};

export type InvestmentPlan = {
  id?: number;
  plan_name?: string | null;
  sectors?: string | null;
  stages?: string | null;
  ticket_min?: string | null;
  ticket_max?: string | null;
  geography?: string | null;
  thesis?: string | null;
  interest_level?: string | null;
};

export type FounderInvestorMatch = {
  founder: Founder;
  investor: Investor;
  plan?: InvestmentPlan | null;
  match_score: number;
  match_percentage: number;
  decision: string;
  reasons: string[];
  reason: string;
  intro_angle?: string;
  investor_concerns?: string[];
  match_confidence?: string;
  founder_preparation?: string[];
};

export type ProgressUpdate = {
  id: number;
  user_id: number;
  title?: string | null;
  traction?: string | null;
  blockers?: string | null;
  asks?: string | null;
  next_milestone?: string | null;
  confidence?: string | null;
  created_at?: string | null;
};

export type AdminImpact = {
  metrics: {
    founders: number;
    investors: number;
    investment_plans: number;
    progress_updates: number;
    evaluated_founders: number;
    ready_founders: number;
    review_needed: number;
    average_score: number;
  };
  review_queue: Array<{
    id: number;
    user_id: number;
    startup_name?: string | null;
    founder_name?: string | null;
    decision?: string | null;
    score?: number;
    fairness_note?: string | null;
    summary?: string | null;
  }>;
  recent_updates: ProgressUpdate[];
};

export const API_BASE =
  process.env.NEXT_PUBLIC_API_BASE_URL ??
  (process.env.NODE_ENV === "development" ? "http://127.0.0.1:8000" : "");

export async function apiRequest<T>(
  path: string,
  options: RequestInit = {},
): Promise<T> {
  if (!API_BASE) {
    throw new Error("NEXT_PUBLIC_API_BASE_URL is not configured");
  }

  const response = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      ...(options.headers ?? {}),
    },
  });

  const text = await response.text();
  const data = text ? JSON.parse(text) : null;

  if (!response.ok) {
    throw new Error(data?.detail ?? "Request failed");
  }

  return data as T;
}

export function saveUser(user: AuthUser) {
  localStorage.setItem("founderai_user", JSON.stringify(user));
}

export function readUser(): AuthUser | null {
  if (typeof window === "undefined") return null;
  const raw = localStorage.getItem("founderai_user");
  return raw ? (JSON.parse(raw) as AuthUser) : null;
}

export function clearUser() {
  localStorage.removeItem("founderai_user");
}
