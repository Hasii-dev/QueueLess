const crypto = require("crypto");

const AUTH_COOKIE = "auth_token";
const CSRF_COOKIE = "csrf_token";
const SESSION_MAX_AGE_MS = 24 * 60 * 60 * 1000; // matches JWT 1d expiry

const isProduction = () => process.env.NODE_ENV === "production";

// Frontend (Vercel) and API (Railway) are different sites in
// production, so the session cookie needs SameSite=None + Secure
// to be sent cross-site. Locally both run on localhost, where
// SameSite=Lax works and Secure would break plain http.
const cookieOptions = () => ({
  httpOnly: true,
  secure: isProduction(),
  sameSite: isProduction() ? "none" : "lax",
  path: "/",
  maxAge: SESSION_MAX_AGE_MS,
});

const parseCookies = (cookieHeader) => {
  const cookies = {};
  if (!cookieHeader || typeof cookieHeader !== "string") return cookies;

  for (const part of cookieHeader.split(";")) {
    const index = part.indexOf("=");
    if (index === -1) continue;
    const name = part.slice(0, index).trim();
    const value = part.slice(index + 1).trim();
    if (!name) continue;
    try {
      cookies[name] = decodeURIComponent(value);
    } catch {
      cookies[name] = value;
    }
  }
  return cookies;
};

const getAuthToken = (req) =>
  parseCookies(req.headers?.cookie)[AUTH_COOKIE] || null;

const getCsrfCookie = (req) =>
  parseCookies(req.headers?.cookie)[CSRF_COOKIE] || null;

const generateCsrfToken = () => crypto.randomBytes(32).toString("hex");

// Sets the HttpOnly session cookie plus a matching CSRF cookie.
// The CSRF value is also returned so the API can hand it to the
// frontend in the response body; the frontend keeps it in memory
// only (never localStorage) and echoes it in X-CSRF-Token.
const setAuthCookies = (res, token) => {
  const csrfToken = generateCsrfToken();
  res.cookie(AUTH_COOKIE, token, cookieOptions());
  res.cookie(CSRF_COOKIE, csrfToken, cookieOptions());
  return csrfToken;
};

const clearAuthCookies = (res) => {
  const options = { ...cookieOptions(), maxAge: undefined };
  res.clearCookie(AUTH_COOKIE, options);
  res.clearCookie(CSRF_COOKIE, options);
};

// Returns the existing CSRF cookie value, issuing one if missing
// (e.g. session restored after a page reload).
const ensureCsrfToken = (req, res) => {
  const existing = getCsrfCookie(req);
  if (existing) return existing;
  const csrfToken = generateCsrfToken();
  res.cookie(CSRF_COOKIE, csrfToken, cookieOptions());
  return csrfToken;
};

const isValidCsrfToken = (req) => {
  const cookieToken = getCsrfCookie(req);
  const headerToken = req.headers?.["x-csrf-token"];
  if (!cookieToken || !headerToken || typeof headerToken !== "string") {
    return false;
  }
  const cookieBuffer = Buffer.from(cookieToken);
  const headerBuffer = Buffer.from(headerToken);
  return (
    cookieBuffer.length === headerBuffer.length &&
    crypto.timingSafeEqual(cookieBuffer, headerBuffer)
  );
};

module.exports = {
  AUTH_COOKIE,
  CSRF_COOKIE,
  parseCookies,
  getAuthToken,
  getCsrfCookie,
  generateCsrfToken,
  setAuthCookies,
  clearAuthCookies,
  ensureCsrfToken,
  isValidCsrfToken,
};
