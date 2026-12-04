
const { test } = require("node:test");
const assert = require("node:assert/strict");

const {
  updateUserRole,
  deleteUser,
} = require("../controllers/adminController");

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

test("updateUserRole rejects an invalid user ID", async () => {
  const req = {
    params: { user_id: "abc" },
    body: { role: "staff" },
    user: { id: 3 },
  };

  const res = createResponse();

  await updateUserRole(req, res);

  assert.equal(res.statusCode, 400);
  assert.equal(res.body.message, "Invalid user ID.");
});

test("updateUserRole rejects a zero user ID", async () => {
  const req = {
    params: { user_id: "0" },
    body: { role: "staff" },
    user: { id: 3 },
  };

  const res = createResponse();

  await updateUserRole(req, res);

  assert.equal(res.statusCode, 400);
  assert.equal(res.body.message, "Invalid user ID.");
});

test("deleteUser rejects an invalid user ID", async () => {
  const req = {
    params: { user_id: "abc" },
    user: { id: 3 },
  };

  const res = createResponse();

  await deleteUser(req, res);

  assert.equal(res.statusCode, 400);
  assert.equal(res.body.message, "Invalid user ID.");
});

test("deleteUser rejects a negative user ID", async () => {
  const req = {
    params: { user_id: "-5" },
    user: { id: 3 },
  };

  const res = createResponse();

  await deleteUser(req, res);

  assert.equal(res.statusCode, 400);
  assert.equal(res.body.message, "Invalid user ID.");
});
