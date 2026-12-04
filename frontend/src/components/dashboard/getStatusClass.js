// Maps an appointment / queue status to the CSS modifier class used by the
// dashboards' status pills. Moved unchanged from the old Dashboard.jsx.
// (Not the same as utils/status.js, which returns tone names, not CSS classes.)
function getStatusClass(status) {
  if (status === "completed" || status === "served") return "status-completed";

  if (status === "cancelled" || status === "skipped" || status === "rejected")
    return "status-cancelled";

  if (status === "booked" || status === "waiting" || status === "pending")
    return "status-booked";

  if (status === "called") return "status-called";

  return "";
}

export default getStatusClass;
