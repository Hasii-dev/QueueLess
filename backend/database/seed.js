// Idempotent database setup + demo seed.
//
// Safe to run on every deploy/start:
//   npm run seed
//
// It creates the schema (IF NOT EXISTS), inserts the default
// departments, and creates demo admin/staff accounts ONLY when
// their env variables are set. Passwords come from the
// environment, never from this file:
//
//   DEMO_ADMIN_EMAIL / DEMO_ADMIN_PASSWORD   (role: admin)
//   DEMO_STAFF_EMAIL / DEMO_STAFF_PASSWORD   (role: staff,
//                                             first department)
//   DEMO_STUDENT_EMAIL / DEMO_STUDENT_PASSWORD (role: student)
//
// Existing accounts are left untouched (passwords are not reset
// on redeploy), so changing a demo password later is done through
// the forgot-password flow.

const fs = require("fs");
const path = require("path");
const bcrypt = require("bcryptjs");
const pool = require("../config/db");

const DEPARTMENTS = [
  ["Student Affairs", "Admissions, enrollment and student records"],
  ["Finance Office", "Fees, challans and payment queries"],
  ["Examination Cell", "Results, transcripts and exam queries"],
  ["IT Support", "LMS, email and campus IT help"],
];

const seedUser = async ({ name, email, password, role, departmentId }) => {
  if (!email || !password) {
    console.log(`Seed: ${role} skipped (env not set).`);
    return;
  }
  const hash = await bcrypt.hash(password, 12);
  const result = await pool.query(
    `INSERT INTO users
       (full_name, email, password_hash, role, department_id, is_email_verified)
     VALUES ($1, $2, $3, $4, $5, TRUE)
     ON CONFLICT (email) DO NOTHING
     RETURNING id`,
    [name, email.toLowerCase(), hash, role, departmentId || null]
  );
  console.log(
    result.rows.length
      ? `Seed: ${role} account created (${email}).`
      : `Seed: ${role} account already exists (${email}), unchanged.`
  );
};

const main = async () => {
  const schema = fs.readFileSync(
    path.join(__dirname, "schema.sql"),
    "utf8"
  );
  await pool.query(schema);
  console.log("Seed: schema ready.");

  // Migrations for databases created before these columns existed.
  await pool.query(
    `ALTER TABLE queue_tokens
       ADD COLUMN IF NOT EXISTS department_id
       INTEGER REFERENCES departments(id)`
  );

  let firstDepartmentId = null;
  for (const [name, description] of DEPARTMENTS) {
    const result = await pool.query(
      `INSERT INTO departments (name, description)
       VALUES ($1, $2)
       ON CONFLICT (name) DO UPDATE SET description = EXCLUDED.description
       RETURNING id`,
      [name, description]
    );
    if (firstDepartmentId === null) {
      firstDepartmentId = result.rows[0].id;
    }
  }
  console.log(`Seed: ${DEPARTMENTS.length} departments ready.`);

  await seedUser({
    name: process.env.DEMO_ADMIN_NAME || "QueueLess Admin",
    email: process.env.DEMO_ADMIN_EMAIL,
    password: process.env.DEMO_ADMIN_PASSWORD,
    role: "admin",
  });
  await seedUser({
    name: process.env.DEMO_STAFF_NAME || "QueueLess Staff",
    email: process.env.DEMO_STAFF_EMAIL,
    password: process.env.DEMO_STAFF_PASSWORD,
    role: "staff",
    departmentId: firstDepartmentId,
  });
  await seedUser({
    name: process.env.DEMO_STUDENT_NAME || "QueueLess Student",
    email: process.env.DEMO_STUDENT_EMAIL,
    password: process.env.DEMO_STUDENT_PASSWORD,
    role: "student",
  });

  console.log("Seed: done.");
};

main()
  .then(() => pool.end())
  .catch(async (error) => {
    console.error("Seed failed:", error.message);
    await pool.end().catch(() => {});
    process.exit(1);
  });
