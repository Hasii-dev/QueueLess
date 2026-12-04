
const { test, mock } = require("node:test");
const assert = require("node:assert/strict");
const jwt = require("jsonwebtoken");

const pool = require("../config/db");
const { protect, authorize } = require("../middleware/authMiddleware");

process.env.JWT_SECRET = "test-secret-for-queueless";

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

function createRequest(token) {
  return {
    headers: token
      ? { authorization: `Bearer ${token}` }
      : {},
  };
}

test("protect rejects requests without a token", async () => {
  const req = createRequest();
  const res = createResponse();
  let nextCalled = false;

  await protect(req, res, () => {
    nextCalled = true;
  });

  assert.equal(res.statusCode, 401);
  assert.equal(nextCalled, false);
});

test("protect rejects an invalid token", async () => {
  const req = createRequest("invalid-token");
  const res = createResponse();
  let nextCalled = false;

  await protect(req, res, () => {
    nextCalled = true;
  });

  assert.equal(res.statusCode, 401);
  assert.equal(nextCalled, false);
});

test("protect rejects a token without a user ID", async () => {
  const token = jwt.sign(
    { role: "admin" },
    process.env.JWT_SECRET
  );

  const req = createRequest(token);
  const res = createResponse();
  let nextCalled = false;

  await protect(req, res, () => {
    nextCalled = true;
  });

  assert.equal(res.statusCode, 401);
  assert.equal(nextCalled, false);
});

test("protect rejects a user who no longer exists", async (t) => {
  const token = jwt.sign(
    { id: 999 },
    process.env.JWT_SECRET
  );

  const dbMock = t.mock.method(pool, "query", async () => ({
    rows: [],
  }));

  const req = createRequest(token);
  const res = createResponse();
  let nextCalled = false;

  await protect(req, res, () => {
    nextCalled = true;
  });

  assert.equal(res.statusCode, 401);
  assert.equal(nextCalled, false);
  assert.equal(dbMock.mock.callCount(), 1);
});

test("protect loads the current user role from the database", async (t) => {
  const token = jwt.sign(
    { id: 2, role: "admin" },
    process.env.JWT_SECRET
  );

  const currentUser = {
    id: 2,
    role: "staff",
    department_id: 1,
  };

  t.mock.method(pool, "query", async () => ({
    rows: [currentUser],
  }));

  const req = createRequest(token);
  const res = createResponse();
  let nextCalled = false;

  await protect(req, res, () => {
    nextCalled = true;
  });

  assert.equal(nextCalled, true);
  assert.deepEqual(req.user, currentUser);
  assert.equal(req.user.role, "staff");
});

test("protect handles database errors", async (t) => {
  t.mock.method(pool, "query", async () => {
    throw new Error("Test database error");
  });

  const token = jwt.sign(
    { id: 2 },
    process.env.JWT_SECRET
  );

  const req = createRequest(token);
  const res = createResponse();
  let nextCalled = false;

  const originalError = console.error;
  console.error = () => {};

  try {
    await protect(req, res, () => {
      nextCalled = true;
    });
  } finally {
    console.error = originalError;
  }

  assert.equal(res.statusCode, 500);
  assert.equal(nextCalled, false);
});

test("authorize allows an approved role", () => {
  const req = {
    user: { id: 1, role: "admin" },
  };

  const res = createResponse();
  let nextCalled = false;

  authorize("admin")(req, res, () => {
    nextCalled = true;
  });

  assert.equal(nextCalled, true);
});

test("authorize rejects a role without permission", () => {
  const req = {
    user: { id: 1, role: "student" },
  };

  const res = createResponse();
  let nextCalled = false;

  authorize("admin")(req, res, () => {
    nextCalled = true;
  });

  assert.equal(res.statusCode, 403);
  assert.equal(nextCalled, false);
});
