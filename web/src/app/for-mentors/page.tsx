import Link from "next/link";
import { PublicNav } from "@/components/PublicNav";

const steps = [
  ["1", "Sign up as mentor", "Create an account and choose the mentor role."],
  ["2", "Build expert profile", "Add expertise, sectors, stages, availability, session style and network support."],
  ["3", "Review founder requests", "Founders request guidance before contact details or chat are unlocked."],
  ["4", "Accept and guide", "Accept relevant founders, share context and continue through platform chat."],
  ["5", "Bridge investor conversations", "Review investor focus areas and help founders decide who to approach."],
  ["6", "Support progress", "Help founders convert advice into clearer milestones and investor readiness."],
];

export default function MentorsMarketingPage() {
  return (
    <main className="public-site min-h-screen bg-[#f7faf8] text-slate-950">
      <PublicNav />
      <section className="mx-auto grid max-w-7xl items-center gap-10 px-6 py-14 lg:grid-cols-[0.9fr_1.1fr]">
        <div>
          <span className="badge">For mentors</span>
          <h1 className="mt-4 text-5xl font-black leading-tight">Guide founders with human judgement where AI should not decide.</h1>
          <p className="mt-5 max-w-xl text-lg leading-8 text-slate-600">
            Mentors bring practical experience into the FounderAI journey, helping founders interpret feedback, prepare for investor conversations and build confidence as they move from idea to growth.
          </p>
          <Link href="/login" className="mt-7 inline-flex button-primary">Create mentor account</Link>
        </div>
        <MentorVisual />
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

      <section className="mx-auto grid max-w-7xl items-center gap-8 px-6 py-14 lg:grid-cols-[1fr_1fr]">
        <div className="rounded-[10px] border border-slate-200 bg-white p-6 shadow-xl">
          <p className="text-sm font-black uppercase text-teal-800">Mentor impact</p>
          <div className="mt-5 grid gap-3 sm:grid-cols-2">
            <ImpactCard title="Founder confidence" text="Help founders make decisions with clearer reasoning." />
            <ImpactCard title="Investor readiness" text="Prepare stronger outreach, pitch logic and risk responses." />
            <ImpactCard title="Better introductions" text="Use investor context to guide relevant conversations." />
            <ImpactCard title="Ongoing support" text="Keep founders moving through progress updates and chat." />
          </div>
        </div>
        <div>
          <span className="badge">Human layer</span>
          <h2 className="mt-4 text-4xl font-black">Designed to complement Alex AI, not replace people.</h2>
          <p className="mt-4 max-w-xl leading-8 text-slate-600">
            Alex AI can help with always-on guidance, but mentors add lived experience, judgement and accountability. The mentor workflow keeps access controlled: founders request support first, mentors accept, and conversation opens only when both sides have a reason to engage.
          </p>
        </div>
      </section>
    </main>
  );
}

function MentorVisual() {
  return (
    <div className="rounded-[10px] border border-slate-200 bg-white p-6 shadow-xl">
      <p className="text-sm font-black uppercase text-teal-800">Founder requests</p>
      <div className="mt-4 space-y-3">
        {[
          ["SignalCo", "Pitch readiness and seed outreach", "Accepted"],
          ["ImpactGrid", "Impact investor positioning", "Pending"],
          ["OpsPilot", "Sales motion and investor intro plan", "Review"],
        ].map(([name, detail, status]) => (
          <div key={name} className="grid grid-cols-[1fr_auto] items-center gap-4 rounded-lg border border-slate-200 bg-slate-50 p-4">
            <div>
              <p className="font-black">{name}</p>
              <p className="mt-1 text-sm font-bold text-slate-500">{detail}</p>
            </div>
            <p className="rounded-full bg-teal-50 px-3 py-1 text-sm font-black text-teal-800">{status}</p>
          </div>
        ))}
      </div>
      <div className="mt-5 rounded-lg border border-emerald-100 bg-emerald-50 p-4">
        <p className="text-sm font-black text-emerald-900">Unlocked after acceptance</p>
        <p className="mt-1 text-sm font-bold leading-6 text-emerald-950">
          Platform chat, meeting context and follow-up support become available after the mentor accepts.
        </p>
      </div>
    </div>
  );
}

function ImpactCard({ title, text }: { title: string; text: string }) {
  return (
    <div className="rounded-lg border border-slate-200 bg-slate-50 p-4">
      <p className="text-xl font-black">{title}</p>
      <p className="mt-2 text-sm font-bold leading-6 text-slate-600">{text}</p>
    </div>
  );
}
