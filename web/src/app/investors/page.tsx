"use client";

import { useEffect, useState } from "react";
import { RequireUser } from "@/components/RequireUser";
import { EmptyState, MetricCard, PageHeader, PercentBadge } from "@/components/VisualBits";
import { apiRequest, type AuthUser, type FounderInvestorMatch, type Investor } from "@/lib/api";

export default function InvestorsPage() {
  return (
    <RequireUser roles={["founder", "admin"]}>
      {(user) => <InvestorsContent user={user} />}
    </RequireUser>
  );
}

function InvestorsContent({ user }: { user: AuthUser }) {
  const [investors, setInvestors] = useState<Investor[]>([]);
  const [matches, setMatches] = useState<FounderInvestorMatch[]>([]);
  const [openId, setOpenId] = useState<number | null>(null);

  useEffect(() => {
    apiRequest<Investor[]>("/investors").then(setInvestors);
    apiRequest<{ matches: FounderInvestorMatch[] }>("/matches").then((data) =>
      setMatches(data.matches.filter((match) => user.role === "admin" || match.founder.user_id === user.id)),
    );
  }, [user.id, user.role]);

  const bestMatchByInvestor = new Map<number, FounderInvestorMatch>();
  for (const match of matches) {
    if (!match.investor || !match.founder) continue;
    const previous = bestMatchByInvestor.get(match.investor.user_id);
    if (!previous || match.match_percentage > previous.match_percentage) {
      bestMatchByInvestor.set(match.investor.user_id, match);
    }
  }
  const isAdmin = user.role === "admin";
  const investorsWithPlans = investors.filter((investor) => investor.plans?.length).length;
  const totalPlans = investors.reduce((sum, investor) => sum + (investor.plans?.length ?? 0), 0);
  const averageBestMatch = investors.length
    ? Math.round(
        investors.reduce((sum, investor) => sum + (bestMatchByInvestor.get(investor.user_id)?.match_percentage ?? 0), 0) /
          investors.length,
      )
    : 0;

  return (
    <div>
      <PageHeader
        eyebrow={isAdmin ? "Investor records" : "Investor directory"}
        title={isAdmin ? "Investor records and best founder matches" : "Investors matched to your founder profile"}
        description={
          isAdmin
            ? "Review registered investors, their investment plans and the strongest match percentage currently calculated for each investor."
          : "Explore investors who have shared their focus areas, with a match percentage and the reason the connection may be relevant."
        }
      />
      {isAdmin && (
        <section className="mt-8 grid gap-4 md:grid-cols-4">
          <MetricCard label="Investor profiles" value={investors.length} accent />
          <MetricCard label="With plans" value={investorsWithPlans} />
          <MetricCard label="Investment plans" value={totalPlans} accent />
          <MetricCard label="Avg best match" value={`${averageBestMatch}%`} />
        </section>
      )}
      <div className={`mt-8 grid gap-4 ${isAdmin ? "" : "md:grid-cols-2"}`}>
        {investors.length === 0 && (
          <div className="md:col-span-2">
            <EmptyState
              title="No registered investors yet"
              text="Investor profiles will appear here after they complete their investor dossier and investment plans."
            />
          </div>
        )}
        {investors.map((investor, index) => {
          const bestMatch = bestMatchByInvestor.get(investor.user_id);
          const isOpen = openId === investor.id;
          return (
          <div className="panel overflow-hidden" key={investor.id}>
            <div className="p-6">
              <div className="flex flex-col justify-between gap-5 lg:flex-row">
                <div>
                  {isAdmin && <p className="text-sm font-bold uppercase text-slate-400">Record {index + 1}</p>}
                  <h2 className="mt-1 text-2xl font-black">{investor.firm || investor.name || "Investor"}</h2>
                  <p className="mt-2 max-w-3xl leading-7 text-slate-600">{investor.bio || "No bio saved yet."}</p>
                  <div className="mt-4 flex flex-wrap gap-2 text-sm font-bold">
                    <Tag>{investor.name || "Investor name pending"}</Tag>
                    <Tag>{investor.role_title || "Role pending"}</Tag>
                    <Tag>{investor.location || "Location pending"}</Tag>
                    <Tag>{investor.plans?.length ? `${investor.plans.length} plans` : "No plans"}</Tag>
                  </div>
                </div>
                <div className="grid min-w-0 gap-3 sm:grid-cols-2 lg:min-w-80">
                  <PercentBadge label={isAdmin ? "Best match" : "Match"} value={bestMatch?.match_percentage ?? 0} />
                  <QuickStat label="Plans" value={investor.plans?.length ?? 0} />
                </div>
              </div>
              {!isAdmin && (
                <p className="mt-4 rounded-lg border border-slate-200 bg-slate-50 p-4 text-sm leading-6 text-slate-600">
                  {bestMatch?.reason ?? "Save your founder profile and ask the investor to add an investment plan for better matching."}
                </p>
              )}
              {investor.plans && investor.plans.length > 0 && (
                <div className="mt-4 grid gap-3">
                  {investor.plans.slice(0, 2).map((plan) => (
                    <div key={plan.id} className="rounded-lg border border-slate-200 p-4">
                      <p className="font-black">{plan.plan_name || "Investment plan"}</p>
                      <p className="mt-1 text-sm text-slate-500">{plan.sectors || "Sector open"} · {plan.stages || "Stage open"} · {plan.geography || "Geography open"}</p>
                    </div>
                  ))}
                </div>
              )}
              {isAdmin && (
                <button
                  onClick={() => setOpenId(isOpen ? null : investor.id)}
                  className="mt-5 button-secondary"
                >
                  {isOpen ? "Hide all data" : "View all data"}
                </button>
              )}
            </div>
            {isAdmin && isOpen && <InvestorFullRecord investor={investor} />}
          </div>
        );
        })}
      </div>
    </div>
  );
}

function InvestorFullRecord({ investor }: { investor: Investor }) {
  return (
    <div className="border-t border-slate-200 bg-slate-50 p-6">
      <section className="rounded-lg border border-slate-200 bg-white p-5">
        <h3 className="text-xl font-black">Investor database record</h3>
        <div className="mt-4 grid gap-3">
          <Detail label="Database ID" value={String(investor.id)} />
          <Detail label="User ID" value={String(investor.user_id)} />
          <Detail label="Name" value={investor.name} />
          <Detail label="Firm / organisation" value={investor.firm} />
          <Detail label="Role / title" value={investor.role_title} />
          <Detail label="Location" value={investor.location} />
          <Detail label="Website" value={investor.website} />
          <Detail label="Bio / thesis summary" value={investor.bio} />
          <Detail label="Sector" value={investor.sector} />
          <Detail label="Stage" value={investor.stage} />
          <Detail label="Interest" value={investor.interest} />
        </div>
      </section>

      <section className="mt-5 rounded-lg border border-slate-200 bg-white p-5">
        <h3 className="text-xl font-black">Investment plans</h3>
        <div className="mt-4 grid gap-4">
          {(!investor.plans || investor.plans.length === 0) && (
            <p className="rounded-lg border border-slate-200 bg-slate-50 p-4 text-slate-600">
              No investment plans saved yet.
            </p>
          )}
          {investor.plans?.map((plan, index) => (
            <div key={plan.id ?? index} className="rounded-lg border border-slate-200 bg-slate-50 p-4">
              <h4 className="text-lg font-black">{plan.plan_name || `Investment plan ${index + 1}`}</h4>
              <div className="mt-4 grid gap-3">
                <Detail label="Plan ID" value={plan.id === undefined ? undefined : String(plan.id)} />
                <Detail label="Plan name" value={plan.plan_name} />
                <Detail label="Sectors" value={plan.sectors} />
                <Detail label="Stages" value={plan.stages} />
                <Detail label="Ticket min" value={plan.ticket_min} />
                <Detail label="Ticket max" value={plan.ticket_max} />
                <Detail label="Geography" value={plan.geography} />
                <Detail label="Interest level" value={plan.interest_level} />
                <Detail label="Thesis" value={plan.thesis} />
              </div>
            </div>
          ))}
        </div>
      </section>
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

function Tag({ children }: { children: React.ReactNode }) {
  return <span className="rounded-full bg-slate-100 px-3 py-1 text-slate-700">{children}</span>;
}

function QuickStat({ label, value }: { label: string; value: string | number }) {
  return (
    <div className="rounded-lg border border-slate-200 bg-white p-4 text-center">
      <p className="text-sm font-bold text-slate-500">{label}</p>
      <p className="mt-1 text-3xl font-black text-slate-950">{value}</p>
    </div>
  );
}
