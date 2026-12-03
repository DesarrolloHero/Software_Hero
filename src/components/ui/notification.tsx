import Link from "next/link";
import type { ReactNode } from "react";
import { Icon } from "@/components/workspace/ui";

export interface NotificationItemProps {
  id: string;
  title: string;
  message?: string;
  createdAt: string;
  read?: boolean;
  type?: string;
  href?: string;
  actions?: ReactNode;
  onMarkAsRead?: (id: string) => void;
  className?: string;
}

export function NotificationItem({
  id,
  title,
  message,
  createdAt,
  read = false,
  type,
  href,
  actions,
  onMarkAsRead,
  className = "",
}: NotificationItemProps) {
  const content = (
    <div
      className={`hero-notification-card ${read ? "is-read" : "is-unread"} ${className}`}
      style={{
        display: "flex",
        alignItems: "flex-start",
        gap: "14px",
        padding: "16px 18px",
        background: read ? "var(--surface)" : "var(--surface-secondary)",
        border: "1px solid var(--border)",
        borderRadius: "var(--radius-lg)",
        position: "relative",
        transition: "all var(--transition-fast)",
      }}
    >
      <div
        style={{
          width: "36px",
          height: "36px",
          borderRadius: "var(--radius-md)",
          background: read ? "var(--surface-secondary)" : "var(--primary-subtle)",
          color: read ? "var(--text-secondary)" : "var(--primary)",
          display: "grid",
          placeItems: "center",
          flexShrink: 0,
        }}
      >
        <Icon name={type === "alert" || type === "security_alert" ? "flag" : "bell"} size={18} />
      </div>

      <div style={{ flex: 1, minWidth: 0, display: "flex", flexDirection: "column", gap: "4px" }}>
        <div
          style={{
            display: "flex",
            alignItems: "baseline",
            justifyContent: "space-between",
            gap: "8px",
          }}
        >
          <strong
            style={{
              fontSize: "0.95rem",
              fontWeight: 600,
              color: varColor(read ? "--text-secondary" : "--text-primary"),
            }}
          >
            {title}
          </strong>
          <span
            style={{ fontSize: "0.75rem", color: "var(--text-tertiary)", whiteSpace: "nowrap" }}
          >
            {createdAt}
          </span>
        </div>
        {message && (
          <p
            style={{
              margin: 0,
              fontSize: "0.85rem",
              color: "var(--text-secondary)",
              lineHeight: 1.4,
            }}
          >
            {message}
          </p>
        )}
      </div>

      {actions && (
        <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>{actions}</div>
      )}

      {!read && onMarkAsRead && (
        <button
          type="button"
          onClick={(e) => {
            e.preventDefault();
            e.stopPropagation();
            onMarkAsRead(id);
          }}
          className="hero-btn-icon"
          style={{ width: "28px", height: "28px", border: "none", background: "transparent" }}
          title="Marcar como leída"
          aria-label="Marcar como leída"
        >
          <span
            style={{
              width: "8px",
              height: "8px",
              borderRadius: "50%",
              background: "var(--primary)",
              display: "inline-block",
            }}
          />
        </button>
      )}
    </div>
  );

  if (href) {
    return (
      <Link href={href} style={{ textDecoration: "none", color: "inherit", display: "block" }}>
        {content}
      </Link>
    );
  }

  return content;
}

function varColor(variableName: string) {
  return `var(${variableName})`;
}
