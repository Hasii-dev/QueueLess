
const { test } = require("node:test");
const assert = require("node:assert/strict");

const { bookAppointment } = require("../controllers/appointmentController");

function createResponse() {
  return {
    statusCode: 200,
    body: null,
    status(code) {
      this.statusCode = code;
      return this;
    },
    json(data) {
      this.body = data;
      return this;
    },
  };
}

async function runBooking(body) {
  const req = {
    body,
    user: { id: 1 },
  };

  const res = createResponse();

  await bookAppointment(req, res);

  return res;
}

test("booking rejects missing required fields", async () => {
  const res = await runBooking({
    department_id: 1,
    appointment_time: "2030-01-01T10:00:00",
  });

  assert.equal(res.statusCode, 400);
  assert.equal(
    res.body.message,
    "Department, appointment time and purpose are required."
  );
});

test("booking rejects an invalid department ID", async () => {
  const res = await runBooking({
    department_id: "invalid",
    appointment_time: "2030-01-01T10:00:00",
    purpose: "Transcript collection",
  });

  assert.equal(res.statusCode, 400);
  assert.equal(res.body.message, "Please select a valid department.");
});

test("booking rejects a non-string appointment time", async () => {
  const res = await runBooking({
    department_id: 1,
    appointment_time: 12345,
    purpose: "Transcript collection",
  });

  assert.equal(res.statusCode, 400);
  assert.equal(
    res.body.message,
    "Please provide a valid appointment time."
  );
});

test("booking rejects an empty purpose", async () => {
  const res = await runBooking({
    department_id: 1,
    appointment_time: "2030-01-01T10:00:00",
    purpose: "   ",
  });

  assert.equal(res.statusCode, 400);
  assert.equal(
    res.body.message,
    "Purpose must be between 1 and 500 characters."
  );
});

test("booking rejects a purpose longer than 500 characters", async () => {
  const res = await runBooking({
    department_id: 1,
    appointment_time: "2030-01-01T10:00:00",
    purpose: "A".repeat(501),
  });

  assert.equal(res.statusCode, 400);
  assert.equal(
    res.body.message,
    "Purpose must be between 1 and 500 characters."
  );
});

test("booking rejects an invalid appointment date", async () => {
  const res = await runBooking({
    department_id: 1,
    appointment_time: "not-a-date",
    purpose: "Transcript collection",
  });

  assert.equal(res.statusCode, 400);
  assert.equal(
    res.body.message,
    "Please select a valid future appointment time."
  );
});
