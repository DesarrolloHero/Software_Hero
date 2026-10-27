"use client";

import { useMemo, useState } from "react";
import { Icon } from "@/components/workspace/ui";

export type TeamCalendarItem = {
  id: string;
  kind: "task" | "event";
  title: string;
  startsAt: string;
  endsAt?: string | null;
  assignees: string[];
  status: string;
  priority?: "low" | "medium" | "high";
};

const zone = "America/Bogota";
const weekdays = ["Lun", "Mar", "Mié", "Jue", "Vie", "Sáb", "Dom"];

function parts(value: Date) {
  return Object.fromEntries(
    new Intl.DateTimeFormat("en-US", {
      timeZone: zone,
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    })
      .formatToParts(value)
      .filter((part) => part.type !== "literal")
      .map((part) => [part.type, part.value]),
  ) as Record<"year" | "month" | "day", string>;
}

function keyFromDate(value: Date) {
  const date = parts(value);
  return `${date.year}-${date.month}-${date.day}`;
}

function dateFromKey(key: string) {
  return new Date(`${key}T12:00:00-05:00`);
}

function cursorFor(value: Date) {
  const date = parts(value);
  return { year: Number(date.year), month: Number(date.month) - 1 };
}

function monthName(cursor: { year: number; month: number }) {
  return new Intl.DateTimeFormat("es-CO", {
    month: "long",
    year: "numeric",
    timeZone: zone,
  }).format(new Date(Date.UTC(cursor.year, cursor.month, 1, 12)));
}

function dayName(key: string) {
  return new Intl.DateTimeFormat("es-CO", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: zone,
  }).format(dateFromKey(key));
}

function time(value: string) {
  return new Intl.DateTimeFormat("es-CO", {
    hour: "numeric",
    minute: "2-digit",
    timeZone: zone,
  }).format(new Date(value));
}

function gridDays(cursor: { year: number; month: number }) {
  const first = new Date(Date.UTC(cursor.year, cursor.month, 1, 12));
  const firstWeekday = (first.getUTCDay() + 6) % 7;
  const start = new Date(first);
  start.setUTCDate(start.getUTCDate() - firstWeekday);
  return Array.from({ length: 42 }, (_, index) => {
    const value = new Date(start);
    value.setUTCDate(start.getUTCDate() + index);
    return {
      key: `${value.getUTCFullYear()}-${String(value.getUTCMonth() + 1).padStart(2, "0")}-${String(
        value.getUTCDate(),
      ).padStart(2, "0")}`,
      day: value.getUTCDate(),
      currentMonth: value.getUTCMonth() === cursor.month,
    };
  });
}

function occursOn(item: TeamCalendarItem, day: string) {
  const start = keyFromDate(new Date(item.startsAt));
  if (item.kind === "task") return start === day;
  const end = item.endsAt ? keyFromDate(new Date(item.endsAt)) : start;
  return day >= start && day <= end;
}

export function TeamCalendar({ items }: { items: TeamCalendarItem[] }) {
  const today = keyFromDate(new Date());
  const [cursor, setCursor] = useState(() => cursorFor(new Date()));
  const [selectedDay, setSelectedDay] = useState(today);
  const [view, setView] = useState<"month" | "day">("month");
  const days = useMemo(() => gridDays(cursor), [cursor]);
  const selectedItems = useMemo(
    () =>
      items
        .filter((item) => occursOn(item, selectedDay))
        .sort((a, b) => a.startsAt.localeCompare(b.startsAt) || a.title.localeCompare(b.title)),
    [items, selectedDay],
  );
  const moveMonth = (offset: number) => {
    setCursor((current) => {
      const next = new Date(Date.UTC(current.year, current.month + offset, 1));
      return { year: next.getUTCFullYear(), month: next.getUTCMonth() };
    });
  };
  const selectDay = (day: string) => {
    setSelectedDay(day);
    setView("day");
  };
  return (
    <section className="work-calendar" aria-labelledby="team-calendar-title">
      <header className="work-calendar-header">
        <div>
          <p className="eyebrow">PLANIFICACIÓN DEL EQUIPO</p>
          <h2 id="team-calendar-title">Calendario de tareas</h2>
          <p>Consulta vencimientos, actividades y eventos de toda la organización.</p>
        </div>
        <div className="work-calendar-controls">
          <div className="work-calendar-nav" aria-label="Cambiar mes">
            <button type="button" onClick={() => moveMonth(-1)} aria-label="Mes anterior">
              ‹
            </button>
            <strong>{monthName(cursor)}</strong>
            <button type="button" onClick={() => moveMonth(1)} aria-label="Mes siguiente">
              ›
            </button>
          </div>
          <div className="work-calendar-view" aria-label="Cambiar vista">
            <button type="button" aria-pressed={view === "month"} onClick={() => setView("month")}>
              Mes
            </button>
            <button type="button" aria-pressed={view === "day"} onClick={() => setView("day")}>
              Día
            </button>
          </div>
        </div>
      </header>
      {view === "month" ? (
        <div
          className="work-calendar-month"
          role="grid"
          aria-label={`Calendario de ${monthName(cursor)}`}
        >
          {weekdays.map((weekday) => (
            <div className="work-calendar-weekday" role="columnheader" key={weekday}>
              {weekday}
            </div>
          ))}
          {days.map((day) => {
            const entries = items.filter((item) => occursOn(item, day.key));
            return (
              <button
                className={`work-calendar-day ${day.currentMonth ? "" : "outside"} ${
                  day.key === selectedDay ? "selected" : ""
                } ${day.key === today ? "today" : ""}`}
                type="button"
                role="gridcell"
                key={day.key}
                onClick={() => selectDay(day.key)}
                aria-label={`${dayName(day.key)}. ${entries.length} actividades.`}
              >
                <span className="work-calendar-date">{day.day}</span>
                <span className="work-calendar-entries">
                  {entries.map((entry) => (
                    <span
                      className={`work-calendar-entry ${entry.kind}`}
                      key={`${entry.id}:${day.key}`}
                    >
                      {entry.kind === "task" ? "Tarea" : "Evento"}: {entry.title}
                    </span>
                  ))}
                </span>
              </button>
            );
          })}
        </div>
      ) : (
        <div className="work-calendar-day-view">
          <div className="work-calendar-day-heading">
            <div>
              <h3>{dayName(selectedDay)}</h3>
              <p>{selectedItems.length} actividades programadas</p>
            </div>
            <button type="button" onClick={() => setView("month")}>
              Volver al mes
            </button>
          </div>
          {selectedItems.length ? (
            <ol className="work-calendar-agenda">
              {selectedItems.map((item) => (
                <li key={item.id} className={item.kind}>
                  <Icon name={item.kind === "task" ? "check" : "calendar"} size={18} />
                  <div>
                    <strong>{item.title}</strong>
                    <p>
                      {item.kind === "task" ? "Vence" : "Inicia"} {time(item.startsAt)} ·{" "}
                      {item.assignees.join(", ") || "Sin responsable"}
                    </p>
                    <small>
                      {item.kind === "task"
                        ? `Estado: ${item.status} · Prioridad: ${item.priority === "high" ? "alta" : item.priority === "low" ? "baja" : "media"}`
                        : `Evento ${item.status}`}
                    </small>
                  </div>
                </li>
              ))}
            </ol>
          ) : (
            <p className="work-calendar-empty">No hay tareas ni eventos para este día.</p>
          )}
        </div>
      )}
    </section>
  );
}
