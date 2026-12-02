import { cx } from "../../utils/classNames";

/**
 * Card
 *
 * A surface with an optional header (title, subtitle, actions) and footer.
 *
 * as:           element to render ("section" by default)
 * padding:      "none" | "sm" | "md" | "lg"
 * headingLevel: 2-6, the heading level used for `title` (default 3)
 */
function Card({
  as: Component = "section",
  title,
  subtitle,
  actions,
  footer,
  padding = "md",
  headingLevel = 3,
  className,
  children,
  ...rest
}) {
  const Heading = `h${Math.min(6, Math.max(2, Number(headingLevel) || 3))}`;
  const hasHeader = Boolean(title || subtitle || actions);

  return (
    <Component
      className={cx("ql-card", `ql-card--pad-${padding}`, className)}
      {...rest}
    >
      {hasHeader && (
        <header className="ql-card__header">
          <div className="ql-card__heading">
            {title && <Heading className="ql-card__title">{title}</Heading>}
            {subtitle && <p className="ql-card__subtitle">{subtitle}</p>}
          </div>
          {actions && <div className="ql-card__actions">{actions}</div>}
        </header>
      )}
      {children !== undefined && children !== null && (
        <div className="ql-card__body">{children}</div>
      )}
      {footer && <footer className="ql-card__footer">{footer}</footer>}
    </Component>
  );
}

export default Card;
