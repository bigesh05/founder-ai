"use client";

import { useEffect, useState } from "react";
import { RequireUser } from "@/components/RequireUser";
import { EmptyState, PageHeader, PercentBadge, ScoreMeter } from "@/components/VisualBits";
import { apiRequest, type AuthUser, type Founder, type FounderInvestorMatch } from "@/lib/api";

export default function OpportunitiesPage() {
  return (
    <RequireUser roles={["investor", "admin"]}>
      {(user) => <OpportunitiesContent user={user} />}
    </RequireUser>
  );
}

function OpportunitiesContent({ user }: { user: AuthUser }) {
  const [founders, setFounders] = useState<Founder[]>([]);
  const [matches, setMatches] = useState<FounderInvestorMatch[]>([]);
  const [error, setError] = useState("");

  useEffect(() => {
    const path = user.role === "investor" ? `/matches?user_id=${user.id}` : "/matches";
    apiRequest<{ matches: FounderInvestorMatch[] }>(path)
      .then((data) => setMatches(data.matches ?? []))
      .catch((err) => setError(err.message));
    apiRequest<Founder[]>("/founders")
      .then((data) => setFounders((data ?? []).sort((a, b) => (b.score_value ?? 0) - (a.score_value ?? 0))))
      .catch((err) => setError(err.message));
  }, [user.id, user.role]);

  const founderRows = matches.length
    ? matches
        .filter((match) => match.founder)
        .map((match) => ({ founder: match.founder, match }))
    : founders.map((founder) => ({ founder, match: null }));

  return (
    <div>
      <PageHeader
        eyebrow="Matching board"
        title={user.role === "admin" ? "Founder-investor match evaluation" : "Founder opportunities"}
        description="This page is only for combined founder-investor fit: match percentage, investment thesis alignment, concerns and preparation."
      />
      {error && <p className="mt-6 rounded-lg bg-red-50 p-3 text-red-700">{error}</p>}

      <div className="mt-8 space-y-6">
        {founderRows.length === 0 && (
          <EmptyState
            title="No matches yet"
            text="Matches will appear once founders and investors have enough profile data."
          />
        )}

        {founderRows.map(({ founder, match }, index) => (
          <article key={matchKey(founder, match, index)} className="panel overflow-hidden">
            <div className="grid gap-0 xl:grid-cols-[0.9fr_1.1fr_0.9fr]">
              <section className="border-b border-slate-200 p-6 xl:border-b-0 xl:border-r">
                <p className="text-sm font-bold uppercase text-slate-400">Founder signal</p>
                <h2 className="mt-2 text-2xl font-black">{founder.startup_name || founder.idea || "Founder profile"}</h2>
                <p className="mt-2 leading-7 text-slate-600">{founder.summary || founder.idea || "No founder summary saved yet."}</p>
                <div className="mt-5 grid gap-3">
                  <Snapshot label="Founder" value={founder.founder_name} />
                  <Snapshot label="Sector / stage" value={`${founder.industry || "-"} · ${founder.stage || "-"}`} />
                  <Snapshot label="Funding need" value={founder.funding_need} />
                  <ScoreMeter label="Investor readiness" value={founder.investment_readiness_score ?? founder.score_value ?? 0} />
                </div>
              </section>

              <section className="border-b border-slate-200 bg-slate-50 p-6 xl:border-b-0 xl:border-r">
                <p className="text-sm font-bold uppercase text-slate-400">Combined match evaluation</p>
                <div className="mt-4 grid gap-4 md:grid-cols-[180px_1fr]">
                  <PercentBadge label="Match" value={match?.match_percentage ?? 0} />
                  <div className="rounded-lg border border-emerald-100 bg-white p-4">
                    <p className="text-sm font-black text-emerald-800">{match?.decision ?? "Match not calculated"}</p>
                    <p className="mt-2 leading-7 text-slate-700">
                      {match?.reason ?? "Add an investment plan to calculate stronger matching."}
                    </p>
                  </div>
                </div>
                <div className="mt-5 grid gap-3 md:grid-cols-2">
                  <Detail label="Intro angle" value={match?.intro_angle} />
                  <Detail label="Match confidence" value={match?.match_confidence || "Not calculated"} />
                  <Detail label="Investor concerns" value={match?.investor_concerns?.join("\n")} />
                  <Detail label="Founder preparation" value={match?.founder_preparation?.join("\n")} />
                </div>
              </section>

              <section className="p-6">
                <p className="text-sm font-bold uppercase text-slate-400">Investor signal</p>
                <h3 className="mt-2 text-2xl font-black">
                  {match?.investor?.firm || match?.investor?.name || "Investor profile"}
                </h3>
                <p className="mt-2 leading-7 text-slate-600">{match?.investor?.bio || "No investor bio saved yet."}</p>
                <div className="mt-5 grid gap-3">
                  <Snapshot label="Investor" value={match?.investor?.name} />
                  <Snapshot label="Role / location" value={`${match?.investor?.role_title || "-"} · ${match?.investor?.location || "-"}`} />
                  <Snapshot label="Plan" value={match?.plan?.plan_name || "No plan added"} />
                  <Snapshot label="Thesis" value={match?.plan?.thesis || "No thesis saved"} />
                  <Snapshot label="Focus" value={`${match?.plan?.sectors || "-"} · ${match?.plan?.stages || "-"}`} />
                  <Snapshot label="Ticket / geography" value={`${match?.plan?.ticket_min || "-"} to ${match?.plan?.ticket_max || "-"} · ${match?.plan?.geography || "-"}`} />
                </div>
              </section>
            </div>
          </article>
        ))}
      </div>
    </div>
  );
}

function Snapshot({ label, value }: { label: string; value?: string | null }) {
  return (
    <div className="rounded-lg border border-slate-200 bg-white p-4">
      <p className="text-sm font-bold text-slate-500">{label}</p>
      <p className="mt-1 whitespace-pre-line font-black text-slate-900">{value || "-"}</p>
    </div>
  );
}

function Detail({ label, value }: { label: string; value?: string | null }) {
  return (
    <div className="rounded-lg border border-slate-200 bg-white p-4">
      <p className="text-sm font-bold text-slate-500">{label}</p>
      <p className="mt-1 whitespace-pre-line text-slate-700">{value || "-"}</p>
    </div>
  );
}

function matchKey(founder: Founder, match: FounderInvestorMatch | null, index: number) {
  if (!match) return `founder-${founder.id}`;
  return [
    "match",
    founder.id,
    match.investor?.user_id ?? "investor",
    match.plan?.id ?? "plan",
    match.match_percentage ?? index,
    index,
  ].join("-");
}
