"use client";

import { useEffect, useState } from "react";
import { RequireUser } from "@/components/RequireUser";
import { PercentBadge } from "@/components/VisualBits";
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

  useEffect(() => {
    apiRequest<Investor[]>("/investors").then(setInvestors);
    apiRequest<{ matches: FounderInvestorMatch[] }>("/matches").then((data) =>
      setMatches(data.matches.filter((match) => user.role === "admin" || match.founder.user_id === user.id)),
    );
  }, [user.id, user.role]);

  const bestMatchByInvestor = new Map<number, FounderInvestorMatch>();
  for (const match of matches) {
    const previous = bestMatchByInvestor.get(match.investor.user_id);
    if (!previous || match.match_percentage > previous.match_percentage) {
      bestMatchByInvestor.set(match.investor.user_id, match);
    }
  }

  return (
    <div>
      <span className="badge">Investor directory</span>
      <h1 className="mt-4 text-4xl font-black">Investors</h1>
      <p className="mt-2 max-w-2xl text-slate-600">
        Explore investors who have shared their focus areas, with a match percentage against your founder profile.
      </p>
      <div className="mt-8 grid gap-4 md:grid-cols-2">
        {investors.map((investor) => (
          <div className="panel p-6" key={investor.id}>
            <div className="flex items-start justify-between gap-4">
              <div>
                <h2 className="text-2xl font-black">{investor.firm || investor.name || "Investor"}</h2>
                <p className="mt-2 text-slate-600">{investor.bio || "No bio saved yet."}</p>
              </div>
              <div className="min-w-32">
                <PercentBadge label="Match" value={bestMatchByInvestor.get(investor.user_id)?.match_percentage ?? 0} />
              </div>
            </div>
            <p className="mt-4 text-sm font-bold text-slate-500">
              {investor.sector || "No sector"} · {investor.stage || "No stage"}
            </p>
            <p className="mt-3 text-sm text-slate-600">
              {bestMatchByInvestor.get(investor.user_id)?.reason ?? "Save your founder profile and ask the investor to add an investment plan for better matching."}
            </p>
          </div>
        ))}
      </div>
    </div>
  );
}
