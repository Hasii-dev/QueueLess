
const express = require("express");
const router = express.Router();

const {
  getDepartments,
  bookAppointment,
  getMyAppointments,
} = require("../controllers/appointmentController");

const {
  protect,
  authorize,
} = require("../middleware/authMiddleware");

// Get all university departments
router.get("/departments", getDepartments);

// Book an appointment (students only)
router.post(
  "/book",
  protect,
  authorize("student"),
  bookAppointment
);

// Get logged-in student's appointments
router.get(
  "/my",
  protect,
  authorize("student"),
  getMyAppointments
);

module.exports = router;
