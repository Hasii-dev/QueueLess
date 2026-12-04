import { CalendarDays, Building2, ClipboardList, RefreshCw, Users } from "lucide-react";

import { Button, StatCard } from "../ui";
import { formatTime } from "../../utils/format";
import {
  ActivityChart,
  AppointmentStatusChart,
  QueueChart,
  UserDistributionChart,
} from "./AdminCharts";

/**
 * AdminOverview
 *
 * Headline numbers plus the four charts. All values come from the existing
 * /admin/dashboard stats and the already-loaded lists; while the first load is
 * running the cards and charts show skeletons, and a missing value shows "—"
 * instead of an invented zero.
 */
function AdminOverview({
  stats,
  appointments,
  staff,
  pendingCount,
  loading,
  refreshing,
  lastUpdated,
  onRefresh,
}) {
  const value = (key) => (stats ? (stats[key] ?? "—") : "—");

  const assignedStaff = staff.filter((member) => member.department_id).length;
  const admins = stats
    ? Math.max(
        (Number(stats.total_users) || 0) -
          (Number(stats.total_students) || 0) -
          (Number(stats.total_staff) || 0),
        0,
      )
    : 0;

  return (
    <div className="ad-overview">
      <div className="ad-overview__head">
        <div>
          <h2 className="ad-heading">Overview</h2>
          <p className="ad-muted">
            {lastUpdated
              ? `Last updated at ${formatTime(lastUpdated)}`
              : "Live summary of users, appointments and queues"}
          </p>
        </div>

        <Button
          variant="outline"
          size="sm"
          icon={<RefreshCw size={15} />}
          onClick={onRefresh}
          loading={refreshing}
          disabled={loading}
        >
          Refresh data
        </Button>
      </div>

      <div className="ad-kpis">
        <StatCard
          tone="info"
          icon={<Users size={22} />}
          label="Total Users"
          value={value("total_users")}
          hint={
            stats
              ? `${value("total_students")} students · ${value("total_staff")} staff · ${admins} admin${admins === 1 ? "" : "s"}`
              : undefined
          }
          loading={loading}
        />
        <StatCard
          tone="teal"
          icon={<CalendarDays size={22} />}
          label="Total Appointments"
          value={value("total_appointments")}
          hint={
            stats
              ? `${value("booked_appointments")} booked · ${value("completed_appointments")} completed · ${value("cancelled_appointments")} cancelled`
              : undefined
          }
          loading={loading}
        />
        <StatCard
          tone="violet"
          icon={<Building2 size={22} />}
          label="Departments"
          value={value("total_departments")}
          hint={
            stats && staff.length > 0
              ? `${assignedStaff} of ${staff.length} staff assigned`
              : undefined
          }
          loading={loading}
        />
        <StatCard
          tone="warning"
          icon={<ClipboardList size={22} />}
          label="Pending Requests"
          value={pendingCount}
          hint="Awaiting approval"
          loading={loading}
        />
      </div>

      <div className="ad-charts">
        <ActivityChart
          className="ad-chart--activity"
          appointments={appointments}
          referenceDate={lastUpdated}
          loading={loading}
        />
        <UserDistributionChart
          className="ad-chart--users"
          stats={stats}
          loading={loading}
        />
        <AppointmentStatusChart
          className="ad-chart--status"
          appointments={appointments}
          loading={loading}
        />
        <QueueChart className="ad-chart--queue" stats={stats} loading={loading} />
      </div>
    </div>
  );
}

export default AdminOverview;
