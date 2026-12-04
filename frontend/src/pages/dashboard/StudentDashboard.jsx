import { useCallback, useEffect, useState } from "react";
import { useSelector } from "react-redux";
import {
  CalendarDays,
  Ticket,
  Clock,
  CheckCircle2,
  RefreshCw,
  PlusCircle,
  LayoutDashboard,
} from "lucide-react";

import api from "../../services/api";
import useQueueSocket from "../../hooks/useQueueSocket";
import DashboardAlerts from "../../components/dashboard/DashboardAlerts";
import { getAppointmentProgress } from "../../utils/appointmentProgress";
import { Button, Card, EmptyState, StatCard } from "../../components/ui";
import DashboardShell from "../../components/student/DashboardShell";
import ConnectionStatus from "../../components/student/ConnectionStatus";
import BookingForm from "../../components/student/BookingForm";
import AppointmentCard from "../../components/student/AppointmentCard";
import AppointmentListSkeleton from "../../components/student/AppointmentListSkeleton";
import TurnBanner from "../../components/student/TurnBanner";
import "../../components/student/student.css";

// In-page anchors only (no routes). The ids match the sections rendered below.
const NAV_ITEMS = [
  { id: "sd-overview", label: "Overview", icon: <LayoutDashboard size={18} /> },
  { id: "book-appointment", label: "Book Appointment", icon: <PlusCircle size={18} /> },
  { id: "my-appointments", label: "My Appointments", icon: <Ticket size={18} /> },
];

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
  // `loading` is true only until the first load finishes (skeletons).
  // `refreshing` is true while any later reload runs (socket update,
  // reconnect, manual refresh, after booking); cards stay visible then.
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const loadDashboard = useCallback(async () => {
  try {
    setRefreshing(true);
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
    setRefreshing(false);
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
  if (user?.role !== "student") return;

  let isActive = true;

  Promise.all([
    api.get("/appointments/departments"),
    api.get("/appointments/my"),
  ])
    .then(([departmentResponse, appointmentResponse]) => {
      if (!isActive) return;

      setDepartments(departmentResponse.data.departments || []);
      setAppointments(appointmentResponse.data.appointments || []);
    })
    .catch((err) => {
      if (!isActive) return;

      setError(err.response?.data?.message || "Unable to load dashboard data.");
    })
    .finally(() => {
      if (isActive) {
        setLoading(false);
      }
    });

  return () => {
    isActive = false;
  };
}, [user?.role]);

  // ---------------- LIVE UPDATES ----------------

  const { status: connectionStatus } = useQueueSocket({
    enabled: user?.role === "student",
    onConnect: () => {
      console.log("Connected to QueueLess live updates!");
    },
    // After a dropped connection comes back, refetch once so updates that
    // arrived while offline are not missed.
    onReconnect: () => {
      loadDashboard();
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

  // Strict rule, shared with the cards: completed AND served.
  const completedAppointments = appointments.filter(
    (appointment) => getAppointmentProgress(appointment).state === "completed",
  ).length;

  const pendingStudentAppointments = appointments.filter(
    (appointment) => appointment.appointment_status === "pending",
  ).length;

  return (
    <DashboardShell
      navItems={NAV_ITEMS}
      connection={<ConnectionStatus status={connectionStatus} />}
    >
      <section
        id="sd-overview"
        className="sd-overview"
        aria-labelledby="sd-welcome-title"
      >
        <div className="sd-welcome">
          <div>
            <span className="sd-welcome__eyebrow">STUDENT PORTAL</span>
            <h1 className="sd-welcome__title" id="sd-welcome-title">
              Welcome back, {user?.full_name}!
            </h1>
            <p className="sd-welcome__text">
              Manage your university appointments and track your queue from one
              place.
            </p>
          </div>

          <span className="sd-welcome__icon" aria-hidden="true">
            <CalendarDays size={34} />
          </span>
        </div>

        <DashboardAlerts error={error} success={success} />

        <TurnBanner appointments={appointments} />

        <div className="sd-stats">
          <StatCard
            tone="info"
            icon={<CalendarDays size={22} />}
            label="Total Appointments"
            value={appointments.length}
            loading={loading}
          />
          <StatCard
            tone="warning"
            icon={<Clock size={22} />}
            label="Active Appointments"
            value={activeAppointments}
            loading={loading}
          />
          <StatCard
            tone="success"
            icon={<CheckCircle2 size={22} />}
            label="Completed"
            value={completedAppointments}
            loading={loading}
          />
        </div>

        {pendingStudentAppointments > 0 && (
          <div className="sd-notice" role="status">
            <Clock size={18} aria-hidden="true" />
            You have {pendingStudentAppointments} appointment request(s) waiting
            for staff approval.
          </div>
        )}
      </section>

      <BookingForm
        departments={departments}
        departmentId={departmentId}
        onDepartmentChange={setDepartmentId}
        appointmentTime={appointmentTime}
        onAppointmentTimeChange={setAppointmentTime}
        purpose={purpose}
        onPurposeChange={setPurpose}
        onSubmit={handleBooking}
        booking={booking}
        loading={loading || refreshing}
      />

      <Card
        id="my-appointments"
        className="sd-section"
        aria-busy={refreshing || undefined}
        headingLevel={2}
        title="My Appointments"
        subtitle="View your appointment requests, approval status, and queue tokens."
        actions={
          <Button
            variant="outline"
            size="sm"
            icon={<RefreshCw size={16} />}
            onClick={loadDashboard}
            loading={refreshing}
            disabled={loading}
            aria-label="Refresh appointments"
            title="Refresh appointments"
          />
        }
      >
        {loading ? (
          <AppointmentListSkeleton />
        ) : appointments.length === 0 ? (
          <EmptyState
            icon={<Ticket size={28} />}
            title="No appointments yet"
            description="Submit your first appointment request using the form above."
          />
        ) : (
          <div className="sd-appointment-list">
            {appointments.map((appointment) => (
              <AppointmentCard
                key={appointment.appointment_id}
                appointment={appointment}
              />
            ))}
          </div>
        )}
      </Card>

      <footer className="sd-footer">
        QueueLess — University Queue Management System
      </footer>
    </DashboardShell>
  );
}

export default StudentDashboard;
