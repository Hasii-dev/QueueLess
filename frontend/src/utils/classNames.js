// Tiny class-name joiner (avoids adding a dependency such as "clsx").
// Falsy values are skipped: cx("a", cond && "b", undefined) -> "a" or "a b".
export function cx(...parts) {
  return parts.filter(Boolean).join(" ");
}

export default cx;
