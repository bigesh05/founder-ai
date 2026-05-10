"use client";

import { useEffect, useState } from "react";
import { EmptyState, PageHeader, ScoreMeter } from "@/components/VisualBits";
import { RequireUser } from "@/components/RequireUser";
import { apiRequest, type Founder } from "@/lib/api";

export default function FounderDirectoryPage() {
  return (
    <RequireUser roles={["mentor", "admin"]}>
      {() => <FounderDirectoryContent />}
    </RequireUser>
  );
}

function FounderDirectoryContent() {
  const [founders, setFounders] = useState<Founder[]>([]);
  const [error, setError] = useState("");

  useEffect(() => {
    apiRequest<Founder[]>("/founders")
      .then((data) => setFounders((data ?? []).sort((a, b) => scoreValue(b) - scoreValue(a))))
      .catch((err) => setError(err instanceof Error ? err.message : "Could not load founders."));
  }, []);

  return (
    <div>
      <PageHeader
        eyebrow="Founder directory"
        title="Founder profiles for mentor review"
        description="Review founder context, stage, traction and support needs before suggesting guidance or investor-introduction paths."
      />
      {error && <p className="mt-6 rounded-lg bg-red-50 p-3 text-red-700">{error}</p>}

      <div className="mt-8 grid gap-4">
        {founders.length === 0 && (
          <EmptyState
            title="No founder profiles yet"
            text="Founder profiles will appear here after founders complete their startup profile."
          />
        )}

        {founders.map((founder) => (
          <article key={founder.id} className="panel p-6">
            <div className="flex flex-col justify-between gap-5 lg:flex-row">
              <div>
                <p className="text-sm font-bold uppercase text-slate-400">{founder.founder_name || "Founder"}</p>
                <h2 className="mt-2 text-2xl font-black">{founder.startup_name || founder.idea || "Founder profile"}</h2>
                <p className="mt-2 max-w-4xl leading-7 text-slate-600">{founder.summary || founder.idea || "No founder summary saved yet."}</p>
                <div className="mt-4 flex flex-wrap gap-2 text-sm font-bold">
                  <Tag>{founder.industry || "Industry pending"}</Tag>
                  <Tag>{founder.stage || "Stage pending"}</Tag>
                  <Tag>{founder.location || "Location pending"}</Tag>
                  <Tag>{founder.funding_need || "Funding pending"}</Tag>
                </div>
              </div>
              <div className="min-w-56">
                <ScoreMeter label="Investor readiness" value={founder.investment_readiness_score ?? founder.score_value ?? 0} />
              </div>
            </div>
            <div className="mt-5 grid gap-3 md:grid-cols-2">
              <Detail label="Problem" value={founder.problem} />
              <Detail label="Solution" value={founder.solution} />
              <Detail label="Traction" value={founder.traction} />
              <Detail label="Business model" value={founder.business_model} />
              <Detail label="Target customer" value={founder.target_customer} />
              <Detail label="Website" value={founder.website} />
            </div>
          </article>
        ))}
      </div>
    </div>
  );
}

function Tag({ children }: { children: React.ReactNode }) {
  return <span className="rounded-full bg-slate-100 px-3 py-1 text-slate-600">{children}</span>;
}

function Detail({ label, value }: { label: string; value?: string | null }) {
  return (
    <div className="rounded-lg border border-slate-200 bg-slate-50 p-4">
      <p className="text-sm font-bold text-slate-500">{label}</p>
      <p className="mt-1 whitespace-pre-line text-slate-700">{value || "-"}</p>
    </div>
  );
}

function scoreValue(founder: Founder) {
  return founder.evaluation_score ?? founder.score_value ?? 0;
}
