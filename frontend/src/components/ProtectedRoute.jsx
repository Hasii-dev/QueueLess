
import { Navigate, Outlet } from "react-router-dom";
import { useSelector } from "react-redux";
import { AuthLoading } from "./auth";

function ProtectedRoute({ allowedRoles }) {
  const { user, token, isLoading } = useSelector(
    (state) => state.auth
  );

  // Wait while the saved login session is being verified
  if (token && !user && isLoading) {
    return <AuthLoading message="Checking your session..." />;
  }

  // No valid login session
  if (!token || !user) {
    return <Navigate to="/login" replace />;
  }

  // User cannot access another role's dashboard
  if (!allowedRoles.includes(user.role)) {
    return <Navigate to="/" replace />;
  }

  return <Outlet />;
}

export default ProtectedRoute;