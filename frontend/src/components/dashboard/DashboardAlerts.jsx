import { CheckCircle2, XCircle } from "lucide-react";

// Error / success banners shared by all dashboards.
function DashboardAlerts({ error, success }) {
  return (
    <>
      {error && (
        <div className="dashboard-message error-message">
          <XCircle size={18} />
          {error}
        </div>
      )}

      {success && (
        <div className="dashboard-message success-message">
          <CheckCircle2 size={18} />
          {success}
        </div>
      )}
    </>
  );
}

export default DashboardAlerts;
