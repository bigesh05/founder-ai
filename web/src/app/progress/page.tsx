"use client";

import { FormEvent, useCallback, useEffect, useState } from "react";
import { RequireUser } from "@/components/RequireUser";
import { apiRequest, type AuthUser, type ProgressMetrics, type ProgressUpdate } from "@/lib/api";

export default function ProgressPage() {
  return (
    <RequireUser roles={["founder", "admin"]}>
      {(user) => <ProgressContent user={user} />}
    </RequireUser>
  );
}

function ProgressContent({ user }: { user: AuthUser }) {
  const [updates, setUpdates] = useState<ProgressUpdate[]>([]);
  const [metrics, setMetrics] = useState<ProgressMetrics | null>(null);
  const [editingUpdate, setEditingUpdate] = useState<ProgressUpdate | null>(null);
  const [adding, setAdding] = useState(false);
  const [message, setMessage] = useState("");

  const load = useCallback(async () => {
    const timelineData = await apiRequest<{ updates: ProgressUpdate[] }>(`/users/${user.id}/progress-updates`);
    setUpdates(timelineData.updates);

    try {
      const summaryData = await apiRequest<{ metrics: ProgressMetrics }>(`/users/${user.id}/progress-summary`);
      setMetrics(summaryData.metrics);
    } catch {
      setMetrics(buildLocalMetrics(timelineData.updates));
    }
  }, [user.id]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void load();
  }, [load]);

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const body = Object.fromEntries(new FormData(form));
    const path = editingUpdate?.id
      ? `/users/${user.id}/progress-updates/${editingUpdate.id}`
      : `/users/${user.id}/progress-updates`;
    await apiRequest(path, {
      method: editingUpdate?.id ? "PUT" : "POST",
      body: JSON.stringify(body),
    });
    form.reset();
    setAdding(false);
    setEditingUpdate(null);
    setMessage(editingUpdate?.id ? "Progress update edited." : "Progress update saved.");
    await load();
  }

  const activeDraft = editingUpdate ?? null;
  const showForm = adding || Boolean(editingUpdate);

  return (
    <div>
      <span className="badge">Founder progress</span>
      <h1 className="mt-4 text-4xl font-black">Progress updates</h1>
      <p className="mt-2 max-w-2xl text-slate-600">
        Keep a simple record of traction, blockers, asks and next milestones so the programme can support the founder journey over time.
      </p>

      {message && <p className="mt-6 rounded-lg bg-teal-50 p-3 text-teal-800">{message}</p>}

      <section className="mt-8 grid gap-4 md:grid-cols-4">
        <Metric label="Updates" value={metrics?.total_updates ?? updates.length} />
        <Metric label="Traction logs" value={metrics?.traction_updates ?? 0} />
        <Metric label="Open blockers" value={metrics?.blockers_open ?? 0} />
        <Metric label="Confidence" value={`${metrics?.confidence_score ?? 0}%`} accent />
      </section>

      <div className="mt-8 flex justify-end">
        {!showForm && (
          <button onClick={() => setAdding(true)} className="button-primary">
            Add progress update
          </button>
        )}
      </div>

      {showForm && (
        <form onSubmit={save} className="mt-5 panel grid gap-4 p-6 md:grid-cols-2">
          <div className="flex items-center justify-between gap-4 md:col-span-2">
            <h2 className="text-2xl font-black">{editingUpdate ? "Edit progress update" : "Add progress update"}</h2>
            <button
              type="button"
              onClick={() => {
                setAdding(false);
                setEditingUpdate(null);
              }}
              className="button-secondary"
            >
              Cancel
            </button>
          </div>
          <Field name="title" label="Update title" defaultValue={activeDraft?.title ?? ""} />
          <Select name="confidence" label="Founder confidence" options={["High", "Medium", "Low"]} defaultValue={activeDraft?.confidence ?? "Medium"} />
          <TextArea name="traction" label="Traction since last update" defaultValue={activeDraft?.traction ?? ""} />
          <TextArea name="blockers" label="Blockers" defaultValue={activeDraft?.blockers ?? ""} />
          <TextArea name="asks" label="Help needed" defaultValue={activeDraft?.asks ?? ""} />
          <TextArea name="next_milestone" label="Next milestone" defaultValue={activeDraft?.next_milestone ?? ""} />
          <button className="button-primary w-fit">{editingUpdate ? "Save changes" : "Save update"}</button>
        </form>
      )}

      <section className="mt-10">
        <h2 className="text-2xl font-black">Saved timeline</h2>
        <div className="mt-4 space-y-4">
          {updates.length === 0 && <div className="panel p-6 text-slate-600">No updates saved yet.</div>}
          {updates.map((update) => (
            <article key={update.id} className="panel p-6">
              <div className="flex flex-col justify-between gap-3 md:flex-row">
                <div>
                  <p className="text-sm font-bold text-slate-400">{formatDate(update.created_at)}</p>
                  <h3 className="text-2xl font-black">{update.title || "Progress update"}</h3>
                </div>
                <div className="flex items-center gap-3">
                  <span className="badge">{update.confidence || "Medium"} confidence</span>
                  <button
                    onClick={() => {
                      setAdding(false);
                      setEditingUpdate(update);
                    }}
                    className="button-secondary"
                  >
                    Edit
                  </button>
                </div>
              </div>
              <div className="mt-5 grid gap-3 md:grid-cols-2">
                <Detail label="Traction" value={update.traction} />
                <Detail label="Blockers" value={update.blockers} />
                <Detail label="Help needed" value={update.asks} />
                <Detail label="Next milestone" value={update.next_milestone} />
              </div>
            </article>
          ))}
        </div>
      </section>
    </div>
  );
}

function buildLocalMetrics(updates: ProgressUpdate[]): ProgressMetrics {
  const confidenceValues: Record<string, number> = { low: 1, medium: 2, high: 3 };
  const total = updates.length;
  const confidenceTotal = updates.reduce(
    (sum, update) => sum + (confidenceValues[(update.confidence || "").toLowerCase()] ?? 0),
    0,
  );

  return {
    total_updates: total,
    traction_updates: updates.filter((update) => update.traction).length,
    blockers_open: updates.filter((update) => update.blockers).length,
    asks_open: updates.filter((update) => update.asks).length,
    confidence_score: total ? Math.round((confidenceTotal / (total * 3)) * 100) : 0,
    latest_update: updates[0] ?? null,
  };
}

function Metric({ label, value, accent = false }: { label: string; value: string | number; accent?: boolean }) {
  return (
    <div className={`rounded-lg border p-4 ${accent ? "border-emerald-200 bg-emerald-50" : "border-slate-200 bg-white"}`}>
      <p className="text-sm font-bold text-slate-500">{label}</p>
      <p className="mt-1 text-3xl font-black text-slate-950">{value}</p>
    </div>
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

function Detail({ label, value }: { label: string; value?: string | null }) {
  return (
    <div className="rounded-lg border border-slate-200 bg-slate-50 p-4">
      <p className="text-sm font-bold text-slate-500">{label}</p>
      <p className="mt-1 whitespace-pre-line text-slate-700">{value || "-"}</p>
    </div>
  );
}

function formatDate(value?: string | null) {
  if (!value) return "Just now";
  return new Intl.DateTimeFormat("en-GB", { dateStyle: "medium", timeStyle: "short" }).format(new Date(value));
}
