import { CheckCircle2, ClipboardList, XCircle } from "lucide-react";

import { Button, Card, EmptyState, StatusBadge } from "../ui";
import { formatDateTime } from "../../utils/format";
import { PersonCell, RefreshButton, TableSkeleton } from "./AdminParts";

/**
 * PendingRequests
 *
 * Appointment requests from every department that are waiting for approval.
 * Approve runs straight away; Reject asks the dashboard to confirm first
 * (onRequestReject), exactly like the old window.confirm() but with a dialog.
 */
function PendingRequests({
  requests,
  loading,
  refreshing,
  actionLoading,
  onRefresh,
  onApprove,
  onRequestReject,
}) {
  let content;

  if (loading) {
    content = <TableSkeleton rows={3} label="Loading appointment requests" />;
  } else if (requests.length === 0) {
    content = (
      <EmptyState
        icon={<ClipboardList size={26} />}
        title="No pending requests"
        description="There are currently no appointment requests waiting for approval."
      />
    );
  } else {
    content = (
      <div className="ad-table-wrap">
        <table className="ad-table ad-table--stack ad-table--wide">
          <thead>
            <tr>
              <th scope="col">Student</th>
              <th scope="col">Department</th>
              <th scope="col">Purpose</th>
              <th scope="col">Appointment time</th>
              <th scope="col">Status</th>
              <th scope="col">Actions</th>
            </tr>
          </thead>
          <tbody>
            {requests.map((request) => (
              <tr key={request.appointment_id}>
                <td className="ad-cell--primary">
                  <PersonCell name={request.student_name} email={request.student_email} />
                </td>
                <td data-label="Department">{request.department_name || "—"}</td>
                <td data-label="Purpose">
                  <span className="ad-clamp">{request.purpose || "Not specified"}</span>
                </td>
                <td data-label="Time">{formatDateTime(request.appointment_time)}</td>
                <td data-label="Status">
                  <StatusBadge tone="warning" label="Pending" />
                </td>
                <td data-label="Actions">
                  <div className="ad-inline-controls">
                    <Button
                      size="sm"
                      icon={<CheckCircle2 size={14} />}
                      onClick={() => onApprove(request.appointment_id)}
                      disabled={actionLoading}
                      aria-label={`Approve request from ${request.student_name}`}
                    >
                      Approve
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      className="ad-danger-outline"
                      icon={<XCircle size={14} />}
                      onClick={() => onRequestReject(request)}
                      disabled={actionLoading}
                      aria-label={`Reject request from ${request.student_name}`}
                    >
                      Reject
                    </Button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    );
  }

  return (
    <Card
      id="ad-pending"
      headingLevel={2}
      className="ad-section"
      aria-label="Pending appointment requests"
      aria-busy={loading || undefined}
      title={
        <>
          Pending Appointment Requests
          {!loading && requests.length > 0 && (
            <span className="ad-count ad-count--warning">{requests.length}</span>
          )}
        </>
      }
      subtitle="Review and manage appointment requests from every department."
      actions={
        <RefreshButton onClick={onRefresh} loading={refreshing} label="Refresh requests" />
      }
    >
      {content}
    </Card>
  );
}

export default PendingRequests;
