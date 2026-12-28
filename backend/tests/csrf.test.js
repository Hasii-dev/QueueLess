const { test } = require("node:test");
const assert = require("node:assert/strict");

const { csrfProtection } = require("../middleware/csrfMiddleware");
const {
  parseCookies,
  setAuthCookies,
  isValidCsrfToken,
} = require("../utils/authCookies");

function createResponse() {
  return {
    statusCode: 200,
    body: null,
    cookies: {},
    status(code) {
      this.statusCode = code;
      return this;
    },
    json(data) {
      this.body = data;
      return this;
    },
    cookie(name, value, options) {
      this.cookies[name] = { value, options };
      return this;
    },
  };
}

test("parseCookies reads auth and csrf cookies", () => {
  const cookies = parseCookies("auth_token=abc; csrf_token=xyz");
  assert.equal(cookies.auth_token, "abc");
  assert.equal(cookies.csrf_token, "xyz");
});

test("setAuthCookies sets HttpOnly cookies and returns csrf token", () => {
  const res = createResponse();
  const csrfToken = setAuthCookies(res, "jwt-value");

  assert.equal(res.cookies.auth_token.value, "jwt-value");
  assert.equal(res.cookies.auth_token.options.httpOnly, true);
  assert.equal(res.cookies.csrf_token.value, csrfToken);
  assert.equal(res.cookies.csrf_token.options.httpOnly, true);
});

test("isValidCsrfToken requires matching header and cookie", () => {
  const req = {
    headers: {
      cookie: "csrf_token=secret-token",
      "x-csrf-token": "secret-token",
    },
  };
  assert.equal(isValidCsrfToken(req), true);

  req.headers["x-csrf-token"] = "wrong-token";
  assert.equal(isValidCsrfToken(req), false);

  delete req.headers["x-csrf-token"];
  assert.equal(isValidCsrfToken(req), false);
});

test("csrfProtection blocks mutating requests without token", () => {
  const req = { method: "POST", path: "/appointments", headers: {} };
  const res = createResponse();
  let nextCalled = false;

  csrfProtection(req, res, () => {
    nextCalled = true;
  });

  assert.equal(res.statusCode, 403);
  assert.equal(nextCalled, false);
});

test("csrfProtection allows safe methods and public auth paths", () => {
  for (const req of [
    { method: "GET", path: "/appointments", headers: {} },
    { method: "POST", path: "/auth/login", headers: {} },
    { method: "POST", path: "/auth/verify-otp", headers: {} },
  ]) {
    const res = createResponse();
    let nextCalled = false;
    csrfProtection(req, res, () => {
      nextCalled = true;
    });
    assert.equal(nextCalled, true, `${req.method} ${req.path}`);
  }
});

test("csrfProtection allows matching double-submit token", () => {
  const req = {
    method: "PATCH",
    path: "/staff/1/status",
    headers: {
      cookie: "csrf_token=abc123",
      "x-csrf-token": "abc123",
    },
  };
  const res = createResponse();
  let nextCalled = false;

  csrfProtection(req, res, () => {
    nextCalled = true;
  });

  assert.equal(nextCalled, true);
});
