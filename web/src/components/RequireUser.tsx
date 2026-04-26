"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { readUser, type AuthUser, type UserRole } from "@/lib/api";
import { AppShell } from "./AppShell";

export function RequireUser({
  children,
  roles,
}: {
  children: (user: AuthUser) => React.ReactNode;
  roles?: UserRole[];
}) {
  const router = useRouter();
  const [user, setUser] = useState<AuthUser | null>(null);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    // The auth snapshot lives in localStorage, so it must be read after mount.
    const currentUser = readUser();
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setUser(currentUser);
    setMounted(true);

    if (!currentUser) {
      router.push("/login");
      return;
    }
    if (roles && !roles.includes(currentUser.role)) {
      router.push("/dashboard");
    }
  }, [router, roles]);

  if (!mounted || !user || (roles && !roles.includes(user.role))) {
    return <div className="p-8 text-slate-500">Loading workspace...</div>;
  }

  return <AppShell user={user}>{children(user)}</AppShell>;
}
