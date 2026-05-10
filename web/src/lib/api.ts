export type UserRole = "founder" | "investor" | "mentor" | "admin";

export type AuthUser = {
  id: number;
  email: string;
  full_name?: string | null;
  role: UserRole;
  token?: string;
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
  evaluation_decision?: string | null;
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
  admin_review_status?: string | null;
  admin_review_note?: string | null;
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
  request?: InvestorRequest | null;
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

export type MentorProfile = {
  id: number;
  user_id: number;
  mentor_name?: string | null;
  role_title?: string | null;
  company?: string | null;
  location?: string | null;
  bio?: string | null;
  expertise?: string | null;
  sectors?: string | null;
  stages?: string | null;
  experience_years?: string | null;
  availability?: string | null;
  session_style?: string | null;
  investor_network?: string | null;
  website?: string | null;
  linkedin?: string | null;
  contact_email?: string | null;
  contact_note?: string | null;
  contact_visible?: boolean;
  request?: MentorRequest | null;
};

export type MentorRequest = {
  id: number;
  founder_user_id: number;
  mentor_user_id: number;
  message?: string | null;
  status?: "Pending" | "Accepted" | "Rejected" | string;
  mentor_response?: string | null;
  meeting_link?: string | null;
  founder?: Founder | null;
  mentor?: MentorProfile | null;
  created_at?: string | null;
  updated_at?: string | null;
};

export type InvestorRequest = {
  id: number;
  founder_user_id: number;
  investor_user_id: number;
  message?: string | null;
  status?: "Pending" | "Accepted" | "Rejected" | string;
  investor_response?: string | null;
  meeting_link?: string | null;
  founder?: Founder | null;
  investor?: Investor | null;
  created_at?: string | null;
  updated_at?: string | null;
};

export type DirectChatUser = AuthUser & {
  display_name?: string | null;
  headline?: string | null;
  detail?: string | null;
  can_start_chat?: boolean;
};

export type DirectMessage = {
  id: number;
  conversation_id: number;
  sender_user_id: number;
  content: string;
  created_at?: string | null;
};

export type DirectConversation = {
  id: number;
  participant?: DirectChatUser | null;
  latest_message?: DirectMessage | null;
  created_at?: string | null;
  updated_at?: string | null;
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
  match_categories?: MatchCategory[];
  intro_angle?: string;
  investor_concerns?: string[];
  match_confidence?: string;
  founder_preparation?: string[];
  improvement_tips?: string[];
};

export type MatchCategory = {
  label: string;
  status: string;
  detail: string;
};

export type SavedMatch = {
  id: number;
  user_id: number;
  founder_user_id: number;
  investor_user_id: number;
  plan_id?: number | null;
  status?: string | null;
  notes?: string | null;
  created_at?: string | null;
  updated_at?: string | null;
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

export type ProgressMetrics = {
  total_updates: number;
  traction_updates: number;
  blockers_open: number;
  asks_open: number;
  confidence_score: number;
  latest_update?: ProgressUpdate | null;
};

export type ChatHistoryMessage = {
  id: number;
  user_id: number;
  role: "user" | "assistant";
  content: string;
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

const DEFAULT_TIMEOUT_MS = 45000;
export const BACKEND_CONNECTED_KEY = "founderai_backend_connected";
export const BACKEND_STATUS_EVENT = "founderai:backend-status";

export async function apiRequest<T>(
  path: string,
  options: RequestInit = {},
): Promise<T> {
  if (!API_BASE) {
    throw new Error("NEXT_PUBLIC_API_BASE_URL is not configured");
  }

  const controller = new AbortController();
  const timeout = window.setTimeout(() => controller.abort(), DEFAULT_TIMEOUT_MS);

  let response: Response;
  const token = readUser()?.token;
  try {
    response = await fetch(`${API_BASE}${path}`, {
      ...options,
      signal: controller.signal,
      headers: {
        "Content-Type": "application/json",
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...(options.headers ?? {}),
      },
    });
  } catch (err) {
    if (err instanceof DOMException && err.name === "AbortError") {
      throw new Error("The backend is waking up. Please try again in a few seconds.");
    }
    throw err;
  } finally {
    window.clearTimeout(timeout);
  }

  const text = await response.text();
  const data = text ? JSON.parse(text) : null;

  if (!response.ok) {
    if (response.status === 401) {
      clearUser();
    }
    throw new Error(data?.detail ?? "Request failed");
  }

  return data as T;
}

export async function warmBackend() {
  if (!API_BASE) return false;

  try {
    await apiRequest("/health");
    return true;
  } catch {
    return false;
  }
}

export function publishBackendStatus(connected: boolean) {
  if (typeof window === "undefined") return;

  localStorage.setItem(BACKEND_CONNECTED_KEY, connected ? "true" : "false");
  window.dispatchEvent(new CustomEvent(BACKEND_STATUS_EVENT, { detail: { connected } }));
}

export function isBackendConnected() {
  if (typeof window === "undefined") return false;
  return localStorage.getItem(BACKEND_CONNECTED_KEY) === "true";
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
