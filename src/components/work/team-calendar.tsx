"use client";

import { useMemo, useState, type ReactNode } from "react";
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

export function TeamCalendar({
  items,
  title = "Calendario de tareas",
  description = "Consulta vencimientos, actividades y eventos de toda la organización.",
  sidebarContent,
}: {
  items: TeamCalendarItem[];
  title?: string;
  description?: string;
  sidebarContent?: ReactNode;
}) {
  const today = keyFromDate(new Date());
  const [cursor, setCursor] = useState(() => cursorFor(new Date()));
  const [selectedDay, setSelectedDay] = useState(today);
  const [view, setView] = useState<"month" | "week" | "day">("month");
  const days = useMemo(() => gridDays(cursor), [cursor]);
  const selectedItems = useMemo(
    () =>
      items
        .filter((item) => occursOn(item, selectedDay))
        .sort((a, b) => a.startsAt.localeCompare(b.startsAt) || a.title.localeCompare(b.title)),
    [items, selectedDay],
  );
  const weekDays = useMemo(() => {
    const selected = dateFromKey(selectedDay);
    const weekday = (selected.getUTCDay() + 6) % 7;
    const start = new Date(selected);
    start.setUTCDate(start.getUTCDate() - weekday);
    return Array.from({ length: 7 }, (_, index) => {
      const date = new Date(start);
      date.setUTCDate(start.getUTCDate() + index);
      return {
        key: keyFromDate(date),
        day: date.getUTCDate(),
      };
    });
  }, [selectedDay]);
  const taskItems = items.filter((item) => item.kind === "task");
  const pendingCount = taskItems.filter((item) =>
    ["pending", "in_progress", "blocked"].includes(item.status),
  ).length;
  const weekLimit = new Date(`${today}T23:59:59-05:00`);
  weekLimit.setUTCDate(weekLimit.getUTCDate() + 7);
  const dueThisWeek = taskItems.filter((item) => {
    const due = new Date(item.startsAt);
    return due >= new Date(`${today}T00:00:00-05:00`) && due <= weekLimit;
  }).length;
  const overdueCount = taskItems.filter(
    (item) =>
      item.status !== "completed" &&
      item.status !== "cancelled" &&
      keyFromDate(new Date(item.startsAt)) < today,
  ).length;
  const completedThisMonth = taskItems.filter((item) => {
    if (item.status !== "completed") return false;
    const itemCursor = cursorFor(new Date(item.startsAt));
    return itemCursor.year === cursor.year && itemCursor.month === cursor.month;
  }).length;
  const upcoming = taskItems
    .filter((item) => item.status !== "completed" && new Date(item.startsAt) >= new Date())
    .sort((a, b) => a.startsAt.localeCompare(b.startsAt))
    .slice(0, 3);
  const moveMonth = (offset: number) => {
    setCursor((current) => {
      const next = new Date(Date.UTC(current.year, current.month + offset, 1));
      return { year: next.getUTCFullYear(), month: next.getUTCMonth() };
    });
  };
  const selectDay = (day: string) => {
    setSelectedDay(day);
    if (view === "day") setView("day");
  };
  const goToday = () => {
    setSelectedDay(today);
    setCursor(cursorFor(new Date()));
  };
  const renderDay = (day: { key: string; day: number; currentMonth?: boolean }) => {
    const entries = items.filter((item) => occursOn(item, day.key));
    return (
      <button
        className={`work-calendar-day ${day.currentMonth === false ? "outside" : ""} ${
          day.key === selectedDay ? "selected" : ""
        } ${day.key === today ? "today" : ""} ${
          [0, 6].includes(dateFromKey(day.key).getUTCDay()) ? "weekend" : ""
        }`}
        type="button"
        role="gridcell"
        key={day.key}
        onClick={() => selectDay(day.key)}
        aria-label={`${dayName(day.key)}. ${entries.length} actividades.`}
      >
        <span className="work-calendar-date">{day.day}</span>
        <span className="work-calendar-entries">
          {entries.slice(0, 3).map((entry) => (
            <span
              className={`work-calendar-entry ${entry.kind} ${
                entry.kind === "task"
                  ? keyFromDate(new Date(entry.startsAt)) < today
                    ? "overdue"
                    : "due"
                  : "event"
              }`}
              key={`${entry.id}:${day.key}`}
            >
              {entry.kind === "task"
                ? keyFromDate(new Date(entry.startsAt)) < today
                  ? "Tarea vencida"
                  : "Vencimiento"
                : "Evento"}
              : {entry.title}
            </span>
          ))}
          {entries.length > 3 ? (
            <span className="work-calendar-more">+{entries.length - 3} más</span>
          ) : null}
        </span>
      </button>
    );
  };
  return (
    <section className="work-calendar" aria-labelledby="team-calendar-title">
      <header className="work-calendar-header">
        <div>
          <p className="eyebrow">PLANIFICACIÓN DEL EQUIPO</p>
          <h2 id="team-calendar-title">{title}</h2>
          <p>{description}</p>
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
            <button type="button" className="work-calendar-today" onClick={goToday}>
              Hoy
            </button>
          </div>
          <div className="work-calendar-view" aria-label="Cambiar vista">
            {(["month", "week", "day"] as const).map((option) => (
              <button
                type="button"
                key={option}
                aria-pressed={view === option}
                onClick={() => setView(option)}
              >
                {option === "month" ? "Mes" : option === "week" ? "Semana" : "Día"}
              </button>
            ))}
          </div>
        </div>
      </header>
      <div className="work-calendar-metrics" aria-label="Resumen del calendario">
        <div>
          <span>Pendientes</span>
          <strong>{pendingCount}</strong>
        </div>
        <div>
          <span>Vence esta semana</span>
          <strong>{dueThisWeek}</strong>
        </div>
        <div className={overdueCount ? "is-danger" : ""}>
          <span>Vencidas</span>
          <strong>{overdueCount}</strong>
        </div>
        <div>
          <span>Completadas este mes</span>
          <strong>{completedThisMonth}</strong>
        </div>
      </div>
      <div className="work-calendar-body">
        <div className="work-calendar-main">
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
              {days.map((day) => renderDay(day))}
            </div>
          ) : view === "week" ? (
            <div
              className="work-calendar-week"
              role="grid"
              aria-label={`Semana de ${dayName(selectedDay)}`}
            >
              {weekDays.map((day) => (
                <div className="work-calendar-week-column" key={day.key}>
                  <button
                    type="button"
                    className={`work-calendar-week-heading ${day.key === today ? "today" : ""}`}
                    onClick={() => {
                      setSelectedDay(day.key);
                      setView("day");
                    }}
                  >
                    <span>{weekdays[weekDays.indexOf(day)]}</span>
                    <strong>{day.day}</strong>
                  </button>
                  {items
                    .filter((item) => occursOn(item, day.key))
                    .map((item) => (
                      <button
                        type="button"
                        className={`work-calendar-week-entry ${item.kind}`}
                        key={item.id}
                        onClick={() => {
                          setSelectedDay(day.key);
                          setView("day");
                        }}
                      >
                        <small>{time(item.startsAt)}</small>
                        <span>{item.title}</span>
                      </button>
                    ))}
                </div>
              ))}
            </div>
          ) : (
            <div className="work-calendar-day-view">
              <div className="work-calendar-day-heading">
                <div>
                  <h3>{dayName(selectedDay)}</h3>
                  <p>{selectedItems.length} actividades programadas</p>
                </div>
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
        </div>
        <aside className="work-calendar-aside" aria-label="Resumen del día">
          <section className="work-calendar-side-card">
            <p className="eyebrow">DÍA SELECCIONADO</p>
            <h3>{dayName(selectedDay)}</h3>
            <p>{selectedItems.length} elementos programados</p>
            {selectedItems.length ? (
              <ol className="work-calendar-side-list">
                {selectedItems.slice(0, 4).map((item) => (
                  <li key={item.id}>
                    <time>{item.kind === "task" ? "Todo el día" : time(item.startsAt)}</time>
                    <div>
                      <strong>{item.title}</strong>
                      <small>{item.kind === "task" ? item.status : "Evento"}</small>
                    </div>
                    <span className={`work-calendar-status ${item.status}`}>
                      {item.kind === "task" && item.status === "in_progress"
                        ? "En curso"
                        : item.kind === "task"
                          ? "Pendiente"
                          : "Programado"}
                    </span>
                  </li>
                ))}
              </ol>
            ) : (
              <p className="work-calendar-empty">No hay actividades para este día.</p>
            )}
          </section>
          {sidebarContent ?? (
            <>
              <section className="work-calendar-side-card">
                <p className="eyebrow">PRÓXIMOS VENCIMIENTOS</p>
                {upcoming.length ? (
                  <ol className="work-calendar-side-list compact">
                    {upcoming.map((item) => (
                      <li key={item.id}>
                        <time>{time(item.startsAt)}</time>
                        <div>
                          <strong>{item.title}</strong>
                          <small>{dayName(keyFromDate(new Date(item.startsAt)))}</small>
                        </div>
                      </li>
                    ))}
                  </ol>
                ) : (
                  <p className="work-calendar-empty">No tienes vencimientos próximos.</p>
                )}
              </section>
              <section className="work-calendar-side-card work-calendar-legend">
                <p className="eyebrow">LEYENDA</p>
                <span className="work-calendar-legend-task">Tarea</span>
                <span className="work-calendar-legend-due">Vencimiento</span>
                <span className="work-calendar-legend-event">Evento</span>
                <span className="work-calendar-legend-overdue">Vencida</span>
              </section>
            </>
          )}
        </aside>
      </div>
    </section>
  );
}
