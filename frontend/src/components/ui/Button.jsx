import { cx } from "../../utils/classNames";

/**
 * Button
 *
 * variant: "primary" | "secondary" | "outline" | "danger" | "ghost"
 * size:    "sm" | "md" | "lg"
 *
 * - Renders type="button" by default so it never submits a form by accident.
 * - `loading` shows a spinner, disables the button and sets aria-busy.
 * - `icon` / `iconRight` accept any node (e.g. a lucide-react icon).
 * - Icon-only buttons must pass `aria-label`.
 */
function Button({
  variant = "primary",
  size = "md",
  type = "button",
  loading = false,
  disabled = false,
  fullWidth = false,
  icon = null,
  iconRight = null,
  className,
  children,
  ...rest
}) {
  return (
    <button
      type={type}
      className={cx(
        "ql-button",
        `ql-button--${variant}`,
        `ql-button--${size}`,
        fullWidth && "ql-button--full",
        loading && "is-loading",
        className,
      )}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      {...rest}
    >
      {loading ? (
        <span className="ql-button__spinner" aria-hidden="true" />
      ) : (
        icon && (
          <span className="ql-button__icon" aria-hidden="true">
            {icon}
          </span>
        )
      )}
      {children !== undefined && children !== null && (
        <span className="ql-button__label">{children}</span>
      )}
      {!loading && iconRight && (
        <span className="ql-button__icon" aria-hidden="true">
          {iconRight}
        </span>
      )}
    </button>
  );
}

export default Button;
