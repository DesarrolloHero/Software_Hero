"use client";

import { type InputHTMLAttributes, type ReactNode } from "react";
import { Icon } from "@/components/workspace/ui";

export interface SearchInputProps extends InputHTMLAttributes<HTMLInputElement> {
  onSearchChange?: (value: string) => void;
  wrapperClassName?: string;
}

export function SearchInput({
  value,
  onChange,
  onSearchChange,
  placeholder = "Buscar...",
  className = "",
  wrapperClassName = "",
  ...props
}: SearchInputProps) {
  return (
    <div className={`hero-search-input-wrapper ${wrapperClassName}`}>
      <span className="hero-search-input-icon">
        <Icon name="search" size={16} />
      </span>
      <input
        type="search"
        value={value}
        onChange={(e) => {
          onChange?.(e);
          onSearchChange?.(e.target.value);
        }}
        placeholder={placeholder}
        className={`hero-search-input ${className}`}
        {...props}
      />
    </div>
  );
}

export interface FilterBarProps {
  children?: ReactNode;
  searchSlot?: ReactNode;
  actionsSlot?: ReactNode;
  className?: string;
}

export function FilterBar({ children, searchSlot, actionsSlot, className = "" }: FilterBarProps) {
  return (
    <div className={`hero-filter-bar ${className}`}>
      {searchSlot && (
        <div style={{ display: "flex", flex: 1, minWidth: "260px" }}>{searchSlot}</div>
      )}
      {children && (
        <div style={{ display: "flex", alignItems: "center", gap: "10px", flexWrap: "wrap" }}>
          {children}
        </div>
      )}
      {actionsSlot && (
        <div style={{ display: "flex", alignItems: "center", gap: "10px", marginLeft: "auto" }}>
          {actionsSlot}
        </div>
      )}
    </div>
  );
}
