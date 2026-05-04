import Link from "next/link";
import { PublicNav } from "@/components/PublicNav";

export default function MissionPage() {
  return (
    <main className="public-site min-h-screen bg-[#f7faf8] text-slate-950">
      <PublicNav />
      <section className="mx-auto grid max-w-7xl items-center gap-10 px-6 py-14 lg:grid-cols-[0.9fr_1.1fr]">
        <div>
          <span className="badge">Mission</span>
          <h1 className="mt-4 text-5xl font-black leading-tight">Promote startups and investment in an easier, fairer way.</h1>
          <p className="mt-5 max-w-xl text-lg leading-8 text-slate-600">
            FounderAI exists to help students, graduates, professionals and startup teams turn ideas into visible ventures, get the fundamental support they need and connect with investors who are a better fit for their stage and goals.
          </p>
        </div>
        <div className="rounded-[10px] border border-slate-200 bg-white p-6 shadow-xl">
          {["Help founders build a stronger portfolio", "Make funding discovery easier", "Use AI to guide, not replace, human judgement"].map((item) => (
            <p key={item} className="mb-3 rounded-lg border border-slate-200 bg-slate-50 p-4 text-xl font-black last:mb-0">{item}</p>
          ))}
        </div>
      </section>
      <section className="border-y border-slate-200 bg-white px-6 py-14">
        <div className="mx-auto grid max-w-7xl gap-4 md:grid-cols-3">
          {[
            ["For builders", "Students, graduates, professionals and startup teams can list their venture from ideation to revenue, build their profile, track progress and receive AI-guided help throughout the journey."],
            ["For investors", "Investors can discover startups with clearer context, stronger visibility and match reasons that explain fit before a conversation starts."],
            ["For the ecosystem", "The platform brings guidance, evaluation, progress tracking and funding discovery into one place so scaling feels less dependent on personal networks."],
          ].map(([title, detail]) => (
            <div key={title} className="rounded-lg border border-slate-200 bg-slate-50 p-5">
              <p className="text-2xl font-black">{title}</p>
              <p className="mt-3 text-sm font-bold leading-7 text-slate-600">{detail}</p>
            </div>
          ))}
        </div>
      </section>
      <section className="mx-auto max-w-7xl px-6 py-14">
        <div className="rounded-[10px] border border-emerald-200 bg-white p-6 shadow-xl">
          <p className="text-sm font-black uppercase text-teal-800">Alex AI vision</p>
          <h2 className="mt-3 text-4xl font-black">Knowledge focused on startups, funding and growth.</h2>
          <p className="mt-4 max-w-3xl leading-8 text-slate-600">
            Alex AI is intended to be trained on large startup and funding-related knowledge sources, focused on the niche of building, funding and scaling companies. The goal is to help founders and investors understand the right steps, questions and actions in a clearer manner.
          </p>
        </div>
      </section>
    </main>
  );
}
