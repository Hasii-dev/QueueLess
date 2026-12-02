import { CircleAlert, CircleCheck } from "lucide-react";
import { cx } from "../../utils/classNames";
import "./auth.css";

/**
 * AuthAlert
 *
 * Inline message for authentication screens.
 *
 * variant="error"   -> role="alert"  (announced immediately by screen readers)
 * variant="success" -> role="status" (announced politely)
 */
function AuthAlert({ variant = "error", id, className, children }) {
  const isError = variant === "error";
  const Icon = isError ? CircleAlert : CircleCheck;

  return (
    <div
      id={id}
      role={isError ? "alert" : "status"}
      className={cx("ql-auth-alert", `ql-auth-alert--${variant}`, className)}
    >
      <Icon size={18} aria-hidden="true" />
      <span>{children}</span>
    </div>
  );
}

export default AuthAlert;
