const { isValidCsrfToken } = require("../utils/authCookies");

const SAFE_METHODS = new Set(["GET", "HEAD", "OPTIONS"]);

// Public auth endpoints run before a session cookie exists, so
// there is nothing for CSRF to protect yet. Login itself also
// requires the email OTP step before any session is issued.
const PUBLIC_AUTH_PATHS = new Set([
  "/auth/register",
  "/auth/login",
  "/auth/verify-otp",
  "/auth/resend-otp",
  "/auth/forgot-password",
  "/auth/reset-password",
]);

// Double-submit CSRF check for every state-changing API request
// that relies on the session cookie: the X-CSRF-Token header
// (kept in frontend memory) must match the HttpOnly csrf cookie.
// A cross-site attacker can make the browser send the cookies,
// but cannot read the token to set the header.
const csrfProtection = (req, res, next) => {
  if (SAFE_METHODS.has(req.method)) return next();
  if (PUBLIC_AUTH_PATHS.has(req.path)) return next();

  if (!isValidCsrfToken(req)) {
    return res.status(403).json({
      success: false,
      message: "Invalid or missing CSRF token.",
    });
  }

  return next();
};

module.exports = { csrfProtection };
