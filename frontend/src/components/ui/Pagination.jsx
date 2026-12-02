import { ChevronLeft, ChevronRight } from "lucide-react";
import { cx } from "../../utils/classNames";

/**
 * Pagination
 *
 * Previous / Next controls with an accessible "Page X of Y" status.
 * Controlled: the parent owns `page` (1-based) and handles onPageChange(next).
 *
 *   <Pagination page={page} totalPages={totalPages} onPageChange={setPage} />
 *
 * totalItems (optional) adds a "N results" summary.
 * By default nothing is rendered when there is only one page; pass
 * hideOnSinglePage={false} to always show it.
 */
function Pagination({
  page = 1,
  totalPages = 1,
  onPageChange,
  totalItems,
  disabled = false,
  hideOnSinglePage = true,
  label = "Pagination",
  previousLabel = "Previous",
  nextLabel = "Next",
  className,
}) {
  const lastPage = Math.max(1, Number(totalPages) || 1);
  const current = Math.min(Math.max(1, Number(page) || 1), lastPage);

  if (hideOnSinglePage && lastPage <= 1) return null;

  const goTo = (target) => {
    if (disabled || target < 1 || target > lastPage || target === current) {
      return;
    }
    if (onPageChange) onPageChange(target);
  };

  return (
    <nav className={cx("ql-pagination", className)} aria-label={label}>
      {typeof totalItems === "number" && (
        <span className="ql-pagination__summary">
          {totalItems} {totalItems === 1 ? "result" : "results"}
        </span>
      )}
      <button
        type="button"
        className="ql-pagination__button"
        onClick={() => goTo(current - 1)}
        disabled={disabled || current <= 1}
      >
        <ChevronLeft size={16} aria-hidden="true" />
        {previousLabel}
      </button>
      <span className="ql-pagination__status" aria-live="polite">
        Page {current} of {lastPage}
      </span>
      <button
        type="button"
        className="ql-pagination__button"
        onClick={() => goTo(current + 1)}
        disabled={disabled || current >= lastPage}
      >
        {nextLabel}
        <ChevronRight size={16} aria-hidden="true" />
      </button>
    </nav>
  );
}

export default Pagination;
