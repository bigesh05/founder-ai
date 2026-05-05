"use client";

import { useEffect } from "react";
import { publishBackendStatus, warmBackend } from "@/lib/api";

export function BackendWarmup() {
  useEffect(() => {
    let active = true;

    async function connect() {
      publishBackendStatus(false);

      for (let attempt = 0; attempt < 3; attempt += 1) {
        const connected = await warmBackend();
        if (!active) return;

        if (connected) {
          publishBackendStatus(true);
          return;
        }
      }

      publishBackendStatus(false);
    }

    void connect();

    return () => {
      active = false;
    };
  }, []);

  return null;
}
