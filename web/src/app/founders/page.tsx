import Link from "next/link";
import { PublicNav } from "@/components/PublicNav";

const steps = [
  ["1", "Sign up as founder", "Create an account and choose the founder role."],
  ["2", "Build startup portfolio", "Add problem, solution, customer, traction, team and funding need in one structured profile."],
  ["3", "Increase visibility", "FounderAI turns your information into clearer startup signal for programmes and investors."],
  ["4", "Use Alex AI", "Ask for help on validation, pitch, traction, funding, scaling and next steps."],
  ["5", "Track progress", "Log traction, blockers, asks and next milestones over time."],
  ["6", "Review investor fit", "See investors, match percentage and reasons once both sides add data."],
];

export default function FoundersMarketingPage() {
  return (
    <main className="public-site min-h-screen bg-[#f7faf8] text-slate-950">
      <PublicNav />
      <section className="mx-auto grid max-w-7xl items-center gap-10 px-6 py-14 lg:grid-cols-[0.9fr_1.1fr]">
        <div>
          <span className="badge">For founders</span>
          <h1 className="mt-4 text-5xl font-black leading-tight">Build visibility from idea to investment.</h1>
          <p className="mt-5 max-w-xl text-lg leading-8 text-slate-600">
            FounderAI helps students, graduates, professionals and startup teams create a stronger portfolio, get fundamental support and prepare for the right investor conversations from ideation to revenue.
          </p>
          <Link href="/login" className="mt-7 inline-flex button-primary">Create founder account</Link>
        </div>
        <FounderVisual />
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

      <section className="mx-auto max-w-7xl px-6 py-14">
        <div className="grid gap-4 md:grid-cols-4">
          {["Portfolio builder", "AI guidance", "Progress tracking", "Investor matching"].map((item) => (
            <div key={item} className="rounded-lg border border-slate-200 bg-white p-5 text-xl font-black shadow-sm">{item}</div>
          ))}
        </div>
      </section>
    </main>
  );
}

function FounderVisual() {
  return (
    <div className="rounded-[10px] border border-slate-200 bg-white p-6 shadow-xl">
      <p className="text-sm font-black uppercase text-teal-800">Founder profile</p>
      <h2 className="mt-2 text-3xl font-black">SignalCo</h2>
      <p className="mt-2 text-sm font-bold leading-6 text-slate-600">Startup portfolio for a team preparing for first funding and scalable growth.</p>
      <div className="mt-5 grid gap-3 sm:grid-cols-3">
        <Metric label="Readiness" value="68%" />
        <Metric label="Progress" value="Active" />
        <Metric label="Matches" value="3" />
      </div>
      <div className="mt-5 rounded-lg border border-emerald-100 bg-emerald-50 p-4">
        <p className="text-sm font-black text-emerald-900">Alex AI next action</p>
        <p className="mt-1 text-sm font-bold leading-6 text-emerald-950">Strengthen traction proof and explain exactly how funding will be used.</p>
      </div>
    </div>
  );
}

function Metric({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-lg border border-slate-200 bg-slate-50 p-4">
      <p className="text-xs font-black uppercase text-slate-400">{label}</p>
      <p className="mt-1 text-2xl font-black">{value}</p>
    </div>
  );
}
