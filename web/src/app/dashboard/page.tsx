"use client";

import { useEffect, useState } from "react";
import { RequireUser } from "@/components/RequireUser";
import { MetricCard, ScoreMeter } from "@/components/VisualBits";
import { apiRequest, type Founder } from "@/lib/api";

export default function DashboardPage() {
  return (
    <RequireUser>
      {(user) => <DashboardContent role={user.role} />}
    </RequireUser>
  );
}

function DashboardContent({ role }: { role: string }) {
  const [founders, setFounders] = useState<Founder[]>([]);
  const [error, setError] = useState("");

  useEffect(() => {
    apiRequest<Founder[]>("/founders")
      .then((data) => setFounders(data.sort((a, b) => (b.score_value ?? 0) - (a.score_value ?? 0))))
      .catch((err) => setError(err.message));
  }, []);

  const evaluated = founders.filter((founder) => founder.score).length;
  const avg = founders.length
    ? (founders.reduce((sum, founder) => sum + (founder.score_value ?? 0), 0) / founders.length).toFixed(1)
    : "0";

  const title =
    role === "investor"
      ? "Investor Dashboard"
      : role === "admin"
        ? "Programme Dashboard"
        : "Founder Dashboard";

  return (
    <div>
      <span className="badge">{role === "investor" ? "Investor workspace" : `${role} workspace`}</span>
      <h1 className="mt-4 text-4xl font-black">{title}</h1>
      <p className="mt-2 max-w-2xl text-slate-600">
        See founder readiness, review AI recommendations and move quickly to the next useful action.
      </p>

      {error && <p className="mt-6 rounded-lg bg-red-50 p-3 text-red-700">{error}</p>}

      <section className="mt-8 grid gap-4 md:grid-cols-4">
        <MetricCard label="Founder profiles" value={founders.length} accent />
        <MetricCard label="Evaluated" value={evaluated} />
        <MetricCard label="Average readiness" value={`${avg}/10`} accent />
        <MetricCard label="Needs investor review" value={founders.filter((f) => f.decision !== "Approved").length} />
      </section>

      <h2 className="mt-10 text-2xl font-black">
        {role === "investor" ? "Founder opportunities" : "Founder profiles"}
      </h2>
      <div className="mt-4 space-y-4">
        {founders.length === 0 && (
          <div className="panel p-6 text-slate-600">No founder profiles have been saved yet.</div>
        )}
        {founders.map((founder, index) => (
          <div key={founder.id} className="panel p-6">
            <div className="flex flex-col justify-between gap-4 md:flex-row">
              <div>
                <p className="text-sm font-bold text-slate-400">#{index + 1}</p>
                <h3 className="text-2xl font-black">{founder.startup_name || founder.idea || "Founder profile"}</h3>
                <p className="mt-2 text-slate-600">{founder.summary || founder.idea || "No summary saved yet."}</p>
              </div>
              <div className="min-w-52">
                <ScoreMeter label="Overall" value={founder.score_value ?? 0} />
              </div>
            </div>
            <div className="mt-5 grid gap-3 md:grid-cols-3">
              <ScoreMeter label="Market" value={founder.market_score ?? 0} />
              <ScoreMeter label="Traction" value={founder.traction_score ?? 0} />
              <ScoreMeter label="Investor readiness" value={founder.investment_readiness_score ?? 0} />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
