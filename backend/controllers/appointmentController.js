
const pool = require("../config/db");

// Get all departments
const getDepartments = async (req, res) => {
  try {
    const result = await pool.query(
      "SELECT * FROM departments ORDER BY id"
    );

    res.json({
      success: true,
      departments: result.rows,
    });
  } catch (error) {
    console.error("Departments error:", error.message);

    res.status(500).json({
      success: false,
      message: "Could not fetch departments.",
    });
  }
};

// Submit an appointment request
const bookAppointment = async (req, res) => {
  const { department_id, appointment_time, purpose } = req.body || {};
  const student_id = req.user.id;

  if (!department_id || !appointment_time || !purpose) {
  return res.status(400).json({
    success: false,
    message: "Department, appointment time and purpose are required.",
  });
}

const departmentId = Number(department_id);

if (!Number.isInteger(departmentId) || departmentId <= 0) {
  return res.status(400).json({
    success: false,
    message: "Please select a valid department.",
  });
}

if (typeof appointment_time !== "string") {
  return res.status(400).json({
    success: false,
    message: "Please provide a valid appointment time.",
  });
}

if (typeof purpose !== "string" || !purpose.trim() || purpose.trim().length > 500) {
  return res.status(400).json({
    success: false,
    message: "Purpose must be between 1 and 500 characters.",
  });
}

  const date = new Date(appointment_time);

  if (Number.isNaN(date.getTime()) || date <= new Date()) {
    return res.status(400).json({
      success: false,
      message: "Please select a valid future appointment time.",
    });
  }

  const client = await pool.connect();

  try {
    await client.query("BEGIN");

    // Check that the department exists
    const department = await client.query(
      "SELECT id FROM departments WHERE id = $1",
      [department_id]
    );

    if (department.rows.length === 0) {
      await client.query("ROLLBACK");

      return res.status(404).json({
        success: false,
        message: "Department not found.",
      });
    }

    // Serialize bookings for this student + department so two
    // simultaneous requests cannot both pass the duplicate check.
    await client.query(
      "SELECT pg_advisory_xact_lock(hashtext($1))",
      [`booking:${student_id}:${departmentId}`]
    );

    // Duplicate guard: same student, department and time already
    // pending or booked.
    const duplicate = await client.query(
      `SELECT id FROM appointments
       WHERE student_id = $1
       AND department_id = $2
       AND appointment_time = $3
       AND status IN ('pending', 'booked')
       LIMIT 1`,
      [student_id, departmentId, date]
    );

    if (duplicate.rows.length > 0) {
      await client.query("ROLLBACK");

      return res.status(409).json({
        success: false,
        message:
          "You already have a pending or booked appointment for this department at this time.",
      });
    }

    // Create appointment with pending status
    const appointmentResult = await client.query(
      `INSERT INTO appointments
       (student_id, department_id, appointment_time, purpose, status)
       VALUES ($1, $2, $3, $4, 'pending')
       RETURNING *`,
      [student_id, departmentId, date, purpose.trim()]
    );

    const appointment = appointmentResult.rows[0];

    // Do not generate a queue token yet.
    // A token will be generated only after staff approval.

    await client.query("COMMIT");

    res.status(201).json({
      success: true,
      message: "Appointment request submitted. Waiting for staff approval.",
      appointment,
      queue: null,
    });
  } catch (error) {
    await client.query("ROLLBACK");

    console.error("Booking error:", error.message);

    res.status(500).json({
      success: false,
      message: "Could not submit appointment request.",
    });
  } finally {
    client.release();
  }
};

// Get appointments belonging to logged-in student
const getMyAppointments = async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT
         a.id AS appointment_id,
         a.appointment_time,
         a.purpose,
         a.status AS appointment_status,
         d.name AS department_name,
         q.token_number,
         q.queue_date,
         q.status AS queue_status
       FROM appointments a
       JOIN departments d ON a.department_id = d.id
       LEFT JOIN queue_tokens q ON q.appointment_id = a.id
       WHERE a.student_id = $1
       ORDER BY a.appointment_time DESC`,
      [req.user.id]
    );

    res.json({
      success: true,
      appointments: result.rows,
    });
  } catch (error) {
    console.error("Appointments error:", error.message);

    res.status(500).json({
      success: false,
      message: "Could not fetch appointments.",
    });
  }
};

module.exports = {
  getDepartments,
  bookAppointment,
  getMyAppointments,
};
