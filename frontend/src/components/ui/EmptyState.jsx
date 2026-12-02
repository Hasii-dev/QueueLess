import { cx } from "../../utils/classNames";

/**
 * EmptyState
 *
 * Shown when a list or table has nothing to display.
 * `icon` is any node, `action` is typically a <Button>.
 * headingLevel: 2-6 (default 3).
 */
function EmptyState({
  icon = null,
  title,
  description,
  action,
  headingLevel = 3,
  className,
  ...rest
}) {
  const Heading = `h${Math.min(6, Math.max(2, Number(headingLevel) || 3))}`;

  return (
    <div className={cx("ql-empty", className)} {...rest}>
      {icon && (
        <span className="ql-empty__icon" aria-hidden="true">
          {icon}
        </span>
      )}
      {title && <Heading className="ql-empty__title">{title}</Heading>}
      {description && <p className="ql-empty__description">{description}</p>}
      {action && <div className="ql-empty__action">{action}</div>}
    </div>
  );
}

export default EmptyState;
