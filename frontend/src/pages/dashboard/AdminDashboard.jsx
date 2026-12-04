import { useCallback, useEffect, useState } from "react";
import { useSelector } from "react-redux";
import { toast } from "react-toastify";
import {
  Building2,
  CalendarDays,
  ClipboardList,
  LayoutDashboard,
  ShieldCheck,
  UserCog,
  Users,
} from "lucide-react";

import api from "../../services/api";
import DashboardAlerts from "../../components/dashboard/DashboardAlerts";
import { ConfirmDialog } from "../../components/ui";
import StaffShell from "../../components/staff/StaffShell";
import AdminOverview from "../../components/admin/AdminOverview";
import UserManagement from "../../components/admin/UserManagement";
import StaffManagement from "../../components/admin/StaffManagement";
import PendingRequests from "../../components/admin/PendingRequests";
import AppointmentManagement from "../../components/admin/AppointmentManagement";
import { SectionError } from "../../components/admin/AdminParts";
import { formatDateTime } from "../../utils/format";
import { formatStatusLabel } from "../../utils/status";
import "../../components/admin/admin.css";

// In-page anchors only (no routes). The ids match the sections rendered below.
const NAV_ITEMS = [
  { id: "ad-overview", label: "Overview", icon: <LayoutDashboard size={18} /> },
  { id: "ad-users", label: "Users", icon: <Users size={18} /> },
  { id: "ad-staff", label: "Staff", icon: <UserCog size={18} /> },
  { id: "ad-pending", label: "Pending Requests", icon: <ClipboardList size={18} /> },
  { id: "ad-appointments", label: "Appointments", icon: <CalendarDays size={18} /> },
];

const SHELL_LABELS = {
  portalName: "Admin Portal",
  roleLabel: "Administrator",
  navLabel: "Admin sections",
};

// What each appointment status change does on the server (see
// updateAppointmentStatus in adminController). Statuses not listed here are
// applied without a confirmation.
const STATUS_CHANGE_WARNINGS = {
  cancelled:
    "If this appointment has a waiting or called queue token, the token will be skipped.",
  no_show:
    "If this appointment has a waiting or called queue token, the token will be skipped.",
  completed:
    "If this appointment has a waiting or called queue token, the token will be marked as served.",
};

function AdminDashboard() {
  const { user } = useSelector((state) => state.auth);

  // Data loaded from the existing admin endpoints
  const [departments, setDepartments] = useState([]);
  const [pendingRequests, setPendingRequests] = useState([]);
  const [adminStats, setAdminStats] = useState(null);
  const [adminUsers, setAdminUsers] = useState([]);
  const [adminStaff, setAdminStaff] = useState([]);
  const [adminAppointments, setAdminAppointments] = useState([]);

  // Loading state: `loading` is the very first load only. Later refreshes
  // (including the one after every action) set `refreshing` instead, so the
  // page never flashes back to skeletons.
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [loadError, setLoadError] = useState("");
  const [lastUpdated, setLastUpdated] = useState(null);

  // Per-action loading state
  const [staffActionLoading, setStaffActionLoading] = useState(false);
  const [userActionLoading, setUserActionLoading] = useState(false);
  const [departmentActionLoading, setDepartmentActionLoading] = useState(null);
  const [appointmentActionLoading, setAppointmentActionLoading] = useState(null);

  // The confirmation dialog currently open, or null:
  //   { type: "role", user, role } | { type: "delete", user }
  //   { type: "reject", request }  | { type: "status", appointment, status }
  const [dialog, setDialog] = useState(null);

  // ---------------- ADMIN DATA ----------------

  // Admin loads pending requests from ALL departments.
  // No department_id query parameter is required.
  const fetchAdminData = useCallback(async () => {
    const [
      pendingResponse,
      statsResponse,
      usersResponse,
      staffResponse,
      departmentsResponse,
      appointmentsResponse,
    ] = await Promise.all([
      api.get("/staff/pending-appointments"),
      api.get("/admin/dashboard"),
      api.get("/admin/users"),
      api.get("/admin/staff"),
      api.get("/appointments/departments"),
      api.get("/admin/appointments"),
    ]);

    return {
      pendingRequests: pendingResponse.data.requests || [],
      stats: statsResponse.data.stats || null,
      users: usersResponse.data.users || [],
      staff: staffResponse.data.staff || [],
      departments: departmentsResponse.data.departments || [],
      appointments: appointmentsResponse.data.appointments || [],
    };
  }, []);

  const applyAdminData = useCallback((data) => {
    setPendingRequests(data.pendingRequests);
    setAdminStats(data.stats);
    setAdminUsers(data.users);
    setAdminStaff(data.staff);
    setDepartments(data.departments);
    setAdminAppointments(data.appointments);
    setLastUpdated(new Date());
  }, []);

  // Reloads everything without showing the first-load skeletons.
  const refreshAdminData = useCallback(async () => {
    try {
      setRefreshing(true);
      setLoadError("");

      applyAdminData(await fetchAdminData());
    } catch (err) {
      setLoadError(
        err.response?.data?.message || "Failed to load admin dashboard data.",
      );
    } finally {
      setRefreshing(false);
    }
  }, [fetchAdminData, applyAdminData]);

  // ---------------- ADMIN ACTIONS ----------------
  // The API calls below are unchanged. Feedback now uses toasts (the app-wide
  // ToastContainer), so it stays visible wherever on the long page the admin is.

  const handleAssignStaffDepartment = async (staffId, departmentId) => {
    try {
      setDepartmentActionLoading(staffId);

      const response = await api.patch(`/admin/users/${staffId}/department`, {
        department_id:
          departmentId === null || departmentId === ""
            ? null
            : Number(departmentId),
      });

      toast.success(
        response.data.message || "Staff department updated successfully.",
      );

      // Refresh the staff list so the saved department is displayed.
      try {
        const staffResponse = await api.get("/admin/staff");
        setAdminStaff(staffResponse.data.staff || []);
      } catch {
        toast.error(
          "Department was saved, but the staff list could not be refreshed. Please refresh the page.",
        );
      }
    } catch (err) {
      toast.error(
        err.response?.data?.message || "Unable to update staff department.",
      );
    } finally {
      setDepartmentActionLoading(null);
    }
  };

  const handleUpdateUserRole = async (userId, newRole) => {
    try {
      setUserActionLoading(true);

      const response = await api.patch(`/admin/users/${userId}/role`, {
        role: newRole,
      });

      toast.success(response.data.message || "User role updated successfully.");

      await refreshAdminData();
    } catch (err) {
      toast.error(err.response?.data?.message || "Unable to update user role.");
    } finally {
      setUserActionLoading(false);
    }
  };

  const handleDeleteUser = async (userId) => {
    try {
      setUserActionLoading(true);

      const response = await api.delete(`/admin/users/${userId}`);

      toast.success(response.data.message || "User deleted successfully.");

      await refreshAdminData();
    } catch (err) {
      toast.error(err.response?.data?.message || "Unable to delete user.");
    } finally {
      setUserActionLoading(false);
    }
  };

  // Admin updates an appointment status
  const handleAdminAppointmentStatus = async (appointmentId, status) => {
    try {
      setAppointmentActionLoading(appointmentId);

      const response = await api.patch(
        `/admin/appointments/${appointmentId}/status`,
        { status },
      );

      toast.success(
        response.data.message || "Appointment status updated successfully.",
      );

      await refreshAdminData();
    } catch (err) {
      toast.error(
        err.response?.data?.message || "Failed to update appointment status.",
      );
    } finally {
      setAppointmentActionLoading(null);
    }
  };

  const handleAdminApprove = async (appointmentId) => {
    try {
      setStaffActionLoading(true);

      const response = await api.patch(
        `/staff/appointments/${appointmentId}/approve`,
      );

      toast.success(
        response.data.message || "Appointment approved successfully!",
      );

      await refreshAdminData();
    } catch (err) {
      toast.error(err.response?.data?.message || "Unable to approve appointment.");
    } finally {
      setStaffActionLoading(false);
    }
  };

  const handleAdminReject = async (appointmentId) => {
    try {
      setStaffActionLoading(true);

      const response = await api.patch(
        `/staff/appointments/${appointmentId}/reject`,
      );

      toast.success(
        response.data.message || "Appointment request rejected successfully.",
      );

      await refreshAdminData();
    } catch (err) {
      toast.error(err.response?.data?.message || "Unable to reject appointment.");
    } finally {
      setStaffActionLoading(false);
    }
  };

  // ---------------- CONFIRMATIONS ----------------

  const requestRoleChange = (targetUser, newRole) => {
    if (newRole === targetUser.role) return;
    setDialog({ type: "role", user: targetUser, role: newRole });
  };

  const requestDeleteUser = (targetUser) =>
    setDialog({ type: "delete", user: targetUser });

  const requestRejectAppointment = (request) =>
    setDialog({ type: "reject", request });

  const requestStatusChange = (appointment, newStatus) => {
    const current = appointment.appointment_status || appointment.status;
    if (newStatus === current) return;

    // Changes that touch the queue are confirmed; the rest apply directly.
    if (STATUS_CHANGE_WARNINGS[newStatus]) {
      setDialog({ type: "status", appointment, status: newStatus });
    } else {
      handleAdminAppointmentStatus(appointment.appointment_id, newStatus);
    }
  };

  const closeDialog = () => setDialog(null);

  const confirmDialog = async () => {
    if (!dialog) return;

    switch (dialog.type) {
      case "role":
        await handleUpdateUserRole(dialog.user.id, dialog.role);
        break;
      case "delete":
        await handleDeleteUser(dialog.user.id);
        break;
      case "reject":
        await handleAdminReject(dialog.request.appointment_id);
        break;
      case "status":
        await handleAdminAppointmentStatus(
          dialog.appointment.appointment_id,
          dialog.status,
        );
        break;
      default:
        break;
    }

    setDialog(null);
  };

  const getDialogProps = () => {
    switch (dialog?.type) {
      case "role": {
        const involvesAdmin =
          dialog.role === "admin" || dialog.user.role === "admin";

        return {
          title: "Change user role?",
          description: `Change ${dialog.user.full_name} from ${formatStatusLabel(dialog.user.role)} to ${formatStatusLabel(dialog.role)}? This changes what they can access in QueueLess.${involvesAdmin ? " Administrators have full access to this dashboard." : ""}`,
          confirmLabel: "Change role",
          tone: involvesAdmin ? "danger" : "default",
          loading: userActionLoading,
          details: [
            ["Name", dialog.user.full_name],
            ["Email", dialog.user.email],
          ],
        };
      }
      case "delete":
        return {
          title: "Delete user?",
          description:
            "Are you sure you want to delete this user? This action cannot be undone.",
          confirmLabel: "Delete user",
          tone: "danger",
          loading: userActionLoading,
          details: [
            ["Name", dialog.user.full_name],
            ["Email", dialog.user.email],
            ["Role", formatStatusLabel(dialog.user.role)],
          ],
        };
      case "reject":
        return {
          title: "Reject appointment request?",
          description: "Are you sure you want to reject this appointment request?",
          confirmLabel: "Reject request",
          tone: "danger",
          loading: staffActionLoading,
          details: [
            ["Student", dialog.request.student_name],
            ["Department", dialog.request.department_name],
            ["Time", formatDateTime(dialog.request.appointment_time)],
          ],
        };
      case "status":
        return {
          title: `Mark appointment as ${formatStatusLabel(dialog.status).toLowerCase()}?`,
          description: STATUS_CHANGE_WARNINGS[dialog.status],
          confirmLabel: `Mark as ${formatStatusLabel(dialog.status).toLowerCase()}`,
          tone: dialog.status === "completed" ? "default" : "danger",
          loading:
            appointmentActionLoading === dialog.appointment.appointment_id,
          details: [
            ["Student", dialog.appointment.student_name],
            ["Department", dialog.appointment.department_name],
            ["Time", formatDateTime(dialog.appointment.appointment_time)],
          ],
        };
      default:
        return null;
    }
  };

  // ---------------- LOAD DASHBOARD ----------------

  useEffect(() => {
    if (user?.role !== "admin") return undefined;

    let cancelled = false;

    const loadInitialData = async () => {
      try {
        const data = await fetchAdminData();

        if (!cancelled) applyAdminData(data);
      } catch (err) {
        if (!cancelled) {
          setLoadError(
            err.response?.data?.message ||
              "Failed to load admin dashboard data.",
          );
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    loadInitialData();

    return () => {
      cancelled = true;
    };
  }, [user?.role, fetchAdminData, applyAdminData]);

  // ---------------- RENDER ----------------

  const dialogProps = getDialogProps();

  // The first load failed, so there is nothing to show yet: one retry card
  // replaces the sections. If a later refresh fails the old data stays on
  // screen and the message appears as a banner instead.
  const firstLoadFailed = !loading && !lastUpdated && Boolean(loadError);

  return (
    <StaffShell navItems={NAV_ITEMS} {...SHELL_LABELS}>
      <section
        id="ad-overview"
        className="sd-overview"
        aria-labelledby="ad-welcome-title"
      >
        <div className="sd-welcome">
          <div>
            <span className="sd-welcome__eyebrow">ADMIN PORTAL</span>
            <h1 className="sd-welcome__title" id="ad-welcome-title">
              Welcome, {user?.full_name}!
            </h1>
            <p className="sd-welcome__text">
              Manage users, staff and appointment requests across all
              university departments.
            </p>
            <p className="ad-welcome__access">
              <Building2 size={15} aria-hidden="true" />
              Administrator access
            </p>
          </div>

          <span className="sd-welcome__icon" aria-hidden="true">
            <ShieldCheck size={34} />
          </span>
        </div>

        <DashboardAlerts error={firstLoadFailed ? "" : loadError} />

        {firstLoadFailed ? (
          <SectionError
            message={loadError}
            onRetry={refreshAdminData}
            retrying={refreshing}
          />
        ) : (
          <AdminOverview
            stats={adminStats}
            appointments={adminAppointments}
            staff={adminStaff}
            pendingCount={pendingRequests.length}
            loading={loading}
            refreshing={refreshing}
            lastUpdated={lastUpdated}
            onRefresh={refreshAdminData}
          />
        )}
      </section>

      {!firstLoadFailed && (
        <>
          <UserManagement
            users={adminUsers}
            currentUserId={user?.id}
            loading={loading}
            refreshing={refreshing}
            actionLoading={userActionLoading}
            onRefresh={refreshAdminData}
            onRequestRoleChange={requestRoleChange}
            onRequestDelete={requestDeleteUser}
          />

          <StaffManagement
            staff={adminStaff}
            departments={departments}
            loading={loading}
            refreshing={refreshing}
            savingStaffId={departmentActionLoading}
            onRefresh={refreshAdminData}
            onAssignDepartment={handleAssignStaffDepartment}
          />

          <PendingRequests
            requests={pendingRequests}
            loading={loading}
            refreshing={refreshing}
            actionLoading={staffActionLoading}
            onRefresh={refreshAdminData}
            onApprove={handleAdminApprove}
            onRequestReject={requestRejectAppointment}
          />

          <AppointmentManagement
            appointments={adminAppointments}
            loading={loading}
            refreshing={refreshing}
            updatingId={appointmentActionLoading}
            onRefresh={refreshAdminData}
            onRequestStatusChange={requestStatusChange}
          />
        </>
      )}

      <ConfirmDialog
        open={dialog !== null}
        title={dialogProps?.title}
        description={dialogProps?.description}
        confirmLabel={dialogProps?.confirmLabel}
        tone={dialogProps?.tone}
        loading={dialogProps?.loading}
        onConfirm={confirmDialog}
        onCancel={closeDialog}
      >
        {dialogProps?.details && (
          <dl className="ad-dialog-details">
            {dialogProps.details.map(([label, value]) => (
              <div key={label}>
                <dt>{label}</dt>
                <dd>{value || "—"}</dd>
              </div>
            ))}
          </dl>
        )}
      </ConfirmDialog>

      <footer className="sd-footer">
        QueueLess — University Queue Management System
      </footer>
    </StaffShell>
  );
}

export default AdminDashboard;
