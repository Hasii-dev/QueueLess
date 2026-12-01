
const express = require("express");
const router = express.Router();

const {
  getStaffProfile,
  getStaffDashboard,
  getDepartmentQueue,
  callNextStudent,
  updateQueueStatus,
  getTodayQueue,
  getQueueHistory,
  getPendingAppointments,
  approveAppointment,
  rejectAppointment,
} = require("../controllers/staffController");

const {
  protect,
  authorize,
} = require("../middleware/authMiddleware");

// Staff and admin authentication
router.use(protect);
router.use(authorize("staff", "admin"));

// Staff profile
router.get("/profile", getStaffProfile);

// Staff dashboard statistics
router.get("/dashboard", getStaffDashboard);

// View department queue
router.get("/queue", getDepartmentQueue);

// Call next waiting student
router.post("/call-next", callNextStudent);

// Mark student as served or skipped
router.patch("/:queue_id/status", updateQueueStatus);

// Today's queue
router.get("/today-queue", getTodayQueue);

// Completed and skipped queue history
router.get("/queue-history", getQueueHistory);

// Appointment approval management
router.get("/pending-appointments", getPendingAppointments);

router.patch(
  "/appointments/:appointment_id/approve",
  approveAppointment
);

router.patch(
  "/appointments/:appointment_id/reject",
  rejectAppointment
);

module.exports = router;
