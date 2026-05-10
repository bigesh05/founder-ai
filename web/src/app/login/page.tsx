"use client";

import { FormEvent, useState, useSyncExternalStore } from "react";
import { useRouter } from "next/navigation";
import {
  BACKEND_STATUS_EVENT,
  apiRequest,
  isBackendConnected,
  saveUser,
  type AuthUser,
  type UserRole,
} from "@/lib/api";

export default function LoginPage() {
  const router = useRouter();
  const [mode, setMode] = useState<"login" | "signup">("login");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const connected = useSyncExternalStore(
    (notify) => {
      window.addEventListener(BACKEND_STATUS_EVENT, notify);
      return () => window.removeEventListener(BACKEND_STATUS_EVENT, notify);
    },
    isBackendConnected,
    () => false,
  );
  const connecting = !connected;

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setLoading(true);

    const form = new FormData(event.currentTarget);
    const email = String(form.get("email") ?? "");
    const password = String(form.get("password") ?? "");
    const fullName = String(form.get("full_name") ?? "");
    const role = String(form.get("role") ?? "founder") as UserRole;

    try {
      const user = await apiRequest<AuthUser>(
        mode === "login" ? "/auth/login" : "/auth/signup",
        {
          method: "POST",
          body: JSON.stringify(
            mode === "login"
              ? { email, password }
              : { email, password, full_name: fullName, role },
          ),
        },
      );
      saveUser(user);
      router.push(mode === "signup" && user.role !== "admin" ? "/onboarding" : "/dashboard");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-slate-50 px-6 py-12">
      <div className="w-full max-w-md panel p-7">
        <div className="mb-7 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg border border-emerald-100 bg-white text-lg font-black text-emerald-700 shadow-sm">
              <span className="-mt-0.5">ϟ</span>
            </div>
            <div>
              <p className="text-xl font-black tracking-tight">FounderAI</p>
              <p className="text-xs font-bold uppercase text-slate-500">Workspace access</p>
            </div>
          </div>
          <button
            onClick={() => router.push("/")}
            className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm font-black text-slate-700 shadow-sm hover:bg-slate-50"
          >
            Home
          </button>
        </div>
        <h1 className="text-3xl font-black">Access your workspace</h1>
        <p className="mt-2 text-slate-600">
          Login or create a founder, investor, mentor or admin prototype account.
        </p>

        <div className="mt-6 grid grid-cols-2 rounded-lg bg-slate-100 p-1">
          <button
            onClick={() => setMode("login")}
            className={`rounded-md px-3 py-2 font-bold ${mode === "login" ? "bg-white shadow-sm" : "text-slate-500"}`}
          >
            Login
          </button>
          <button
            onClick={() => setMode("signup")}
            className={`rounded-md px-3 py-2 font-bold ${mode === "signup" ? "bg-white shadow-sm" : "text-slate-500"}`}
          >
            Sign up
          </button>
        </div>

        <form onSubmit={submit} className="mt-6 space-y-4">
          {mode === "signup" && (
            <>
              <div>
                <label className="label">Full name</label>
                <input name="full_name" className="field" required />
              </div>
              <div>
                <label className="label">Account type</label>
                <select name="role" className="field">
                  <option value="founder">Founder</option>
                  <option value="investor">Investor</option>
                  <option value="mentor">Mentor</option>
                  <option value="admin">Admin</option>
                </select>
              </div>
            </>
          )}
          <div>
            <label className="label">Email</label>
            <input name="email" type="email" className="field" required />
          </div>
          <div>
            <label className="label">Password</label>
            <input name="password" type="password" className="field" required />
          </div>
          {connecting && (
            <p className="rounded-lg border border-emerald-100 bg-emerald-50 p-3 text-sm font-bold text-emerald-800">
              Connecting to workspace... (This project is in prototype phase and uses the free version of Render server. Please wait for 1 minute; you can log in once it is connected.)
            </p>
          )}
          {error && <p className="rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</p>}
          <button disabled={loading || connecting} className="w-full button-primary">
            {loading
              ? "Working..."
              : connecting
                ? "Connecting..."
                : mode === "login"
                  ? "Login"
                  : "Create account"}
          </button>
        </form>
      </div>
    </main>
  );
}
