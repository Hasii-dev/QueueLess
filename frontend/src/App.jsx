import { useEffect } from "react";
import { Routes, Route, Navigate } from "react-router-dom";
import { useDispatch } from "react-redux";

import LandingPage from "./pages/LandingPage";
import Login from "./pages/Login";
import Register from "./pages/Register";
import ForgotPassword from "./pages/ForgotPassword";
import { Privacy, Terms } from "./pages/Legal";
import Dashboard from "./pages/Dashboard";
import ProtectedRoute from "./components/ProtectedRoute";

import { fetchProfile } from "./features/authSlice";
import "./App.css";

function App() {
  const dispatch = useDispatch();
  // Restore the HttpOnly-cookie session (if any) on load.
  useEffect(() => {
    dispatch(fetchProfile());
  }, [dispatch]);

  return (
    <Routes>
      {/* Public landing page */}
      <Route path="/" element={<LandingPage />} />

      {/* Public authentication pages */}
      <Route path="/login" element={<Login />} />
      <Route path="/register" element={<Register />} />
      <Route path="/forgot-password" element={<ForgotPassword />} />
      <Route path="/privacy" element={<Privacy />} />
      <Route path="/terms" element={<Terms />} />

      {/* Student routes */}
      <Route element={<ProtectedRoute allowedRoles={["student"]} />}>
        <Route path="/student/dashboard" element={<Dashboard />} />
      </Route>

      {/* Staff routes */}
      <Route element={<ProtectedRoute allowedRoles={["staff"]} />}>
        <Route path="/staff/dashboard" element={<Dashboard />} />
      </Route>

      {/* Admin routes */}
      <Route element={<ProtectedRoute allowedRoles={["admin"]} />}>
        <Route path="/admin/dashboard" element={<Dashboard />} />
      </Route>

      {/* Unknown URLs */}
      <Route path="*" element={<NavigateHome />} />
    </Routes>
  );
}

function NavigateHome() {
  return <Navigate to="/" replace />;
}

export default App;
