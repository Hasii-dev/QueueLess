
const pool = require("../config/db");
const {
  emitStudentQueueUpdate,
} = require("../services/socketService");

// 1. Get all registered users
const getAllUsers = async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT id, full_name, email, role, phone, created_at
       FROM users
       ORDER BY created_at DESC`
    );

    res.json({
      success: true,
      count: result.rows.length,
      users: result.rows,
    });
  } catch (error) {
    console.error("Get users error:", error.message);

    res.status(500).json({
      success: false,
      message: "Could not retrieve users.",
    });
  }
};

// 2. Update a user's role
const updateUserRole = async (req, res) => {
  try {
    const { user_id } = req.params;
    const userId = Number(user_id);

if (!Number.isInteger(userId) || userId <= 0) {
  return res.status(400).json({
    success: false,
    message: "Invalid user ID.",
  });
}
    const { role } = req.body || {};

    const allowedRoles = ["student", "staff", "admin"];

    if (!allowedRoles.includes(role)) {
      return res.status(400).json({
        success: false,
        message: "Invalid user role.",
      });
    }

    if (userId === req.user.id) {
      return res.status(400).json({
        success: false,
        message: "You cannot change your own role.",
      });
    }

    const targetUser = await pool.query(
  "SELECT role FROM users WHERE id = $1",
[userId]
);

if (targetUser.rows.length === 0) {
  return res.status(404).json({
    success: false,
    message: "User not found.",
  });
}

if (targetUser.rows[0].role === "admin" && role !== "admin") {
  const adminCount = await pool.query(
    "SELECT COUNT(*) FROM users WHERE role = 'admin'"
  );

  if (Number(adminCount.rows[0].count) <= 1) {
    return res.status(400).json({
      success: false,
      message: "Cannot remove the last administrator.",
    });
  }
}

    const result = await pool.query(
      `UPDATE users
       SET role = $1
       WHERE id = $2
       RETURNING id, full_name, email, role, phone`,
      [role, userId]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: "User not found.",
      });
    }

    res.json({
      success: true,
      message: "User role updated successfully.",
      user: result.rows[0],
    });
  } catch (error) {
    console.error("Update role error:", error.message);

    res.status(500).json({
      success: false,
      message: "Could not update user role.",
    });
  }
};

// 3. Delete a user
const deleteUser = async (req, res) => {
  try {
    const { user_id } = req.params;
    const userId = Number(user_id);

if (!Number.isInteger(userId) || userId <= 0) {
  return res.status(400).json({
    success: false,
    message: "Invalid user ID.",
  });
}

    if (userId === req.user.id) {
      return res.status(400).json({
        success: false,
        message: "You cannot delete your own account.",
      });
    }
    const targetUser = await pool.query(
  "SELECT role FROM users WHERE id = $1",
  [userId]
);

if (targetUser.rows.length === 0) {
  return res.status(404).json({
    success: false,
    message: "User not found.",
  });
}

if (targetUser.rows[0].role === "admin") {
  const adminCount = await pool.query(
    "SELECT COUNT(*) FROM users WHERE role = 'admin'"
  );

  if (Number(adminCount.rows[0].count) <= 1) {
    return res.status(400).json({
      success: false,
      message: "Cannot delete the last administrator.",
    });
  }
}

    const result = await pool.query(
      `DELETE FROM users
       WHERE id = $1
       RETURNING id, full_name, email`,
      [userId]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: "User not found.",
      });
    }

    res.json({
      success: true,
      message: "User deleted successfully.",
      user: result.rows[0],
    });
  } catch (error) {
    console.error("Delete user error:", error.message);

    res.status(500).json({
      success: false,
      message: "Could not delete user. The user may have existing appointments.",
    });
  }
};

// 4. Get admin dashboard statistics
const getDashboardStats = async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT
        (SELECT COUNT(*) FROM users)::int AS total_users,
        (SELECT COUNT(*) FROM users WHERE role = 'student')::int AS total_students,
        (SELECT COUNT(*) FROM users WHERE role = 'staff')::int AS total_staff,
        (SELECT COUNT(*) FROM departments)::int AS total_departments,
        (SELECT COUNT(*) FROM appointments)::int AS total_appointments,
        (SELECT COUNT(*) FROM appointments WHERE status = 'booked')::int AS booked_appointments,
        (SELECT COUNT(*) FROM appointments WHERE status = 'completed')::int AS completed_appointments,
        (SELECT COUNT(*) FROM appointments WHERE status = 'cancelled')::int AS cancelled_appointments,
        (SELECT COUNT(*) FROM queue_tokens WHERE status = 'waiting')::int AS waiting_tokens,
        (SELECT COUNT(*) FROM queue_tokens WHERE status = 'called')::int AS called_tokens,
        (SELECT COUNT(*) FROM queue_tokens WHERE status = 'served')::int AS served_tokens,
        (SELECT COUNT(*) FROM queue_tokens WHERE status = 'skipped')::int AS skipped_tokens
    `);

    res.status(200).json({
      success: true,
      stats: result.rows[0],
    });
  } catch (error) {
    console.error("Dashboard stats error:", error.message);

    res.status(500).json({
      success: false,
      message: "Failed to fetch dashboard statistics.",
    });
  }
};

// 5. Get all appointments
const getAllAppointments = async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT
        a.id AS appointment_id,
        a.appointment_time,
        a.purpose,
        a.status AS appointment_status,
        u.id AS student_id,
        u.full_name AS student_name,
        u.email AS student_email,
        d.id AS department_id,
        d.name AS department_name,
        s.full_name AS staff_name,
        q.token_number,
        q.status AS queue_status,
        q.queue_date
      FROM appointments a
      JOIN users u ON a.student_id = u.id
      JOIN departments d ON a.department_id = d.id
      LEFT JOIN users s ON a.staff_id = s.id
      LEFT JOIN queue_tokens q ON q.appointment_id = a.id
      ORDER BY a.appointment_time DESC
    `);

    res.status(200).json({
      success: true,
      count: result.rows.length,
      appointments: result.rows,
    });
  } catch (error) {
    console.error("Get all appointments error:", error.message);

    res.status(500).json({
      success: false,
      message: "Failed to fetch appointments.",
    });
  }
};

// 6. Update appointment status safely
const updateAppointmentStatus = async (req, res) => {
  const { appointment_id } = req.params;
  const { status } = req.body || {};

  const allowedStatuses = [
    "booked",
    "cancelled",
    "completed",
    "no_show",
  ];

  if (!allowedStatuses.includes(status)) {
    return res.status(400).json({
      success: false,
      message: "Invalid appointment status.",
    });
  }

  const client = await pool.connect();

  try {
    await client.query("BEGIN");

    // Lock appointment to prevent simultaneous updates
    const appointmentResult = await client.query(
      `SELECT id, student_id, status
       FROM appointments
       WHERE id = $1
       FOR UPDATE`,
      [appointment_id]
    );

    if (appointmentResult.rows.length === 0) {
      await client.query("ROLLBACK");

      return res.status(404).json({
        success: false,
        message: "Appointment not found.",
      });
    }

    const appointment = appointmentResult.rows[0];

    // Lock its queue token, if one exists
    const queueResult = await client.query(
      `SELECT id, token_number, status
       FROM queue_tokens
       WHERE appointment_id = $1
       FOR UPDATE`,
      [appointment_id]
    );

    const queue = queueResult.rows[0] || null;

    // Do not bypass staff approval when no token exists
    if (
      status === "booked" &&
      appointment.status !== "booked" &&
      !queue
    ) {
      await client.query("ROLLBACK");

      return res.status(400).json({
        success: false,
        message:
          "This appointment has no queue token. Use the staff approval process to book it.",
      });
    }

    // A served appointment cannot be cancelled or marked as no-show
    if (
      (status === "cancelled" || status === "no_show") &&
      queue?.status === "served"
    ) {
      await client.query("ROLLBACK");

      return res.status(400).json({
        success: false,
        message:
          "This appointment has already been served and cannot be cancelled or marked as no-show.",
      });
    }

    // A skipped queue token cannot be changed to served
    if (
      status === "completed" &&
      queue?.status === "skipped"
    ) {
      await client.query("ROLLBACK");

      return res.status(400).json({
        success: false,
        message:
          "This queue token was skipped. It cannot be marked as served.",
      });
    }

    // A served token cannot be restored to booked
    if (
      status === "booked" &&
      queue?.status === "served"
    ) {
      await client.query("ROLLBACK");

      return res.status(400).json({
        success: false,
        message:
          "This appointment has already been served and cannot be restored to booked.",
      });
    }

    let newQueueStatus = queue?.status || null;

    // Cancelled and no-show appointments:
    // waiting/called tokens become skipped
    if (
      ["cancelled", "no_show"].includes(status) &&
      queue &&
      ["waiting", "called"].includes(queue.status)
    ) {
      await client.query(
        `UPDATE queue_tokens
         SET status = 'skipped'
         WHERE id = $1`,
        [queue.id]
      );

      newQueueStatus = "skipped";
    }

    // Completed appointments:
    // waiting/called tokens become served
    if (
      status === "completed" &&
      queue &&
      ["waiting", "called"].includes(queue.status)
    ) {
      await client.query(
        `UPDATE queue_tokens
         SET status = 'served'
         WHERE id = $1`,
        [queue.id]
      );

      newQueueStatus = "served";
    }

    // Update appointment
    const updateResult = await client.query(
      `UPDATE appointments
       SET status = $1
       WHERE id = $2
       RETURNING *`,
      [status, appointment_id]
    );

    await client.query("COMMIT");

    // Notify the affected student's dashboard after commit
    emitStudentQueueUpdate(appointment.student_id, {
      appointment_id: Number(appointment_id),
      appointment_status: status,
      queue_status: newQueueStatus,
      token_number: queue?.token_number || null,
    });

    res.status(200).json({
      success: true,
      message: "Appointment status updated successfully.",
      appointment: updateResult.rows[0],
      queue_status: newQueueStatus,
    });
  } catch (error) {
    await client.query("ROLLBACK");

    console.error(
      "Update appointment status error:",
      error.message
    );

    res.status(500).json({
      success: false,
      message: "Failed to update appointment status.",
    });
  } finally {
    client.release();
  }
};

// 7. Assign staff department
const assignStaffDepartment = async (req, res) => {
  try {
    const { user_id } = req.params;
    const { department_id } = req.body || {};
    if (department_id === undefined) {
  return res.status(400).json({
    success: false,
    message: "Department ID is required.",
  });
}

    const staffResult = await pool.query(
      "SELECT id, role FROM users WHERE id = $1",
      [user_id]
    );

    if (staffResult.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: "User not found.",
      });
    }

    if (staffResult.rows[0].role !== "staff") {
      return res.status(400).json({
        success: false,
        message: "Department can only be assigned to staff members.",
      });
    }

    if (department_id === null) {
      const result = await pool.query(
        `UPDATE users
         SET department_id = NULL
         WHERE id = $1
         RETURNING id, full_name, email, role, department_id`,
        [user_id]
      );

      return res.status(200).json({
        success: true,
        message: "Staff department assignment removed.",
        staff: result.rows[0],
      });
    }

    if (
      !Number.isInteger(Number(department_id)) ||
      Number(department_id) <= 0
    ) {
      return res.status(400).json({
        success: false,
        message: "A valid department ID is required.",
      });
    }

    const departmentResult = await pool.query(
      "SELECT id, name FROM departments WHERE id = $1",
      [department_id]
    );

    if (departmentResult.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: "Department not found.",
      });
    }

    const result = await pool.query(
      `UPDATE users
       SET department_id = $1
       WHERE id = $2
       RETURNING id, full_name, email, role, department_id`,
      [department_id, user_id]
    );

    res.status(200).json({
      success: true,
      message: "Department assigned successfully.",
      staff: result.rows[0],
      department: departmentResult.rows[0],
    });
  } catch (error) {
    console.error("Assign department error:", error.message);

    res.status(500).json({
      success: false,
      message: "Failed to assign department.",
    });
  }
};

// 8. Get all staff members
const getAllStaff = async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT
          u.id,
          u.full_name,
          u.email,
          u.phone,
          u.created_at,
          u.department_id,
          d.name AS department_name
       FROM users u
       LEFT JOIN departments d ON u.department_id = d.id
       WHERE u.role = 'staff'
       ORDER BY u.created_at DESC`
    );

    res.status(200).json({
      success: true,
      count: result.rows.length,
      staff: result.rows,
    });
  } catch (error) {
    console.error("Get staff error:", error.message);

    res.status(500).json({
      success: false,
      message: "Could not retrieve staff members.",
    });
  }
};

module.exports = {
  getAllUsers,
  updateUserRole,
  deleteUser,
  getDashboardStats,
  getAllAppointments,
  updateAppointmentStatus,
  assignStaffDepartment,
  getAllStaff,
};
