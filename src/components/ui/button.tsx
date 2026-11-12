"use client";

import { forwardRef, type ButtonHTMLAttributes, type ReactNode } from "react";

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  children?: ReactNode;
  icon?: ReactNode;
  iconRight?: ReactNode;
  isLoading?: boolean;
}

export const PrimaryButton = forwardRef<HTMLButtonElement, ButtonProps>(
  ({ children, icon, iconRight, isLoading, className = "", disabled, ...props }, ref) => {
    return (
      <button
        ref={ref}
        type="button"
        disabled={disabled || isLoading}
        className={`hero-btn hero-btn-primary ${className}`}
        {...props}
      >
        {isLoading ? (
          <span className="hero-btn-spinner" aria-hidden="true" />
        ) : (
          icon && <span className="hero-btn-icon-start">{icon}</span>
        )}
        {children}
        {iconRight && <span className="hero-btn-icon-end">{iconRight}</span>}
      </button>
    );
  },
);
PrimaryButton.displayName = "PrimaryButton";

export const SecondaryButton = forwardRef<HTMLButtonElement, ButtonProps>(
  ({ children, icon, iconRight, isLoading, className = "", disabled, ...props }, ref) => {
    return (
      <button
        ref={ref}
        type="button"
        disabled={disabled || isLoading}
        className={`hero-btn hero-btn-secondary ${className}`}
        {...props}
      >
        {icon && <span className="hero-btn-icon-start">{icon}</span>}
        {children}
        {iconRight && <span className="hero-btn-icon-end">{iconRight}</span>}
      </button>
    );
  },
);
SecondaryButton.displayName = "SecondaryButton";

export interface IconButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  icon: ReactNode;
  "aria-label": string;
}

export const IconButton = forwardRef<HTMLButtonElement, IconButtonProps>(
  ({ icon, className = "", ...props }, ref) => {
    return (
      <button
        ref={ref}
        type="button"
        className={`hero-btn-icon ${className}`}
        {...props}
      >
        {icon}
      </button>
    );
  },
);
IconButton.displayName = "IconButton";
