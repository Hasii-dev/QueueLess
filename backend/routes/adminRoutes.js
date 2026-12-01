
const express = require("express");
const router = express.Router();

const {
  getAllUsers,
  updateUserRole,
  deleteUser,
  getDashboardStats,
  getAllAppointments,
  updateAppointmentStatus,
  assignStaffDepartment,
  getAllStaff,
} = require("../controllers/adminController");

const {
  protect,
  authorize,
} = require("../middleware/authMiddleware");

// All routes require admin authentication
router.use(protect);
router.use(authorize("admin"));

// Dashboard statistics
router.get("/dashboard", getDashboardStats);

// User management
router.get("/users", getAllUsers);
router.patch("/users/:user_id/role", updateUserRole);
router.patch("/users/:user_id/department", assignStaffDepartment);
router.delete("/users/:user_id", deleteUser);

// Staff management
router.get("/staff", getAllStaff);

// Appointment management
router.get("/appointments", getAllAppointments);
router.patch(
  "/appointments/:appointment_id/status",
  updateAppointmentStatus
);

module.exports = router;
