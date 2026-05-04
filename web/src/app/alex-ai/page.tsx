import Link from "next/link";
import { PublicNav } from "@/components/PublicNav";

export default function AlexAiMarketingPage() {
  return (
    <main className="public-site min-h-screen bg-[#f7faf8] text-slate-950">
      <PublicNav />
      <section className="mx-auto grid max-w-7xl items-center gap-10 px-6 py-14 lg:grid-cols-[0.9fr_1.1fr]">
        <div>
          <span className="badge">Alex AI</span>
          <h1 className="mt-4 text-5xl font-black leading-tight">Niche startup and funding intelligence inside the platform.</h1>
          <p className="mt-5 max-w-xl text-lg leading-8 text-slate-600">
            Alex AI is designed to be trained on startup, funding and investment knowledge so founders and investors can understand the next correct action.
          </p>
          <Link href="/login" className="mt-7 inline-flex button-primary">Try Alex AI</Link>
        </div>
        <div className="rounded-[10px] border border-emerald-200 bg-white p-5 shadow-xl">
          <div className="space-y-3">
            <Bubble label="Founder" text="What should I improve before speaking to investors?" />
            <Bubble label="Alex AI" text="Improve traction proof, sharpen the funding use and prepare a short risk response." highlight />
            <Bubble label="Investor" text="Why is this company a strong match?" />
            <Bubble label="Alex AI" text="Sector, stage and ticket size align. Review traction depth before a call." highlight />
          </div>
        </div>
      </section>
      <section className="border-y border-slate-200 bg-white px-6 py-14">
        <div className="mx-auto grid max-w-7xl gap-4 md:grid-cols-3">
          {[
            ["Founder mode", "Ideation, validation, pitch, traction, fundraising, scaling and next actions."],
            ["Investor mode", "Match reasons, risk questions, diligence prompts and founder context."],
            ["Platform context", "Uses saved profile, evaluation, progress and matching data when available."],
          ].map(([title, detail]) => (
            <div key={title} className="rounded-lg border border-slate-200 bg-slate-50 p-5">
              <p className="text-2xl font-black">{title}</p>
              <p className="mt-2 text-sm font-bold leading-6 text-slate-600">{detail}</p>
            </div>
          ))}
        </div>
      </section>
    </main>
  );
}

function Bubble({ label, text, highlight = false }: { label: string; text: string; highlight?: boolean }) {
  return (
    <div className={`rounded-lg border p-4 ${highlight ? "border-emerald-200 bg-emerald-50" : "border-slate-200 bg-slate-50"}`}>
      <p className="text-xs font-black uppercase opacity-70">{label}</p>
      <p className="mt-2 text-sm font-bold leading-6">{text}</p>
    </div>
  );
}
