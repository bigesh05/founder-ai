import Link from "next/link";

const outcomes = [
  { label: "Founder profile", value: "Build" },
  { label: "AI guidance", value: "Improve" },
  { label: "Investor match", value: "Connect" },
  { label: "Progress", value: "Track" },
];

const steps = [
  {
    title: "Support from idea to readiness",
    text: "Founders shape the problem, customer, business model, traction and funding ask in one workspace.",
  },
  {
    title: "Matching makes funding easier",
    text: "Investors define their focus, then FounderAI helps surface founders by sector, stage, geography and funding fit.",
  },
  {
    title: "Human judgement stays central",
    text: "AI can structure the heavy work, but admins, mentors and investors keep control of final decisions.",
  },
];

const roles = [
  {
    title: "Founder",
    tag: "Build with clarity",
    text: "Create a startup profile, get practical AI guidance, track progress and understand what to improve before fundraising.",
  },
  {
    title: "Investor",
    tag: "Find better-fit founders",
    text: "Set investment plans, review founder opportunities and see why a match could be relevant before taking a meeting.",
  },
  {
    title: "Admin",
    tag: "Operate the programme",
    text: "Monitor founder readiness, investor activity, human review needs and impact signals from a command center.",
  },
];

export default function Home() {
  return (
    <main className="min-h-screen bg-[#f7faf8] text-slate-950">
      <section className="relative overflow-hidden border-b border-slate-200 bg-[#eef8f5]">
        <div className="absolute inset-x-0 top-0 h-2 bg-teal-700" />
        <div className="mx-auto grid min-h-[92vh] max-w-7xl items-center gap-10 px-6 pb-14 pt-16 lg:grid-cols-[0.92fr_1.08fr]">
          <div>
            <span className="badge">Founder support to investor matching</span>
            <h1 className="mt-6 max-w-4xl text-5xl font-black leading-tight md:text-6xl">
              Make startup support clearer, and funding easier to reach.
            </h1>
            <p className="mt-6 max-w-2xl text-lg leading-8 text-slate-700">
              FounderAI helps founders move from idea to investment readiness while giving investors a better way to discover, evaluate and match with startups.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link className="button-primary" href="/login">
                Login or create account
              </Link>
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

      <section id="how-it-works" className="mx-auto max-w-7xl px-6 py-16">
        <div className="max-w-2xl">
          <span className="badge">How it works</span>
          <h2 className="mt-4 text-4xl font-black">One path from support to funding.</h2>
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
            <h2 className="mt-4 text-4xl font-black">Founders, investors and programme teams share one operating layer.</h2>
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
            <h2 className="mt-4 text-4xl font-black">Matching is not just a directory. It is a reasoned connection.</h2>
            <p className="mt-4 leading-8 text-slate-600">
              Founders need the right capital, not just any capital. Investors need signal, not a long unstructured list. FounderAI brings both sides closer by connecting founder needs with investor plans.
            </p>
            <Link className="mt-7 inline-flex button-primary" href="/login">
              Start using FounderAI
            </Link>
          </div>
        </div>
      </section>
    </main>
  );
}

function ProductPreview() {
  return (
    <div className="rounded-[10px] border border-slate-300 bg-white shadow-2xl">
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
