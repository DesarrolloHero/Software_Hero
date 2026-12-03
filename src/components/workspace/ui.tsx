"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { labels } from "@/lib/workspace/model";

const paths: Record<string, string> = {
  home: "m3 10 9-7 9 7v10H3Z M9 20v-7h6v7",
  grid: "M3 3h7v7H3z M14 3h7v7h-7z M3 14h7v7H3z M14 14h7v7h-7z",
  flag: "M5 21V3h13l-3 4 3 4H5",
  inbox: "M3 4h18v16H3z M3 13h5l2 3h4l2-3h5",
  check: "m5 12 4 4L19 6",
  bell: "M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9 M10 21h4",
  box: "m3 7 9-4 9 4v10l-9 4-9-4Z M3 7l9 5 9-5 M12 12v9",
  database: "M3 5c0-4 18-4 18 0s-18 4-18 0v14c0 4 18 4 18 0V5 M3 12c0 4 18 4 18 0",
  shield: "m12 2 9 4v6c0 5-9 10-9 10S3 17 3 12V6Z m-4 10 3 3 5-6",
  layers: "m2 7 10-5 10 5-10 5Z M2 12l10 5 10-5 M2 17l10 5 10-5",
  users:
    "M16 21v-3a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v3 M9 3a4 4 0 1 0 0 8 4 4 0 0 0 0-8 M17 4a4 4 0 0 1 0 8 M22 21v-3a4 4 0 0 0-3-4",
  building: "M4 21V3h12v18 M16 9h4v12 M8 7h4 M8 11h4 M8 15h4 M9 21v-3h2v3",
  calendar: "M4 5h16v16H4z M8 2v6 M16 2v6 M4 11h16 M8 15h2 M14 15h2",
  clock: "M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18 M12 7v5l3 2",
  message: "M4 5h16v12H8l-4 4Z",
  link: "m10 13 4-4 M8 16l-1 1a4 4 0 0 1-6-6l5-5a4 4 0 0 1 6 0 M16 8l1-1a4 4 0 0 1 6 6l-5 5a4 4 0 0 1-6 0",
  history: "M3 11a9 9 0 1 1 2 7 M3 3v8h8 M12 7v5l3 2",
  receipt: "M4 3h16v18l-4-2-4 2-4-2-4 2Z M8 8h8 M8 12h8 M8 16h4",
  book: "M12 5C8 2 4 3 2 4v16c4-2 7-1 10 1 3-2 6-3 10-1V4c-2-1-6-2-10 1Z M12 5v16",
  settings:
    "M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8 M4.9 4.9l1.4 1.4 M17.7 17.7l1.4 1.4 M4 12H2 M22 12h-2 M4.9 19.1l1.4-1.4 M17.7 6.3l1.4-1.4 M12 4V2 M12 22v-2",
  search: "M10 3a7 7 0 1 0 0 14 7 7 0 0 0 0-14 M15 15l6 6",
  plus: "M12 5v14 M5 12h14",
  arrow: "M4 12h16 m-6-6 6 6-6 6",
  close: "m6 6 12 12 M18 6 6 18",
  menu: "M3 6h18 M3 12h18 M3 18h18",
  logout: "M9 3H3v18h6 M9 12h12 m-5-5 5 5-5 5",
  download: "M12 3v12 m-5-5 5 5 5-5 M4 16v5h16v-5",
  file: "M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z M14 2v6h6 M8 13h8 M8 17h8",
  briefcase: "M3 7h18v14H3z M8 7V4h8v3 M3 12h18 M10 12v2h4v-2",
  filter: "M4 5h16 M7 12h10 M10 19h4 M6 5l5 7v7h2v-7l5-7",
  chart: "M4 19V9h4v10 M10 19V5h4v14 M16 19v-7h4v7",
  coins:
    "M12 8c4 0 7-1 7-3s-3-3-7-3-7 1-7 3 3 3 7 3Z M5 5v5c0 2 3 3 7 3s7-1 7-3V5 M5 10v5c0 2 3 3 7 3 2 0 4-.4 5.3-1.1 M5 15v4c0 2 3 3 7 3 1.3 0 2.5-.1 3.5-.4",
  trend: "m3 17 6-6 4 4 8-9 M15 6h6v6",
  percent:
    "M19 5 5 19 M7 7h.01 M17 17h.01 M9 7a2 2 0 1 1-4 0 2 2 0 0 1 4 0 M19 17a2 2 0 1 1-4 0 2 2 0 0 1 4 0",
  truck:
    "M3 6h12v12H3z M15 10h4l3 3v5h-7z M7 21a2 2 0 1 0 0-4 2 2 0 0 0 0 4 M18 21a2 2 0 1 0 0-4 2 2 0 0 0 0 4",
  cloud: "M7 18a4.5 4.5 0 1 1 .9-8.9A5.5 5.5 0 0 1 18.7 11 3.5 3.5 0 1 1 18 18Z",
};
export function Icon({ name, size = 20 }: { name: string; size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d={paths[name] ?? paths.box} />
    </svg>
  );
}
export function Badge({ value }: { value: string }) {
  return <span className={`status-badge status-${value}`}>{labels[value] ?? value}</span>;
}
export function EmptyState({
  title,
  children,
  action,
}: {
  title: string;
  children: ReactNode;
  action?: ReactNode;
}) {
  return (
    <div className="empty-state">
      <span className="empty-icon">
        <Icon name="inbox" size={28} />
      </span>
      <h3>{title}</h3>
      <p>{children}</p>
      {action}
    </div>
  );
}
export function Dialog({
  title,
  children,
  close,
}: {
  title: string;
  children: ReactNode;
  close: () => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const dialog = ref.current;
    dialog?.showModal();
    return () => {
      dialog?.close();
    };
  }, []);
  return (
    <dialog
      ref={ref}
      className="workspace-dialog"
      aria-labelledby="dialog-title"
      onCancel={close}
      onClick={(event) => {
        if (event.target === event.currentTarget) close();
      }}
    >
      <div className="dialog-content">
        <header className="dialog-header">
          <h2 id="dialog-title">{title}</h2>
          <button className="icon-button" aria-label="Cerrar ventana" onClick={close}>
            <Icon name="close" />
          </button>
        </header>
        {children}
      </div>
    </dialog>
  );
}
export function date(value: string | null) {
  if (!value || Number.isNaN(Date.parse(value))) return "Sin información";
  return new Intl.DateTimeFormat("es-CO", {
    dateStyle: "medium",
    timeZone: "America/Bogota",
  }).format(new Date(value));
}
export function Field({
  label,
  children,
  hint,
}: {
  label: string;
  children: ReactNode;
  hint?: string;
}) {
  return (
    <label className="field">
      <span>{label}</span>
      {children}
      {hint ? <small>{hint}</small> : null}
    </label>
  );
}
