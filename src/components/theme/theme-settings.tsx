"use client";

import { useEffect, useState } from "react";
import { applyTheme, readTheme, storageKey, type Theme } from "./theme-toggle";

const options: Array<{ value: Theme; title: string; description: string; icon: string }> = [
  {
    value: "system",
    title: "Automático",
    description: "Usar la configuración de tu ordenador",
    icon: "◐",
  },
  {
    value: "light",
    title: "Modo claro",
    description: "Una interfaz luminosa y abierta",
    icon: "☀",
  },
  {
    value: "dark",
    title: "Modo oscuro",
    description: "Reduce el brillo y cuida tus ojos",
    icon: "☾",
  },
];

export function ThemeSettings() {
  const [theme, setTheme] = useState<Theme>(readTheme);

  useEffect(() => applyTheme(theme), [theme]);

  function selectTheme(next: Theme) {
    setTheme(next);
    try {
      window.localStorage.setItem(storageKey, next);
    } catch {
      // La preferencia seguirá activa durante esta sesión.
    }
    applyTheme(next);
  }

  return (
    <fieldset className="theme-settings" aria-describedby="theme-settings-description">
      <legend>Preferencia de apariencia</legend>
      <p id="theme-settings-description" className="theme-settings-description">
        Elige cómo quieres ver Hero Control. Automático respeta el modo claro u oscuro de tu
        dispositivo.
      </p>
      <div className="theme-options">
        {options.map((option) => (
          <label
            className={`theme-option ${theme === option.value ? "is-selected" : ""}`}
            key={option.value}
          >
            <input
              type="radio"
              name="theme"
              value={option.value}
              checked={theme === option.value}
              onChange={() => selectTheme(option.value)}
            />
            <span className="theme-option-icon" aria-hidden="true">
              {option.icon}
            </span>
            <span>
              <strong>{option.title}</strong>
              <small>{option.description}</small>
            </span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}
