"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { Icon } from "@/components/workspace/ui";
import { PrimaryButton, SecondaryButton } from "./button";

export interface ModalProps {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  children: ReactNode;
  footer?: ReactNode;
  maxWidth?: string;
  className?: string;
}

export function Modal({
  isOpen,
  onClose,
  title,
  children,
  footer,
  maxWidth,
  className = "",
}: ModalProps) {
  const modalRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!isOpen) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };

    document.addEventListener("keydown", handleKeyDown);
    document.body.style.overflow = "hidden";

    return () => {
      document.removeEventListener("keydown", handleKeyDown);
      document.body.style.overflow = "";
    };
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div
      className="hero-modal-backdrop"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      role="dialog"
      aria-modal="true"
      aria-labelledby="hero-modal-title"
    >
      <div
        ref={modalRef}
        className={`hero-modal ${className}`}
        style={maxWidth ? { width: maxWidth } : undefined}
      >
        <div className="hero-modal-header">
          <h2 id="hero-modal-title" className="hero-modal-title">
            {title}
          </h2>
          <button
            type="button"
            className="hero-btn-icon"
            onClick={onClose}
            aria-label="Cerrar modal"
          >
            <Icon name="close" size={18} />
          </button>
        </div>
        <div className="hero-modal-body">{children}</div>
        {footer && <div className="hero-modal-footer">{footer}</div>}
      </div>
    </div>
  );
}

export interface ConfirmationDialogProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: () => void;
  title: string;
  description: ReactNode;
  confirmLabel?: string;
  cancelLabel?: string;
  isDestructive?: boolean;
  isLoading?: boolean;
}

export function ConfirmationDialog({
  isOpen,
  onClose,
  onConfirm,
  title,
  description,
  confirmLabel = "Confirmar",
  cancelLabel = "Cancelar",
  isDestructive = false,
  isLoading = false,
}: ConfirmationDialogProps) {
  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={title}
      maxWidth="460px"
      footer={
        <>
          <SecondaryButton onClick={onClose} disabled={isLoading}>
            {cancelLabel}
          </SecondaryButton>
          <PrimaryButton
            onClick={onConfirm}
            isLoading={isLoading}
            className={isDestructive ? "hero-btn-danger" : ""}
          >
            {confirmLabel}
          </PrimaryButton>
        </>
      }
    >
      <p
        style={{ color: "var(--text-secondary)", fontSize: "0.95rem", margin: 0, lineHeight: 1.5 }}
      >
        {description}
      </p>
    </Modal>
  );
}
