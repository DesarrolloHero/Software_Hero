"use client";
import Link from "next/link";
import { useEffect, useRef, useState, type ReactNode } from "react";
import type { Permission } from "@/contracts/identity";
import { logout } from "@/app/actions/auth";
import { canView, href, moduleKeys, modules, type Module } from "@/lib/workspace/model";
import { Icon } from "./ui";
import { ThemeToggle } from "@/components/theme/theme-toggle";
export function WorkspaceShell({
  module,
  name,
  roleLabel,
  permissions,
  organizationName,
  pendingRequestCount = 0,
  unreadCount,
  headerActions,
  compactSidebar = true,
  children,
}: {
  module: Module;
  name: string;
  roleLabel: string;
  permissions: Permission[];
  organizationName: string;
  pendingRequestCount?: number;
  unreadCount?: number;
  headerActions?: ReactNode;
  compactSidebar?: boolean;
  children: ReactNode;
}) {
  const [menu, setMenu] = useState(false);
  const sidebarRef = useRef<HTMLElement>(null);
  useEffect(() => {
    if (!menu) return;
    const previousFocus = document.activeElement as HTMLElement | null;
    const sidebar = sidebarRef.current;
    const focusable = () =>
      Array.from(sidebar?.querySelectorAll<HTMLElement>("a, button") ?? []).filter(
        (element) => element.offsetParent !== null,
      );
    focusable()[0]?.focus();
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setMenu(false);
      if (event.key !== "Tab") return;
      const elements = focusable();
      const first = elements[0];
      const last = elements.at(-1);
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last?.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first?.focus();
      }
    };
    const onResize = () => {
      if (window.innerWidth > 760) setMenu(false);
    };
    document.addEventListener("keydown", onKey);
    window.addEventListener("resize", onResize);
    return () => {
      document.removeEventListener("keydown", onKey);
      window.removeEventListener("resize", onResize);
      previousFocus?.focus();
    };
  }, [menu]);
  const visibleModules = moduleKeys.filter((m) => canView(m, permissions));
  const config = modules[module];
  return (
    <div className={`workspace-shell ${compactSidebar ? "workspace-shell-compact" : ""}`}>
      <a className="skip-link" href="#main-content">
        Saltar al contenido
      </a>
      <aside
        ref={sidebarRef}
        className={`sidebar ${menu ? "is-open" : ""}`}
        aria-label="Barra lateral"
      >
        <Link href="/dashboard" className="brand">
          <span className="brand-symbol">
            H<span>·</span>
          </span>
          <span>
            HERO<span className="brand-subtitle">CONTROL</span>
          </span>
        </Link>
        <div className="organization">
          <span className="organization-avatar">{organizationName.slice(0, 2).toUpperCase()}</span>
          <div>
            <strong>{organizationName}</strong>
            <small>Espacio de trabajo</small>
          </div>
          <button
            className="mobile-only icon-button"
            onClick={() => setMenu(false)}
            aria-label="Cerrar menú"
          >
            <Icon name="close" />
          </button>
        </div>
        <nav aria-label="Navegación principal">
          {["MI TRABAJO", "OPERACIÓN", "INFRAESTRUCTURA", "ADMINISTRACIÓN", "AYUDA"].map(
            (group) => {
              const entries = visibleModules.filter((m) => modules[m].group === group);
              return entries.length ? (
                <div className="nav-group" key={group}>
                  <p>{group}</p>
                  {entries.map((m) => (
                    <Link
                      href={href(m)}
                      key={m}
                      className={`nav-link ${m === module ? "active" : ""}`}
                      aria-current={m === module ? "page" : undefined}
                      onClick={() => setMenu(false)}
                    >
                      <Icon name={modules[m].icon} size={19} />
                      <span>{modules[m].title}</span>
                      {m === "requests" && pendingRequestCount ? (
                        <span className="nav-count">{pendingRequestCount}</span>
                      ) : null}
                    </Link>
                  ))}
                </div>
              ) : null;
            },
          )}
        </nav>
        <div className="sidebar-footer">
          <span className="avatar">{name.charAt(0).toUpperCase()}</span>
          <div>
            <strong>{name}</strong>
            <small>{roleLabel}</small>
          </div>
          <form action={logout}>
            <button
              className="icon-button"
              aria-label="Cerrar sesión"
              title="Cerrar sesión"
              type="submit"
            >
              <Icon name="logout" size={18} />
            </button>
          </form>
        </div>
      </aside>
      {menu ? (
        <button
          className="menu-scrim"
          aria-label="Cerrar navegación"
          onClick={() => setMenu(false)}
        />
      ) : null}
      <div className="workspace-body" inert={menu || undefined}>
        <header className="workspace-topbar">
          <button
            className="icon-button mobile-only"
            aria-label="Abrir menú"
            aria-expanded={menu}
            onClick={() => setMenu(true)}
          >
            <Icon name="menu" />
          </button>
          <span className="breadcrumb">
            Mi espacio <span>/</span> <strong>{config.title}</strong>
          </span>
          {headerActions ?? (
            <>
              <ThemeToggle />
              <Link
                className="notification-link"
                href={href("notifications")}
                aria-label={
                  unreadCount === undefined
                    ? "Notificaciones"
                    : `Notificaciones, ${unreadCount} sin leer`
                }
              >
                <Icon name="bell" />
                {unreadCount !== undefined && unreadCount > 0 ? (
                  <span className="notification-dot" />
                ) : null}
              </Link>
              <span className="topbar-avatar">{name.charAt(0).toUpperCase()}</span>
            </>
          )}
        </header>
        <main id="main-content" className="workspace-main">
          {children}
          <footer className="workspace-footer">
            <span>
              HERO CONTROL <span>·</span> Agencia Hero
            </span>
            <Link href={href("documents")}>¿Necesitas orientación?</Link>
          </footer>
        </main>
      </div>
    </div>
  );
}
