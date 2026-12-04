import { useMemo, useState } from "react";
import { ClipboardList, SearchX } from "lucide-react";

import { Button, Card, EmptyState, Pagination, StatusBadge } from "../ui";
import { formatDateTime } from "../../utils/format";
import { formatStatusLabel } from "../../utils/status";
import {
  APPOINTMENT_STATUS_FILTERS,
  EDITABLE_APPOINTMENT_STATUSES,
  countBy,
  getAppointmentStatus,
  getAppointmentTone,
  getQueueTone,
  matchesSearch,
  paginate,
} from "../../utils/adminMetrics";
import {
  PersonCell,
  RefreshButton,
  SearchField,
  TableSkeleton,
} from "./AdminParts";

// Only these statuses can be changed from the table (same rule as before).
const EDITABLE_VALUES = EDITABLE_APPOINTMENT_STATUSES.map((option) => option.value);

/**
 * AppointmentManagement
 *
 * All appointments with search, status filter chips (with counts) and
 * pagination. Choosing a new status does not call the API itself: it asks the
 * dashboard (onRequestStatusChange), which confirms the ones that affect the
 * queue and then runs the existing handler.
 *
 * `updatingId` is the appointment currently being updated, or null.
 */
function AppointmentManagement({
  appointments,
  loading,
  refreshing,
  updatingId,
  onRefresh,
  onRequestStatusChange,
}) {
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [page, setPage] = useState(1);

  const counts = useMemo(
    () => ({
      all: appointments.length,
      ...countBy(appointments, getAppointmentStatus),
    }),
    [appointments],
  );

  const filtered = useMemo(
    () =>
      appointments.filter((appointment) => {
        const status = getAppointmentStatus(appointment);

        return (
          (statusFilter === "all" || status === statusFilter) &&
          matchesSearch(search, [
            appointment.appointment_id,
            appointment.student_name,
            appointment.student_email,
            appointment.department_name,
            appointment.staff_name,
            appointment.purpose,
          ])
        );
      }),
    [appointments, search, statusFilter],
  );

  const { pageItems, totalPages, currentPage } = paginate(filtered, page);

  const handleSearch = (next) => {
    setSearch(next);
    setPage(1);
  };

  const handleStatusFilter = (next) => {
    setStatusFilter(next);
    setPage(1);
  };

  const clearFilters = () => {
    setSearch("");
    setStatusFilter("all");
    setPage(1);
  };

  let content;

  if (loading) {
    content = <TableSkeleton label="Loading appointments" />;
  } else if (appointments.length === 0) {
    content = (
      <EmptyState
        icon={<ClipboardList size={26} />}
        title="No appointments yet"
        description="Appointments from every department will appear here."
      />
    );
  } else if (filtered.length === 0) {
    content = (
      <EmptyState
        icon={<SearchX size={26} />}
        title="No appointments found"
        description="There are no appointments matching your search or filter."
        action={
          <Button variant="outline" onClick={clearFilters}>
            Clear filters
          </Button>
        }
      />
    );
  } else {
    content = (
      <>
        <div className="ad-table-wrap">
          <table className="ad-table ad-table--stack ad-table--appointments">
            <thead>
              <tr>
                <th scope="col">Student</th>
                <th scope="col">Department</th>
                <th scope="col">Purpose</th>
                <th scope="col">Scheduled</th>
                <th scope="col">Token</th>
                <th scope="col">Status</th>
                <th scope="col">Update status</th>
              </tr>
            </thead>
            <tbody>
              {pageItems.map((appointment) => {
                const status = getAppointmentStatus(appointment);
                const queueStatus = appointment.queue_status;
                const isUpdating = updatingId === appointment.appointment_id;

                return (
                  <tr key={appointment.appointment_id}>
                    <td className="ad-cell--primary">
                      <PersonCell
                        name={appointment.student_name}
                        email={appointment.student_email}
                      />
                    </td>
                    <td data-label="Department">
                      <span className="ad-stack">
                        <span>{appointment.department_name || "—"}</span>
                        <small>{appointment.staff_name || "Not assigned"}</small>
                      </span>
                    </td>
                    <td data-label="Purpose">
                      <span className="ad-clamp">{appointment.purpose || "Not specified"}</span>
                    </td>
                    <td data-label="Scheduled">{formatDateTime(appointment.appointment_time)}</td>
                    <td data-label="Token">
                      {appointment.token_number != null || queueStatus ? (
                        <span className="ad-stack">
                          <strong className="ad-token">
                            {appointment.token_number != null
                              ? `#${appointment.token_number}`
                              : "—"}
                          </strong>
                          {queueStatus && (
                            <StatusBadge
                              status={queueStatus}
                              tone={getQueueTone(queueStatus)}
                            />
                          )}
                        </span>
                      ) : (
                        "—"
                      )}
                    </td>
                    <td data-label="Status">
                      <StatusBadge
                        status={status}
                        tone={getAppointmentTone(status)}
                        label={status ? formatStatusLabel(status) : "Unknown"}
                      />
                    </td>
                    <td data-label="Update">
                      {EDITABLE_VALUES.includes(status) ? (
                        <span className="ad-stack">
                          <select
                            className="ad-control ad-control--sm"
                            value={status}
                            disabled={isUpdating}
                            onChange={(event) =>
                              onRequestStatusChange(appointment, event.target.value)
                            }
                            aria-label={`Status for appointment ${appointment.appointment_id}`}
                          >
                            {EDITABLE_APPOINTMENT_STATUSES.map((option) => (
                              <option key={option.value} value={option.value}>
                                {option.label}
                              </option>
                            ))}
                          </select>
                          {isUpdating && <small role="status">Updating…</small>}
                        </span>
                      ) : (
                        <span className="ad-muted">Not available</span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        <Pagination
          className="ad-pagination"
          label="Appointments pagination"
          page={currentPage}
          totalPages={totalPages}
          totalItems={filtered.length}
          onPageChange={setPage}
          hideOnSinglePage={false}
        />
      </>
    );
  }

  return (
    <Card
      id="ad-appointments"
      headingLevel={2}
      className="ad-section"
      aria-label="Appointment management"
      aria-busy={loading || undefined}
      title={
        <>
          All Appointments
          {!loading && appointments.length > 0 && (
            <span className="ad-count">{appointments.length}</span>
          )}
        </>
      }
      subtitle="View and manage appointments across all departments."
      actions={
        <RefreshButton onClick={onRefresh} loading={refreshing} label="Refresh appointments" />
      }
    >
      {(appointments.length > 0 || loading) && (
        <>
          <div className="ad-chips" role="group" aria-label="Filter by status">
            {APPOINTMENT_STATUS_FILTERS.map((option) => (
              <button
                key={option.value}
                type="button"
                className="ad-chip"
                aria-pressed={statusFilter === option.value}
                onClick={() => handleStatusFilter(option.value)}
                disabled={loading}
              >
                {option.label}
                <span className="ad-chip__count">{loading ? "–" : counts[option.value] || 0}</span>
              </button>
            ))}
          </div>

          <div className="ad-toolbar">
            <SearchField
              label="Search appointments"
              placeholder="Search by student, email, department, staff, purpose or ID…"
              value={search}
              onChange={handleSearch}
            />
          </div>
        </>
      )}

      {content}
    </Card>
  );
}

export default AppointmentManagement;
