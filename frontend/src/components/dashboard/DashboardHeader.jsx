import { useDispatch, useSelector } from "react-redux";
import { useNavigate } from "react-router-dom";
import { Activity, LogOut, UserRound } from "lucide-react";

import { logoutUser } from "../../features/authSlice";

// Top bar shared by the Student, Staff and Admin dashboards.
// Handles logout itself so each dashboard does not need to repeat it.
function DashboardHeader() {
  const dispatch = useDispatch();
  const navigate = useNavigate();

  const { user } = useSelector((state) => state.auth);

  const handleLogout = () => {
    dispatch(logoutUser());
    navigate("/login", { replace: true });
  };

  return (
    <header className="dashboard-header">
      <div className="auth-brand">
        <span className="brand-icon">
          <Activity size={23} />
        </span>
        <span>
          Queue<span className="brand-accent">Less</span>
        </span>
      </div>

      <div className="student-header-right">
        <span className="student-header-name">
          <UserRound size={17} />
          {user?.full_name}
        </span>

        <button className="dashboard-logout" onClick={handleLogout}>
          <LogOut size={17} /> Logout
        </button>
      </div>
    </header>
  );
}

export default DashboardHeader;
