"use client";

import { FormEvent, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { PageHeader } from "@/components/VisualBits";
import { RequireUser } from "@/components/RequireUser";
import { apiRequest, type AuthUser, type InvestmentPlan } from "@/lib/api";

type FieldConfig = {
  name: string;
  label: string;
  kind?: "input" | "textarea" | "select";
  options?: string[];
};

type StepConfig = {
  title: string;
  text: string;
  fields: FieldConfig[];
};

type FormState = Record<string, string>;

const founderSteps: StepConfig[] = [
  {
    title: "Founder and company basics",
    text: "Start with the information investors and programme teams need to identify the founder and company.",
    fields: [
      { name: "founder_name", label: "Founder name" },
      { name: "startup_name", label: "Startup name" },
      { name: "industry", label: "Industry" },
      { name: "stage", label: "Startup stage", kind: "select", options: ["Idea", "MVP", "Growth"] },
      { name: "experience", label: "Experience level", kind: "select", options: ["Beginner", "Intermediate", "Experienced"] },
      { name: "location", label: "Location" },
    ],
  },
  {
    title: "Problem, customer and solution",
    text: "This is the core startup narrative that powers evaluation and matching.",
    fields: [
      { name: "idea", label: "Startup idea", kind: "textarea" },
      { name: "problem", label: "Problem", kind: "textarea" },
      { name: "solution", label: "Solution", kind: "textarea" },
      { name: "target_customer", label: "Target customer", kind: "textarea" },
      { name: "business_model", label: "Business model", kind: "textarea" },
    ],
  },
  {
    title: "Traction and fundraising",
    text: "Add proof, asks and links. Anything skipped stays blank and can be edited later.",
    fields: [
      { name: "traction", label: "Traction", kind: "textarea" },
      { name: "revenue", label: "Revenue / users" },
      { name: "team_size", label: "Team size" },
      { name: "funding_need", label: "Funding need" },
      { name: "website", label: "Website / demo" },
      { name: "pitch_deck_url", label: "Pitch deck link" },
    ],
  },
];

const investorSteps: StepConfig[] = [
  {
    title: "Investor profile",
    text: "Create the investor dossier founders and admins will see.",
    fields: [
      { name: "investor_name", label: "Investor name" },
      { name: "firm", label: "Firm / organisation" },
      { name: "role_title", label: "Role / title" },
      { name: "location", label: "Location" },
      { name: "website", label: "Website" },
    ],
  },
  {
    title: "Investment thesis",
    text: "Summarise what you look for. This helps founders and admins understand your focus.",
    fields: [
      { name: "bio", label: "Short bio / thesis summary", kind: "textarea" },
    ],
  },
  {
    title: "First investment plan",
    text: "Add a plan now, or skip and create one later from your profile.",
    fields: [
      { name: "plan_name", label: "Plan name" },
      { name: "sectors", label: "Sectors" },
      { name: "stages", label: "Stages" },
      { name: "ticket_min", label: "Ticket min" },
      { name: "ticket_max", label: "Ticket max" },
      { name: "geography", label: "Geography" },
      { name: "interest_level", label: "Interest level", kind: "select", options: ["High", "Medium", "Low"] },
      { name: "thesis", label: "Thesis", kind: "textarea" },
    ],
  },
];

const mentorSteps: StepConfig[] = [
  {
    title: "Mentor profile",
    text: "Create the expert profile founders will review before requesting guidance.",
    fields: [
      { name: "mentor_name", label: "Mentor name" },
      { name: "role_title", label: "Role / title" },
      { name: "company", label: "Company / organisation" },
      { name: "location", label: "Location" },
      { name: "website", label: "Website" },
      { name: "linkedin", label: "LinkedIn" },
    ],
  },
  {
    title: "Expertise and support",
    text: "Describe where you can help founders most: strategy, fundraising, product, sales, operations or network introductions.",
    fields: [
      { name: "bio", label: "Mentor bio", kind: "textarea" },
      { name: "expertise", label: "Expertise areas", kind: "textarea" },
      { name: "sectors", label: "Sectors you support" },
      { name: "stages", label: "Startup stages you support" },
      { name: "experience_years", label: "Years of experience" },
    ],
  },
  {
    title: "Availability and contact",
    text: "Contact details stay hidden from founders until you accept their request.",
    fields: [
      { name: "availability", label: "Availability" },
      { name: "session_style", label: "Session style" },
      { name: "investor_network", label: "Investor network / introduction support", kind: "textarea" },
      { name: "contact_email", label: "Contact email" },
      { name: "contact_note", label: "Contact note", kind: "textarea" },
    ],
  },
];

export default function OnboardingPage() {
  return (
    <RequireUser roles={["founder", "investor", "mentor"]}>
      {(user) => <OnboardingContent user={user} />}
    </RequireUser>
  );
}

function OnboardingContent({ user }: { user: AuthUser }) {
  const router = useRouter();
  const steps = user.role === "founder" ? founderSteps : user.role === "mentor" ? mentorSteps : investorSteps;
  const [stepIndex, setStepIndex] = useState(0);
  const [values, setValues] = useState<FormState>(() => ({
    founder_name: user.full_name ?? "",
    investor_name: user.full_name ?? "",
    mentor_name: user.full_name ?? "",
  }));
  const [message, setMessage] = useState("");
  const [saving, setSaving] = useState(false);

  const step = steps[stepIndex];
  const progress = Math.round(((stepIndex + 1) / steps.length) * 100);
  const isLastStep = stepIndex === steps.length - 1;

  const reviewItems = useMemo(
    () => steps.flatMap((item) => item.fields).filter((field) => values[field.name]),
    [steps, values],
  );

  function updateValue(name: string, value: string) {
    setValues((current) => ({ ...current, [name]: value }));
  }

  function captureStep(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (isLastStep) {
      void finish();
      return;
    }
    setStepIndex((current) => current + 1);
  }

  function skipStep() {
    if (isLastStep) {
      void finish();
      return;
    }
    setStepIndex((current) => current + 1);
  }

  async function finish() {
    setSaving(true);
    setMessage("");

    try {
      if (user.role === "founder") {
        await apiRequest(`/users/${user.id}/founder-profile`, {
          method: "PUT",
          body: JSON.stringify(pick(values, founderSteps.flatMap((item) => item.fields.map((field) => field.name)))),
        });
      } else if (user.role === "investor") {
        await apiRequest(`/users/${user.id}/investor-profile`, {
          method: "PUT",
          body: JSON.stringify(pick(values, ["investor_name", "firm", "role_title", "location", "bio", "website"])),
        });

        const plan = pick(values, investorSteps[2].fields.map((field) => field.name)) as InvestmentPlan;
        const hasPlanData = Object.entries(plan).some(([key, value]) => key !== "interest_level" && Boolean(value));
        if (hasPlanData) {
          await apiRequest(`/users/${user.id}/investment-plans`, {
            method: "POST",
            body: JSON.stringify(plan),
          });
        }
      } else {
        await apiRequest(`/users/${user.id}/mentor-profile`, {
          method: "PUT",
          body: JSON.stringify(pick(values, mentorSteps.flatMap((item) => item.fields.map((field) => field.name)))),
        });
      }

      router.push(user.role === "founder" || user.role === "mentor" ? "/profile" : "/dashboard");
    } catch (err) {
      setMessage(err instanceof Error ? err.message : "Could not save onboarding.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div>
      <PageHeader
        eyebrow={`${user.role} onboarding`}
        title={
          user.role === "founder"
            ? "Build your founder profile step by step."
            : user.role === "mentor"
              ? "Set up your mentor profile."
              : "Set up your investor profile."
        }
        description="Every step can be skipped. Anything you leave blank stays blank and can be edited later from your profile."
      />

      <section className="mt-8 panel overflow-hidden">
        <div className="border-b border-slate-200 bg-white p-6">
          <div className="flex flex-col justify-between gap-4 md:flex-row md:items-center">
            <div>
              <p className="text-sm font-bold uppercase text-slate-400">Step {stepIndex + 1} of {steps.length}</p>
              <h2 className="mt-1 text-2xl font-black">{step.title}</h2>
              <p className="mt-2 max-w-2xl leading-7 text-slate-600">{step.text}</p>
            </div>
            <div className="min-w-48">
              <div className="flex items-center justify-between text-sm font-bold text-slate-500">
                <span>Progress</span>
                <span>{progress}%</span>
              </div>
              <div className="mt-2 h-2 rounded-full bg-slate-100">
                <div className="h-2 rounded-full bg-emerald-600" style={{ width: `${progress}%` }} />
              </div>
            </div>
          </div>
        </div>

        <form onSubmit={captureStep} className="grid gap-4 p-6 md:grid-cols-2">
          {step.fields.map((field) => (
            <OnboardingField
              key={field.name}
              field={field}
              value={values[field.name] ?? ""}
              onChange={(value) => updateValue(field.name, value)}
            />
          ))}

          {message && <p className="rounded-lg bg-red-50 p-3 text-sm text-red-700 md:col-span-2">{message}</p>}

          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 pt-5 md:col-span-2">
            <div className="flex gap-3">
              <button
                type="button"
                onClick={() => setStepIndex((current) => Math.max(0, current - 1))}
                disabled={stepIndex === 0 || saving}
                className="button-secondary disabled:opacity-50"
              >
                Back
              </button>
              <button type="button" onClick={skipStep} disabled={saving} className="button-secondary">
                {isLastStep ? "Skip and finish" : "Skip step"}
              </button>
            </div>
            <button disabled={saving} className="button-primary">
              {saving ? "Saving..." : isLastStep ? "Finish onboarding" : "Next step"}
            </button>
          </div>
        </form>
      </section>

      <section className="mt-6 panel p-6">
        <p className="text-sm font-bold uppercase text-slate-400">Saved so far</p>
        {reviewItems.length === 0 ? (
          <p className="mt-3 text-slate-600">No details entered yet.</p>
        ) : (
          <div className="mt-4 grid gap-3 md:grid-cols-2">
            {reviewItems.map((field) => (
              <div key={field.name} className="rounded-lg border border-slate-200 bg-slate-50 p-4">
                <p className="text-sm font-bold text-slate-500">{field.label}</p>
                <p className="mt-1 whitespace-pre-line text-slate-700">{values[field.name]}</p>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}

function OnboardingField({
  field,
  value,
  onChange,
}: {
  field: FieldConfig;
  value: string;
  onChange: (value: string) => void;
}) {
  if (field.kind === "textarea") {
    return (
      <label className="md:col-span-2">
        <span className="label">{field.label}</span>
        <textarea value={value} onChange={(event) => onChange(event.target.value)} className="field min-h-28" />
      </label>
    );
  }

  if (field.kind === "select") {
    return (
      <label>
        <span className="label">{field.label}</span>
        <select value={value} onChange={(event) => onChange(event.target.value)} className="field">
          <option value="">Choose later</option>
          {field.options?.map((option) => (
            <option key={option} value={option}>{option}</option>
          ))}
        </select>
      </label>
    );
  }

  return (
    <label>
      <span className="label">{field.label}</span>
      <input value={value} onChange={(event) => onChange(event.target.value)} className="field" />
    </label>
  );
}

function pick(source: FormState, fields: string[]) {
  return Object.fromEntries(fields.map((field) => [field, source[field] ?? ""]));
}
