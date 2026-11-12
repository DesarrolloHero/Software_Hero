import Link from "next/link";
import type { ReactNode } from "react";

export interface StatCardProps {
  label: string;
  value: ReactNode;
  icon?: ReactNode;
  subtext?: ReactNode;
  href?: string;
  className?: string;
}

export function StatCard({
  label,
  value,
  icon,
  subtext,
  href,
  className = "",
}: StatCardProps) {
  const content = (
    <article className={`hero-stat-card ${className}`}>
      <div className="hero-stat-card-header">
        <span className="hero-stat-card-label">{label}</span>
        {icon && <div className="hero-stat-card-icon">{icon}</div>}
      </div>
      <div className="hero-stat-card-value">{value}</div>
      {subtext && <div className="hero-stat-card-subtext">{subtext}</div>}
    </article>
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
