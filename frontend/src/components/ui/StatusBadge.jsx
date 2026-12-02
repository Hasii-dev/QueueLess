import { cx } from "../../utils/classNames";
import { getStatusMeta } from "../../utils/status";

/**
 * StatusBadge
 *
 * Pass a raw status ("waiting", "called", "served", ...) and the tone and
 * label are derived automatically (see utils/status.js). Override either with
 * `tone` ("info" | "success" | "danger" | "violet" | "warning" | "neutral")
 * or `label` when needed.
 */
function StatusBadge({
  status,
  tone,
  label,
  showDot = true,
  className,
  ...rest
}) {
  const meta = getStatusMeta(status);
  const resolvedTone = tone || meta.tone;
  const text = label ?? meta.label;

  return (
    <span
      className={cx("ql-badge", `ql-badge--${resolvedTone}`, className)}
      {...rest}
    >
      {showDot && <span className="ql-badge__dot" aria-hidden="true" />}
      {text}
    </span>
  );
}

export default StatusBadge;
