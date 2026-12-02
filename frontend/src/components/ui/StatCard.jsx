import { cx } from "../../utils/classNames";
import Skeleton from "./Skeleton";

/**
 * StatCard
 *
 * A single metric: label, value, optional icon and hint.
 *
 * tone:    "teal" | "info" | "success" | "danger" | "violet" | "warning" | "neutral"
 * loading: shows skeleton placeholders instead of the value.
 * value can be a number or string; it is shown as given (no fake defaults).
 */
function StatCard({
  label,
  value,
  icon = null,
  hint,
  tone = "teal",
  loading = false,
  className,
  ...rest
}) {
  return (
    <div
      className={cx("ql-stat", `ql-stat--${tone}`, className)}
      aria-busy={loading || undefined}
      {...rest}
    >
      {icon && (
        <span className="ql-stat__icon" aria-hidden="true">
          {icon}
        </span>
      )}
      <div className="ql-stat__content">
        <p className="ql-stat__label">{label}</p>
        {loading ? (
          <Skeleton variant="rect" width={56} height={28} />
        ) : (
          <p className="ql-stat__value">{value}</p>
        )}
        {hint && <p className="ql-stat__hint">{hint}</p>}
      </div>
    </div>
  );
}

export default StatCard;
