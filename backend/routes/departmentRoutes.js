
const express = require("express");
const router = express.Router();

const {
  getAllDepartments,
  addDepartment,
  updateDepartment,
  deleteDepartment,
} = require("../controllers/departmentController");

const { protect, authorize } = require("../middleware/authMiddleware");

// Admin-only department management
router.get("/", protect, authorize("admin"), getAllDepartments);

router.post("/", protect, authorize("admin"), addDepartment);

router.put("/:department_id", protect, authorize("admin"), updateDepartment);

router.delete("/:department_id", protect, authorize("admin"), deleteDepartment);

module.exports = router;
