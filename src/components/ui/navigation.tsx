import Link from "next/link";
import type { ReactNode } from "react";
import { Icon } from "@/components/workspace/ui";
import { IconButton } from "./button";

export interface TabItem {
  id: string;
  label: string;
  count?: number;
  icon?: ReactNode;
  href?: string;
}

export interface TabsProps {
  tabs: TabItem[];
  activeId: string;
  onChange?: (id: string) => void;
  className?: string;
}

export function Tabs({ tabs, activeId, onChange, className = "" }: TabsProps) {
  return (
    <ul className={`hero-tabs ${className}`} role="tablist">
      {tabs.map((tab) => {
        const isActive = tab.id === activeId;

        const content = (
          <>
            {tab.icon && <span>{tab.icon}</span>}
            <span>{tab.label}</span>
            {tab.count !== undefined && (
              <span
                style={{
                  fontSize: "0.75rem",
                  padding: "1px 6px",
                  borderRadius: "var(--radius-full)",
                  background: isActive ? "var(--primary-subtle)" : "var(--surface-secondary)",
                  color: isActive ? "var(--primary)" : "var(--text-secondary)",
                }}
              >
                {tab.count}
              </span>
            )}
          </>
        );

        if (tab.href) {
          return (
            <li key={tab.id}>
              <Link
                href={tab.href}
                className={`hero-tab-item ${isActive ? "is-active" : ""}`}
                role="tab"
                aria-selected={isActive}
              >
                {content}
              </Link>
            </li>
          );
        }

        return (
          <li key={tab.id}>
            <button
              type="button"
              className={`hero-tab-item ${isActive ? "is-active" : ""}`}
              onClick={() => onChange?.(tab.id)}
              role="tab"
              aria-selected={isActive}
            >
              {content}
            </button>
          </li>
        );
      })}
    </ul>
  );
}

export interface PaginationProps {
  currentPage: number;
  totalPages: number;
  onPageChange: (page: number) => void;
  totalItems?: number;
  pageSize?: number;
  className?: string;
}

export function Pagination({
  currentPage,
  totalPages,
  onPageChange,
  totalItems,
  pageSize,
  className = "",
}: PaginationProps) {
  const startItem = totalItems && pageSize ? (currentPage - 1) * pageSize + 1 : null;
  const endItem =
    totalItems && pageSize ? Math.min(currentPage * pageSize, totalItems) : null;

  return (
    <nav className={`hero-pagination ${className}`} aria-label="Paginación de resultados">
      <div>
        {totalItems && startItem && endItem ? (
          <span>
            Mostrando <strong>{startItem}</strong> - <strong>{endItem}</strong> de{" "}
            <strong>{totalItems}</strong> registros
          </span>
        ) : (
          <span>
            Página <strong>{currentPage}</strong> de <strong>{totalPages}</strong>
          </span>
        )}
      </div>
      <div className="hero-pagination-controls">
        <IconButton
          icon={<Icon name="arrow" size={16} />}
          style={{ transform: "rotate(180deg)" }}
          aria-label="Página anterior"
          disabled={currentPage <= 1}
          onClick={() => onPageChange(currentPage - 1)}
        />
        <IconButton
          icon={<Icon name="arrow" size={16} />}
          aria-label="Página siguiente"
          disabled={currentPage >= totalPages}
          onClick={() => onPageChange(currentPage + 1)}
        />
      </div>
    </nav>
  );
}
