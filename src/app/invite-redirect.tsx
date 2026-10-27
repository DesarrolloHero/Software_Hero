"use client";

import { useEffect } from "react";

export function InviteRedirect() {
  useEffect(() => {
    const hash = window.location.hash;
    if (hash.includes("type=invite") || hash.includes("type=recovery")) {
      window.location.replace(`/accept-invite${hash}`);
    }
  }, []);

  return null;
}
