"use client";

import { useState } from "react";
import Link from "next/link";

export function PublicNav() {
  const [open, setOpen] = useState(false);
  const navItems = [
    { label: "For Founders", href: "/founders" },
    { label: "For Investors", href: "/for-investors" },
    { label: "Alex AI", href: "/alex-ai" },
    { label: "Mission", href: "/mission" },
  ];

  return (
    <header className="border-b border-slate-200 bg-white/95">
      <div className="mx-auto max-w-7xl px-4 py-4 sm:px-6">
        <div className="flex items-center justify-between gap-4">
          <Link href="/" className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg border border-emerald-100 bg-white text-lg font-black text-emerald-700 shadow-sm">
              <span className="-mt-0.5">ϟ</span>
            </div>
            <span className="text-xl font-black tracking-tight">FounderAI</span>
          </Link>
          <button
            type="button"
            onClick={() => setOpen((current) => !current)}
            className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm font-black text-slate-700 md:hidden"
            aria-expanded={open}
            aria-label="Toggle navigation"
          >
            {open ? "Close" : "Menu"}
          </button>
          <nav className="hidden items-center gap-2 text-sm font-black text-slate-600 md:flex">
            {navItems.map((item) => (
              <Link key={item.href} className="rounded-lg px-3 py-2 hover:bg-slate-50 hover:text-slate-950" href={item.href}>
                {item.label}
              </Link>
            ))}
            <Link className="button-primary px-4 py-2" href="/login">Login</Link>
          </nav>
        </div>
        {open && (
          <nav className="mt-4 grid gap-2 text-sm font-black text-slate-600 md:hidden">
            {navItems.map((item) => (
              <Link
                key={item.href}
                onClick={() => setOpen(false)}
                className="rounded-lg border border-slate-200 bg-white px-3 py-3 hover:bg-slate-50 hover:text-slate-950"
                href={item.href}
              >
                {item.label}
              </Link>
            ))}
            <Link onClick={() => setOpen(false)} className="button-primary text-center" href="/login">Login</Link>
          </nav>
        )}
      </div>
    </header>
  );
}
