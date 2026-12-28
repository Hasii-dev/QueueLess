
const pool = require("../config/db");
const {
  emitStudentQueueUpdate,
} = require("../services/socketService");
const {
  getQueueDate,
  getTodayQueueDate,
} = require("../utils/queueDate");

// Check which department the logged-in user is allowed to manage
const getAuthorizedDepartment = async (req, requestedDepartmentId = null) => {
  if (req.user.role === "admin") {
    if (requestedDepartmentId === null) {
      return { error: "Admin must provide a department ID." };
    }

    const id = Number(requestedDepartmentId);

    if (!Number.isInteger(id) || id <= 0) {
      return { error: "Invalid department ID." };
    }

    return { departmentId: id };
  }

  const result = await pool.query(
    "SELECT department_id FROM users WHERE id = $1 AND role = 'staff'",
    [req.user.id]
  );

  if (result.rows.length === 0 || result.rows[0].department_id === null) {
    return { error: "You are not assigned to any department." };
  }

  const assignedDepartmentId = result.rows[0].department_id;

  if (
    requestedDepartmentId !== null &&
    Number(requestedDepartmentId) !== assignedDepartmentId
  ) {
    return { error: "You are not authorized to access this department." };
  }

  return { departmentId: assignedDepartmentId };
};


// 0. GET PENDING APPOINTMENT REQUESTS
const getPendingAppointments = async (req, res) => {
  try {
    const { department_id } = req.query;
    let departmentId = null;

    if (req.user.role === "admin") {
      // Admin can view all departments or filter by department
      if (department_id) {
        departmentId = Number(department_id);

        if (!Number.isInteger(departmentId) || departmentId <= 0) {
          return res.status(400).json({
            success: false,
            message: "Invalid department ID.",
          });
        }
      }
    } else {
      // Staff can only view their assigned department
      const access = await getAuthorizedDepartment(
        req,
        department_id || null
      );

      if (access.error) {
        return res.status(403).json({
          success: false,
          message: access.error,
        });
      }

      departmentId = access.departmentId;
    }

    const result = await pool.query(
      `SELECT
          a.id AS appointment_id,
          a.student_id,
          a.department_id,
          a.appointment_time,
          a.purpose,
          a.status AS appointment_status,
          u.full_name AS student_name,
          u.email AS student_email,
          d.name AS department_name
       FROM appointments a
       JOIN users u ON a.student_id = u.id
       JOIN departments d ON a.department_id = d.id
       WHERE ($1::int IS NULL OR a.department_id = $1)
       AND a.status = 'pending'
       ORDER BY a.appointment_time ASC`,
      [departmentId]
    );

    res.json({
      success: true,
      count: result.rows.length,
      requests: result.rows,
    });
  } catch (error) {
    console.error("Pending appointments error:", error.message);

    res.status(500).json({
      success: false,
      message: "Could not retrieve pending appointment requests.",
    });
  }
};


// 1. APPROVE APPOINTMENT REQUEST
const approveAppointment = async (req, res) => {
  let client;

  try {
    const { appointment_id } = req.params;

    client = await pool.connect();
    await client.query("BEGIN");

    const appointmentResult = await client.query(
      `SELECT
          id,
          student_id,
          department_id,
          appointment_time,
          status
       FROM appointments
       WHERE id = $1
       FOR UPDATE`,
      [appointment_id]
    );

    if (appointmentResult.rows.length === 0) {
      await client.query("ROLLBACK");

      return res.status(404).json({
        success: false,
        message: "Appointment request not found.",
      });
    }

    const appointment = appointmentResult.rows[0];

    const access = await getAuthorizedDepartment(
      req,
      appointment.department_id
    );

    if (access.error) {
      await client.query("ROLLBACK");

      return res.status(403).json({
        success: false,
        message: access.error,
      });
    }

    if (appointment.status !== "pending") {
      await client.query("ROLLBACK");

      return res.status(400).json({
        success: false,
        message: "This appointment is no longer pending.",
      });
    }

    // Local (Asia/Karachi) calendar date, not UTC.
    const queueDate = getQueueDate(appointment.appointment_time);

    // Lock per department + day so each department runs its own
    // token sequence starting at 1.
    await client.query(
      "SELECT pg_advisory_xact_lock(hashtext($1))",
      [`${queueDate}:${appointment.department_id}`]
    );

    const tokenResult = await client.query(
      `SELECT COALESCE(MAX(token_number), 0) + 1 AS next_token
       FROM queue_tokens
       WHERE queue_date = $1
       AND department_id = $2`,
      [queueDate, appointment.department_id]
    );

    const tokenNumber = Number(tokenResult.rows[0].next_token);

    await client.query(
      `UPDATE appointments
       SET status = 'booked',
           staff_id = $1
       WHERE id = $2`,
      [req.user.id, appointment.id]
    );

    const queueResult = await client.query(
      `INSERT INTO queue_tokens
       (appointment_id, department_id, token_number, queue_date, status)
       VALUES ($1, $2, $3, $4, 'waiting')
       RETURNING id, token_number, queue_date, status`,
      [appointment.id, appointment.department_id, tokenNumber, queueDate]
    );

    await client.query("COMMIT");

    emitStudentQueueUpdate(appointment.student_id, {
      appointment_id: appointment.id,
      token_number: tokenNumber,
      status: "approved",
      queue_status: "waiting",
      message: `Your appointment has been approved! Your queue token is #${tokenNumber}.`,
    });

    res.json({
      success: true,
      message: "Appointment approved and queue token generated.",
      appointment_id: appointment.id,
      queue: queueResult.rows[0],
    });
  } catch (error) {
    if (client) await client.query("ROLLBACK");

    console.error("Approve appointment error:", error.message);

    res.status(500).json({
      success: false,
      message: "Could not approve appointment.",
    });
  } finally {
    if (client) client.release();
  }
};


// 2. REJECT APPOINTMENT REQUEST
const rejectAppointment = async (req, res) => {
  let client;

  try {
    const { appointment_id } = req.params;

    client = await pool.connect();
    await client.query("BEGIN");

    const appointmentResult = await client.query(
      `SELECT
          id,
          student_id,
          department_id,
          status
       FROM appointments
       WHERE id = $1
       FOR UPDATE`,
      [appointment_id]
    );

    if (appointmentResult.rows.length === 0) {
      await client.query("ROLLBACK");

      return res.status(404).json({
        success: false,
        message: "Appointment request not found.",
      });
    }

    const appointment = appointmentResult.rows[0];

    const access = await getAuthorizedDepartment(
      req,
      appointment.department_id
    );

    if (access.error) {
      await client.query("ROLLBACK");

      return res.status(403).json({
        success: false,
        message: access.error,
      });
    }

    if (appointment.status !== "pending") {
      await client.query("ROLLBACK");

      return res.status(400).json({
        success: false,
        message: "This appointment is no longer pending.",
      });
    }

    await client.query(
      `UPDATE appointments
       SET status = 'rejected',
           staff_id = $1
       WHERE id = $2`,
      [req.user.id, appointment.id]
    );

    await client.query("COMMIT");

    emitStudentQueueUpdate(appointment.student_id, {
      appointment_id: appointment.id,
      status: "rejected",
      message: "Your appointment request has been rejected by the department.",
    });

    res.json({
      success: true,
      message: "Appointment request rejected successfully.",
    });
  } catch (error) {
    if (client) await client.query("ROLLBACK");

    console.error("Reject appointment error:", error.message);

    res.status(500).json({
      success: false,
      message: "Could not reject appointment.",
    });
  } finally {
    if (client) client.release();
  }
};


// 3. STAFF PROFILE
const getStaffProfile = async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT
          u.id,
          u.full_name,
          u.email,
          u.phone,
          u.role,
          u.department_id,
          d.name AS department_name
       FROM users u
       LEFT JOIN departments d ON u.department_id = d.id
       WHERE u.id = $1 AND u.role = 'staff'`,
      [req.user.id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: "Staff profile not found.",
      });
    }

    res.json({
      success: true,
      staff: result.rows[0],
    });
  } catch (error) {
    console.error("Staff profile error:", error.message);

    res.status(500).json({
      success: false,
      message: "Could not retrieve staff profile.",
    });
  }
};


// 4. STAFF DASHBOARD STATISTICS
const getStaffDashboard = async (req, res) => {
  try {
    const { department_id } = req.query;

    const access = await getAuthorizedDepartment(
      req,
      department_id || null
    );

    if (access.error) {
      return res.status(403).json({
        success: false,
        message: access.error,
      });
    }

    const result = await pool.query(
      `SELECT
          COUNT(*) FILTER (WHERE q.status = 'waiting') AS waiting,
          COUNT(*) FILTER (WHERE q.status = 'called') AS called,
          COUNT(*) FILTER (WHERE q.status = 'served') AS served,
          COUNT(*) FILTER (WHERE q.status = 'skipped') AS skipped,
          COUNT(*) AS total
       FROM queue_tokens q
       JOIN appointments a ON q.appointment_id = a.id
       WHERE a.department_id = $1
       AND q.queue_date = $2::date`,
      [access.departmentId, getTodayQueueDate()]
    );

    res.json({
      success: true,
      department_id: access.departmentId,
      statistics: result.rows[0],
    });
  } catch (error) {
    console.error("Staff dashboard error:", error.message);

    res.status(500).json({
      success: false,
      message: "Could not retrieve dashboard statistics.",
    });
  }
};


// 5. GET DEPARTMENT QUEUE
const getDepartmentQueue = async (req, res) => {
  try {
    const { department_id, queue_date } = req.query;

    const access = await getAuthorizedDepartment(req, department_id || null);

    if (access.error) {
      return res.status(403).json({
        success: false,
        message: access.error,
      });
    }

    const result = await pool.query(
      `SELECT
          q.id AS queue_id,
          q.token_number,
          q.queue_date,
          q.status AS queue_status,
          a.id AS appointment_id,
          a.appointment_time,
          a.purpose,
          a.student_id,
          u.full_name AS student_name,
          u.email AS student_email,
          d.name AS department_name
       FROM queue_tokens q
       JOIN appointments a ON q.appointment_id = a.id
       JOIN users u ON a.student_id = u.id
       JOIN departments d ON a.department_id = d.id
       WHERE a.department_id = $1
       AND ($2::date IS NULL OR q.queue_date::date = $2::date)
       ORDER BY q.token_number ASC`,
      [access.departmentId, queue_date || null]
    );

    res.json({
      success: true,
      count: result.rows.length,
      queue: result.rows,
    });
  } catch (error) {
    console.error("Get queue error:", error.message);

    res.status(500).json({
      success: false,
      message: "Could not retrieve department queue.",
    });
  }
};


// 6. CALL NEXT WAITING STUDENT
const callNextStudent = async (req, res) => {
  let client;

  try {
    const { department_id } = req.body || {};

    const access = await getAuthorizedDepartment(
      req,
      department_id || null
    );

    if (access.error) {
      return res.status(403).json({
        success: false,
        message: access.error,
      });
    }

    client = await pool.connect();
    await client.query("BEGIN");

    // Only today's queue (local date) — stale waiting tokens from
    // previous days must not be called first.
    const nextStudent = await client.query(
      `SELECT
          q.id,
          q.appointment_id,
          q.token_number,
          a.student_id
       FROM queue_tokens q
       JOIN appointments a ON q.appointment_id = a.id
       WHERE a.department_id = $1
       AND q.queue_date = $2::date
       AND q.status = 'waiting'
       AND a.status = 'booked'
       ORDER BY q.token_number ASC
       LIMIT 1
       FOR UPDATE OF q SKIP LOCKED`,
      [access.departmentId, getTodayQueueDate()]
    );

    if (nextStudent.rows.length === 0) {
      await client.query("ROLLBACK");

      return res.status(404).json({
        success: false,
        message: "No waiting students in this queue.",
      });
    }

    const student = nextStudent.rows[0];

    await client.query(
      "UPDATE queue_tokens SET status = 'called' WHERE id = $1",
      [student.id]
    );

    await client.query(
      "UPDATE appointments SET staff_id = $1 WHERE id = $2",
      [req.user.id, student.appointment_id]
    );

    await client.query("COMMIT");

    emitStudentQueueUpdate(student.student_id, {
      appointment_id: student.appointment_id,
      queue_id: student.id,
      token_number: student.token_number,
      status: "called",
      message: `Your token #${student.token_number} has been called!`,
    });

    res.json({
      success: true,
      message: "Next student called successfully!",
      token_number: student.token_number,
      appointment_id: student.appointment_id,
    });
  } catch (error) {
    if (client) await client.query("ROLLBACK");

    console.error("Call next student error:", error.message);

    res.status(500).json({
      success: false,
      message: "Could not call the next student.",
    });
  } finally {
    if (client) client.release();
  }
};



// 7. UPDATE QUEUE STATUS
const updateQueueStatus = async (req, res) => {
  let client;

  try {
    const { queue_id } = req.params;
    const { status } = req.body || {};

    if (!["served", "skipped"].includes(status)) {
      return res.status(400).json({
        success: false,
        message: "Status must be either served or skipped.",
      });
    }

    client = await pool.connect();
    await client.query("BEGIN");

    const queueResult = await client.query(
      `SELECT
          q.id,
          q.appointment_id,
          q.token_number,
          q.status,
          a.department_id,
          a.student_id
       FROM queue_tokens q
       JOIN appointments a ON q.appointment_id = a.id
       WHERE q.id = $1
       FOR UPDATE OF q`,
      [queue_id]
    );

    if (queueResult.rows.length === 0) {
      await client.query("ROLLBACK");

      return res.status(404).json({
        success: false,
        message: "Queue token not found.",
      });
    }

    const queue = queueResult.rows[0];

    const access = await getAuthorizedDepartment(
      req,
      queue.department_id
    );

    if (access.error) {
      await client.query("ROLLBACK");

      return res.status(403).json({
        success: false,
        message: access.error,
      });
    }

    // Validate allowed status transitions
    const validTransition =
      (status === "skipped" &&
        ["waiting", "called"].includes(queue.status)) ||
      (status === "served" && queue.status === "called");

    if (!validTransition) {
      await client.query("ROLLBACK");

      return res.status(400).json({
        success: false,
        message:
          "Only waiting or called tokens can be skipped, and only called tokens can be served.",
      });
    }

    const result = await client.query(
      `UPDATE queue_tokens
       SET status = $1
       WHERE id = $2
       RETURNING id, token_number, status, appointment_id`,
      [status, queue_id]
    );

    if (status === "served") {
      await client.query(
        "UPDATE appointments SET status = 'completed' WHERE id = $1",
        [queue.appointment_id]
      );
    }

    if (status === "skipped") {
      // Keep the appointment in sync instead of leaving it 'booked'.
      await client.query(
        "UPDATE appointments SET status = 'no_show' WHERE id = $1",
        [queue.appointment_id]
      );
    }

    await client.query("COMMIT");

    emitStudentQueueUpdate(queue.student_id, {
      appointment_id: queue.appointment_id,
      queue_id: queue.id,
      token_number: queue.token_number,
      status: status,
      message: `Your token #${queue.token_number} has been marked as ${status}.`,
    });

    res.json({
      success: true,
      message: `Queue token marked as ${status}.`,
      queue: result.rows[0],
    });
  } catch (error) {
    if (client) await client.query("ROLLBACK");

    console.error("Update queue status error:", error.message);

    res.status(500).json({
      success: false,
      message: "Could not update queue status.",
    });
  } finally {
    if (client) client.release();
  }
};


// 8. GET TODAY'S QUEUE
const getTodayQueue = async (req, res) => {
  try {
    const { department_id } = req.query;

    const access = await getAuthorizedDepartment(
      req,
      department_id || null
    );

    if (access.error) {
      return res.status(403).json({
        success: false,
        message: access.error,
      });
    }

    const result = await pool.query(
      `SELECT
          q.id AS queue_id,
          q.token_number,
          q.status AS queue_status,
          q.queue_date,
          a.id AS appointment_id,
          a.appointment_time,
          a.purpose,
          u.full_name AS student_name,
          u.email AS student_email,
          d.name AS department_name
       FROM queue_tokens q
       JOIN appointments a ON q.appointment_id = a.id
       JOIN users u ON a.student_id = u.id
       JOIN departments d ON a.department_id = d.id
       WHERE a.department_id = $1
       AND q.queue_date = $2::date
       ORDER BY q.token_number ASC`,
      [access.departmentId, getTodayQueueDate()]
    );

    res.json({
      success: true,
      count: result.rows.length,
      queue: result.rows,
    });
  } catch (error) {
    console.error("Today's queue error:", error.message);

    res.status(500).json({
      success: false,
      message: "Could not retrieve today's queue.",
    });
  }
};


// 9. GET QUEUE HISTORY
const getQueueHistory = async (req, res) => {
  try {
    const { department_id } = req.query;

    const access = await getAuthorizedDepartment(
      req,
      department_id || null
    );

    if (access.error) {
      return res.status(403).json({
        success: false,
        message: access.error,
      });
    }

    const result = await pool.query(
      `SELECT
          q.id AS queue_id,
          q.token_number,
          q.status AS queue_status,
          q.queue_date,
          a.id AS appointment_id,
          a.appointment_time,
          a.purpose,
          u.full_name AS student_name,
          u.email AS student_email,
          d.name AS department_name
       FROM queue_tokens q
       JOIN appointments a ON q.appointment_id = a.id
       JOIN users u ON a.student_id = u.id
       JOIN departments d ON a.department_id = d.id
       WHERE a.department_id = $1
       AND q.status IN ('served', 'skipped')
       ORDER BY q.queue_date DESC, q.token_number DESC`,
      [access.departmentId]
    );

    res.json({
      success: true,
      count: result.rows.length,
      history: result.rows,
    });
  } catch (error) {
    console.error("Queue history error:", error.message);

    res.status(500).json({
      success: false,
      message: "Could not retrieve queue history.",
    });
  }
};


module.exports = {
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
};
