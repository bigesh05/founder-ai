import Link from "next/link";
import { PublicNav } from "@/components/PublicNav";

const steps = [
  ["1", "Sign up as investor", "Create an account and choose the investor role."],
  ["2", "Add investor profile", "Save name, firm, role, location, website and thesis summary."],
  ["3", "Create investment plan", "Define sectors, stages, ticket size, geography and interest level."],
  ["4", "Find visible startups", "Review young, early-stage and revenue-generating startups building their portfolio."],
  ["5", "Read match reasons", "Understand sector, stage, readiness, funding need and fit."],
  ["6", "Save and review", "Shortlist promising founders and add private review notes."],
];

export default function InvestorsMarketingPage() {
  return (
    <main className="public-site min-h-screen bg-[#f7faf8] text-slate-950">
      <PublicNav />
      <section className="mx-auto grid max-w-7xl items-center gap-10 px-6 py-14 lg:grid-cols-[0.9fr_1.1fr]">
        <div>
          <span className="badge">For investors</span>
          <h1 className="mt-4 text-5xl font-black leading-tight">Find startups with clearer signal and stronger context.</h1>
          <p className="mt-5 max-w-xl text-lg leading-8 text-slate-600">
            Investors can discover students, graduates, professionals and startup teams who are building their portfolio, improving readiness and showing progress from ideation to revenue.
          </p>
          <Link href="/login" className="mt-7 inline-flex button-primary">Create investor account</Link>
        </div>
        <InvestorVisual />
      </section>

      <section className="border-y border-slate-200 bg-white px-6 py-14">
        <div className="mx-auto grid max-w-7xl gap-4 md:grid-cols-3">
          {steps.map(([number, title, detail]) => (
            <div key={number} className="rounded-lg border border-slate-200 bg-slate-50 p-5">
              <p className="text-sm font-black text-teal-800">Step {number}</p>
              <h2 className="mt-2 text-2xl font-black">{title}</h2>
              <p className="mt-2 text-sm font-bold leading-6 text-slate-600">{detail}</p>
            </div>
          ))}
        </div>
      </section>
    </main>
  );
}

function InvestorVisual() {
  return (
    <div className="rounded-[10px] border border-slate-200 bg-white p-6 shadow-xl">
      <p className="text-sm font-black uppercase text-teal-800">Founder opportunities</p>
      <div className="mt-4 space-y-3">
        {[
          ["SignalCo", "AI · MVP · UK", "86%"],
          ["ImpactGrid", "Impact · Pre-seed", "74%"],
          ["OpsPilot", "SaaS · Seed", "63%"],
        ].map(([name, detail, score]) => (
          <div key={name} className="grid grid-cols-[1fr_auto] items-center gap-4 rounded-lg border border-slate-200 bg-slate-50 p-4">
            <div>
              <p className="font-black">{name}</p>
              <p className="mt-1 text-sm font-bold text-slate-500">{detail}</p>
            </div>
            <p className="rounded-full bg-teal-50 px-3 py-1 text-sm font-black text-teal-800">{score}</p>
          </div>
        ))}
      </div>
      <div className="mt-5 rounded-lg border border-emerald-100 bg-emerald-50 p-4">
        <p className="text-sm font-black text-emerald-900">Why this match?</p>
        <p className="mt-1 text-sm font-bold leading-6 text-emerald-950">Sector, stage, geography and ticket range align. Review traction before progressing.</p>
      </div>
    </div>
  );
}
