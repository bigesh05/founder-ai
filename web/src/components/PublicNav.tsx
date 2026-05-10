import Link from "next/link";

export function PublicNav() {
  return (
    <header className="border-b border-slate-200 bg-white/95">
      <div className="mx-auto flex max-w-7xl flex-col gap-4 px-6 py-4 md:flex-row md:items-center md:justify-between">
        <Link href="/" className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-lg border border-emerald-100 bg-white text-lg font-black text-emerald-700 shadow-sm">
            <span className="-mt-0.5">ϟ</span>
          </div>
          <span className="text-xl font-black tracking-tight">FounderAI</span>
        </Link>
        <nav className="flex flex-wrap items-center gap-2 text-sm font-black text-slate-600">
          <Link className="rounded-lg px-3 py-2 hover:bg-slate-50 hover:text-slate-950" href="/founders">For Founders</Link>
          <Link className="rounded-lg px-3 py-2 hover:bg-slate-50 hover:text-slate-950" href="/for-investors">For Investors</Link>
          <Link className="rounded-lg px-3 py-2 hover:bg-slate-50 hover:text-slate-950" href="/for-mentors">For Mentors</Link>
          <Link className="rounded-lg px-3 py-2 hover:bg-slate-50 hover:text-slate-950" href="/alex-ai">Alex AI</Link>
          <Link className="rounded-lg px-3 py-2 hover:bg-slate-50 hover:text-slate-950" href="/mission">Mission</Link>
          <Link className="button-primary px-4 py-2" href="/login">Login</Link>
        </nav>
      </div>
    </header>
  );
}
