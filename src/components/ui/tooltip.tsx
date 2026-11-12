"use client";

import { useState, type ReactNode } from "react";

export interface TooltipProps {
  content: ReactNode;
  children: ReactNode;
  side?: "top" | "bottom" | "left" | "right";
  className?: string;
}

export function Tooltip({ content, children, side = "top", className = "" }: TooltipProps) {
  const [visible, setVisible] = useState(false);

  return (
    <div
      style={{ position: "relative", display: "inline-flex" }}
      onMouseEnter={() => setVisible(true)}
      onMouseLeave={() => setVisible(false)}
      onFocus={() => setVisible(true)}
      onBlur={() => setVisible(false)}
      className={className}
    >
      {children}
      {visible && (
        <div
          role="tooltip"
          style={{
            position: "absolute",
            zIndex: "var(--z-tooltip)",
            background: "var(--sidebar-bg)",
            color: "var(--text-on-primary)",
            padding: "5px 10px",
            borderRadius: "var(--radius-sm)",
            fontSize: "0.75rem",
            fontWeight: 500,
            whiteSpace: "nowrap",
            boxShadow: "var(--shadow-md)",
            border: "1px solid var(--sidebar-border)",
            pointerEvents: "none",
            animation: "hero-fade-in 100ms ease-out",
            ...(side === "top"
              ? { bottom: "100%", left: "50%", transform: "translateX(-50%) translateY(-6px)" }
              : side === "bottom"
                ? { top: "100%", left: "50%", transform: "translateX(-50%) translateY(6px)" }
                : side === "left"
                  ? { right: "100%", top: "50%", transform: "translateY(-50%) translateX(-6px)" }
                  : { left: "100%", top: "50%", transform: "translateY(-50%) translateX(6px)" }),
          }}
        >
          {content}
        </div>
      )}
    </div>
  );
}
