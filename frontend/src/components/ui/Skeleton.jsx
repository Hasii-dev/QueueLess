import { cx } from "../../utils/classNames";

/**
 * Skeleton
 *
 * Loading placeholder. Purely decorative (aria-hidden): put the loading
 * state on the surrounding region instead, e.g. <section aria-busy="true">.
 *
 * variant: "text" | "rect" | "circle"
 * lines:   number of text lines (variant "text" only); the last is shorter.
 * width / height: any CSS size (number = px).
 */
function toCssSize(value) {
  return typeof value === "number" ? `${value}px` : value;
}

function Skeleton({
  variant = "text",
  lines = 1,
  width,
  height,
  className,
  style,
  ...rest
}) {
  const sizeStyle = {
    width: toCssSize(width),
    height: toCssSize(height),
    ...style,
  };

  if (variant === "text" && lines > 1) {
    return (
      <div
        className={cx("ql-skeleton-group", className)}
        aria-hidden="true"
        {...rest}
      >
        {Array.from({ length: lines }, (_, index) => (
          <span
            key={index}
            className="ql-skeleton ql-skeleton--text"
            style={{
              ...sizeStyle,
              width: index === lines - 1 ? "60%" : sizeStyle.width,
            }}
          />
        ))}
      </div>
    );
  }

  return (
    <span
      className={cx("ql-skeleton", `ql-skeleton--${variant}`, className)}
      style={sizeStyle}
      aria-hidden="true"
      {...rest}
    />
  );
}

export default Skeleton;
