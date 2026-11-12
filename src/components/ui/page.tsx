import Link from "next/link";
import type { ReactNode } from "react";

export interface PageContainerProps {
  children: ReactNode;
  className?: string;
  id?: string;
}

export function PageContainer({ children, className = "", id }: PageContainerProps) {
  return (
    <div id={id} className={`hero-page-container ${className}`}>
      {children}
    </div>
  );
}

export interface BreadcrumbItem {
  label: string;
  href?: string;
}

export interface BreadcrumbsProps {
  items: BreadcrumbItem[];
  className?: string;
}

export function Breadcrumbs({ items, className = "" }: BreadcrumbsProps) {
  if (!items.length) return null;

  return (
    <nav aria-label="Ruta de navegación">
      <ol className={`hero-breadcrumbs ${className}`}>
        {items.map((item, index) => {
          const isLast = index === items.length - 1;
          return (
            <li key={index} className="hero-breadcrumbs-item">
              {item.href && !isLast ? (
                <Link href={item.href}>{item.label}</Link>
              ) : (
                <span
                  className={isLast ? "hero-breadcrumbs-current" : undefined}
                  aria-current={isLast ? "page" : undefined}
                >
                  {item.label}
                </span>
              )}
              {!isLast && (
                <span className="hero-breadcrumbs-separator" aria-hidden="true">
                  /
                </span>
              )}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}

export interface PageHeaderProps {
  title: string;
  kicker?: string;
  description?: ReactNode;
  breadcrumbs?: BreadcrumbItem[];
  actions?: ReactNode;
  badge?: ReactNode;
  className?: string;
}

export function PageHeader({
  title,
  kicker,
  description,
  breadcrumbs,
  actions,
  badge,
  className = "",
}: PageHeaderProps) {
  return (
    <header className={`hero-page-header ${className}`}>
      <div className="hero-page-header-content">
        {breadcrumbs && <Breadcrumbs items={breadcrumbs} />}
        {kicker && <span className="hero-page-kicker">{kicker}</span>}
        <div style={{ display: "flex", alignItems: "center", gap: "12px", flexWrap: "wrap" }}>
          <h1 className="hero-page-title">{title}</h1>
          {badge}
        </div>
        {description && <p className="hero-page-description">{description}</p>}
      </div>
      {actions && <div className="hero-page-header-actions">{actions}</div>}
    </header>
  );
}

export interface SectionHeaderProps {
  title: string;
  description?: ReactNode;
  actions?: ReactNode;
  className?: string;
}

export function SectionHeader({
  title,
  description,
  actions,
  className = "",
}: SectionHeaderProps) {
  return (
    <div className={`hero-section-header ${className}`}>
      <div>
        <h2 className="hero-section-title">{title}</h2>
        {description && <p className="hero-page-description">{description}</p>}
      </div>
      {actions && <div className="hero-section-actions">{actions}</div>}
    </div>
  );
}
