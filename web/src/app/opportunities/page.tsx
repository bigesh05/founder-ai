"use client";

import { useEffect, useState } from "react";
import { RequireUser } from "@/components/RequireUser";
import { EmptyState, PageHeader, PercentBadge, ScoreMeter } from "@/components/VisualBits";
import { apiRequest, type AuthUser, type Founder, type FounderInvestorMatch, type MatchCategory, type SavedMatch } from "@/lib/api";

type Filters = {
  sector: string;
  stage: string;
  location: string;
  ticket: string;
  minReadiness: string;
  minMatch: string;
  savedOnly: boolean;
};

const initialFilters: Filters = {
  sector: "",
  stage: "",
  location: "",
  ticket: "",
  minReadiness: "",
  minMatch: "",
  savedOnly: false,
};

export default function OpportunitiesPage() {
  return (
    <RequireUser roles={["investor", "mentor", "admin"]}>
      {(user) => <OpportunitiesContent user={user} />}
    </RequireUser>
  );
}

function OpportunitiesContent({ user }: { user: AuthUser }) {
  const [founders, setFounders] = useState<Founder[]>([]);
  const [matches, setMatches] = useState<FounderInvestorMatch[]>([]);
  const [savedMatches, setSavedMatches] = useState<SavedMatch[]>([]);
  const [filters, setFilters] = useState<Filters>(initialFilters);
  const [error, setError] = useState("");
  const [openMatchKey, setOpenMatchKey] = useState<string | null>(null);

  useEffect(() => {
    const path = user.role === "investor" ? `/matches?user_id=${user.id}` : "/matches";
    apiRequest<{ matches: FounderInvestorMatch[] }>(path)
      .then((data) => setMatches(data.matches ?? []))
      .catch((err) => setError(err.message));
    apiRequest<Founder[]>("/founders")
      .then((data) => setFounders((data ?? []).sort((a, b) => (b.score_value ?? 0) - (a.score_value ?? 0))))
      .catch((err) => setError(err.message));
    apiRequest<{ saved_matches: SavedMatch[] }>(`/users/${user.id}/saved-matches`)
      .then((data) => setSavedMatches(data.saved_matches ?? []))
      .catch(() => setSavedMatches([]));
  }, [user.id, user.role]);

  const founderRows = matches.length
    ? matches
        .filter((match) => match.founder)
        .map((match) => ({ founder: match.founder, match }))
    : founders.map((founder) => ({ founder, match: null }));
  const savedByKey = new Map(savedMatches.map((savedMatch) => [savedMatchKey(savedMatch), savedMatch]));
  const filteredRows = founderRows.filter(({ founder, match }) => {
    const sector = `${founder.industry || ""} ${founder.idea || ""} ${match?.plan?.sectors || ""}`.toLowerCase();
    const stage = `${founder.stage || ""} ${match?.plan?.stages || ""}`.toLowerCase();
    const location = `${founder.location || ""} ${match?.investor?.location || ""} ${match?.plan?.geography || ""}`.toLowerCase();
    const ticket = `${founder.funding_need || ""} ${match?.plan?.ticket_min || ""} ${match?.plan?.ticket_max || ""}`.toLowerCase();
    const readiness = founder.investment_readiness_score ?? founder.score_value ?? 0;
    const score = match?.match_percentage ?? 0;
    const isSaved = match ? savedByKey.has(matchKeyFromMatch(match)) : false;

    return (
      (!filters.sector || sector.includes(filters.sector.toLowerCase())) &&
      (!filters.stage || stage.includes(filters.stage.toLowerCase())) &&
      (!filters.location || location.includes(filters.location.toLowerCase())) &&
      (!filters.ticket || ticket.includes(filters.ticket.toLowerCase())) &&
      (!filters.minReadiness || readiness >= Number(filters.minReadiness)) &&
      (!filters.minMatch || score >= Number(filters.minMatch)) &&
      (!filters.savedOnly || isSaved)
    );
  });

  async function toggleSaved(match: FounderInvestorMatch) {
    const key = matchKeyFromMatch(match);
    const existing = savedByKey.get(key);
    setError("");

    try {
      if (existing) {
        await apiRequest(`/users/${user.id}/saved-matches/${existing.id}`, { method: "DELETE" });
        setSavedMatches((current) => current.filter((item) => item.id !== existing.id));
        return;
      }

      const result = await apiRequest<{ saved_match: SavedMatch }>(`/users/${user.id}/saved-matches`, {
        method: "POST",
        body: JSON.stringify({
          founder_user_id: match.founder.user_id,
          investor_user_id: match.investor.user_id,
          plan_id: match.plan?.id ?? null,
        }),
      });
      setSavedMatches((current) => [result.saved_match, ...current]);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not update shortlist.");
    }
  }

  async function updateSavedMatch(savedMatch: SavedMatch, changes: Pick<SavedMatch, "status" | "notes">) {
    const result = await apiRequest<{ saved_match: SavedMatch }>(`/users/${user.id}/saved-matches/${savedMatch.id}`, {
      method: "PUT",
      body: JSON.stringify(changes),
    });
    setSavedMatches((current) => current.map((item) => (item.id === savedMatch.id ? result.saved_match : item)));
  }

  return (
    <div>
      <PageHeader
        eyebrow="Matching board"
        title={
          user.role === "admin"
            ? "Founder-investor match evaluation"
            : user.role === "mentor"
              ? "Founder-investor matching board"
              : "Founder opportunities"
        }
        description={
          user.role === "mentor"
            ? "Review which founders fit which investors so you can guide better outreach and introduction decisions."
            : "This page is only for combined founder-investor fit: match percentage, investment thesis alignment, concerns and preparation."
        }
      />
      {error && <p className="mt-6 rounded-lg bg-red-50 p-3 text-red-700">{error}</p>}

      <section className="mt-8 panel p-5">
        <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
          <div>
            <p className="text-sm font-bold uppercase text-slate-400">Match filters</p>
            <h2 className="mt-1 text-2xl font-black">Narrow by fit, readiness and shortlist.</h2>
          </div>
          <button onClick={() => setFilters(initialFilters)} className="button-secondary">
            Reset filters
          </button>
        </div>
        <div className="mt-5 grid gap-3 md:grid-cols-3 xl:grid-cols-6">
          <FilterField label="Sector" value={filters.sector} onChange={(value) => setFilters((current) => ({ ...current, sector: value }))} placeholder="AI, fintech..." />
          <FilterField label="Stage" value={filters.stage} onChange={(value) => setFilters((current) => ({ ...current, stage: value }))} placeholder="MVP, seed..." />
          <FilterField label="Location" value={filters.location} onChange={(value) => setFilters((current) => ({ ...current, location: value }))} placeholder="UK, London..." />
          <FilterField label="Ticket size" value={filters.ticket} onChange={(value) => setFilters((current) => ({ ...current, ticket: value }))} placeholder="100k, 1m..." />
          <SelectFilter label="Min readiness" value={filters.minReadiness} onChange={(value) => setFilters((current) => ({ ...current, minReadiness: value }))} options={["", "5", "7", "9"]} />
          <SelectFilter label="Min match" value={filters.minMatch} onChange={(value) => setFilters((current) => ({ ...current, minMatch: value }))} options={["", "40", "60", "80"]} suffix="%" />
        </div>
        {user.role !== "mentor" && (
          <label className="mt-4 flex items-center gap-3 text-sm font-bold text-slate-700">
            <input
              type="checkbox"
              checked={filters.savedOnly}
              onChange={(event) => setFilters((current) => ({ ...current, savedOnly: event.target.checked }))}
              className="h-4 w-4 accent-teal-700"
            />
            Show shortlist only ({savedMatches.length})
          </label>
        )}
      </section>

      <div className="mt-8 space-y-6">
        {filteredRows.length === 0 && (
          <EmptyState
            title={founderRows.length ? "No matches fit these filters" : "No matches yet"}
            text={founderRows.length ? "Try widening the filter set or clear the shortlist-only option." : "Matches will appear once founders and investors have enough profile data."}
          />
        )}

        {filteredRows.map(({ founder, match }, index) => (
          <article key={matchKey(founder, match, index)} className="panel overflow-hidden">
            {(() => {
              const savedMatch = match ? savedByKey.get(matchKeyFromMatch(match)) : undefined;
              const rowKey = matchKey(founder, match, index);
              const detailsOpen = openMatchKey === rowKey;

              if (user.role === "admin" || user.role === "mentor") {
                return (
                  <>
                    <div className="grid gap-5 p-6 xl:grid-cols-[1.1fr_1.1fr_180px_160px] xl:items-center">
                      <div>
                        <p className="text-sm font-bold uppercase text-slate-400">Founder</p>
                        <h2 className="mt-1 text-2xl font-black">{founder.startup_name || founder.idea || "Founder profile"}</h2>
                        <p className="mt-2 text-sm font-bold text-slate-500">
                          {[founder.industry, founder.stage, founder.funding_need].filter(Boolean).join(" · ") || "Profile details pending"}
                        </p>
                      </div>
                      <div>
                        <p className="text-sm font-bold uppercase text-slate-400">Investor</p>
                        <h3 className="mt-1 text-2xl font-black">
                          {match?.investor?.firm || match?.investor?.name || "Investor profile"}
                        </h3>
                        <p className="mt-2 text-sm font-bold text-slate-500">{match?.plan?.plan_name || "No investment plan added"}</p>
                      </div>
                      <PercentBadge label="Match" value={match?.match_percentage ?? 0} />
                      <button
                        onClick={() => setOpenMatchKey(detailsOpen ? null : rowKey)}
                        className="button-secondary px-3 py-2 text-sm"
                      >
                        {detailsOpen ? "Hide details" : "View details"}
                      </button>
                    </div>

                    {detailsOpen && (
                      <div className="border-t border-slate-200">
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
                            <MatchBreakdown categories={match?.match_categories} />
                            <div className="mt-5 grid gap-3 md:grid-cols-2">
                              <Detail label="Why this match?" value={match?.reasons?.join("\n")} />
                              <Detail label="How to improve this match" value={match?.improvement_tips?.join("\n") || match?.founder_preparation?.join("\n")} />
                              <Detail label="Investor concerns" value={match?.investor_concerns?.join("\n")} />
                              <Detail label="Intro angle" value={match?.intro_angle} />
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
                      </div>
                    )}
                  </>
                );
              }

              return (
            <div className="grid gap-0 xl:grid-cols-[0.95fr_1.05fr]">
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
                <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-start">
                  <p className="text-sm font-bold uppercase text-slate-400">Combined match evaluation</p>
                  {match && (
                    <button onClick={() => void toggleSaved(match)} className="button-secondary px-3 py-2 text-sm">
                      {savedByKey.has(matchKeyFromMatch(match)) ? "Saved" : "Save match"}
                    </button>
                  )}
                </div>
                <div className="mt-4 grid gap-4 md:grid-cols-[180px_1fr]">
                  <PercentBadge label="Match" value={match?.match_percentage ?? 0} />
                  <div className="rounded-lg border border-emerald-100 bg-white p-4">
                    <p className="text-sm font-black text-emerald-800">{match?.decision ?? "Match not calculated"}</p>
                    <p className="mt-2 leading-7 text-slate-700">
                      {match?.reason ?? "Add an investment plan to calculate stronger matching."}
                    </p>
                  </div>
                </div>
                <MatchBreakdown categories={match?.match_categories} />
                <div className="mt-5 grid gap-3 md:grid-cols-2">
                  <Detail label="Why this match?" value={match?.reasons?.join("\n")} />
                  <Detail label="How to improve this match" value={match?.improvement_tips?.join("\n") || match?.founder_preparation?.join("\n")} />
                  <Detail label="Investor concerns" value={match?.investor_concerns?.join("\n")} />
                  <Detail label="Intro angle" value={match?.intro_angle} />
                </div>
                {savedMatch && (
                  <div className="mt-5 rounded-lg border border-emerald-100 bg-white p-4">
                    <p className="text-sm font-black text-emerald-800">Shortlist workflow</p>
                    <div className="mt-3 grid gap-3 md:grid-cols-[180px_1fr]">
                      <label>
                        <span className="label">Status</span>
                        <select
                          value={savedMatch.status || "Saved"}
                          onChange={(event) => void updateSavedMatch(savedMatch, { status: event.target.value })}
                          className="field"
                        >
                          {["Saved", "Reviewing", "Contacted", "Due diligence", "Not a fit"].map((status) => (
                            <option key={status}>{status}</option>
                          ))}
                        </select>
                      </label>
                      <label>
                        <span className="label">Notes</span>
                        <textarea
                          defaultValue={savedMatch.notes || ""}
                          onBlur={(event) => void updateSavedMatch(savedMatch, { notes: event.target.value })}
                          className="field min-h-20"
                          placeholder="Add your private shortlist note..."
                        />
                      </label>
                    </div>
                  </div>
                )}
              </section>

            </div>
              );
            })()}
          </article>
        ))}
      </div>
    </div>
  );
}

function MatchBreakdown({ categories }: { categories?: MatchCategory[] }) {
  if (!categories?.length) return null;
  return (
    <div className="mt-5 grid gap-3 md:grid-cols-2">
      {categories.map((category) => (
        <div key={category.label} className="rounded-lg border border-slate-200 bg-white p-4">
          <div className="flex items-start justify-between gap-3">
            <p className="font-black">{category.label}</p>
            <span className="rounded-full bg-emerald-50 px-3 py-1 text-xs font-black text-emerald-800">{category.status}</span>
          </div>
          <p className="mt-2 text-sm leading-6 text-slate-600">{category.detail}</p>
        </div>
      ))}
    </div>
  );
}

function FilterField({
  label,
  value,
  onChange,
  placeholder,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  placeholder: string;
}) {
  return (
    <label>
      <span className="label">{label}</span>
      <input value={value} onChange={(event) => onChange(event.target.value)} placeholder={placeholder} className="field" />
    </label>
  );
}

function SelectFilter({
  label,
  value,
  onChange,
  options,
  suffix = "",
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  options: string[];
  suffix?: string;
}) {
  return (
    <label>
      <span className="label">{label}</span>
      <select value={value} onChange={(event) => onChange(event.target.value)} className="field">
        {options.map((option) => (
          <option key={option || "any"} value={option}>
            {option ? `${option}${suffix}+` : "Any"}
          </option>
        ))}
      </select>
    </label>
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

function matchKeyFromMatch(match: FounderInvestorMatch) {
  return [match.founder.user_id, match.investor.user_id, match.plan?.id ?? "none"].join("-");
}

function savedMatchKey(savedMatch: SavedMatch) {
  return [savedMatch.founder_user_id, savedMatch.investor_user_id, savedMatch.plan_id ?? "none"].join("-");
}
