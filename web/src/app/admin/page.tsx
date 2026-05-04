"use client";

import { useEffect, useMemo, useState } from "react";
import { RequireUser } from "@/components/RequireUser";
import { EmptyState, MetricCard, PageHeader, PercentBadge, ScoreMeter } from "@/components/VisualBits";
import { apiRequest, type AdminImpact, type Founder, type FounderInvestorMatch, type Investor } from "@/lib/api";

export default function AdminPage() {
  return (
    <RequireUser roles={["admin"]}>
      {() => <AdminContent />}
    </RequireUser>
  );
}

function AdminContent() {
  const [impact, setImpact] = useState<AdminImpact | null>(null);
  const [founders, setFounders] = useState<Founder[]>([]);
  const [investors, setInvestors] = useState<Investor[]>([]);
  const [matches, setMatches] = useState<FounderInvestorMatch[]>([]);
  const [error, setError] = useState("");

  function loadAdminData() {
    Promise.all([
      apiRequest<AdminImpact>("/admin/impact"),
      apiRequest<Founder[]>("/founders"),
      apiRequest<Investor[]>("/investors"),
      apiRequest<{ matches: FounderInvestorMatch[] }>("/matches"),
    ])
      .then(([impactData, founderData, investorData, matchData]) => {
        setImpact(impactData);
        setFounders(founderData ?? []);
        setInvestors(investorData ?? []);
        setMatches(matchData.matches ?? []);
      })
      .catch((err) => setError(err.message));
  }

  useEffect(() => {
    loadAdminData();
  }, []);

  async function reviewFounder(userId: number, status: string, decision: string) {
    await apiRequest(`/admin/founders/${userId}/review`, {
      method: "PUT",
      body: JSON.stringify({
        admin_review_status: status,
        evaluation_decision: decision,
        admin_review_note: status === "Cleared" ? "Admin reviewed and cleared for programme follow-up." : "Admin marked for closer review.",
      }),
    });
    loadAdminData();
  }

  const dataHealth = useMemo(() => {
    if (!founders.length) return 0;
    const required = ["founder_name", "startup_name", "industry", "stage", "problem", "solution", "target_customer", "business_model"];
    const complete = founders.filter((founder) => required.every((key) => Boolean(founder[key as keyof Founder]))).length;
    return Math.round((complete / founders.length) * 100);
  }, [founders]);

  const strongMatches = matches.filter((match) => match.match_percentage >= 70).length;
  const incompleteInvestors = investors.filter((investor) => !investor.plans?.length).length;

  if (error) {
    return <p className="rounded-lg bg-red-50 p-3 text-red-700">{error}</p>;
  }

  if (!impact) {
    return <p className="text-slate-500">Loading admin command center...</p>;
  }

  return (
    <div>
      <PageHeader
        eyebrow="Admin command center"
        title="Programme operations"
        description="Monitor founder intake, AI review quality, investor coverage, matching health and programme progress from one operational view."
        action={
          <div className="min-w-0 sm:min-w-56">
            <PercentBadge label="Data completeness" value={dataHealth} />
          </div>
        }
      />

      <section className="mt-8 grid gap-4 xl:grid-cols-3">
        <OpsBlock title="Founder Pipeline">
          <MetricCard label="Total founders" value={impact.metrics.founders} accent />
          <MetricCard label="Evaluated" value={impact.metrics.evaluated_founders} />
          <MetricCard label="Ready founders" value={impact.metrics.ready_founders} />
          <ScoreMeter label="Avg readiness" value={impact.metrics.average_score} />
        </OpsBlock>
        <OpsBlock title="Investor Network">
          <MetricCard label="Investors" value={impact.metrics.investors} accent />
          <MetricCard label="Investment plans" value={impact.metrics.investment_plans} />
          <MetricCard label="Missing plans" value={incompleteInvestors} />
          <MetricCard label="Strong matches" value={strongMatches} />
        </OpsBlock>
        <OpsBlock title="Governance">
          <MetricCard label="Human review" value={impact.metrics.review_needed} />
          <MetricCard label="Progress updates" value={impact.metrics.progress_updates} />
          <MetricCard label="Total matches" value={matches.length} accent />
          <PercentBadge label="Data health" value={dataHealth} />
        </OpsBlock>
      </section>

      <section className="mt-10 grid gap-6 xl:grid-cols-[1.15fr_0.85fr]">
        <div className="panel overflow-hidden">
          <div className="border-b border-slate-200 px-6 py-5">
            <div className="flex items-center justify-between gap-4">
              <div>
                <h2 className="text-2xl font-black">Human Review Queue</h2>
                <p className="mt-1 text-sm text-slate-500">Founder decisions that need an operator check before action.</p>
              </div>
              <span className="badge">{impact.review_queue.length} open</span>
            </div>
          </div>
          <div className="overflow-x-auto p-6">
            {impact.review_queue.length === 0 ? (
              <EmptyState
                title="No profiles need review"
                text="When founder evaluations need a human check, they will appear here for the programme team."
              />
            ) : (
              <table className="w-full min-w-[760px] text-left text-sm">
                <thead className="bg-slate-50 text-slate-500">
                  <tr>
                    <th className="px-4 py-3">Founder</th>
                    <th className="px-4 py-3">Decision</th>
                    <th className="px-4 py-3">Score</th>
                    <th className="px-4 py-3">Review note</th>
                    <th className="px-4 py-3">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {impact.review_queue.map((item) => (
                    <tr key={item.id} className="bg-white align-top">
                      <td className="px-4 py-4">
                        <p className="font-black text-slate-900">{item.startup_name || "Founder profile"}</p>
                        <p className="text-slate-500">{item.founder_name || `User ${item.user_id}`}</p>
                      </td>
                      <td className="px-4 py-4 font-bold">{item.decision || "Pending"}</td>
                      <td className="px-4 py-4">
                        <div className="w-44">
                          <ScoreMeter label="Score" value={item.score ?? 0} />
                        </div>
                      </td>
                      <td className="max-w-md px-4 py-4 leading-6 text-slate-600">
                        {item.fairness_note || "Check AI decision before programme action."}
                      </td>
                      <td className="px-4 py-4">
                        <div className="flex flex-col gap-2">
                          <button onClick={() => void reviewFounder(item.user_id, "Cleared", "Approved")} className="button-secondary px-3 py-2 text-xs">
                            Clear
                          </button>
                          <button onClick={() => void reviewFounder(item.user_id, "Monitor", "Needs Improvement")} className="button-secondary px-3 py-2 text-xs">
                            Monitor
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </div>

        <div className="panel p-6">
          <h2 className="text-2xl font-black">Action Checklist</h2>
          <div className="mt-5 space-y-3">
            <ActionItem label="Review flagged founder profiles" value={impact.metrics.review_needed} tone={impact.metrics.review_needed ? "warn" : "ok"} />
            <ActionItem label="Ask investors to add plans" value={incompleteInvestors} tone={incompleteInvestors ? "warn" : "ok"} />
            <ActionItem label="Check founder profile completeness" value={`${dataHealth}%`} tone={dataHealth < 80 ? "warn" : "ok"} />
            <ActionItem label="Follow up on strong matches" value={strongMatches} tone={strongMatches ? "ok" : "warn"} />
          </div>
        </div>
      </section>

      <section className="mt-10 grid gap-6 xl:grid-cols-2">
        <RecordPanel title="Founder Records">
          {founders.slice(0, 6).map((founder) => (
            <RecordRow
              key={founder.id}
              title={founder.startup_name || founder.founder_name || "Founder profile"}
              meta={`${founder.industry || "No industry"} · ${founder.stage || "No stage"} · ${founder.location || "No location"}`}
              value={`${founder.score_value ?? 0}/10`}
            />
          ))}
          {founders.length === 0 && <p className="text-slate-600">No founder records yet.</p>}
        </RecordPanel>

        <RecordPanel title="Investor Records">
          {investors.slice(0, 6).map((investor) => (
            <RecordRow
              key={investor.id}
              title={investor.firm || investor.name || "Investor"}
              meta={`${investor.sector || "No sector"} · ${investor.stage || "No stage"} · ${investor.location || "No location"}`}
              value={`${investor.plans?.length ?? 0} plans`}
            />
          ))}
          {investors.length === 0 && <p className="text-slate-600">No investor records yet.</p>}
        </RecordPanel>
      </section>

      <section className="mt-10 panel p-6">
        <h2 className="text-2xl font-black">Recent Progress Signals</h2>
        <div className="mt-5 grid gap-4 md:grid-cols-2">
          {impact.recent_updates.length === 0 && <p className="text-slate-600">No founder progress updates have been submitted yet.</p>}
          {impact.recent_updates.map((update) => (
            <article key={update.id} className="rounded-lg border border-slate-200 bg-slate-50 p-4">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h3 className="font-black">{update.title || "Progress update"}</h3>
                  <p className="text-sm text-slate-500">Founder user #{update.user_id}</p>
                </div>
                <span className="rounded-full bg-white px-3 py-1 text-xs font-black text-slate-600">{update.confidence || "Medium"}</span>
              </div>
              <p className="mt-3 whitespace-pre-line text-sm text-slate-700">{update.next_milestone || update.asks || update.traction || "No details saved."}</p>
            </article>
          ))}
        </div>
      </section>
    </div>
  );
}

function OpsBlock({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="panel p-5">
      <h2 className="text-lg font-black">{title}</h2>
      <div className="mt-4 grid grid-cols-2 gap-3">{children}</div>
    </section>
  );
}

function ActionItem({ label, value, tone }: { label: string; value: string | number; tone: "ok" | "warn" }) {
  return (
    <div className="flex items-center justify-between gap-4 rounded-lg border border-slate-200 bg-white p-4">
      <p className="font-bold text-slate-700">{label}</p>
      <span className={`rounded-full px-3 py-1 text-sm font-black ${tone === "ok" ? "bg-teal-50 text-teal-800" : "bg-amber-50 text-amber-800"}`}>
        {value}
      </span>
    </div>
  );
}

function RecordPanel({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="panel p-6">
      <h2 className="text-2xl font-black">{title}</h2>
      <div className="mt-5 divide-y divide-slate-200">{children}</div>
    </section>
  );
}

function RecordRow({ title, meta, value }: { title: string; meta: string; value: string }) {
  return (
    <div className="flex items-center justify-between gap-4 py-4 first:pt-0 last:pb-0">
      <div>
        <p className="font-black">{title}</p>
        <p className="mt-1 text-sm text-slate-500">{meta}</p>
      </div>
      <p className="shrink-0 rounded-lg bg-slate-50 px-3 py-2 text-sm font-black text-slate-700">{value}</p>
    </div>
  );
}
