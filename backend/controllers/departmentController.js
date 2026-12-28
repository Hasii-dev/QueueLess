
const pool = require("../config/db");

// GET ALL DEPARTMENTS
const getAllDepartments = async (req, res) => {
  try {
    const result = await pool.query(
      "SELECT * FROM departments ORDER BY id ASC"
    );

    res.status(200).json({
      success: true,
      count: result.rows.length,
      departments: result.rows,
    });
  } catch (error) {
    console.error("Get departments error:", error.message);
    res.status(500).json({
      success: false,
      message: "Failed to fetch departments.",
    });
  }
};

// ADD DEPARTMENT
const addDepartment = async (req, res) => {
  try {
    const { name, description } = req.body || {};

    if (typeof name !== "string" || !name.trim() || name.trim().length > 100 || (description !== undefined && description !== null && typeof description !== "string")) {
      return res.status(400).json({
        success: false,
        message: "Department name is required.",
      });
    }

    const result = await pool.query(
      `INSERT INTO departments (name, description)
       VALUES ($1, $2)
       RETURNING *`,
      [name.trim(), description || null]
    );

    res.status(201).json({
      success: true,
      message: "Department added successfully.",
      department: result.rows[0],
    });
  } catch (error) {
    if (error.code === "23505") {
      return res.status(409).json({
        success: false,
        message: "This department already exists.",
      });
    }

    console.error("Add department error:", error.message);
    res.status(500).json({
      success: false,
      message: "Failed to add department.",
    });
  }
};

// UPDATE DEPARTMENT
const updateDepartment = async (req, res) => {
  try {
    const { department_id } = req.params;
    const { name, description } = req.body || {};

    if (typeof name !== "string" || !name.trim() || name.trim().length > 100 || (description !== undefined && description !== null && typeof description !== "string")) {
      return res.status(400).json({
        success: false,
        message: "Department name is required.",
      });
    }

    const result = await pool.query(
      `UPDATE departments
       SET name = $1, description = $2
       WHERE id = $3
       RETURNING *`,
      [name.trim(), description || null, department_id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: "Department not found.",
      });
    }

    res.status(200).json({
      success: true,
      message: "Department updated successfully.",
      department: result.rows[0],
    });
  } catch (error) {
    if (error.code === "23505") {
      return res.status(409).json({
        success: false,
        message: "A department with this name already exists.",
      });
    }

    console.error("Update department error:", error.message);
    res.status(500).json({
      success: false,
      message: "Failed to update department.",
    });
  }
};

// DELETE DEPARTMENT
const deleteDepartment = async (req, res) => {
  try {
    const { department_id } = req.params;

    const result = await pool.query(
      "DELETE FROM departments WHERE id = $1 RETURNING *",
      [department_id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: "Department not found.",
      });
    }

    res.status(200).json({
      success: true,
      message: "Department deleted successfully.",
    });
  } catch (error) {
    if (error.code === "23503") {
      return res.status(409).json({
        success: false,
        message: "Cannot delete this department because appointments are linked to it.",
      });
    }

    console.error("Delete department error:", error.message);
    res.status(500).json({
      success: false,
      message: "Failed to delete department.",
    });
  }
};

module.exports = {
  getAllDepartments,
  addDepartment,
  updateDepartment,
  deleteDepartment,
};
