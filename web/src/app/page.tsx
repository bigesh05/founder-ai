import Link from "next/link";
import { PublicNav } from "@/components/PublicNav";

const rolePaths = [
  { title: "Founders", stat: "Visibility", detail: "Build a portfolio, get guidance and show investors real progress." },
  { title: "Investors", stat: "Access", detail: "Find promising early and revenue-stage startups with clearer context." },
  { title: "Mentors", stat: "Guidance", detail: "Support founders with expert judgement, preparation and warm ecosystem direction." },
  { title: "Programmes", stat: "Admin", detail: "Control, track, audit and verify founder and investor support across the programme." },
];

const workflow = ["Profile", "Evaluate", "Match", "Progress"];

export default function Home() {
  return (
    <main className="public-site min-h-screen bg-[#f7faf8] text-slate-950">
      <PublicNav />
      <section className="relative overflow-hidden border-b border-slate-200 bg-[#eef8f5]">
        <div className="relative mx-auto grid min-h-[88vh] max-w-7xl items-center gap-10 px-6 py-14 lg:grid-cols-[0.86fr_1.14fr]">
          <div>
            <h1 className="max-w-4xl text-5xl font-black leading-tight md:text-6xl">
              Making startup support and investment easier to access.
            </h1>
            <p className="mt-5 max-w-2xl text-lg leading-8 text-slate-700">
              FounderAI helps students, graduates, professionals and early-stage teams move from ideation to revenue by building a stronger portfolio, getting AI-guided support, connecting with mentors, tracking progress and becoming visible to the right investors.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link className="button-primary" href="/login">
                Login or create account
              </Link>
              <a className="button-secondary" href="#preview">
                View product
              </a>
            </div>
            <div className="mt-10 flex flex-wrap gap-2">
              {workflow.map((item) => (
                <span key={item} className="rounded-full border border-emerald-200 bg-white px-4 py-2 text-sm font-black text-emerald-900">
                  {item}
                </span>
              ))}
            </div>
          </div>

          <HeroPreview />
        </div>
      </section>

      <section id="preview" className="mx-auto max-w-7xl px-6 py-14">
        <div className="mb-8 max-w-2xl">
          <span className="badge">Platform overview</span>
          <h2 className="mt-4 text-4xl font-black">Built for founders, investors, mentors and programme teams.</h2>
        </div>
        <div className="grid gap-4 md:grid-cols-4">
          {rolePaths.map((role) => (
            <section key={role.title} className="rounded-lg border border-slate-200 bg-white p-5 shadow-sm transition hover:-translate-y-1 hover:border-emerald-300 hover:shadow-xl">
              <p className="text-sm font-black uppercase text-teal-800">{role.title}</p>
              <h2 className="mt-3 text-3xl font-black">{role.stat}</h2>
              <p className="mt-2 text-sm font-bold leading-6 text-slate-600">{role.detail}</p>
            </section>
          ))}
        </div>
      </section>

      <section className="border-y border-slate-200 bg-white">
        <div className="mx-auto grid max-w-7xl items-center gap-10 px-6 py-14 lg:grid-cols-[1fr_1fr]">
          <MentorVisual />
          <div>
            <span className="badge">Human mentors</span>
            <h2 className="mt-4 text-4xl font-black">A human guidance layer beside Alex AI.</h2>
            <p className="mt-4 max-w-xl leading-8 text-slate-600">
              Mentors help founders interpret feedback, prepare for investor conversations, build confidence and choose the right next move. Founders request guidance, mentors accept, and private platform chat unlocks only after approval.
            </p>
            <Link className="mt-7 inline-flex button-secondary" href="/for-mentors">
              Explore mentor role
            </Link>
          </div>
        </div>
      </section>

      <section className="border-b border-slate-200 bg-white">
        <div className="mx-auto grid max-w-7xl items-center gap-10 px-6 py-14 lg:grid-cols-[0.95fr_1.05fr]">
          <div>
          <span className="badge">Alex AI</span>
          <h2 className="mt-4 text-4xl font-black">Startup and funding knowledge built into the journey.</h2>
          <p className="mt-4 max-w-xl leading-8 text-slate-600">
              Alex AI is designed to learn from startup-building, funding and investment knowledge so founders and investors can understand the right actions to take at the right stage.
            </p>
          </div>
          <AlexPreview />
        </div>
      </section>

      <section className="border-b border-slate-200 bg-white">
        <div className="mx-auto grid max-w-7xl gap-5 px-6 py-14 md:grid-cols-4">
          {[
            ["Signup", "Choose founder, investor, mentor or admin role."],
            ["Build portfolio", "Create a structured startup profile that increases visibility."],
            ["Use Alex AI", "Get guidance on the next action, funding readiness and growth."],
            ["Track outcomes", "Update progress, improve evaluation and find better investor fit."],
          ].map(([title, detail]) => (
            <div key={title} className="rounded-lg border border-slate-200 bg-slate-50 p-4">
              <p className="text-xl font-black">{title}</p>
              <p className="mt-2 text-sm font-bold leading-6 text-slate-600">{detail}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="mx-auto grid max-w-7xl items-center gap-10 px-6 py-14 lg:grid-cols-[1.05fr_0.95fr]">
        <MatchingVisual />
        <div>
          <span className="badge">Matching</span>
          <h2 className="mt-4 text-4xl font-black">Connect potential startups with suitable investors.</h2>
          <p className="mt-4 max-w-xl leading-8 text-slate-600">
            Matches combine sector, stage, location, ticket size and readiness, then explain why a founder and investor may be a strong fit.
          </p>
          <Link className="mt-7 inline-flex button-primary" href="/login">
            Start using FounderAI
          </Link>
        </div>
      </section>

      <footer className="border-t border-slate-200 bg-white">
        <div className="mx-auto flex max-w-7xl flex-col gap-3 px-6 py-8 text-sm text-slate-500 md:flex-row md:items-center md:justify-between">
          <p className="max-w-3xl leading-6">
            Disclaimer: FounderAI is a prototype platform. Alex AI provides guidance to support learning, evaluation and decision-making, but it does not replace human judgement, professional advice or investor due diligence.
          </p>
          <p className="shrink-0 font-bold text-slate-600">FounderAI software v0.1 · © 2026. All rights reserved.</p>
        </div>
      </footer>
    </main>
  );
}

function MentorVisual() {
  return (
    <div className="rounded-[10px] border border-slate-200 bg-white p-6 shadow-xl transition duration-300 hover:-translate-y-1 hover:shadow-[0_26px_70px_rgba(15,23,42,0.16)]">
      <p className="text-sm font-black uppercase text-teal-800">Mentor workspace</p>
      <h2 className="mt-2 text-3xl font-black">Guidance requests</h2>
      <div className="mt-5 space-y-3">
        <MentorRow name="SignalCo" detail="Pitch readiness · AI · MVP" status="Accepted" />
        <MentorRow name="ImpactGrid" detail="Fundraising plan · Pre-seed" status="Pending" />
        <MentorRow name="OpsPilot" detail="Investor intro strategy" status="Review" />
      </div>
      <div className="mt-5 grid gap-3 sm:grid-cols-3">
        <Signal label="Mentor" value="Expert" />
        <Signal label="Founder" value="Guided" />
        <Signal label="Investor" value="Prepared" />
      </div>
    </div>
  );
}

function MentorRow({ name, detail, status }: { name: string; detail: string; status: string }) {
  return (
    <div className="grid grid-cols-[1fr_auto] items-center gap-4 rounded-lg border border-slate-200 bg-slate-50 p-4">
      <div>
        <p className="font-black">{name}</p>
        <p className="mt-1 text-sm font-bold text-slate-500">{detail}</p>
      </div>
      <p className="rounded-full bg-teal-50 px-3 py-1 text-sm font-black text-teal-800">{status}</p>
    </div>
  );
}


function HeroPreview() {
  return (
    <div className="rounded-[10px] border border-slate-300 bg-white shadow-2xl transition duration-300 hover:-translate-y-1 hover:shadow-[0_26px_70px_rgba(15,23,42,0.18)]">
      <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
        <div>
          <p className="text-sm font-black text-slate-500">FounderAI workspace</p>
          <p className="text-xl font-black">Readiness and matching</p>
        </div>
        <span className="rounded-full bg-teal-50 px-3 py-1 text-sm font-black text-teal-800">Live prototype</span>
      </div>
      <div className="grid gap-0 lg:grid-cols-[0.82fr_1.18fr]">
        <div className="border-b border-slate-200 p-5 lg:border-b-0 lg:border-r">
          <p className="text-sm font-black text-slate-500">Founder signal</p>
          <div className="mt-4 space-y-4">
            <Meter label="Problem clarity" value="82%" width="82%" />
            <Meter label="Investor readiness" value="68%" width="68%" />
            <Meter label="Traction evidence" value="44%" width="44%" />
          </div>
          <div className="mt-6 rounded-lg bg-slate-50 p-4">
            <p className="text-sm font-black text-slate-500">Next action</p>
            <p className="mt-2 font-bold">Strengthen traction proof.</p>
          </div>
        </div>
        <div className="p-5">
          <p className="text-sm font-black text-slate-500">Investor matches</p>
          <div className="mt-4 space-y-3">
            <PreviewRow name="AI Seed Plan" detail="AI · Pre-seed · UK" score="86%" />
            <PreviewRow name="Impact Angels" detail="Impact · MVP" score="74%" />
            <PreviewRow name="Early Product Fund" detail="SaaS · Seed" score="63%" />
          </div>
        </div>
      </div>
    </div>
  );
}

function AlexPreview() {
  return (
    <div className="rounded-[10px] border border-emerald-200 bg-white p-5 text-slate-950 shadow-xl">
      <div className="flex items-center justify-between gap-4 border-b border-slate-200 pb-4">
        <div>
          <p className="text-sm font-black uppercase text-emerald-800">Alex AI</p>
          <h3 className="mt-1 text-2xl font-black">Context-aware mentor</h3>
        </div>
        <span className="rounded-full bg-emerald-50 px-3 py-1 text-sm font-black text-emerald-800">Role aware</span>
      </div>
      <div className="mt-5 space-y-3">
        <ChatBubble label="Founder" text="What should I improve before investor outreach?" />
        <ChatBubble
          label="Alex AI"
          text="Improve traction proof, sharpen the funding use and prepare a short risk response."
          highlighted
        />
        <div className="grid gap-3 sm:grid-cols-3">
          <Signal label="Profile" value="92%" />
          <Signal label="Funding" value="78%" />
          <Signal label="Match" value="86%" />
        </div>
      </div>
    </div>
  );
}

function MatchingVisual() {
  return (
    <div className="rounded-[10px] border border-slate-200 bg-white p-6 shadow-xl">
      <div className="grid items-center gap-4 md:grid-cols-3">
        <VisualColumn title="Founder" items={["MVP built", "AI sector", "£100k ask"]} />
        <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-teal-700 text-2xl font-black text-white">
          78%
        </div>
        <VisualColumn title="Investor" items={["Pre-seed", "AI thesis", "£20k-£200k"]} />
      </div>
      <div className="mt-6 grid gap-3 border-t border-slate-200 pt-5 sm:grid-cols-3">
        <Signal label="Sector" value="Strong" />
        <Signal label="Stage" value="Good" />
        <Signal label="Ticket" value="Aligned" />
      </div>
    </div>
  );
}

function Meter({ label, value, width }: { label: string; value: string; width: string }) {
  return (
    <div>
      <div className="flex justify-between gap-3 text-sm font-bold">
        <span>{label}</span>
        <span>{value}</span>
      </div>
      <div className="mt-2 h-2 rounded-full bg-slate-200">
        <div className="h-2 rounded-full bg-teal-700" style={{ width }} />
      </div>
    </div>
  );
}

function ChatBubble({ label, text, highlighted = false }: { label: string; text: string; highlighted?: boolean }) {
  return (
    <div className={`rounded-lg border p-4 ${highlighted ? "border-emerald-200 bg-emerald-50 text-emerald-950" : "border-slate-200 bg-slate-50 text-slate-700"}`}>
      <p className="text-xs font-black uppercase opacity-70">{label}</p>
      <p className="mt-2 text-sm font-bold leading-6">{text}</p>
    </div>
  );
}

function PreviewRow({ name, detail, score }: { name: string; detail: string; score: string }) {
  return (
    <div className="flex items-center justify-between gap-4 rounded-lg border border-slate-200 px-4 py-3">
      <div>
        <p className="font-black">{name}</p>
        <p className="mt-1 text-sm text-slate-500">{detail}</p>
      </div>
      <p className="rounded-full bg-teal-50 px-3 py-1 text-sm font-black text-teal-800">{score}</p>
    </div>
  );
}

function Signal({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-lg border border-slate-200 bg-slate-50 p-3">
      <p className="text-xs font-black uppercase text-slate-400">{label}</p>
      <p className="mt-1 font-black text-slate-900">{value}</p>
    </div>
  );
}

function VisualColumn({ title, items }: { title: string; items: string[] }) {
  return (
    <div className="rounded-lg bg-slate-50 p-5">
      <h3 className="text-lg font-black">{title}</h3>
      <div className="mt-4 space-y-2">
        {items.map((item) => (
          <p key={item} className="rounded-md bg-white px-3 py-2 text-sm font-bold text-slate-700">
            {item}
          </p>
        ))}
      </div>
    </div>
  );
}
