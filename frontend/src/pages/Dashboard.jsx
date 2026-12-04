import { useSelector } from "react-redux";

import StudentDashboard from "./dashboard/StudentDashboard";
import StaffDashboard from "./dashboard/StaffDashboard";
import AdminDashboard from "./dashboard/AdminDashboard";
import "./DashboardDepartmentAssignment.css";

// Picks the dashboard for the logged-in user's role.
// Same selection rule as before the split: admin -> admin UI, staff -> staff UI,
// anything else -> student UI. Route protection is still done by ProtectedRoute.
function Dashboard() {
  const { user } = useSelector((state) => state.auth);

  if (user?.role === "admin") return <AdminDashboard />;
  if (user?.role === "staff") return <StaffDashboard />;

  return <StudentDashboard />;
}

export default Dashboard;
