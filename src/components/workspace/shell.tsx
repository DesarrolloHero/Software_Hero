"use client";

import Link from "next/link";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import type { Permission } from "@/contracts/identity";
import { logout } from "@/app/actions/auth";
import { canView, href, navigationModuleKeys, modules, type Module } from "@/lib/workspace/model";
import { Icon } from "./ui";
import { ThemeToggle } from "@/components/theme/theme-toggle";

const NAV_GROUPS = [
  { label: "MI TRABAJO", icon: "home" },
  { label: "OPERACIÓN", icon: "grid" },
  { label: "INFRAESTRUCTURA", icon: "database" },
  { label: "ADMINISTRACIÓN", icon: "users" },
  { label: "AYUDA", icon: "book" },
] as const;
const groupsStorageKey = "hero-control-sidebar-groups";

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
  const [mobileMenu, setMobileMenu] = useState(false);
  const isCollapsed = compactSidebar;
  const [isSidebarPeeked, setIsSidebarPeeked] = useState(false);
  const [profileDropdownOpen, setProfileDropdownOpen] = useState(false);
  const [collapsedGroups, setCollapsedGroups] = useState<Record<string, boolean>>({});
  const [compactGroupOpen, setCompactGroupOpen] = useState<string | null>(null);
  const [compactMenuPosition, setCompactMenuPosition] = useState({ top: 12, left: 96 });
  const [searchTerm, setSearchTerm] = useState("");
  const [searchOpen, setSearchOpen] = useState(false);
  const sidebarRef = useRef<HTMLElement>(null);
  const profileDropdownRef = useRef<HTMLDivElement>(null);
  const searchRef = useRef<HTMLDivElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);
  const compactGroupButtonRefs = useRef<Record<string, HTMLButtonElement | null>>({});
  const compactMenuRef = useRef<HTMLDivElement>(null);
  const isCompact = isCollapsed && !isSidebarPeeked && !mobileMenu;

  useEffect(() => {
    const frame = window.requestAnimationFrame(() => {
      try {
        const savedGroups = window.localStorage.getItem(groupsStorageKey);
        if (!savedGroups) return;
        const parsed: unknown = JSON.parse(savedGroups);
        if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) return;
        const validGroups = Object.fromEntries(
          Object.entries(parsed).filter(
            ([group, value]) =>
              NAV_GROUPS.some(({ label }) => label === group) && typeof value === "boolean",
          ),
        );
        setCollapsedGroups(validGroups);
      } catch {
        // Fall back to the default navigation state when storage is unavailable or invalid.
      }
    });
    return () => window.cancelAnimationFrame(frame);
  }, []);

  useEffect(() => {
    if (!compactGroupOpen) return;
    const updatePosition = () => {
      const anchor = compactGroupButtonRefs.current[compactGroupOpen];
      const menu = compactMenuRef.current;
      if (!anchor || !menu) return;
      const rect = anchor.getBoundingClientRect();
      const menuRect = menu.getBoundingClientRect();
      setCompactMenuPosition({
        top: Math.max(12, Math.min(rect.top, window.innerHeight - menuRect.height - 12)),
        left: Math.max(12, Math.min(rect.right + 8, window.innerWidth - menuRect.width - 12)),
      });
    };
    updatePosition();
    window.addEventListener("resize", updatePosition);
    window.addEventListener("scroll", updatePosition, true);
    const onPointerDown = (event: PointerEvent) => {
      const target = event.target;
      if (!(target instanceof Node)) return;
      if (compactMenuRef.current?.contains(target)) return;
      if (compactGroupButtonRefs.current[compactGroupOpen]?.contains(target)) return;
      setCompactGroupOpen(null);
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setCompactGroupOpen(null);
        compactGroupButtonRefs.current[compactGroupOpen]?.focus();
      }
    };
    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      window.removeEventListener("resize", updatePosition);
      window.removeEventListener("scroll", updatePosition, true);
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [compactGroupOpen]);

  // Close profile dropdown on click outside
  useEffect(() => {
    if (!profileDropdownOpen) return;
    const handleClickOutside = (event: MouseEvent) => {
      if (
        profileDropdownRef.current &&
        !profileDropdownRef.current.contains(event.target as Node)
      ) {
        setProfileDropdownOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [profileDropdownOpen]);

  useEffect(() => {
    if (!searchOpen) return;
    const handleClickOutside = (event: PointerEvent) => {
      if (searchRef.current && !searchRef.current.contains(event.target as Node)) {
        setSearchOpen(false);
      }
    };
    document.addEventListener("pointerdown", handleClickOutside);
    return () => document.removeEventListener("pointerdown", handleClickOutside);
  }, [searchOpen]);

  useEffect(() => {
    const onShortcut = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        searchInputRef.current?.focus();
      }
    };
    document.addEventListener("keydown", onShortcut);
    return () => document.removeEventListener("keydown", onShortcut);
  }, []);

  // Keyboard navigation & trap for mobile drawer
  useEffect(() => {
    if (!mobileMenu) return;
    const previousFocus = document.activeElement as HTMLElement | null;
    const sidebar = sidebarRef.current;
    const focusable = () =>
      Array.from(sidebar?.querySelectorAll<HTMLElement>("a, button") ?? []).filter(
        (element) => element.offsetParent !== null,
      );
    focusable()[0]?.focus();
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setMobileMenu(false);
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
      if (window.innerWidth > 760) setMobileMenu(false);
    };
    document.addEventListener("keydown", onKey);
    window.addEventListener("resize", onResize);
    return () => {
      document.removeEventListener("keydown", onKey);
      window.removeEventListener("resize", onResize);
      previousFocus?.focus();
    };
  }, [mobileMenu]);

  const toggleGroup = (group: string) => {
    setCollapsedGroups((prev) => ({
      ...prev,
      [group]: !prev[group],
    }));
    try {
      const next = { ...collapsedGroups, [group]: !collapsedGroups[group] };
      window.localStorage.setItem(groupsStorageKey, JSON.stringify(next));
    } catch {
      // The preference remains active for the current session.
    }
  };

  const toggleNavigationGroup = (group: string) => {
    if (isCompact) {
      setCompactGroupOpen((current) => (current === group ? null : group));
      return;
    }
    toggleGroup(group);
  };

  const visibleModules = navigationModuleKeys.filter((m) => canView(m, permissions));
  const config = modules[module] ?? {
    title: "Espacio de trabajo",
    group: "MI TRABAJO",
    description: "",
  };

  const canAccessAdmin = permissions.includes("manage_users");
  const searchEntries = [
    ...visibleModules.map((key) => ({
      label: modules[key].title,
      group: modules[key].group,
      description: modules[key].description,
      href: href(key),
    })),
    ...(canAccessAdmin
      ? [
          {
            label: "Panel de administración",
            group: "GESTIÓN INTERNA",
            description: "Configuración y administración interna.",
            href: "/admin",
          },
        ]
      : []),
  ];
  const normalizedSearch = searchTerm.trim().toLocaleLowerCase("es");
  const searchResults = normalizedSearch
    ? searchEntries
        .filter((entry) =>
          `${entry.label} ${entry.group} ${entry.description}`
            .toLocaleLowerCase("es")
            .includes(normalizedSearch),
        )
        .slice(0, 7)
    : [];

  return (
    <div
      className={`workspace-shell ${isCollapsed ? "workspace-shell-compact" : "workspace-shell-expanded"} ${isSidebarPeeked ? "workspace-shell-peek" : ""}`}
    >
      <a className="skip-link" href="#main-content">
        Saltar al contenido
      </a>

      {/* Primary Sidebar */}
      <aside
        ref={sidebarRef}
        className={`sidebar ${mobileMenu ? "is-open" : ""}`}
        aria-label="Barra lateral"
        onMouseEnter={() => {
          if (window.matchMedia("(min-width: 901px)").matches) setIsSidebarPeeked(true);
        }}
        onMouseLeave={() => {
          setIsSidebarPeeked(sidebarRef.current?.contains(document.activeElement) ?? false);
        }}
        onFocusCapture={() => {
          if (window.matchMedia("(min-width: 901px)").matches) setIsSidebarPeeked(true);
        }}
        onBlurCapture={(event) => {
          if (!event.currentTarget.contains(event.relatedTarget as Node | null)) {
            setIsSidebarPeeked(
              window.matchMedia("(min-width: 901px)").matches &&
                (sidebarRef.current?.matches(":hover") ?? false),
            );
          }
        }}
      >
        {/* Brand Logo */}
        <div className="sidebar-brand-wrapper">
          <Link href="/dashboard" className="brand" onClick={() => setMobileMenu(false)}>
            <span className="brand-symbol">
              H<span>·</span>
            </span>
            <span className="brand-text">
              AGENCIA HERO<span className="brand-subtitle">STUDIO</span>
            </span>
          </Link>
        </div>

        {/* Organization Badge */}
        <div
          className="organization"
          aria-label={`Espacio de trabajo: ${organizationName}`}
          title={isCompact ? organizationName : undefined}
        >
          <span className="organization-avatar">{organizationName.slice(0, 2).toUpperCase()}</span>
          <div className="organization-info">
            <strong>{organizationName}</strong>
            <small>Espacio de trabajo</small>
          </div>
          <button
            className="mobile-only icon-button"
            onClick={() => setMobileMenu(false)}
            aria-label="Cerrar menú"
            type="button"
          >
            <Icon name="close" />
          </button>
        </div>

        {/* Navigation Categories */}
        <nav aria-label="Navegación principal">
          {NAV_GROUPS.map(({ label: group, icon }) => {
            const entries = visibleModules.filter((m) => modules[m].group === group);
            if (!entries.length) return null;
            const isGroupCollapsed =
              Boolean(collapsedGroups[group]) && modules[module]?.group !== group;
            const groupId = `nav-group-${group.toLowerCase().replaceAll(" ", "-")}`;

            return (
              <div className={`nav-group ${isGroupCollapsed ? "is-collapsed" : ""}`} key={group}>
                <button
                  type="button"
                  className="nav-group-header"
                  ref={(node) => {
                    compactGroupButtonRefs.current[group] = node;
                  }}
                  onClick={() => toggleNavigationGroup(group)}
                  aria-label={group}
                  aria-expanded={isCompact ? compactGroupOpen === group : !isGroupCollapsed}
                  aria-controls={
                    isCompact
                      ? compactGroupOpen === group
                        ? `compact-popover-${groupId}`
                        : undefined
                      : groupId
                  }
                  data-active={modules[module]?.group === group || undefined}
                  title={isCompact ? group : undefined}
                >
                  <span className="nav-group-title">
                    <Icon name={icon} size={14} />
                    <span>{group}</span>
                  </span>
                  <span className="nav-group-chevron" aria-hidden="true">
                    ▾
                  </span>
                </button>

                {!isCompact ? (
                  <div
                    className="nav-group-items"
                    id={groupId}
                    data-open={!isGroupCollapsed}
                    aria-hidden={isGroupCollapsed}
                    inert={isGroupCollapsed}
                  >
                    <div>
                      {entries.map((m) => {
                        const isActive = m === module;
                        const mod = modules[m];

                        return (
                          <Link
                            href={href(m)}
                            key={m}
                            className={`nav-link ${isActive ? "active" : ""}`}
                            aria-current={isActive ? "page" : undefined}
                            aria-label={isCompact ? mod.title : undefined}
                            onClick={() => setMobileMenu(false)}
                            title={isCompact ? mod.title : undefined}
                          >
                            <Icon name={mod.icon} size={18} />
                            <span className="nav-link-label">{mod.title}</span>
                            {m === "requests" && pendingRequestCount > 0 ? (
                              <span className="nav-count">{pendingRequestCount}</span>
                            ) : null}
                            {m === "notifications" &&
                            unreadCount !== undefined &&
                            unreadCount > 0 ? (
                              <span className="nav-count nav-count-pulse">{unreadCount}</span>
                            ) : null}
                          </Link>
                        );
                      })}
                    </div>
                  </div>
                ) : null}
              </div>
            );
          })}

          {/* Admin link if permitted */}
          {canAccessAdmin && (
            <div className="nav-group nav-group-admin">
              <p className="nav-group-label">GESTIÓN INTERNA</p>
              <Link
                href="/admin"
                className="nav-link nav-link-admin"
                aria-label={isCompact ? "Panel de administración" : undefined}
                onClick={() => setMobileMenu(false)}
                title={isCompact ? "Panel administrativo" : undefined}
              >
                <Icon name="shield" size={18} />
                <span className="nav-link-label">Panel de administración</span>
              </Link>
            </div>
          )}
        </nav>

        {typeof document !== "undefined" && isCompact && compactGroupOpen
          ? (() => {
              const entries = visibleModules.filter(
                (key) => modules[key].group === compactGroupOpen,
              );
              const id = `compact-popover-nav-group-${compactGroupOpen.toLowerCase().replaceAll(" ", "-")}`;
              return createPortal(
                <div
                  ref={compactMenuRef}
                  className="sidebar-compact-popover"
                  id={id}
                  style={{ top: compactMenuPosition.top, left: compactMenuPosition.left }}
                  aria-label={compactGroupOpen}
                  role="group"
                >
                  <h2>{compactGroupOpen}</h2>
                  <div>
                    {entries.map((key) => {
                      const item = modules[key];
                      const active = key === module;
                      return (
                        <Link
                          href={href(key)}
                          key={key}
                          className={`nav-link ${active ? "active" : ""}`}
                          aria-current={active ? "page" : undefined}
                          onClick={() => {
                            setCompactGroupOpen(null);
                            setMobileMenu(false);
                          }}
                        >
                          <Icon name={item.icon} size={18} />
                          <span className="nav-link-label">{item.title}</span>
                          {key === "requests" && pendingRequestCount > 0 ? (
                            <span className="nav-count">{pendingRequestCount}</span>
                          ) : null}
                          {key === "notifications" &&
                          unreadCount !== undefined &&
                          unreadCount > 0 ? (
                            <span className="nav-count nav-count-pulse">{unreadCount}</span>
                          ) : null}
                        </Link>
                      );
                    })}
                  </div>
                </div>,
                document.body,
              );
            })()
          : null}

        {/* Sidebar Footer with Profile & Logout */}
        <div className="sidebar-footer">
          <span className="avatar">{name.charAt(0).toUpperCase()}</span>
          <div className="sidebar-footer-info">
            <strong>{name}</strong>
            <small>{roleLabel}</small>
          </div>
          <form action={logout}>
            <button
              className="icon-button logout-button"
              aria-label="Cerrar sesión"
              title="Cerrar sesión"
              type="submit"
            >
              <Icon name="logout" size={17} />
            </button>
          </form>
        </div>
      </aside>

      {/* Mobile Drawer Backdrop */}
      {mobileMenu ? (
        <button
          className="menu-scrim"
          aria-label="Cerrar navegación"
          type="button"
          onClick={() => setMobileMenu(false)}
        />
      ) : null}

      {/* Workspace Body */}
      <div className="workspace-body" inert={mobileMenu || undefined}>
        {/* Global Topbar Header */}
        <header className="workspace-topbar">
          <button
            className="icon-button mobile-only"
            aria-label="Abrir menú"
            aria-expanded={mobileMenu}
            type="button"
            onClick={() => setMobileMenu(true)}
          >
            <Icon name="menu" />
          </button>

          {/* Breadcrumbs */}
          <nav className="breadcrumb" aria-label="Ruta de navegación">
            <Link href="/dashboard" className="breadcrumb-root">
              Mi espacio
            </Link>
            <span className="breadcrumb-separator">/</span>
            <span className="breadcrumb-group">{config.group}</span>
            <span className="breadcrumb-separator">/</span>
            <strong className="breadcrumb-current">{config.title}</strong>
          </nav>

          <div className="global-nav-search" ref={searchRef} role="search">
            <label className="global-nav-search-field">
              <Icon name="search" size={17} />
              <span className="sr-only">Buscar secciones disponibles</span>
              <input
                ref={searchInputRef}
                type="search"
                value={searchTerm}
                placeholder="Buscar secciones..."
                aria-label="Buscar secciones disponibles"
                aria-controls="global-nav-search-results"
                aria-keyshortcuts="Control+K Meta+K"
                onFocus={() => setSearchOpen(true)}
                onChange={(event) => {
                  setSearchTerm(event.target.value);
                  setSearchOpen(true);
                }}
                onKeyDown={(event) => {
                  if (event.key === "Escape") setSearchOpen(false);
                  if (event.key === "ArrowDown") {
                    event.preventDefault();
                    searchRef.current
                      ?.querySelector<HTMLAnchorElement>(".global-nav-search-results a")
                      ?.focus();
                  }
                }}
                onBlur={(event) => {
                  const nextTarget = event.relatedTarget;
                  if (!(nextTarget instanceof Node) || !searchRef.current?.contains(nextTarget)) {
                    setSearchOpen(false);
                  }
                }}
              />
              <kbd aria-hidden="true">⌘ K</kbd>
            </label>
            <div
              className="global-nav-search-results"
              id="global-nav-search-results"
              aria-label="Resultados de búsqueda de secciones"
              hidden={!searchOpen || !normalizedSearch}
            >
              {normalizedSearch &&
                (searchResults.length ? (
                  <ul>
                    {searchResults.map((entry) => (
                      <li key={entry.href}>
                        <Link
                          href={entry.href}
                          onClick={() => {
                            setSearchTerm("");
                            setSearchOpen(false);
                          }}
                          onKeyDown={(event) => {
                            if (event.key === "ArrowUp") {
                              event.preventDefault();
                              searchInputRef.current?.focus();
                            }
                          }}
                        >
                          <span>{entry.label}</span>
                          <small>{entry.group}</small>
                        </Link>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p role="status">No hay secciones disponibles que coincidan.</p>
                ))}
            </div>
          </div>

          {/* Header Action Slot / Right Controls */}
          {headerActions ?? (
            <div className="topbar-actions">
              <ThemeToggle />

              {/* Notifications Link */}
              <Link
                className="notification-link"
                href={href("notifications")}
                aria-label={
                  unreadCount === undefined || unreadCount === 0
                    ? "Notificaciones"
                    : `Notificaciones, ${unreadCount} sin leer`
                }
                title="Notificaciones"
              >
                <Icon name="bell" size={19} />
                {unreadCount !== undefined && unreadCount > 0 ? (
                  <span className="notification-dot" />
                ) : null}
              </Link>

              {/* Profile Menu Dropdown */}
              <div ref={profileDropdownRef} className="topbar-profile-container">
                <button
                  type="button"
                  className="topbar-avatar-btn"
                  onClick={() => setProfileDropdownOpen(!profileDropdownOpen)}
                  aria-expanded={profileDropdownOpen}
                  aria-label="Menú de perfil"
                >
                  <span className="topbar-avatar">{name.charAt(0).toUpperCase()}</span>
                </button>

                {profileDropdownOpen && (
                  <div className="topbar-profile-dropdown" role="menu">
                    <div className="profile-dropdown-header">
                      <div className="profile-dropdown-avatar">{name.charAt(0).toUpperCase()}</div>
                      <div>
                        <strong>{name}</strong>
                        <small>{roleLabel}</small>
                      </div>
                    </div>
                    <div className="profile-dropdown-divider" />
                    <Link
                      href={href("settings")}
                      className="profile-dropdown-item"
                      role="menuitem"
                      onClick={() => setProfileDropdownOpen(false)}
                    >
                      <Icon name="settings" size={16} />
                      <span>Ajustes de cuenta</span>
                    </Link>
                    <Link
                      href={href("documents")}
                      className="profile-dropdown-item"
                      role="menuitem"
                      onClick={() => setProfileDropdownOpen(false)}
                    >
                      <Icon name="book" size={16} />
                      <span>Guías y ayuda</span>
                    </Link>
                    <div className="profile-dropdown-divider" />
                    <form action={logout}>
                      <button
                        type="submit"
                        className="profile-dropdown-item profile-dropdown-logout"
                        role="menuitem"
                      >
                        <Icon name="logout" size={16} />
                        <span>Cerrar sesión</span>
                      </button>
                    </form>
                  </div>
                )}
              </div>
            </div>
          )}
        </header>

        {/* Main Content Area */}
        <main id="main-content" className="workspace-main">
          {children}

          <footer className="workspace-footer">
            <span>
              HERO CONTROL <span>·</span> Agencia Hero Studio
            </span>
            <Link href={href("documents")}>¿Necesitas orientación?</Link>
          </footer>
        </main>
      </div>
    </div>
  );
}
