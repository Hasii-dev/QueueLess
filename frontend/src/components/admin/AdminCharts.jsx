import { useMemo, useState } from "react";
import { BarChart3, PieChart } from "lucide-react";

import { Card, EmptyState, Skeleton } from "../ui";
import { cx } from "../../utils/classNames";
import { formatStatusLabel } from "../../utils/status";
import {
  buildDailyActivity,
  getAppointmentSegments,
  getAxisTicks,
  getQueueSegments,
  getUserSegments,
} from "../../utils/adminMetrics";

/**
 * Admin charts. They are drawn with plain markup and CSS (bars) and one small
 * SVG (the donut), so no charting dependency is needed. Every chart is built
 * only from data the admin endpoints already return, and has loading and
 * empty states. Bars and legend entries are real buttons, so the readouts
 * work with mouse, touch and keyboard.
 */

const RANGE_OPTIONS = [
  { days: 7, label: "7 days" },
  { days: 14, label: "14 days" },
  { days: 30, label: "30 days" },
];

const LABEL_STEP = { 7: 1, 14: 2, 30: 5 };

const longDate = new Intl.DateTimeFormat(undefined, {
  weekday: "long",
  day: "numeric",
  month: "long",
});
const weekdayShort = new Intl.DateTimeFormat(undefined, { weekday: "short" });
const monthShort = new Intl.DateTimeFormat(undefined, { month: "short" });

const plural = (count, word) => `${count} ${word}${count === 1 ? "" : "s"}`;

function ChartSkeleton({ height = 220 }) {
  return <Skeleton variant="rect" height={height} />;
}

// ---------------------------------------------------------------------------
// Appointment activity (bars per day)
// ---------------------------------------------------------------------------

export function ActivityChart({ appointments, referenceDate, loading, className }) {
  const [rangeDays, setRangeDays] = useState(14);
  const [activeKey, setActiveKey] = useState(null);

  const activity = useMemo(
    () =>
      referenceDate
        ? buildDailyActivity(appointments, rangeDays, referenceDate)
        : null,
    [appointments, rangeDays, referenceDate],
  );

  const axis = activity ? getAxisTicks(activity.peak) : null;
  const active = activity?.buckets.find((bucket) => bucket.key === activeKey);
  const step = LABEL_STEP[rangeDays] || 1;

  const handleRangeChange = (days) => {
    setRangeDays(days);
    setActiveKey(null);
  };

  const toggleActive = (key) =>
    setActiveKey((current) => (current === key ? null : key));

  let body;

  if (loading || !activity) {
    body = <ChartSkeleton height={290} />;
  } else if (appointments.length === 0) {
    body = (
      <EmptyState
        icon={<BarChart3 size={26} />}
        title="No appointment activity yet"
        description="Appointments will appear here once students start booking."
      />
    );
  } else {
    const statusEntries = active
      ? Object.entries(active.byStatus).sort((a, b) => b[1] - a[1])
      : [];

    body = (
      <>
        <p className="ad-readout" aria-live="polite">
          {active ? (
            <>
              <strong>{longDate.format(active.date)}</strong>
              <span>
                {plural(active.count, "appointment")}
                {statusEntries.length > 0 &&
                  ` — ${statusEntries
                    .map(([status, count]) => `${count} ${formatStatusLabel(status).toLowerCase()}`)
                    .join(", ")}`}
              </span>
            </>
          ) : (
            <>
              <strong>{plural(activity.total, "appointment")}</strong>
              <span>
                scheduled in the last {rangeDays} days
                {activity.upcoming > 0 && ` · ${activity.upcoming} more upcoming`}
              </span>
            </>
          )}
        </p>

        <div className="ad-barchart">
          <div className="ad-barchart__yaxis" aria-hidden="true">
            {axis.ticks.map((tick) => (
              <span
                key={tick}
                className="ad-barchart__tick"
                style={{ bottom: `${(tick / axis.max) * 100}%` }}
              >
                {tick}
              </span>
            ))}
          </div>

          <div className="ad-barchart__plot">
            {axis.ticks.map((tick) => (
              <span
                key={tick}
                className="ad-barchart__grid"
                style={{ bottom: `${(tick / axis.max) * 100}%` }}
                aria-hidden="true"
              />
            ))}

            <div className="ad-barchart__cols">
              {activity.buckets.map((bucket) => (
                <button
                  key={bucket.key}
                  type="button"
                  className={cx("ad-bar", active?.key === bucket.key && "is-active")}
                  onMouseEnter={() => setActiveKey(bucket.key)}
                  onMouseLeave={() => setActiveKey(null)}
                  onFocus={() => setActiveKey(bucket.key)}
                  onBlur={() => setActiveKey(null)}
                  onClick={() => toggleActive(bucket.key)}
                  aria-label={`${longDate.format(bucket.date)}: ${plural(bucket.count, "appointment")}`}
                >
                  <span
                    className={cx("ad-bar__fill", bucket.count === 0 && "is-empty")}
                    style={{ height: `${(bucket.count / axis.max) * 100}%` }}
                  />
                </button>
              ))}
            </div>
          </div>

          <div className="ad-barchart__xlabels" aria-hidden="true">
            {activity.buckets.map((bucket, index) => {
              // Counted back from today, so the latest day is always labelled.
              const showLabel = (activity.buckets.length - 1 - index) % step === 0;
              const showMonth =
                showLabel && (index === 0 || bucket.date.getDate() === 1) && rangeDays > 7;

              return (
                <span key={bucket.key} className="ad-barchart__xlabel">
                  {showLabel && (
                    <>
                      <span>{bucket.date.getDate()}</span>
                      {rangeDays === 7 && (
                        <small>{weekdayShort.format(bucket.date)}</small>
                      )}
                      {showMonth && <small>{monthShort.format(bucket.date)}</small>}
                    </>
                  )}
                </span>
              );
            })}
          </div>
        </div>
      </>
    );
  }

  return (
    <Card
      headingLevel={2}
      className={cx("ad-chart", className)}
      title="Appointment activity"
      subtitle="Appointments scheduled per day"
      aria-busy={loading || undefined}
      actions={
        <div className="ad-segmented" role="group" aria-label="Date range">
          {RANGE_OPTIONS.map((option) => (
            <button
              key={option.days}
              type="button"
              className="ad-segmented__button"
              aria-pressed={rangeDays === option.days}
              onClick={() => handleRangeChange(option.days)}
              disabled={loading}
            >
              {option.label}
            </button>
          ))}
        </div>
      }
    >
      {body}
    </Card>
  );
}

// ---------------------------------------------------------------------------
// User distribution (donut)
// ---------------------------------------------------------------------------

export function UserDistributionChart({ stats, loading, className }) {
  const [activeKey, setActiveKey] = useState(null);

  const segments = getUserSegments(stats);
  const total = segments.reduce((sum, segment) => sum + segment.value, 0);
  const activeSegment = segments.find((segment) => segment.key === activeKey);

  const arcs = segments
  .filter((segment) => segment.value > 0)
  .reduce(
    (result, segment) => {
      const percent = (segment.value / total) * 100;

      return {
        arcs: [
          ...result.arcs,
          { ...segment, percent, offset: result.offset },
        ],
        offset: result.offset + percent,
      };
    },
    { arcs: [], offset: 0 },
  ).arcs;

  let body;

  if (loading) {
    body = <ChartSkeleton />;
  } else if (!stats || total === 0) {
    body = (
      <EmptyState
        icon={<PieChart size={26} />}
        title="No users yet"
        description="The role breakdown will appear once users register."
      />
    );
  } else {
    body = (
      <div className="ad-donut">
        <div className="ad-donut__chart">
          <svg
            viewBox="0 0 42 42"
            className="ad-donut__svg"
            role="img"
            aria-label={`Users by role: ${segments
              .map((segment) => `${segment.value} ${segment.label.toLowerCase()}`)
              .join(", ")}`}
          >
            <circle className="ad-donut__track" cx="21" cy="21" r="16" />
            {arcs.map((arc) => (
              <circle
                key={arc.key}
                className={cx(
                  "ad-donut__arc",
                  `ad-tone--${arc.tone}`,
                  activeKey && activeKey !== arc.key && "is-dimmed",
                  activeKey === arc.key && "is-active",
                )}
                cx="21"
                cy="21"
                r="16"
                pathLength="100"
                strokeDasharray={`${arc.percent} ${100 - arc.percent}`}
                strokeDashoffset={25 - arc.offset}
              />
            ))}
          </svg>
          <div className="ad-donut__center" aria-hidden="true">
            <strong>{activeSegment ? activeSegment.value : total}</strong>
            <span>{activeSegment ? activeSegment.label : "Total users"}</span>
          </div>
        </div>

        <ul className="ad-legend">
          {segments.map((segment) => (
            <li key={segment.key}>
              <button
                type="button"
                className={cx("ad-legend__item", activeKey === segment.key && "is-active")}
                onMouseEnter={() => setActiveKey(segment.key)}
                onMouseLeave={() => setActiveKey(null)}
                onFocus={() => setActiveKey(segment.key)}
                onBlur={() => setActiveKey(null)}
              >
                <span className={cx("ad-swatch", `ad-tone--${segment.tone}`)} aria-hidden="true" />
                <span className="ad-legend__label">{segment.label}</span>
                <span className="ad-legend__value">{segment.value}</span>
                <span className="ad-legend__percent">
                  {Math.round((segment.value / total) * 100)}%
                </span>
              </button>
            </li>
          ))}
        </ul>
      </div>
    );
  }

  return (
    <Card
      headingLevel={2}
      className={cx("ad-chart", className)}
      title="User distribution"
      subtitle="Registered users by role"
      aria-busy={loading || undefined}
    >
      {body}
    </Card>
  );
}

// ---------------------------------------------------------------------------
// Horizontal bar lists (queue statistics, appointment status)
// ---------------------------------------------------------------------------

function BarList({ segments, ariaLabel }) {
  const total = segments.reduce((sum, segment) => sum + segment.value, 0);
  const largest = Math.max(...segments.map((segment) => segment.value), 1);

  return (
    <ul className="ad-hbars" aria-label={ariaLabel}>
      {segments.map((segment) => (
        <li key={segment.key} className={cx("ad-hbar", `ad-tone--${segment.tone}`)}>
          <div className="ad-hbar__head">
            <span className="ad-hbar__label">
              <span className="ad-swatch" aria-hidden="true" />
              {segment.label}
            </span>
            <span className="ad-hbar__value">
              {segment.value}
              <small>{total > 0 ? `${Math.round((segment.value / total) * 100)}%` : "0%"}</small>
            </span>
          </div>
          <div className="ad-hbar__track" aria-hidden="true">
            <span
              className="ad-hbar__fill"
              style={{ width: `${(segment.value / largest) * 100}%` }}
            />
          </div>
        </li>
      ))}
    </ul>
  );
}

export function QueueChart({ stats, loading, className }) {
  const segments = getQueueSegments(stats);
  const total = segments.reduce((sum, segment) => sum + segment.value, 0);

  let body;

  if (loading) {
    body = <ChartSkeleton height={180} />;
  } else if (!stats || total === 0) {
    body = (
      <EmptyState
        icon={<BarChart3 size={26} />}
        title="No queue tokens yet"
        description="Token counts will appear once appointments are approved."
      />
    );
  } else {
    body = <BarList segments={segments} ariaLabel="Queue tokens by status" />;
  }

  return (
    <Card
      headingLevel={2}
      className={cx("ad-chart", className)}
      title="Queue statistics"
      subtitle={loading || total === 0 ? "Tokens by status" : plural(total, "token") + " by status"}
      aria-busy={loading || undefined}
    >
      {body}
    </Card>
  );
}

export function AppointmentStatusChart({ appointments, loading, className }) {
  const segments = getAppointmentSegments(appointments);

  let body;

  if (loading) {
    body = <ChartSkeleton height={180} />;
  } else if (appointments.length === 0) {
    body = (
      <EmptyState
        icon={<BarChart3 size={26} />}
        title="No appointments yet"
        description="The status breakdown will appear once appointments exist."
      />
    );
  } else {
    body = <BarList segments={segments} ariaLabel="Appointments by status" />;
  }

  return (
    <Card
      headingLevel={2}
      className={cx("ad-chart", className)}
      title="Appointment status"
      subtitle="All appointments by current status"
      aria-busy={loading || undefined}
    >
      {body}
    </Card>
  );
}
