import { useCallback, useEffect, useState } from "react";
import { useSelector } from "react-redux";
import {
  CalendarDays,
  Ticket,
  Clock,
  CheckCircle2,
  RefreshCw,
  PlusCircle,
  Radio,
} from "lucide-react";

import api from "../../services/api";
import useQueueSocket from "../../hooks/useQueueSocket";
import DashboardHeader from "../../components/dashboard/DashboardHeader";
import DashboardAlerts from "../../components/dashboard/DashboardAlerts";
import getStatusClass from "../../components/dashboard/getStatusClass";

function StudentDashboard() {
  const { user } = useSelector((state) => state.auth);

  // Student state
  const [departments, setDepartments] = useState([]);
  const [appointments, setAppointments] = useState([]);
  const [departmentId, setDepartmentId] = useState("");
  const [appointmentTime, setAppointmentTime] = useState("");
  const [purpose, setPurpose] = useState("");
  const [booking, setBooking] = useState(false);

  // Shared state
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const loadDashboard = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      const [departmentResponse, appointmentResponse] = await Promise.all([
        api.get("/appointments/departments"),
        api.get("/appointments/my"),
      ]);

      setDepartments(departmentResponse.data.departments || []);
      setAppointments(appointmentResponse.data.appointments || []);
    } catch (err) {
      setError(err.response?.data?.message || "Unable to load dashboard data.");
    } finally {
      setLoading(false);
    }
  }, []);

  const handleBooking = async (e) => {
    e.preventDefault();

    setError("");
    setSuccess("");

    if (!departmentId || !appointmentTime || !purpose.trim()) {
      setError("Please complete all appointment fields.");
      return;
    }

    try {
      setBooking(true);

      const response = await api.post("/appointments/book", {
        department_id: Number(departmentId),
        appointment_time: appointmentTime,
        purpose: purpose.trim(),
      });

      setSuccess(
        response.data.message || "Appointment request submitted successfully!",
      );

      setDepartmentId("");
      setAppointmentTime("");
      setPurpose("");

      await loadDashboard();
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Unable to submit your appointment request.",
      );
    } finally {
      setBooking(false);
    }
  };

  // ---------------- LOAD DASHBOARD ----------------

  useEffect(() => {
    if (user?.role === "student") {
      loadDashboard();
    } else {
      setLoading(false);
    }
  }, [user?.role, loadDashboard]);

  // ---------------- LIVE UPDATES ----------------

  useQueueSocket({
    enabled: user?.role === "student",
    onConnect: () => {
      console.log("Connected to QueueLess live updates!");
    },
    onQueueUpdate: (data) => {
      setSuccess(data.message || "Your appointment status has been updated!");

      loadDashboard();
    },
    errorLabel: "Socket connection error:",
  });

  // ---------------- DERIVED VALUES ----------------

  const activeAppointments = appointments.filter(
    (appointment) => appointment.appointment_status === "booked",
  ).length;

  const completedAppointments = appointments.filter(
    (appointment) => appointment.appointment_status === "completed",
  ).length;

  const pendingStudentAppointments = appointments.filter(
    (appointment) => appointment.appointment_status === "pending",
  ).length;

  return (
    <div className="student-dashboard">
      <DashboardHeader />

      <main className="student-dashboard-content">
        <section className="student-welcome">
          <div>
            <span className="section-tag">STUDENT PORTAL</span>
            <h1>Welcome back, {user?.full_name}!</h1>
            <p>
              Manage your university appointments and track your queue from one
              place.
            </p>

            <div className="live-connection-label">
              <Radio size={15} />
              Live queue tracking enabled
            </div>
          </div>

          <div className="student-welcome-icon">
            <CalendarDays size={36} />
          </div>
        </section>

        <DashboardAlerts error={error} success={success} />

        <section className="student-stats">
          <div className="student-stat-card">
            <div className="student-stat-icon blue-stat">
              <CalendarDays size={22} />
            </div>
            <div>
              <span>Total Appointments</span>
              <h2>{appointments.length}</h2>
            </div>
          </div>

          <div className="student-stat-card">
            <div className="student-stat-icon orange-stat">
              <Clock size={22} />
            </div>
            <div>
              <span>Active Appointments</span>
              <h2>{activeAppointments}</h2>
            </div>
          </div>

          <div className="student-stat-card">
            <div className="student-stat-icon green-stat">
              <CheckCircle2 size={22} />
            </div>
            <div>
              <span>Completed</span>
              <h2>{completedAppointments}</h2>
            </div>
          </div>
        </section>

        {pendingStudentAppointments > 0 && (
          <div className="dashboard-message success-message">
            <Clock size={18} />
            You have {pendingStudentAppointments} appointment request(s) waiting
            for staff approval.
          </div>
        )}

        <section className="student-panel" id="book-appointment">
          <div className="student-panel-heading">
            <div>
              <span className="section-tag">NEW APPOINTMENT</span>
              <h2>Book an Appointment</h2>
              <p>
                Choose your department and preferred appointment time. Your
                request will be reviewed by staff.
              </p>
            </div>

            <span className="panel-heading-icon">
              <PlusCircle size={25} />
            </span>
          </div>

          <form className="appointment-form" onSubmit={handleBooking}>
            <div className="form-field">
              <label htmlFor="department">Select Department</label>
              <select
                id="department"
                value={departmentId}
                onChange={(e) => setDepartmentId(e.target.value)}
                required
              >
                <option value="">Choose a department</option>
                {departments.map((department) => (
                  <option key={department.id} value={department.id}>
                    {department.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="form-field">
              <label htmlFor="appointment-time">Appointment Date & Time</label>
              <input
                id="appointment-time"
                type="datetime-local"
                value={appointmentTime}
                min={new Date(
                  Date.now() - new Date().getTimezoneOffset() * 60000,
                )
                  .toISOString()
                  .slice(0, 16)}
                onChange={(e) => setAppointmentTime(e.target.value)}
                required
              />
            </div>

            <div className="form-field form-field-full">
              <label htmlFor="purpose">Purpose of Visit</label>
              <textarea
                id="purpose"
                rows="3"
                placeholder="Example: Document verification"
                value={purpose}
                onChange={(e) => setPurpose(e.target.value)}
                required
              />
            </div>

            <button
              type="submit"
              className="book-appointment-btn"
              disabled={booking || loading}
            >
              {booking ? "Submitting..." : "Submit Appointment Request"}
              {!booking && <CalendarDays size={18} />}
            </button>
          </form>
        </section>

        <section className="student-panel appointments-panel">
          <div className="student-panel-heading">
            <div>
              <span className="section-tag">YOUR RECORDS</span>
              <h2>My Appointments</h2>
              <p>
                View your appointment requests, approval status, and queue
                tokens.
              </p>
            </div>

            <button
              className="refresh-button"
              onClick={loadDashboard}
              disabled={loading}
              title="Refresh appointments"
            >
              <RefreshCw size={18} />
            </button>
          </div>

          {loading ? (
            <div className="dashboard-empty">Loading your appointments...</div>
          ) : appointments.length === 0 ? (
            <div className="dashboard-empty">
              <Ticket size={35} />
              <h3>No appointments yet</h3>
              <p>Submit your first appointment request using the form above.</p>
            </div>
          ) : (
            <div className="appointments-list">
              {appointments.map((appointment) => (
                <article
                  className="appointment-card"
                  key={appointment.appointment_id}
                >
                  <div className="appointment-card-main">
                    <div className="appointment-department-icon">
                      <CalendarDays size={22} />
                    </div>

                    <div className="appointment-details">
                      <h3>{appointment.department_name}</h3>
                      <p>
                        <strong>Purpose:</strong>{" "}
                        {appointment.purpose || "Not specified"}
                      </p>
                      <p>
                        <Clock size={14} />
                        {new Date(
                          appointment.appointment_time,
                        ).toLocaleString()}
                      </p>
                    </div>
                  </div>

                  <div className="appointment-card-side">
                    <span
                      className={`appointment-status ${getStatusClass(
                        appointment.appointment_status,
                      )}`}
                    >
                      {appointment.appointment_status}
                    </span>

                    <div className="appointment-token">
                      <span>QUEUE TOKEN</span>
                      <strong>
                        {appointment.token_number != null
                          ? `#${appointment.token_number}`
                          : appointment.appointment_status === "rejected"
                            ? "No token"
                            : appointment.appointment_status === "pending"
                              ? "Awaiting approval"
                              : "Not available"}
                      </strong>
                    </div>

                    <span className="queue-status-text">
                      Queue: {appointment.queue_status || "Not available"}
                    </span>
                  </div>
                </article>
              ))}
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

export default StudentDashboard;
