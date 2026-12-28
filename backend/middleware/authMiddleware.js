
const jwt = require("jsonwebtoken");
const pool = require("../config/db");
const { getAuthToken } = require("../utils/authCookies");

// Session JWT lives only in the HttpOnly auth_token cookie
// (never localStorage / Authorization header), so XSS cannot
// steal it. State-changing requests additionally need the
// CSRF double-submit check (see csrfMiddleware).
const protect = async (req, res, next) => {
  const token = getAuthToken(req);

  if (!token) {
    return res.status(401).json({
      success: false,
      message: "Authentication required.",
    });
  }

  if (!process.env.JWT_SECRET) {
    console.error("JWT_SECRET is missing from environment variables.");

    return res.status(500).json({
      success: false,
      message: "Server authentication configuration error.",
    });
  }

  let decoded;

  try {
    decoded = jwt.verify(token, process.env.JWT_SECRET, {
      algorithms: ["HS256"],
    });
  } catch (error) {
    return res.status(401).json({
      success: false,
      message: "Invalid or expired token.",
    });
  }

  if (!decoded.id) {
    return res.status(401).json({
      success: false,
      message: "Invalid authentication token.",
    });
  }

  try {
    const result = await pool.query(
      `SELECT id, role, department_id
       FROM users
       WHERE id = $1`,
      [decoded.id]
    );

    if (result.rows.length === 0) {
      return res.status(401).json({
        success: false,
        message: "User account no longer exists.",
      });
    }

    req.user = result.rows[0];

    next();
  } catch (error) {
    console.error("Authentication database error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Unable to verify authentication.",
    });
  }
};

// Restrict access by current database role
const authorize = (...allowedRoles) => {
  return (req, res, next) => {
    if (!req.user || !allowedRoles.includes(req.user.role)) {
      return res.status(403).json({
        success: false,
        message: "You do not have permission to access this resource.",
      });
    }

    next();
  };
};

module.exports = { protect, authorize };