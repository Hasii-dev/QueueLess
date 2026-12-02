import { useCallback, useEffect, useState } from "react";
import { useSelector } from "react-redux";
import {
  Activity,
  UserRound,
  CalendarDays,
  Clock,
  CheckCircle2,
  XCircle,
  RefreshCw,
  Users,
  PhoneCall,
  SkipForward,
  Building2,
  ClipboardList,
} from "lucide-react";

import api from "../../services/api";
import DashboardHeader from "../../components/dashboard/DashboardHeader";
import DashboardAlerts from "../../components/dashboard/DashboardAlerts";

function AdminDashboard() {
  const { user } = useSelector((state) => state.auth);

  // Pending requests (all departments) and departments list
  const [departments, setDepartments] = useState([]);
  const [pendingRequests, setPendingRequests] = useState([]);
  const [staffLoading, setStaffLoading] = useState(false);
  const [staffActionLoading, setStaffActionLoading] = useState(false);
  // Admin dashboard statistics
  const [adminStats, setAdminStats] = useState(null);
  const [adminUsers, setAdminUsers] = useState([]);
  const [userActionLoading, setUserActionLoading] = useState(false);
  const [adminStaff, setAdminStaff] = useState([]);
  const [departmentActionLoading, setDepartmentActionLoading] = useState(null);
  // Admin all appointments management
  const [adminAppointments, setAdminAppointments] = useState([]);
  const [appointmentFilter, setAppointmentFilter] = useState("all");
  const [appointmentActionLoading, setAppointmentActionLoading] = useState(null);
  const [appointmentSearch, setAppointmentSearch] = useState("");
  // Admin appointments pagination
  const [currentAppointmentPage, setCurrentAppointmentPage] = useState(1);
  const appointmentsPerPage = 10;
  const [userSearch, setUserSearch] = useState("");
  const [currentUserPage, setCurrentUserPage] = useState(1);
  const usersPerPage = 10;

  // Shared state
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  // ---------------- ADMIN DATA + ACTIONS ----------------

  // Admin loads pending requests from ALL departments.
  // No department_id query parameter is required.

const loadAdminData = useCallback(async () => {
  try {
    setStaffLoading(true);
    setError("");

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

    setPendingRequests(pendingResponse.data.requests || []);
    setAdminStats(statsResponse.data.stats || null);
    setAdminUsers(usersResponse.data.users || []);
    setAdminStaff(staffResponse.data.staff || []);
    setDepartments(departmentsResponse.data.departments || []);
    setAdminAppointments(appointmentsResponse.data.appointments || []);

  } catch (err) {
    setError(
      err.response?.data?.message ||
        "Failed to load admin dashboard data."
    );
  } finally {
    setStaffLoading(false);
  }
}, []);

const handleAssignStaffDepartment = async (staffId, departmentId) => {
  try {
    setDepartmentActionLoading(staffId);
    setError("");
    setSuccess("");

    const response = await api.patch(`/admin/users/${staffId}/department`, {
      department_id:
        departmentId === null || departmentId === ""
          ? null
          : Number(departmentId),
    });

    setSuccess(
      response.data.message || "Staff department updated successfully.",
    );

    // Refresh the staff list so the saved department is displayed.
    try {
      const staffResponse = await api.get("/admin/staff");
      setAdminStaff(staffResponse.data.staff || []);
    } catch (refreshError) {
      setError(
        "Department was saved, but the staff list could not be refreshed. Please refresh the page.",
      );
    }
  } catch (err) {
    setError(
      err.response?.data?.message || "Unable to update staff department.",
    );
  } finally {
    setDepartmentActionLoading(null);
  }
};

const handleUpdateUserRole = async (userId, newRole) => {
  try {
    setUserActionLoading(true);
    setError("");
    setSuccess("");

    const response = await api.patch(
      `/admin/users/${userId}/role`,
      { role: newRole },
    );

    setSuccess(response.data.message || "User role updated successfully.");

    await loadAdminData();
  } catch (err) {
    setError(
      err.response?.data?.message || "Unable to update user role.",
    );
  } finally {
    setUserActionLoading(false);
  }
};

const handleDeleteUser = async (userId) => {
  const confirmed = window.confirm(
    "Are you sure you want to delete this user? This action cannot be undone.",
  );

  if (!confirmed) return;

  try {
    setUserActionLoading(true);
    setError("");
    setSuccess("");

    const response = await api.delete(`/admin/users/${userId}`);

    setSuccess(response.data.message || "User deleted successfully.");

    await loadAdminData();
  } catch (err) {
    setError(
      err.response?.data?.message || "Unable to delete user.",
    );
  } finally {
    setUserActionLoading(false);
  }
};

// Admin updates an appointment status
const handleAdminAppointmentStatus = async (appointmentId, status) => {
  try {
    setAppointmentActionLoading(appointmentId);
    setError("");
    setSuccess("");

    const response = await api.patch(
      `/admin/appointments/${appointmentId}/status`,
      { status }
    );

    setSuccess(response.data.message || "Appointment status updated successfully.");

    await loadAdminData();
  } catch (err) {
    setError(
      err.response?.data?.message ||
        "Failed to update appointment status."
    );
  } finally {
    setAppointmentActionLoading(null);
  }
};

// Filter registered users by name, email, or ID
const filteredAdminUsers = adminUsers.filter((user) => {
  const search = userSearch.toLowerCase().trim();

  return (
    !search ||
    String(user.id || "").includes(search) ||
    (user.full_name || "").toLowerCase().includes(search) ||
    (user.email || "").toLowerCase().includes(search)
  );
});

// Admin users pagination logic
const totalUserPages = Math.ceil(
  filteredAdminUsers.length / usersPerPage
);

const paginatedAdminUsers = filteredAdminUsers.slice(
  (currentUserPage - 1) * usersPerPage,
  currentUserPage * usersPerPage
);

// Filter admin appointments by status
const filteredAdminAppointments = adminAppointments.filter(
  (appointment) => {
    const status =
      appointment.appointment_status || appointment.status || "";

    const matchesStatus =
      appointmentFilter === "all" ||
      status.toLowerCase() === appointmentFilter;

    const search = appointmentSearch.toLowerCase().trim();

    const matchesSearch =
      !search ||
      String(appointment.appointment_id || "").includes(search) ||
      (appointment.student_name || "").toLowerCase().includes(search) ||
      (appointment.student_email || "").toLowerCase().includes(search) ||
      (appointment.department_name || "").toLowerCase().includes(search);

    return matchesStatus && matchesSearch;
  }
);

// Admin appointments pagination logic
const totalAppointmentPages = Math.ceil(
  filteredAdminAppointments.length / appointmentsPerPage
);

const paginatedAdminAppointments = filteredAdminAppointments.slice(
  (currentAppointmentPage - 1) * appointmentsPerPage,
  currentAppointmentPage * appointmentsPerPage
);

// Reset pagination when search or filter changes
useEffect(() => {
  setCurrentAppointmentPage(1);
}, [appointmentFilter, appointmentSearch]);

useEffect(() => {
  setCurrentUserPage(1);
}, [userSearch]);

  const handleAdminApprove = async (appointmentId) => {
    try {
      setStaffActionLoading(true);
      setError("");
      setSuccess("");

      const response = await api.patch(
        `/staff/appointments/${appointmentId}/approve`,
      );

      setSuccess(response.data.message || "Appointment approved successfully!");

      await loadAdminData();
    } catch (err) {
      setError(err.response?.data?.message || "Unable to approve appointment.");
    } finally {
      setStaffActionLoading(false);
    }
  };

  const handleAdminReject = async (appointmentId) => {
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

      await loadAdminData();
    } catch (err) {
      setError(err.response?.data?.message || "Unable to reject appointment.");
    } finally {
      setStaffActionLoading(false);
    }
  };

  // ---------------- LOAD DASHBOARD ----------------

  useEffect(() => {
    if (user?.role === "admin") {
      loadAdminData();
    }
  }, [user?.role, loadAdminData]);

  return (
      <div className="staff-dashboard">
        <DashboardHeader />

        <main className="staff-dashboard-content">
          <section className="staff-welcome">
            <div>
              <span className="section-tag">ADMIN PORTAL</span>
              <h1>Welcome, {user?.full_name}!</h1>
              <p>
                Manage student appointment requests across all university
                departments.
              </p>
              <div className="live-connection-label">
                <Building2 size={15} />
                Administrator access
              </div>
            </div>

            <div className="staff-welcome-icon">
              <Activity size={38} />
            </div>
          </section>

          <DashboardAlerts error={error} success={success} />

          <section className="staff-stats">
            <div className="staff-stat-card">
              <div className="staff-stat-icon blue-stat">
                <Users size={23} />
              </div>
              <div>
                <span>Total Users</span>
                <h2>{adminStats?.total_users ?? 0}</h2>
              </div>
            </div>

            <div className="staff-stat-card">
              <div className="staff-stat-icon purple-stat">
                <UserRound size={23} />
              </div>
              <div>
                <span>Total Students</span>
                <h2>{adminStats?.total_students ?? 0}</h2>
              </div>
            </div>

            <div className="staff-stat-card">
              <div className="staff-stat-icon green-stat">
                <Users size={23} />
              </div>
              <div>
                <span>Total Staff</span>
                <h2>{adminStats?.total_staff ?? 0}</h2>
              </div>
            </div>

            <div className="staff-stat-card">
              <div className="staff-stat-icon orange-stat">
                <Building2 size={23} />
              </div>
              <div>
                <span>Departments</span>
                <h2>{adminStats?.total_departments ?? 0}</h2>
              </div>
            </div>

            <div className="staff-stat-card">
              <div className="staff-stat-icon blue-stat">
                <CalendarDays size={23} />
              </div>
              <div>
                <span>Total Appointments</span>
                <h2>{adminStats?.total_appointments ?? 0}</h2>
              </div>
            </div>

            <div className="staff-stat-card">
              <div className="staff-stat-icon orange-stat">
                <Clock size={23} />
              </div>
              <div>
                <span>Booked</span>
                <h2>{adminStats?.booked_appointments ?? 0}</h2>
              </div>
            </div>

            <div className="staff-stat-card">
              <div className="staff-stat-icon green-stat">
                <CheckCircle2 size={23} />
              </div>
              <div>
                <span>Completed</span>
                <h2>{adminStats?.completed_appointments ?? 0}</h2>
              </div>
            </div>

            <div className="staff-stat-card">
              <div className="staff-stat-icon purple-stat">
                <XCircle size={23} />
              </div>
              <div>
                <span>Cancelled</span>
                <h2>{adminStats?.cancelled_appointments ?? 0}</h2>
              </div>
            </div>

            <div className="staff-stat-card">
              <div className="staff-stat-icon orange-stat">
                <Clock size={23} />
              </div>
              <div>
                <span>Waiting Tokens</span>
                <h2>{adminStats?.waiting_tokens ?? 0}</h2>
              </div>
            </div>

            <div className="staff-stat-card">
              <div className="staff-stat-icon purple-stat">
                <PhoneCall size={23} />
              </div>
              <div>
                <span>Called Tokens</span>
                <h2>{adminStats?.called_tokens ?? 0}</h2>
              </div>
            </div>

            <div className="staff-stat-card">
              <div className="staff-stat-icon green-stat">
                <CheckCircle2 size={23} />
              </div>
              <div>
                <span>Served Tokens</span>
                <h2>{adminStats?.served_tokens ?? 0}</h2>
              </div>
            </div>

            <div className="staff-stat-card">
              <div className="staff-stat-icon blue-stat">
                <SkipForward size={23} />
              </div>
              <div>
                <span>Skipped Tokens</span>
                <h2>{adminStats?.skipped_tokens ?? 0}</h2>
              </div>
            </div>
          </section>

          <section className="staff-panel">
  <div className="staff-panel-heading">
    <div>
      <span className="section-tag">USER MANAGEMENT</span>
      <h2>
        All Registered Users
        {adminUsers.length > 0 && (
          <span className="pending-count-badge">
            {adminUsers.length}
          </span>
        )}
      </h2>
      <p>View users, manage their roles, and remove accounts.</p>
    </div>

    <input
  type="text"
  className="admin-department-select"
  placeholder="Search by student, email, department or ID..."
  value={userSearch}
onChange={(e) => setUserSearch(e.target.value)}
/>

    <button
      className="refresh-button"
      onClick={loadAdminData}
      disabled={staffLoading || userActionLoading}
      title="Refresh users"
    >
      <RefreshCw size={18} />
    </button>
  </div>

  {staffLoading ? (
    <div className="dashboard-empty">Loading users...</div>
  ) : adminUsers.length === 0 ? (
    <div className="dashboard-empty">
      <Users size={36} />
      <h3>No users found</h3>
      <p>Registered users will appear here.</p>
    </div>
  ) : (
    <div className="staff-table-wrapper">
      <table className="staff-queue-table">
        <thead>
          <tr>
            <th>Name</th>
            <th>Email</th>
            <th>Phone</th>
            <th>Role</th>
            <th>Actions</th>
          </tr>
        </thead>

        <tbody>
          {paginatedAdminUsers.map((adminUser) => (
            <tr key={adminUser.id}>
              <td>
                <div className="staff-student-name">
                  <UserRound size={16} />
                  <span>{adminUser.full_name}</span>
                </div>
              </td>

              <td>{adminUser.email}</td>

              <td>{adminUser.phone || "—"}</td>

              <td>
                <select
                  value={adminUser.role}
                  onChange={(e) =>
                    handleUpdateUserRole(
                      adminUser.id,
                      e.target.value,
                    )
                  }
                  disabled={
                    userActionLoading ||
                    adminUser.id === user?.id
                  }
                  aria-label={`Role for ${adminUser.full_name}`}
                >
                  <option value="student">Student</option>
                  <option value="staff">Staff</option>
                  <option value="admin">Admin</option>
                </select>
              </td>

              <td>
                {adminUser.id === user?.id ? (
                  <span className="staff-done-label">
                    Current Account
                  </span>
                ) : (
                  <button
                    className="skip-button"
                    onClick={() => handleDeleteUser(adminUser.id)}
                    disabled={userActionLoading}
                  >
                    <XCircle size={15} />
                    Delete
                  </button>
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      <div className="staff-pagination">
  <button
    type="button"
    className="pagination-button"
    onClick={() =>
      setCurrentUserPage((page) => Math.max(page - 1, 1))
    }
    disabled={currentUserPage === 1}
  >
    Previous
  </button>

  <span>
    Page {currentUserPage} of {Math.max(totalUserPages, 1)}
  </span>

  <button
    type="button"
    className="pagination-button"
    onClick={() =>
      setCurrentUserPage((page) =>
        Math.min(page + 1, totalUserPages)
      )
    }
    disabled={
      currentUserPage >= totalUserPages ||
      totalUserPages === 0
    }
  >
    Next
  </button>
</div>
    </div>
  )}
</section>

          <section className="staff-panel">
            <div className="staff-panel-heading">
              <div>
                <span className="section-tag">STAFF DEPARTMENT ASSIGNMENT</span>
                <h2>Manage Staff Departments</h2>
                <p>Assign each staff member to a department or remove their current assignment.</p>
              </div>

              <button
                className="refresh-button"
                onClick={loadAdminData}
                disabled={staffLoading || departmentActionLoading !== null}
                title="Refresh staff list"
              >
                <RefreshCw size={18} />
              </button>
            </div>

            {staffLoading ? (
              <div className="dashboard-empty">Loading staff members...</div>
            ) : adminStaff.length === 0 ? (
              <div className="dashboard-empty">
                <Users size={36} />
                <h3>No staff members found</h3>
                <p>Registered staff accounts will appear here.</p>
              </div>
            ) : (
              <div className="staff-table-wrapper">
                <table className="staff-queue-table admin-staff-table">
                  <thead>
                    <tr>
                      <th>Name</th>
                      <th>Email</th>
                      <th>Phone</th>
                      <th>Assigned Department</th>
                    </tr>
                  </thead>
                  <tbody>
                    {adminStaff.map((staffMember) => (
                      <tr key={staffMember.id}>
                        <td>
                          <div className="staff-student-name">
                            <UserRound size={16} />
                            <span>{staffMember.full_name}</span>
                          </div>
                        </td>
                        <td>{staffMember.email}</td>
                        <td>{staffMember.phone || "—"}</td>
                        <td>
                          <div className="admin-department-controls">
                            <select
                              className="admin-department-select"
                              value={staffMember.department_id ?? ""}
                              onChange={(e) =>
                                handleAssignStaffDepartment(
                                  staffMember.id,
                                  e.target.value,
                                )
                              }
                              disabled={departmentActionLoading !== null}
                              aria-label={`Department for ${staffMember.full_name}`}
                            >
                              <option value="">Unassigned</option>
                              {departments.map((department) => (
                                <option key={department.id} value={department.id}>
                                  {department.name}
                                </option>
                              ))}
                            </select>

                            <button
                              type="button"
                              className="remove-department-button"
                              onClick={() =>
                                handleAssignStaffDepartment(staffMember.id, null)
                              }
                              disabled={
                                !staffMember.department_id ||
                                departmentActionLoading !== null
                              }
                              title="Remove department assignment"
                            >
                              <XCircle size={14} />
                              {departmentActionLoading === staffMember.id
                                ? "Saving..."
                                : "Remove"}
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
                <span className="section-tag">APPOINTMENT MANAGEMENT</span>
                <h2>
                  Pending Appointment Requests
                  {pendingRequests.length > 0 && (
                    <span className="pending-count-badge">
                      {pendingRequests.length}
                    </span>
                  )}
                </h2>
                <p>
                  Review and manage appointment requests from every department.
                </p>
              </div>

              <button
                className="refresh-button"
                onClick={loadAdminData}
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
                <p>
                  There are currently no appointment requests waiting for
                  approval.
                </p>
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
                                handleAdminApprove(request.appointment_id)
                              }
                              disabled={staffActionLoading}
                            >
                              <CheckCircle2 size={15} />
                              Approve
                            </button>

                            <button
                              className="skip-button"
                              onClick={() =>
                                handleAdminReject(request.appointment_id)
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

          {/* ADMIN ALL APPOINTMENTS */}


{/* ADMIN ALL APPOINTMENTS */}
<section className="staff-panel">
  <div className="staff-panel-heading">
    <div>
      <span className="section-tag">APPOINTMENT MANAGEMENT</span>
      <h2>All Appointments</h2>
      <p>View and manage appointments across all departments.</p>
    </div>

    <div className="admin-department-controls">
      <input
        type="text"
        className="admin-department-select"
        placeholder="Search appointments..."
        value={appointmentSearch}
        onChange={(e) => setAppointmentSearch(e.target.value)}
      />

      <select
        className="admin-department-select"
        value={appointmentFilter}
        onChange={(e) => setAppointmentFilter(e.target.value)}
      >
        <option value="all">All Appointments</option>
        <option value="pending">Pending</option>
        <option value="booked">Booked</option>
        <option value="completed">Completed</option>
        <option value="cancelled">Cancelled</option>
        <option value="no_show">No Show</option>
        <option value="rejected">Rejected</option>
      </select>
    </div>
  </div>

  {staffLoading ? (
    <div className="dashboard-empty">
      Loading appointments...
    </div>
  ) : filteredAdminAppointments.length === 0 ? (
    <div className="dashboard-empty">
      <ClipboardList size={36} />
      <h3>No appointments found</h3>
      <p>
        There are no appointments matching your search or filter.
      </p>
    </div>
  ) : (
    <>
      <div className="staff-table-wrapper">
        <table className="staff-queue-table">
          <thead>
            <tr>
              <th>Student</th>
              <th>Department</th>
              <th>Assigned Staff</th>
              <th>Purpose</th>
              <th>Appointment Time</th>
              <th>Token</th>
              <th>Queue Status</th>
              <th>Appointment Status</th>
              <th>Update Status</th>
            </tr>
          </thead>

          <tbody>
            {paginatedAdminAppointments.map((appointment) => {
              const status =
                appointment.appointment_status ||
                appointment.status ||
                "";

              return (
                <tr key={appointment.appointment_id}>
                  <td>
                    <div className="staff-student-name">
                      <UserRound size={16} />
                      <span>{appointment.student_name}</span>
                    </div>
                    <small>{appointment.student_email}</small>
                  </td>

                  <td>{appointment.department_name}</td>

                  <td>{appointment.staff_name || "Not assigned"}</td>

                  <td>{appointment.purpose || "Not specified"}</td>

                  <td>
                    {appointment.appointment_time
                      ? new Date(
                          appointment.appointment_time
                        ).toLocaleString()
                      : "—"}
                  </td>

                  <td>{appointment.token_number ?? "—"}</td>

                  <td>{appointment.queue_status || "—"}</td>

                  <td>
                    <span
                      className={`appointment-status status-${status}`}
                    >
                      {status.replace("_", " ") || "Unknown"}
                    </span>
                  </td>

                  <td>
                    {[
                      "booked",
                      "completed",
                      "cancelled",
                      "no_show",
                    ].includes(status) ? (
                      <select
                        className="admin-department-select"
                        value={status}
                        disabled={
                          appointmentActionLoading ===
                          appointment.appointment_id
                        }
                        onChange={(e) =>
                          handleAdminAppointmentStatus(
                            appointment.appointment_id,
                            e.target.value
                          )
                        }
                      >
                        <option value="booked">Booked</option>
                        <option value="completed">Completed</option>
                        <option value="cancelled">Cancelled</option>
                        <option value="no_show">No Show</option>
                      </select>
                    ) : (
                      <span>Not available</span>
                    )}

                    {appointmentActionLoading ===
                      appointment.appointment_id && (
                      <small>Updating...</small>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* APPOINTMENTS PAGINATION */}
      <div className="staff-pagination">
        <button
          type="button"
          className="pagination-button"
          onClick={() =>
            setCurrentAppointmentPage((page) =>
              Math.max(page - 1, 1)
            )
          }
          disabled={currentAppointmentPage === 1}
        >
          Previous
        </button>

        <span>
          Page {currentAppointmentPage} of{" "}
          {Math.max(totalAppointmentPages, 1)}
        </span>

        <button
          type="button"
          className="pagination-button"
          onClick={() =>
            setCurrentAppointmentPage((page) =>
              Math.min(page + 1, totalAppointmentPages)
            )
          }
          disabled={
            currentAppointmentPage >= totalAppointmentPages ||
            totalAppointmentPages === 0
          }
        >
          Next
        </button>
      </div>
    </>
  )}
</section>

          <footer className="student-dashboard-footer">
            QueueLess — University Queue Management System
          </footer>
        </main>
      </div>
  );
}

export default AdminDashboard;
