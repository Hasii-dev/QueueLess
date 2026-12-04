import { useId } from "react";
import { AlertTriangle, RefreshCw, Search, X } from "lucide-react";

import { Button, EmptyState, Skeleton } from "../ui";
import { cx } from "../../utils/classNames";

/**
 * Small building blocks shared by the Admin sections (users, staff, pending
 * requests and appointments), so each table does not repeat them.
 */

// Search box with a leading icon and a clear button.
export function SearchField({ value, onChange, placeholder, label, className }) {
  const inputId = useId();

  return (
    <div className={cx("ad-search", className)}>
      <label className="ql-sr-only" htmlFor={inputId}>
        {label}
      </label>
      <Search size={16} className="ad-search__icon" aria-hidden="true" />
      <input
        id={inputId}
        type="search"
        className="ad-search__input"
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder={placeholder}
        autoComplete="off"
      />
      {value && (
        <button
          type="button"
          className="ad-search__clear"
          onClick={() => onChange("")}
          aria-label="Clear search"
        >
          <X size={14} aria-hidden="true" />
        </button>
      )}
    </div>
  );
}

// Avatar + name + email, used in the first column of every table.
export function PersonCell({ name, email, isCurrentUser = false }) {
  const initial = (name || "?").trim().charAt(0).toUpperCase();

  return (
    <div className="ad-person">
      <span className="ad-person__avatar" aria-hidden="true">
        {initial}
      </span>
      <div className="ad-person__text">
        <span className="ad-person__name">
          <span className="ql-truncate">{name || "Unknown"}</span>
          {isCurrentUser && <span className="ad-you">You</span>}
        </span>
        {email && <span className="ad-person__email ql-truncate">{email}</span>}
      </div>
    </div>
  );
}

// Placeholder rows shown while a table loads. Decorative: the surrounding
// card carries aria-busy, and a hidden status line announces the loading.
export function TableSkeleton({ rows = 5, label = "Loading" }) {
  return (
    <div className="ad-skeleton-table">
      <span className="ql-sr-only" role="status">
        {label}
      </span>
      {Array.from({ length: rows }, (_, index) => (
        <div className="ad-skeleton-row" key={index} aria-hidden="true">
          <Skeleton variant="circle" width={36} height={36} />
          <div className="ad-skeleton-row__main">
            <Skeleton variant="text" width="40%" />
            <Skeleton variant="text" width="65%" />
          </div>
          <Skeleton variant="rect" width={90} height={28} />
        </div>
      ))}
    </div>
  );
}

// Shown in place of a section when the data could not be loaded.
export function SectionError({ message, onRetry, retrying = false }) {
  return (
    <EmptyState
      icon={<AlertTriangle size={26} />}
      title="Something went wrong"
      description={message}
      action={
        onRetry && (
          <Button
            variant="outline"
            icon={<RefreshCw size={16} />}
            onClick={onRetry}
            loading={retrying}
          >
            Try again
          </Button>
        )
      }
    />
  );
}

// Icon-only refresh button for the card headers.
export function RefreshButton({ onClick, loading, label }) {
  return (
    <Button
      variant="outline"
      size="sm"
      icon={<RefreshCw size={15} />}
      onClick={onClick}
      loading={loading}
      aria-label={label}
      title={label}
    />
  );
}
