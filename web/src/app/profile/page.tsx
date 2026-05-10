"use client";

import { FormEvent, useCallback, useEffect, useState } from "react";
import { RequireUser } from "@/components/RequireUser";
import { EmptyState, PageHeader, ScoreMeter } from "@/components/VisualBits";
import { apiRequest, type AuthUser, type InvestmentPlan } from "@/lib/api";

type FounderProfile = Record<string, string | number | null>;
type InvestorProfile = Record<string, string | null>;
type MentorProfile = Record<string, string | null>;

export default function ProfilePage() {
  return (
    <RequireUser>
      {(user) =>
        user.role === "investor" ? (
          <InvestorProfilePage user={user} />
        ) : user.role === "mentor" ? (
          <MentorProfilePage user={user} />
        ) : (
          <FounderProfilePage user={user} />
        )
      }
    </RequireUser>
  );
}

function FounderProfilePage({ user }: { user: AuthUser }) {
  const [profile, setProfile] = useState<FounderProfile | null>(null);
  const [editing, setEditing] = useState(false);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");

  useEffect(() => {
    apiRequest<{ profile: FounderProfile | null }>(`/users/${user.id}/founder-profile`).then((data) => {
      setProfile(data.profile);
      setEditing(!data.profile);
    });
  }, [user.id]);

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setLoading(true);
    setMessage("");
    const form = Object.fromEntries(new FormData(event.currentTarget));
    try {
      const result = await apiRequest<{ profile: FounderProfile; evaluation_error?: string }>(
        `/users/${user.id}/founder-profile`,
        { method: "PUT", body: JSON.stringify(form) },
      );
      setProfile(result.profile);
      setEditing(false);
      setMessage(result.evaluation_error ? `Saved, but evaluation failed: ${result.evaluation_error}` : "Profile saved and evaluated.");
    } catch (err) {
      setMessage(err instanceof Error ? err.message : "Could not save profile.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div>
      <span className="badge">Founder workspace</span>
      <h1 className="mt-4 text-4xl font-black">Profile & evaluation</h1>
      <p className="mt-2 max-w-2xl text-slate-600">
        Build the profile that powers your AI recommendation, investor plan and matching.
      </p>

      {message && <p className="mt-6 rounded-lg bg-teal-50 p-3 text-teal-800">{message}</p>}

      {!editing && profile && (
        <FounderProfileView profile={profile} onEdit={() => setEditing(true)} />
      )}

      {!editing && !profile && (
        <section className="mt-8 panel p-6">
          <h2 className="text-2xl font-black">No founder profile yet</h2>
          <p className="mt-2 text-slate-600">Add your founder and startup details to unlock evaluation, matching and personalised AI guidance.</p>
          <button onClick={() => setEditing(true)} className="mt-5 button-primary">Add profile</button>
        </section>
      )}

      {editing && (
        <form onSubmit={save} className="mt-8 grid gap-6">
          <div className="flex items-center justify-between gap-4">
            <h2 className="text-2xl font-black">{profile ? "Edit founder profile" : "Create founder profile"}</h2>
            {profile && (
              <button type="button" onClick={() => setEditing(false)} className="button-secondary">
                Cancel
              </button>
            )}
          </div>

          <Section title="Basics">
            <Field name="founder_name" label="Founder name" defaultValue={text(profile, "founder_name", user.full_name ?? "")} />
            <Field name="startup_name" label="Startup name" defaultValue={text(profile, "startup_name")} />
            <Field name="industry" label="Industry" defaultValue={text(profile, "industry")} />
            <Select name="stage" label="Startup stage" defaultValue={text(profile, "stage", "Idea")} options={["Idea", "MVP", "Growth"]} />
            <Select name="experience" label="Experience level" defaultValue={text(profile, "experience", "Beginner")} options={["Beginner", "Intermediate", "Experienced"]} />
            <Field name="location" label="Location" defaultValue={text(profile, "location")} />
          </Section>

          <Section title="Problem & solution">
            <TextArea name="idea" label="Startup idea" defaultValue={text(profile, "idea")} />
            <TextArea name="problem" label="Problem" defaultValue={text(profile, "problem")} />
            <TextArea name="solution" label="Solution" defaultValue={text(profile, "solution")} />
            <TextArea name="target_customer" label="Target customer" defaultValue={text(profile, "target_customer")} />
            <TextArea name="business_model" label="Business model" defaultValue={text(profile, "business_model")} />
          </Section>

          <Section title="Traction & funding">
            <TextArea name="traction" label="Traction" defaultValue={text(profile, "traction")} />
            <Field name="revenue" label="Revenue / users" defaultValue={text(profile, "revenue")} />
            <Field name="team_size" label="Team size" defaultValue={text(profile, "team_size")} />
            <Field name="funding_need" label="Funding need" defaultValue={text(profile, "funding_need")} />
            <Field name="website" label="Website / demo" defaultValue={text(profile, "website")} />
            <Field name="pitch_deck_url" label="Pitch deck link" defaultValue={text(profile, "pitch_deck_url")} />
          </Section>

          <button disabled={loading} className="button-primary w-fit">
            {loading ? "Saving and evaluating..." : "Save profile"}
          </button>
        </form>
      )}

      {profile?.evaluation_result && (
        <section className="mt-10 panel p-6">
          <h2 className="text-2xl font-black">Saved evaluation</h2>
          <p className="mt-2 text-slate-600">{text(profile, "evaluation_summary")}</p>
          <div className="mt-4 grid gap-3 md:grid-cols-3">
            <Info label="Decision" value={text(profile, "evaluation_decision", "Pending")} />
            <Info label="AI confidence" value={text(profile, "evaluation_confidence", "Medium")} />
            <Info label="Human review" value={text(profile, "human_review_required", "Yes")} />
            <Info label="Programme track" value={text(profile, "programme_track", "Validation sprint")} />
            <Info label="Escalation reason" value={text(profile, "escalation_reason", "Human mentor review recommended.")} />
          </div>
          <div className="mt-5 grid gap-3 md:grid-cols-4">
            {[
              ["Overall", "evaluation_score"],
              ["Idea", "idea_score"],
              ["Market", "market_score"],
              ["Team", "team_score"],
              ["Traction", "traction_score"],
              ["Business model", "business_model_score"],
              ["Investor readiness", "investment_readiness_score"],
            ].map(([label, key]) => (
              <ScoreMeter key={key} label={label} value={number(profile, key)} />
            ))}
          </div>
          <div className="mt-5 grid gap-3 md:grid-cols-3">
            <Info label="Strengths" value={text(profile, "evaluation_strengths", "-")} />
            <Info label="Risks" value={text(profile, "evaluation_risks", "-")} />
            <Info label="Next steps" value={text(profile, "evaluation_next_steps", "-")} />
          </div>
          <div className="mt-5 grid gap-3 md:grid-cols-3">
            <Info label="7-day action plan" value={text(profile, "seven_day_plan", "-")} />
            <Info label="30-day plan" value={text(profile, "thirty_day_plan", "-")} />
            <Info label="Investor readiness checklist" value={text(profile, "investor_readiness_checklist", "-")} />
          </div>
          <p className="mt-5 rounded-lg border border-slate-200 bg-slate-50 p-4 text-sm text-slate-700">
            {text(profile, "fairness_note", "Human review should confirm the recommendation is based on venture evidence, not privilege signals.")}
          </p>
        </section>
      )}
    </div>
  );
}

function FounderProfileView({ profile, onEdit }: { profile: FounderProfile; onEdit: () => void }) {
  return (
    <section className="mt-8 grid gap-6">
      <div className="panel p-6">
        <div className="flex flex-col justify-between gap-4 md:flex-row md:items-start">
          <div>
            <p className="text-sm font-bold uppercase text-slate-400">{text(profile, "founder_name", "Founder")}</p>
            <h2 className="mt-1 text-3xl font-black">{text(profile, "startup_name", "Startup profile")}</h2>
            <p className="mt-2 max-w-3xl text-slate-600">{text(profile, "idea", "No idea summary saved yet.")}</p>
          </div>
          <button onClick={onEdit} className="button-primary">Edit profile</button>
        </div>
        <div className="mt-6 grid gap-3 md:grid-cols-4">
          <Info label="Industry" value={text(profile, "industry", "-")} />
          <Info label="Stage" value={text(profile, "stage", "-")} />
          <Info label="Location" value={text(profile, "location", "-")} />
          <Info label="Funding need" value={text(profile, "funding_need", "-")} />
        </div>
      </div>

      <section className="panel p-6">
        <h2 className="text-2xl font-black">Business profile</h2>
        <div className="mt-5 grid gap-3 md:grid-cols-2">
          <Info label="Problem" value={text(profile, "problem", "-")} />
          <Info label="Solution" value={text(profile, "solution", "-")} />
          <Info label="Target customer" value={text(profile, "target_customer", "-")} />
          <Info label="Business model" value={text(profile, "business_model", "-")} />
          <Info label="Traction" value={text(profile, "traction", "-")} />
          <Info label="Revenue / users" value={text(profile, "revenue", "-")} />
          <Info label="Team size" value={text(profile, "team_size", "-")} />
          <Info label="Website / demo" value={text(profile, "website", "-")} />
        </div>
      </section>
    </section>
  );
}

function InvestorProfilePage({ user }: { user: AuthUser }) {
  const [profile, setProfile] = useState<InvestorProfile | null>(null);
  const [plans, setPlans] = useState<InvestmentPlan[]>([]);
  const [editingProfile, setEditingProfile] = useState(false);
  const [addingPlan, setAddingPlan] = useState(false);
  const [message, setMessage] = useState("");

  const load = useCallback(async () => {
    const data = await apiRequest<{ profile: InvestorProfile | null; plans: InvestmentPlan[] }>(
      `/users/${user.id}/investor-profile`,
    );
    setProfile(data.profile);
    setEditingProfile(!data.profile);
    setPlans(data.plans ?? []);
  }, [user.id]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void load();
  }, [load]);

  async function saveProfile(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = Object.fromEntries(new FormData(event.currentTarget));
    await apiRequest(`/users/${user.id}/investor-profile`, { method: "PUT", body: JSON.stringify(form) });
    setMessage("Investor profile saved.");
    setEditingProfile(false);
    await load();
  }

  async function addPlan(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = Object.fromEntries(new FormData(event.currentTarget));
    await apiRequest(`/users/${user.id}/investment-plans`, { method: "POST", body: JSON.stringify(form) });
    setMessage("Investment plan saved.");
    setAddingPlan(false);
    await load();
  }

  return (
    <div>
      <PageHeader
        eyebrow="Investor workspace"
        title="Investor profile"
        description="A clean investor dossier that founders and the matching engine can understand."
        action={
          profile && !editingProfile ? (
            <button onClick={() => setEditingProfile(true)} className="button-primary">Edit profile</button>
          ) : null
        }
      />
      {message && <p className="mt-6 rounded-lg bg-teal-50 p-3 text-teal-800">{message}</p>}

      {!editingProfile && profile && <InvestorProfileView profile={profile} />}

      {!editingProfile && !profile && (
        <div className="mt-8">
          <EmptyState
            title="Create your investor dossier"
            text="Add your profile once so founders can understand your focus and the platform can calculate useful matches."
            action={<button onClick={() => setEditingProfile(true)} className="button-primary">Create investor profile</button>}
          />
        </div>
      )}

      {editingProfile && (
        <form onSubmit={saveProfile} className="mt-8 panel grid gap-4 p-6 md:grid-cols-2">
          <div className="flex items-center justify-between gap-4 md:col-span-2">
            <h2 className="text-2xl font-black">{profile ? "Edit investor profile" : "Create investor profile"}</h2>
            {profile && (
              <button type="button" onClick={() => setEditingProfile(false)} className="button-secondary">
                Cancel
              </button>
            )}
          </div>
          <Field name="investor_name" label="Name" defaultValue={text(profile, "investor_name", user.full_name ?? "")} />
          <Field name="firm" label="Firm / organisation" defaultValue={text(profile, "firm")} />
          <Field name="role_title" label="Role / title" defaultValue={text(profile, "role_title")} />
          <Field name="location" label="Location" defaultValue={text(profile, "location")} />
          <Field name="website" label="Website" defaultValue={text(profile, "website")} />
          <TextArea name="bio" label="Short bio / thesis summary" defaultValue={text(profile, "bio")} />
          <button className="button-primary w-fit">Save profile</button>
        </form>
      )}

      <section className="mt-8">
        <div className="flex flex-col justify-between gap-4 md:flex-row md:items-center">
          <div>
            <p className="text-sm font-bold uppercase text-slate-400">Investment thesis</p>
            <h2 className="mt-1 text-2xl font-black">Investment plans</h2>
          </div>
          {!addingPlan && (
            <button onClick={() => setAddingPlan(true)} className="button-primary">
              Add investment plan
            </button>
          )}
        </div>
        <div className="mt-4 grid gap-4 md:grid-cols-2">
          {plans.map((plan) => (
            <div key={plan.id} className="panel p-5">
              <h3 className="text-xl font-black">{plan.plan_name || "Investment plan"}</h3>
              <p className="mt-2 text-slate-600">{plan.thesis}</p>
              <div className="mt-4 grid gap-3 sm:grid-cols-2">
                <Info label="Sectors" value={plan.sectors || "-"} />
                <Info label="Stages" value={plan.stages || "-"} />
                <Info label="Ticket" value={`${plan.ticket_min || "-"} to ${plan.ticket_max || "-"}`} />
                <Info label="Geography" value={plan.geography || "-"} />
              </div>
            </div>
          ))}
        </div>
        {plans.length === 0 && !addingPlan && (
          <div className="mt-4">
            <EmptyState
              title="No investment plans yet"
              text="Create at least one plan so founder matches can be ranked by stage, sector, geography and ticket size."
              action={<button onClick={() => setAddingPlan(true)} className="button-primary">Add investment plan</button>}
            />
          </div>
        )}
        {addingPlan && (
          <form onSubmit={addPlan} className="mt-5 panel grid gap-4 p-6 md:grid-cols-2">
            <div className="flex items-center justify-between gap-4 md:col-span-2">
              <h3 className="text-2xl font-black">Add investment plan</h3>
              <button type="button" onClick={() => setAddingPlan(false)} className="button-secondary">Cancel</button>
            </div>
            <Field name="plan_name" label="Plan name" />
            <Field name="sectors" label="Sectors" />
            <Field name="stages" label="Stages" />
            <Field name="geography" label="Geography" />
            <Field name="ticket_min" label="Ticket min" />
            <Field name="ticket_max" label="Ticket max" />
            <Select name="interest_level" label="Interest level" options={["High", "Medium", "Low"]} />
            <TextArea name="thesis" label="Thesis" />
            <button className="button-primary w-fit">Save investment plan</button>
          </form>
        )}
      </section>
    </div>
  );
}

function InvestorProfileView({ profile }: { profile: InvestorProfile }) {
  return (
    <section className="mt-8 panel p-6">
      <div>
        <p className="text-sm font-bold uppercase text-slate-400">{text(profile, "role_title", "Investor")}</p>
        <h2 className="mt-1 text-3xl font-black">{text(profile, "firm", text(profile, "investor_name", "Investor profile"))}</h2>
        <p className="mt-3 max-w-3xl leading-7 text-slate-600">{text(profile, "bio", "No thesis summary saved yet.")}</p>
      </div>
      <div className="mt-6 grid gap-3 md:grid-cols-4">
        <Info label="Name" value={text(profile, "investor_name", "-")} />
        <Info label="Location" value={text(profile, "location", "-")} />
        <Info label="Website" value={text(profile, "website", "-")} />
        <Info label="Signal" value="Visible to matched founders" />
      </div>
    </section>
  );
}

function MentorProfilePage({ user }: { user: AuthUser }) {
  const [profile, setProfile] = useState<MentorProfile | null>(null);
  const [editing, setEditing] = useState(false);
  const [message, setMessage] = useState("");

  const load = useCallback(async () => {
    const data = await apiRequest<{ profile: MentorProfile | null }>(`/users/${user.id}/mentor-profile`);
    setProfile(data.profile);
    setEditing(!data.profile);
  }, [user.id]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void load();
  }, [load]);

  async function saveProfile(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = Object.fromEntries(new FormData(event.currentTarget));
    await apiRequest(`/users/${user.id}/mentor-profile`, { method: "PUT", body: JSON.stringify(form) });
    setMessage("Mentor profile saved.");
    setEditing(false);
    await load();
  }

  return (
    <div>
      <PageHeader
        eyebrow="Mentor workspace"
        title="Mentor profile"
        description="This is the public expert profile founders can review before requesting guidance. Contact details stay hidden until you accept a request."
        action={
          profile && !editing ? (
            <button onClick={() => setEditing(true)} className="button-primary">Edit profile</button>
          ) : null
        }
      />
      {message && <p className="mt-6 rounded-lg bg-teal-50 p-3 text-teal-800">{message}</p>}

      {!editing && profile && <MentorProfileView profile={profile} />}

      {!editing && !profile && (
        <div className="mt-8">
          <EmptyState
            title="Create your mentor profile"
            text="Add your expertise, availability and contact method so founders can request guidance."
            action={<button onClick={() => setEditing(true)} className="button-primary">Create mentor profile</button>}
          />
        </div>
      )}

      {editing && (
        <form onSubmit={saveProfile} className="mt-8 grid gap-6">
          <Section title="Mentor basics">
            <Field name="mentor_name" label="Name" defaultValue={text(profile, "mentor_name", user.full_name ?? "")} />
            <Field name="role_title" label="Role / title" defaultValue={text(profile, "role_title")} />
            <Field name="company" label="Company / organisation" defaultValue={text(profile, "company")} />
            <Field name="location" label="Location" defaultValue={text(profile, "location")} />
            <Field name="website" label="Website" defaultValue={text(profile, "website")} />
            <Field name="linkedin" label="LinkedIn" defaultValue={text(profile, "linkedin")} />
          </Section>
          <Section title="Expertise">
            <TextArea name="bio" label="Mentor bio" defaultValue={text(profile, "bio")} />
            <TextArea name="expertise" label="Expertise areas" defaultValue={text(profile, "expertise")} />
            <Field name="sectors" label="Sectors you support" defaultValue={text(profile, "sectors")} />
            <Field name="stages" label="Startup stages you support" defaultValue={text(profile, "stages")} />
            <Field name="experience_years" label="Years of experience" defaultValue={text(profile, "experience_years")} />
            <Field name="availability" label="Availability" defaultValue={text(profile, "availability")} />
          </Section>
          <Section title="Contact after acceptance">
            <Field name="session_style" label="Session style" defaultValue={text(profile, "session_style")} />
            <Field name="contact_email" label="Contact email" defaultValue={text(profile, "contact_email")} />
            <TextArea name="investor_network" label="Investor network / introduction support" defaultValue={text(profile, "investor_network")} />
            <TextArea name="contact_note" label="Contact note" defaultValue={text(profile, "contact_note")} />
          </Section>
          <div className="flex gap-3">
            <button className="button-primary w-fit">Save profile</button>
            {profile && <button type="button" onClick={() => setEditing(false)} className="button-secondary">Cancel</button>}
          </div>
        </form>
      )}
    </div>
  );
}

function MentorProfileView({ profile }: { profile: MentorProfile }) {
  return (
    <section className="mt-8 grid gap-6">
      <div className="panel p-6">
        <p className="text-sm font-bold uppercase text-slate-400">{text(profile, "role_title", "Mentor")}</p>
        <h2 className="mt-1 text-3xl font-black">{text(profile, "mentor_name", "Mentor profile")}</h2>
        <p className="mt-3 max-w-3xl leading-7 text-slate-600">{text(profile, "bio", "No bio saved yet.")}</p>
        <div className="mt-6 grid gap-3 md:grid-cols-4">
          <Info label="Company" value={text(profile, "company", "-")} />
          <Info label="Location" value={text(profile, "location", "-")} />
          <Info label="Availability" value={text(profile, "availability", "-")} />
          <Info label="Experience" value={text(profile, "experience_years", "-")} />
        </div>
      </div>
      <div className="panel p-6">
        <h3 className="text-2xl font-black">Support profile</h3>
        <div className="mt-5 grid gap-3 md:grid-cols-2">
          <Info label="Expertise" value={text(profile, "expertise", "-")} />
          <Info label="Sectors" value={text(profile, "sectors", "-")} />
          <Info label="Stages" value={text(profile, "stages", "-")} />
          <Info label="Session style" value={text(profile, "session_style", "-")} />
          <Info label="Investor network support" value={text(profile, "investor_network", "-")} />
          <Info label="Contact email" value={text(profile, "contact_email", "-")} />
          <Info label="Contact note" value={text(profile, "contact_note", "-")} />
        </div>
      </div>
    </section>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="panel grid gap-4 p-6 md:grid-cols-2">
      <h2 className="md:col-span-2 text-2xl font-black">{title}</h2>
      {children}
    </section>
  );
}

function Field({ name, label, defaultValue = "" }: { name: string; label: string; defaultValue?: string }) {
  return (
    <label>
      <span className="label">{label}</span>
      <input name={name} defaultValue={defaultValue} className="field" />
    </label>
  );
}

function TextArea({ name, label, defaultValue = "" }: { name: string; label: string; defaultValue?: string }) {
  return (
    <label className="md:col-span-2">
      <span className="label">{label}</span>
      <textarea name={name} defaultValue={defaultValue} className="field min-h-28" />
    </label>
  );
}

function Select({ name, label, options, defaultValue }: { name: string; label: string; options: string[]; defaultValue?: string }) {
  return (
    <label>
      <span className="label">{label}</span>
      <select name={name} defaultValue={defaultValue ?? options[0]} className="field">
        {options.map((option) => (
          <option key={option} value={option}>{option}</option>
        ))}
      </select>
    </label>
  );
}

function Info({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-lg border border-slate-200 bg-slate-50 p-4">
      <p className="text-sm font-bold text-slate-500">{label}</p>
      <p className="mt-1 whitespace-pre-line text-slate-700">{value}</p>
    </div>
  );
}

function text(data: Record<string, unknown> | null, key: string, fallback = "") {
  const value = data?.[key];
  return value === null || value === undefined ? fallback : String(value);
}

function number(data: Record<string, unknown> | null, key: string) {
  const value = Number(data?.[key] ?? 0);
  return Number.isFinite(value) ? value : 0;
}
