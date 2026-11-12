import { forwardRef, type InputHTMLAttributes } from "react";

export interface FormFieldProps extends InputHTMLAttributes<HTMLInputElement> {
  label: string;
  error?: string;
  hint?: string;
  required?: boolean;
  wrapperClassName?: string;
}

export const FormField = forwardRef<HTMLInputElement, FormFieldProps>(
  ({ label, error, hint, required, id, wrapperClassName = "", className = "", ...props }, ref) => {
    const inputId = id ?? label.toLowerCase().replace(/\s+/g, "-");

    return (
      <div className={`hero-form-field ${wrapperClassName}`}>
        <label htmlFor={inputId} className="hero-form-label">
          {label}
          {required && (
            <span style={{ color: "var(--danger)", marginLeft: "4px" }} aria-hidden="true">
              *
            </span>
          )}
        </label>
        <input
          ref={ref}
          id={inputId}
          className={`hero-form-input ${className}`}
          aria-invalid={Boolean(error)}
          aria-describedby={error ? `${inputId}-error` : hint ? `${inputId}-hint` : undefined}
          required={required}
          {...props}
        />
        {error ? (
          <span id={`${inputId}-error`} className="hero-form-error">
            {error}
          </span>
        ) : hint ? (
          <span id={`${inputId}-hint`} className="hero-form-hint">
            {hint}
          </span>
        ) : null}
      </div>
    );
  },
);
FormField.displayName = "FormField";
