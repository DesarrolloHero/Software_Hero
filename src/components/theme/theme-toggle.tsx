"use client";

import { useEffect, useState } from "react";

export type Theme = "system" | "light" | "dark";
export const storageKey = "hero-control-theme";

export function applyTheme(theme: Theme) {
  if (theme === "system") document.documentElement.removeAttribute("data-theme");
  else document.documentElement.dataset.theme = theme;
}

export function readTheme(): Theme {
  if (typeof window === "undefined") return "system";
  try {
    const saved = window.localStorage.getItem(storageKey);
    return saved === "light" || saved === "dark" ? saved : "system";
  } catch {
    return "system";
  }
}

export function ThemeToggle() {
  // Keep the first server and client render identical. The saved preference is
  // loaded immediately after hydration, while the layout script handles the
  // initial CSS theme before the page is painted.
  const [theme, setTheme] = useState<Theme>("system");
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    const frame = window.requestAnimationFrame(() => {
      const savedTheme = readTheme();
      setTheme(savedTheme);
      applyTheme(savedTheme);
      setHydrated(true);
    });
    return () => window.cancelAnimationFrame(frame);
  }, []);

  useEffect(() => {
    if (hydrated) applyTheme(theme);
  }, [hydrated, theme]);

  useEffect(() => {
    if (theme !== "system") return;
    const media = window.matchMedia("(prefers-color-scheme: dark)");
    const update = () => applyTheme("system");
    media.addEventListener("change", update);
    return () => media.removeEventListener("change", update);
  }, [theme]);

  function cycleTheme() {
    const next: Theme = theme === "system" ? "light" : theme === "light" ? "dark" : "system";
    setTheme(next);
    try {
      window.localStorage.setItem(storageKey, next);
    } catch {
      // Keep the selected appearance active for this page if storage is unavailable.
    }
    applyTheme(next);
  }

  const label = theme === "system" ? "automático" : theme === "light" ? "claro" : "oscuro";
  return (
    <button
      className="theme-toggle icon-button"
      type="button"
      onClick={cycleTheme}
      suppressHydrationWarning
      aria-label={`Tema ${label}. Cambiar tema`}
      title={`Tema ${label}. Cambiar tema`}
    >
      <span aria-hidden="true">{theme === "dark" ? "☾" : theme === "light" ? "☀" : "◐"}</span>
    </button>
  );
}
