"use client";

import { usePathname, useRouter } from "next/navigation";
import { clearUser, type AuthUser } from "@/lib/api";

const roleLabels: Record<AuthUser["role"], string> = {
  founder: "Founder workspace",
  investor: "Investor workspace",
  admin: "Programme admin",
};

export function AppShell({
  user,
  children,
}: {
  user: AuthUser;
  children: React.ReactNode;
}) {
  const router = useRouter();
  const pathname = usePathname();

  const nav =
    user.role === "admin"
      ? [
          { label: "Admin command center", href: "/admin" },
          { label: "Founder records", href: "/dashboard" },
          { label: "Investor records", href: "/investors" },
          { label: "Matching board", href: "/opportunities" },
        ]
      : [
          { label: "Dashboard", href: "/dashboard" },
          { label: user.role === "founder" ? "Profile & evaluation" : "Profile", href: "/profile" },
          ...(user.role === "founder" ? [{ label: "Progress updates", href: "/progress" }] : []),
          { label: "AI mentor", href: "/mentor" },
          ...(user.role === "founder"
            ? [{ label: "Investor directory", href: "/investors" }]
            : [{ label: "Founder opportunities", href: "/opportunities" }]),
        ];

  function signOut() {
    clearUser();
    router.push("/");
  }

  return (
    <div className="app-shell grid min-h-screen grid-cols-[260px_1fr]">
      <aside className="border-r border-slate-200 bg-white px-5 py-6">
        <div>
          <p className="text-xl font-black">FounderAI</p>
          <p className="mt-1 text-sm text-slate-500">{roleLabels[user.role]}</p>
        </div>
        <nav className="mt-8 space-y-2">
          {nav.map((item) => (
            <button
              key={item.href}
              onClick={() => router.push(item.href)}
              className={`w-full rounded-lg px-3 py-2 text-left text-sm font-bold ${
                pathname === item.href
                  ? "bg-teal-50 text-teal-800"
                  : "text-slate-700 hover:bg-slate-50"
              }`}
            >
              {item.label}
            </button>
          ))}
        </nav>
        <div className="mt-10 border-t border-slate-200 pt-5">
          <p className="text-xs font-bold uppercase text-slate-400">Signed in</p>
          <p className="mt-2 break-words text-sm text-slate-700">{user.email}</p>
          <button onClick={signOut} className="mt-4 w-full button-secondary">
            Sign out
          </button>
        </div>
      </aside>
      <main className="px-8 py-8">{children}</main>
    </div>
  );
}
