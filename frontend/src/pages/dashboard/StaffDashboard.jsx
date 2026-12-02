import { useCallback, useEffect, useState } from "react";
import { useSelector } from "react-redux";
import {
  UserRound,
  Clock,
  CheckCircle2,
  XCircle,
  RefreshCw,
  Radio,
  Users,
  PhoneCall,
  UserCheck,
  SkipForward,
  Building2,
  ClipboardList,
} from "lucide-react";

import api from "../../services/api";
import useQueueSocket from "../../hooks/useQueueSocket";
import DashboardHeader from "../../components/dashboard/DashboardHeader";
import DashboardAlerts from "../../components/dashboard/DashboardAlerts";
import getStatusClass from "../../components/dashboard/getStatusClass";

// ---------------- QUEUE ITEM HELPERS ----------------
// The API can return slightly different field names, so these normalise them.

const getQueueStatus = (item) => item.queue_status || item.status || "waiting";

const getQueueId = (item) => item.queue_id || item.id;

const getTokenNumber = (item) => item.token_number ?? item.token ?? "—";

const getStudentName = (item) =>
  item.student_name || item.full_name || item.student_full_name || "Student";

function StaffDashboard() {
  const { user } = useSelector((state) => state.auth);

  // Staff state
  const [staffQueue, setStaffQueue] = useState([]);
  const [pendingRequests, setPendingRequests] = useState([]);
  const [staffLoading, setStaffLoading] = useState(true);
  const [staffActionLoading, setStaffActionLoading] = useState(false);

  // Shared state
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  // ---------------- LOAD STAFF DATA ----------------

  const loadStaffQueue = useCallback(async () => {
    const response = await api.get("/staff/queue");

    const queueData =
      response.data.queue ||
      response.data.appointments ||
      response.data.data ||
      [];

    setStaffQueue(Array.isArray(queueData) ? queueData : []);
  }, []);

  const loadPendingRequests = useCallback(async () => {
    const response = await api.get("/staff/pending-appointments");

    setPendingRequests(response.data.requests || []);
  }, []);

  const loadStaffData = useCallback(async () => {
    try {
      setStaffLoading(true);
      setError("");

      await Promise.all([loadStaffQueue(), loadPendingRequests()]);
    } catch (err) {
      setError(
        err.response?.data?.message || "Unable to load staff dashboard data.",
      );
    } finally {
      setStaffLoading(false);
    }
  }, [loadStaffQueue, loadPendingRequests]);

  // ---------------- STAFF QUEUE ACTIONS ----------------

  const handleApproveAppointment = async (appointmentId) => {
    try {
      setStaffActionLoading(true);
      setError("");
      setSuccess("");

      const response = await api.patch(
        `/staff/appointments/${appointmentId}/approve`,
      );

      setSuccess(response.data.message || "Appointment approved successfully!");

      await loadStaffData();
    } catch (err) {
      setError(err.response?.data?.message || "Unable to approve appointment.");
    } finally {
      setStaffActionLoading(false);
    }
  };

  const handleRejectAppointment = async (appointmentId) => {
    const confirmed = window.confirm(
      "Are you sure you want to reject this appointment request?",
    );

    if (!confirmed) return;

    try {
      setStaffActionLoading(true);
      setError("");
      setSuccess("");

      const response = await api.patch(
        `/staff/appointments/${appointmentId}/reject`,
      );

      setSuccess(
        response.data.message || "Appointment request rejected successfully.",
      );

      await loadStaffData();
    } catch (err) {
      setError(err.response?.data?.message || "Unable to reject appointment.");
    } finally {
      setStaffActionLoading(false);
    }
  };

  const handleCallNext = async () => {
    try {
      setStaffActionLoading(true);
      setError("");
      setSuccess("");

      const response = await api.post("/staff/call-next", {});

      setSuccess(response.data.message || "Next student has been called.");

      await loadStaffData();
    } catch (err) {
      setError(
        err.response?.data?.message || "Unable to call the next student.",
      );
    } finally {
      setStaffActionLoading(false);
    }
  };

  const handleQueueStatus = async (queueId, status) => {
    if (!queueId) {
      setError("Queue ID is missing. Please refresh the queue.");
      return;
    }

    const actionText = status === "served" ? "served" : "skipped";

    try {
      setStaffActionLoading(true);
      setError("");
      setSuccess("");

      const response = await api.patch(`/staff/${queueId}/status`, { status });

      setSuccess(
        response.data.message || `Student has been marked as ${actionText}.`,
      );

      await loadStaffData();
    } catch (err) {
      setError(
        err.response?.data?.message ||
          `Unable to mark student as ${actionText}.`,
      );
    } finally {
      setStaffActionLoading(false);
    }
  };

  // ---------------- LOAD DASHBOARD ----------------

  useEffect(() => {
  let cancelled = false;

  const loadInitialData = async () => {
    try {
      await Promise.all([loadStaffQueue(), loadPendingRequests()]);
    } catch (err) {
      if (!cancelled) {
        setError(
          err.response?.data?.message ||
            "Unable to load staff dashboard data.",
        );
      }
    } finally {
      if (!cancelled) {
        setStaffLoading(false);
      }
    }
  };

  loadInitialData();

  return () => {
    cancelled = true;
  };
}, [user?.role, loadStaffQueue, loadPendingRequests]);

  // ---------------- LIVE UPDATES ----------------

  useQueueSocket({
    enabled: user?.role === "staff",
    onQueueUpdate: () => {
      loadStaffData();
    },
    errorLabel: "Staff socket error:",
  });

  // ---------------- DERIVED VALUES ----------------

  const waitingCount = staffQueue.filter(
    (item) => getQueueStatus(item) === "waiting",
  ).length;

  const calledCount = staffQueue.filter(
    (item) => getQueueStatus(item) === "called",
  ).length;

  const servedCount = staffQueue.filter(
    (item) => getQueueStatus(item) === "served",
  ).length;

  return (
      <div className="staff-dashboard">
        <DashboardHeader />

        <main className="staff-dashboard-content">
          <section className="staff-welcome">
            <div>
              <span className="section-tag">STAFF PORTAL</span>
              <h1>Welcome, {user?.full_name}!</h1>
              <p>
                Review student appointment requests and manage your department
                queue.
              </p>
              <div className="live-connection-label">
                <Radio size={15} />
                Live queue updates enabled
              </div>
            </div>

            <div className="staff-welcome-icon">
              <Building2 size={38} />
            </div>
          </section>

          <DashboardAlerts error={error} success={success} />

          <section className="staff-stats">
            <div className="staff-stat-card">
              <div className="staff-stat-icon blue-stat">
                <Users size={23} />
              </div>
              <div>
                <span>Total Queue Entries</span>
                <h2>{staffQueue.length}</h2>
              </div>
            </div>

            <div className="staff-stat-card">
              <div className="staff-stat-icon orange-stat">
                <Clock size={23} />
              </div>
              <div>
                <span>Waiting</span>
                <h2>{waitingCount}</h2>
              </div>
            </div>

            <div className="staff-stat-card">
              <div className="staff-stat-icon purple-stat">
                <PhoneCall size={23} />
              </div>
              <div>
                <span>Currently Called</span>
                <h2>{calledCount}</h2>
              </div>
            </div>

            <div className="staff-stat-card">
              <div className="staff-stat-icon green-stat">
                <CheckCircle2 size={23} />
              </div>
              <div>
                <span>Served</span>
                <h2>{servedCount}</h2>
              </div>
            </div>
          </section>

          <section className="staff-panel">
            <div className="staff-panel-heading">
              <div>
                <span className="section-tag">APPOINTMENT APPROVAL</span>
                <h2>
                  Pending Appointment Requests
                  {pendingRequests.length > 0 && (
                    <span className="pending-count-badge">
                      {pendingRequests.length}
                    </span>
                  )}
                </h2>
                <p>
                  Review requests and approve or reject student appointments.
                </p>
              </div>

              <button
                className="refresh-button"
                onClick={loadStaffData}
                disabled={staffLoading || staffActionLoading}
                title="Refresh requests"
              >
                <RefreshCw size={18} />
              </button>
            </div>

            {staffLoading ? (
              <div className="dashboard-empty">
                Loading appointment requests...
              </div>
            ) : pendingRequests.length === 0 ? (
              <div className="dashboard-empty">
                <ClipboardList size={36} />
                <h3>No pending requests</h3>
                <p>New student appointment requests will appear here.</p>
              </div>
            ) : (
              <div className="staff-table-wrapper">
                <table className="staff-queue-table">
                  <thead>
                    <tr>
                      <th>Student</th>
                      <th>Department</th>
                      <th>Purpose</th>
                      <th>Appointment Time</th>
                      <th>Status</th>
                      <th>Actions</th>
                    </tr>
                  </thead>

                  <tbody>
                    {pendingRequests.map((request) => (
                      <tr key={request.appointment_id}>
                        <td>
                          <div className="staff-student-name">
                            <UserRound size={16} />
                            <span>{request.student_name}</span>
                          </div>
                          <small>{request.student_email}</small>
                        </td>

                        <td>{request.department_name}</td>

                        <td>{request.purpose || "Not specified"}</td>

                        <td>
                          {request.appointment_time
                            ? new Date(
                                request.appointment_time,
                              ).toLocaleString()
                            : "—"}
                        </td>

                        <td>
                          <span className="appointment-status status-booked">
                            Pending
                          </span>
                        </td>

                        <td>
                          <div className="staff-row-actions">
                            <button
                              className="serve-button"
                              onClick={() =>
                                handleApproveAppointment(request.appointment_id)
                              }
                              disabled={staffActionLoading}
                            >
                              <CheckCircle2 size={15} />
                              Approve
                            </button>

                            <button
                              className="skip-button"
                              onClick={() =>
                                handleRejectAppointment(request.appointment_id)
                              }
                              disabled={staffActionLoading}
                            >
                              <XCircle size={15} />
                              Reject
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

            )}
          </section>

          <section className="staff-panel">
            <div className="staff-panel-heading">
              <div>
                <span className="section-tag">QUEUE CONTROL</span>
                <h2>Department Queue</h2>
                <p>Call the next student and update their queue status.</p>
              </div>

              <button
                className="refresh-button"
                onClick={loadStaffData}
                disabled={staffLoading || staffActionLoading}
                title="Refresh queue"
              >
                <RefreshCw size={18} />
              </button>
            </div>

            <div className="staff-queue-action">
              <div>
                <h3>Ready for the next student?</h3>
                <p>
                  The next waiting student in your department will be called.
                </p>
              </div>

              <button
                className="call-next-button"
                onClick={handleCallNext}
                disabled={
                  staffActionLoading || staffLoading || waitingCount === 0
                }
              >
                <PhoneCall size={18} />
                {staffActionLoading ? "Processing..." : "Call Next Student"}
              </button>
            </div>

            {staffLoading ? (
              <div className="dashboard-empty">Loading department queue...</div>
            ) : staffQueue.length === 0 ? (
              <div className="dashboard-empty">
                <ClipboardList size={36} />
                <h3>No queue entries found</h3>
                <p>Approved student appointments will appear here.</p>
              </div>
            ) : (
              <div className="staff-table-wrapper">
                <table className="staff-queue-table">
                  <thead>
                    <tr>
                      <th>Token</th>
                      <th>Student</th>
                      <th>Purpose</th>
                      <th>Appointment</th>
                      <th>Queue Status</th>
                      <th>Actions</th>
                    </tr>
                  </thead>

                  <tbody>
                    {staffQueue.map((item, index) => {
                      const status = getQueueStatus(item);
                      const queueId = getQueueId(item);
                      const tokenNumber = getTokenNumber(item);

                      return (
                        <tr key={queueId || index}>
                          <td>
                            <strong className="staff-token">
                              #{tokenNumber}
                            </strong>
                          </td>

                          <td>
                            <div className="staff-student-name">
                              <UserRound size={16} />
                              <span>{getStudentName(item)}</span>
                            </div>
                            <small>
                              {item.student_email || item.email || ""}
                            </small>
                          </td>

                          <td>{item.purpose || "Not specified"}</td>

                          <td>
                            {item.appointment_time
                              ? new Date(item.appointment_time).toLocaleString()
                              : "—"}
                          </td>

                          <td>
                            <span
                              className={`appointment-status ${getStatusClass(
                                status,
                              )}`}
                            >
                              {status}
                            </span>
                          </td>

                          <td>
                            <div className="staff-row-actions">
                              {status === "called" && (
                                <button
                                  className="serve-button"
                                  onClick={() =>
                                    handleQueueStatus(queueId, "served")
                                  }
                                  disabled={staffActionLoading}
                                >
                                  <UserCheck size={15} />
                                  Served
                                </button>
                              )}

                              {status === "waiting" && (
                                <button
                                  className="skip-button"
                                  onClick={() =>
                                    handleQueueStatus(queueId, "skipped")
                                  }
                                  disabled={staffActionLoading}
                                >
                                  <SkipForward size={15} />
                                  Skip
                                </button>
                              )}

                              {status === "served" && (
                                <span className="staff-done-label">
                                  <CheckCircle2 size={15} />
                                  Completed
                                </span>
                              )}

                              {status === "skipped" && (
                                <span className="staff-skipped-label">
                                  Skipped
                                </span>
                              )}
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </section>

          <footer className="student-dashboard-footer">
            QueueLess — University Queue Management System
          </footer>
        </main>
      </div>
  );
}

export default StaffDashboard;
