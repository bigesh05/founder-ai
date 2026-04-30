import Link from "next/link";

const outcomes = [
  { label: "Founder profile", value: "Build" },
  { label: "AI guidance", value: "Improve" },
  { label: "Investor match", value: "Connect" },
  { label: "Progress", value: "Track" },
];

const steps = [
  {
    title: "Capture the company story",
    text: "Turn scattered notes into a structured profile covering problem, customer, product, traction and ask.",
  },
  {
    title: "Translate data into action",
    text: "Evaluation scores and Alex AI recommendations show what needs work before important conversations.",
  },
  {
    title: "Move the right signals forward",
    text: "Programme teams can review progress, spot gaps and decide where human support should step in.",
  },
];

const roles = [
  {
    title: "Founder",
    tag: "Company builder",
    text: "Keep one living profile, record milestones and use Alex AI to decide the next useful move.",
  },
  {
    title: "Investor",
    tag: "Opportunity reviewer",
    text: "Define thesis, ticket and stage preferences, then review ranked opportunities with concise context.",
  },
  {
    title: "Admin",
    tag: "Programme operator",
    text: "Track intake quality, review needs, network coverage and outcomes from a central command center.",
  },
];

const alexSignals = [
  "Founder profile",
  "Progress updates",
  "Investment plans",
  "Match scores",
  "Funding patterns",
  "Startup playbooks",
];

const alexModes = [
  {
    title: "For founders",
    text: "Alex AI turns profile and progress data into practical next steps for validation, traction and pitch preparation.",
  },
  {
    title: "For investors",
    text: "Alex AI summarises opportunity fit, risk areas and diligence questions before an investor spends time on a meeting.",
  },
  {
    title: "For admins",
    text: "Alex AI helps programme teams understand intake context, review signals and progress summaries while human judgement stays central.",
  },
];

export default function Home() {
  return (
    <main className="min-h-screen bg-[#f7faf8] text-slate-950">
      <section className="relative overflow-hidden border-b border-slate-200 bg-[#eef8f5]">
        <div className="absolute inset-x-0 top-0 h-2 bg-teal-700" />
        <div className="absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-white/70 to-transparent" />
        <div className="relative mx-auto grid min-h-[92vh] max-w-7xl items-center gap-10 px-6 pb-14 pt-16 lg:grid-cols-[0.92fr_1.08fr]">
          <div>
            <span className="badge">AI operating layer for startup support</span>
            <h1 className="mt-6 max-w-4xl text-5xl font-black leading-tight md:text-6xl">
              Turn founder potential into visible, investable signal.
            </h1>
            <p className="mt-6 max-w-2xl text-lg leading-8 text-slate-700">
              FounderAI brings profile building, evaluation, progress tracking and capital discovery into one calm workspace for early-stage company building.
            </p>
            <div className="mt-5 max-w-2xl rounded-lg border border-emerald-200 bg-white/80 p-4 shadow-sm backdrop-blur">
              <p className="text-sm font-black uppercase text-emerald-800">Meet Alex AI</p>
              <p className="mt-2 leading-7 text-slate-700">
                A personalised mentor layer that adapts to the user in front of it: builder, backer or programme operator.
              </p>
            </div>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link className="button-primary" href="/login">
                Login or create account
              </Link>
              <a className="button-secondary" href="#alex-ai">
                Meet Alex AI
              </a>
              <a className="button-secondary" href="#how-it-works">
                Explore the flow
              </a>
            </div>
            <div className="mt-10 grid max-w-2xl grid-cols-2 gap-3 sm:grid-cols-4">
              {outcomes.map((item) => (
                <div key={item.label} className="border-l-4 border-teal-700 bg-white px-4 py-3 shadow-sm">
                  <p className="text-xl font-black">{item.value}</p>
                  <p className="mt-1 text-sm font-bold text-slate-500">{item.label}</p>
                </div>
              ))}
            </div>
          </div>

          <ProductPreview />
        </div>
      </section>

      <section id="alex-ai" className="border-b border-slate-200 bg-white">
        <div className="mx-auto grid max-w-7xl items-center gap-10 px-6 py-16 lg:grid-cols-[0.9fr_1.1fr]">
          <div>
            <span className="badge">Alex AI mentor layer</span>
            <h2 className="mt-4 text-4xl font-black">Personal guidance from the data already inside the workspace.</h2>
            <p className="mt-4 leading-8 text-slate-600">
              Alex AI reads the role, the saved profile, the latest updates and the matching context before responding. That keeps advice specific instead of generic.
            </p>
            <p className="mt-4 leading-8 text-slate-600">
              It is built to be enriched with startup, fundraising, evaluation and company-building knowledge, then grounded with live FounderAI records when the user asks about the platform.
            </p>
            <div className="mt-6 grid gap-3 sm:grid-cols-2">
              {alexModes.map((mode) => (
                <section key={mode.title} className="rounded-lg border border-slate-200 bg-slate-50 p-4 transition hover:-translate-y-1 hover:border-emerald-300 hover:bg-white hover:shadow-lg">
                  <h3 className="font-black">{mode.title}</h3>
                  <p className="mt-2 text-sm leading-6 text-slate-600">{mode.text}</p>
                </section>
              ))}
            </div>
          </div>
          <AlexPreview />
        </div>
      </section>

      <section id="how-it-works" className="mx-auto max-w-7xl px-6 py-16">
        <div className="max-w-2xl">
          <span className="badge">How it works</span>
          <h2 className="mt-4 text-4xl font-black">A simple operating flow from profile to progress.</h2>
        </div>
        <div className="mt-8 grid gap-4 md:grid-cols-3">
          {steps.map((step, index) => (
            <section key={step.title} className="panel p-6">
              <p className="text-sm font-black text-teal-800">0{index + 1}</p>
              <h3 className="mt-3 text-2xl font-black">{step.title}</h3>
              <p className="mt-3 leading-7 text-slate-600">{step.text}</p>
            </section>
          ))}
        </div>
      </section>

      <section className="border-y border-slate-200 bg-white">
        <div className="mx-auto grid max-w-7xl gap-8 px-6 py-16 lg:grid-cols-[0.75fr_1.25fr]">
          <div>
            <span className="badge">Built for the full network</span>
            <h2 className="mt-4 text-4xl font-black">Each account sees the work that matters to them.</h2>
          </div>
          <div className="grid gap-4 md:grid-cols-3">
            {roles.map((role) => (
              <section key={role.title} className="rounded-lg border border-slate-200 bg-slate-50 p-5">
                <p className="text-sm font-black text-teal-800">{role.tag}</p>
                <h3 className="mt-3 text-2xl font-black">{role.title}</h3>
                <p className="mt-3 text-sm leading-6 text-slate-600">{role.text}</p>
              </section>
            ))}
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-6 py-16">
        <div className="grid items-center gap-8 lg:grid-cols-[1.05fr_0.95fr]">
          <MatchingVisual />
          <div>
            <span className="badge">Funding fit</span>
            <h2 className="mt-4 text-4xl font-black">The matching board explains the why, not just the score.</h2>
            <p className="mt-4 leading-8 text-slate-600">
              Every match combines sector, stage, geography, funding range and readiness signals into a readable explanation, so both sides understand what to improve or investigate next.
            </p>
            <Link className="mt-7 inline-flex button-primary" href="/login">
              Start using FounderAI
            </Link>
          </div>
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

function ProductPreview() {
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
            <p className="mt-2 font-bold">Strengthen traction proof before investor outreach.</p>
          </div>
        </div>
        <div className="p-5">
          <p className="text-sm font-black text-slate-500">Investor matches</p>
          <div className="mt-4 space-y-3">
            <PreviewRow name="AI Seed Plan" detail="AI · Pre-seed · UK" score="86%" />
            <PreviewRow name="Impact Angels" detail="Social impact · MVP" score="74%" />
            <PreviewRow name="Early Product Fund" detail="SaaS · Seed" score="63%" />
          </div>
        </div>
      </div>
    </div>
  );
}

function AlexPreview() {
  return (
    <div className="rounded-[10px] border border-emerald-200 bg-white p-5 text-slate-950 shadow-2xl">
      <div className="flex flex-col justify-between gap-4 border-b border-slate-200 pb-5 sm:flex-row sm:items-center">
        <div>
          <p className="text-sm font-black uppercase text-emerald-800">Alex AI</p>
          <h3 className="mt-1 text-3xl font-black">Context-aware mentor</h3>
        </div>
        <span className="rounded-full bg-emerald-50 px-3 py-1 text-sm font-black text-emerald-800">Prototype intelligence layer</span>
      </div>

      <div className="mt-5 grid gap-4 lg:grid-cols-[1fr_0.85fr]">
        <div className="space-y-3">
          <ChatBubble label="Founder" text="What should I improve before speaking to investors?" />
          <ChatBubble
            label="Alex AI"
            text="Your readiness is strongest in problem clarity and sector fit. Improve traction proof, sharpen the funding use, and prepare a short risk response before outreach."
            highlighted
          />
          <ChatBubble label="Investor" text="Why is this founder a strong match for my plan?" />
          <ChatBubble
            label="Alex AI"
            text="Sector, stage, geography and ticket size align. Review traction depth and business model clarity before progressing to a call."
            highlighted
          />
        </div>

        <div className="rounded-lg border border-slate-200 bg-slate-50 p-4">
          <p className="text-sm font-black uppercase text-emerald-800">Knowledge inputs</p>
          <div className="mt-4 flex flex-wrap gap-2">
            {alexSignals.map((signal) => (
              <span key={signal} className="rounded-full border border-emerald-100 bg-white px-3 py-2 text-sm font-bold text-slate-700">
                {signal}
              </span>
            ))}
          </div>
          <div className="mt-6 space-y-4">
            <Meter label="Platform context" value="92%" width="92%" />
            <Meter label="Funding readiness" value="78%" width="78%" />
            <Meter label="Match explanation" value="86%" width="86%" />
          </div>
        </div>
      </div>
    </div>
  );
}

function Meter({ label, value, width, dark = false }: { label: string; value: string; width: string; dark?: boolean }) {
  return (
    <div>
      <div className={`flex justify-between gap-3 text-sm font-bold ${dark ? "text-emerald-50" : ""}`}>
        <span>{label}</span>
        <span>{value}</span>
      </div>
      <div className={`mt-2 h-2 rounded-full ${dark ? "bg-white/10" : "bg-slate-200"}`}>
        <div className={`h-2 rounded-full ${dark ? "bg-emerald-300" : "bg-teal-700"}`} style={{ width }} />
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

function MatchingVisual() {
  return (
    <div className="rounded-[10px] border border-slate-200 bg-white p-6 shadow-xl">
      <div className="grid items-center gap-4 md:grid-cols-[1fr_auto_1fr]">
        <VisualColumn title="Founder need" items={["MVP built", "AI sector", "£100k seed ask"]} />
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-teal-700 text-xl font-black text-white">
          78%
        </div>
        <VisualColumn title="Investor plan" items={["Pre-seed focus", "AI thesis", "£20k-£200k"]} />
      </div>
      <div className="mt-6 border-t border-slate-200 pt-5">
        <p className="text-sm font-black text-slate-500">Why this match works</p>
        <p className="mt-2 leading-7 text-slate-700">
          Sector, stage and funding range align. The founder should improve traction evidence before the first investor conversation.
        </p>
      </div>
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
