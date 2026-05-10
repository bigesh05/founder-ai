"use client";

import { useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { clearUser, type AuthUser } from "@/lib/api";

const roleLabels: Record<AuthUser["role"], string> = {
  founder: "Founder workspace",
  investor: "Investor workspace",
  mentor: "Mentor workspace",
  admin: "Programme admin",
};

const roleCopy: Record<AuthUser["role"], string> = {
  founder: "Build, evaluate, match, progress.",
  investor: "Review better-fit founder signal.",
  mentor: "Guide founders and bridge investor conversations.",
  admin: "Operate the full programme layer.",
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
  const [collapsed, setCollapsed] = useState(false);

  const nav =
    user.role === "admin"
      ? [
          { label: "Admin command center", href: "/admin" },
          { label: "Founder records", href: "/dashboard" },
          { label: "Investor records", href: "/investors" },
          { label: "Mentor records", href: "/mentors" },
          { label: "Matching board", href: "/opportunities" },
        ]
      : user.role === "mentor"
        ? [
            { label: "Dashboard", href: "/dashboard" },
            { label: "Profile", href: "/profile" },
            { label: "Founder directory", href: "/founder-directory" },
            { label: "Investor directory", href: "/investors" },
            { label: "Matching board", href: "/opportunities" },
            { label: "Founder requests", href: "/mentor-requests" },
            { label: "Chat", href: "/chat" },
            { label: "Alex AI", href: "/mentor" },
          ]
      : [
          { label: "Dashboard", href: "/dashboard" },
          { label: user.role === "founder" ? "Profile & evaluation" : "Profile", href: "/profile" },
          ...(user.role === "founder" ? [{ label: "Progress updates", href: "/progress" }] : []),
          { label: "Chat", href: "/chat" },
          { label: "Alex AI", href: "/mentor" },
          ...(user.role === "founder"
            ? [
                { label: "Investor directory", href: "/investors" },
                { label: "Mentors", href: "/mentors" },
              ]
            : [
                { label: "Founder opportunities", href: "/opportunities" },
                { label: "Founder requests", href: "/investor-requests" },
                { label: "Mentors", href: "/mentors" },
              ]),
        ];

  function signOut() {
    clearUser();
    router.push("/");
  }

  const initials = (user.full_name || user.email || "FA")
    .split(/[ @.]/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join("");

  return (
    <div className={`app-shell grid min-h-screen ${collapsed ? "lg:grid-cols-[76px_1fr]" : "lg:grid-cols-[280px_1fr]"}`}>
      <aside className={`border-r border-slate-200 bg-white/95 py-6 ${collapsed ? "px-3" : "px-5"}`}>
        <div>
          <div className={`flex items-center ${collapsed ? "justify-center" : "justify-between gap-3"}`}>
            <div className={`flex items-center ${collapsed ? "" : "gap-3"}`}>
            <div className="flex h-11 w-11 items-center justify-center rounded-lg border border-emerald-100 bg-white text-xl font-black text-emerald-700 shadow-sm">
              <span className="-mt-0.5">ϟ</span>
            </div>
            {!collapsed && (
            <div>
              <p className="text-xl font-black tracking-tight">FounderAI</p>
              <p className="mt-0.5 text-xs font-bold uppercase text-slate-400">{roleLabels[user.role]}</p>
            </div>
            )}
            </div>
            {!collapsed && (
              <button
                type="button"
                onClick={() => setCollapsed(true)}
                className="flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 bg-white text-lg font-black text-slate-600 hover:bg-slate-50"
                aria-label="Close menu"
                title="Close menu"
              >
                ×
              </button>
            )}
          </div>
          {collapsed ? (
            <button
              type="button"
              onClick={() => setCollapsed(false)}
              className="mt-5 flex h-10 w-full items-center justify-center rounded-lg border border-slate-200 bg-white text-lg font-black text-slate-700 hover:bg-slate-50"
              aria-label="Open menu"
              title="Open menu"
            >
              ☰
            </button>
          ) : (
          <p className="mt-5 rounded-lg border border-slate-200 bg-slate-50 p-3 text-sm font-medium leading-6 text-slate-600">
            {roleCopy[user.role]}
          </p>
          )}
        </div>
        <nav className={`mt-7 space-y-1.5 ${collapsed ? "flex flex-col items-center" : ""}`}>
          {nav.map((item) => (
            <button
              key={item.href}
              onClick={() => router.push(item.href)}
              title={collapsed ? item.label : undefined}
              aria-label={item.label}
              className={`group flex items-center rounded-lg text-left text-sm font-bold transition ${
                collapsed ? "h-11 w-11 justify-center px-0 py-0" : "w-full gap-3 px-3 py-2.5"
              } ${
                pathname === item.href
                  ? "bg-emerald-50 text-emerald-900 ring-1 ring-emerald-100"
                  : "text-slate-600 hover:bg-slate-50 hover:text-slate-950"
              }`}
            >
              <span
                className={`h-2 w-2 rounded-full ${
                  pathname === item.href ? "bg-emerald-600" : "bg-slate-300 group-hover:bg-slate-500"
                }`}
              />
              {!collapsed && item.label}
            </button>
          ))}
        </nav>
        <div className="mt-8 border-t border-slate-200 pt-5">
          <div className={`flex items-center ${collapsed ? "justify-center" : "gap-3"}`}>
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-slate-950 text-sm font-black text-white">
              {initials || "FA"}
            </div>
            {!collapsed && (
            <div className="min-w-0">
              <p className="truncate text-sm font-black">{user.full_name || "Signed in"}</p>
              <p className="truncate text-xs font-medium text-slate-500">{user.email}</p>
            </div>
            )}
          </div>
          {!collapsed && (
          <button onClick={signOut} className="mt-4 w-full button-secondary">
            Sign out
          </button>
          )}
        </div>
      </aside>
      <main className="min-w-0 px-6 py-7 lg:px-10">{children}</main>
    </div>
  );
}
