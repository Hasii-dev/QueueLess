
import { Navigate, Outlet } from "react-router-dom";
import { useSelector } from "react-redux";
import { AuthLoading } from "./auth";

function ProtectedRoute({ allowedRoles }) {
  const { user, sessionLoading } = useSelector(
    (state) => state.auth
  );

  // Wait while the cookie session is being verified
  if (!user && sessionLoading) {
    return <AuthLoading message="Checking your session..." />;
  }

  // No valid login session
  if (!user) {
    return <Navigate to="/login" replace />;
  }

  // User cannot access another role's dashboard
  if (!allowedRoles.includes(user.role)) {
    return <Navigate to="/" replace />;
  }

  return <Outlet />;
}

export default ProtectedRoute;