
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const crypto = require("crypto");
const pool = require("../config/db");
const { sendOTPEmail } = require("../services/emailService");
const {
  setAuthCookies,
  clearAuthCookies,
  ensureCsrfToken,
} = require("../utils/authCookies");

// Demo fallback: Resend's onboarding@resend.dev sender can only
// deliver to the Resend account owner until a domain is verified,
// so OTP email to any other address fails. While that sender (or
// DEMO_MODE=true) is in use, a failed delivery returns the OTP in
// the API response as `demoOtp` so portfolio testers can still
// register/log in. This only applies to register/login, where the
// caller has just proved the account password — never to
// password_reset, where knowing an email alone must not be enough.
// With a verified sending domain the email succeeds and no OTP is
// ever returned.
const demoOtpFallbackEnabled = () =>
  process.env.DEMO_MODE === "true" ||
  !process.env.EMAIL_FROM ||
  process.env.EMAIL_FROM === "onboarding@resend.dev";

const otpResponseFields = (otpResult) =>
  otpResult.demoOtp
    ? {
        demoOtp: otpResult.demoOtp,
        message:
          "Demo mode: email delivery is limited, so your verification code is shown on screen.",
      }
    : { message: "Verification code sent to your email." };

const generateAndSendOTP = async (userId, email, purpose) => {
  // Prevent repeated OTP requests within 60 seconds
  const recentOTP = await pool.query(
    `SELECT id FROM email_otps
     WHERE user_id = $1
       AND purpose = $2
       AND created_at > NOW() - INTERVAL '60 seconds'
       AND consumed_at IS NULL`,
    [userId, purpose]
  );

  if (recentOTP.rows.length > 0) {
    return { limited: true };
  }

  // Invalidate previous OTPs
  await pool.query(
    `UPDATE email_otps
     SET consumed_at = NOW()
     WHERE user_id = $1
       AND purpose = $2
       AND consumed_at IS NULL`,
    [userId, purpose]
  );

  // Generate a cryptographically secure 6-digit OTP
  const otp = crypto.randomInt(0, 1000000)
    .toString()
    .padStart(6, "0");

  const otpHash = await bcrypt.hash(otp, 10);

  await pool.query(
    `INSERT INTO email_otps
      (user_id, otp_hash, purpose, expires_at)
     VALUES ($1, $2, $3, NOW() + INTERVAL '5 minutes')`,
    [userId, otpHash, purpose]
  );

  try {
    await sendOTPEmail(email, otp, purpose);
  } catch (error) {
    if (
      demoOtpFallbackEnabled() &&
      (purpose === "register" || purpose === "login")
    ) {
      console.error(
        "OTP email delivery failed, demo OTP returned instead:",
        error.message
      );
      return { limited: false, emailDelivered: false, demoOtp: otp };
    }

    await pool.query(
      `UPDATE email_otps
       SET consumed_at = NOW()
       WHERE user_id = $1
         AND purpose = $2
         AND consumed_at IS NULL`,
      [userId, purpose]
    );

    throw error;
  }

  return { limited: false, emailDelivered: true };
};

// Generate JWT only after successful OTP verification.
// The JWT goes in an HttpOnly cookie only — it is never sent in
// the response body, so frontend JavaScript cannot read or store
// it. The CSRF token is returned for in-memory use by the SPA.
const createAuthResponse = (res, user) => {
  const token = jwt.sign(
    { id: user.id, role: user.role },
    process.env.JWT_SECRET,
    { expiresIn: "1d", algorithm: "HS256" }
  );

  const csrfToken = setAuthCookies(res, token);

  return res.json({
    success: true,
    message: "Authentication successful.",
    csrfToken,
    user: {
      id: user.id,
      full_name: user.full_name,
      email: user.email,
      role: user.role,
    },
  });
};

// Logout clears the session + CSRF cookies server-side.
const logout = (req, res) => {
  clearAuthCookies(res);
  return res.json({
    success: true,
    message: "Logged out successfully.",
  });
};

// Lets a reloaded SPA recover its in-memory CSRF token for the
// existing cookie session.
const getCsrfToken = (req, res) => {
  return res.json({
    success: true,
    csrfToken: ensureCsrfToken(req, res),
  });
};

// Student registration
const register = async (req, res) => {
  try {
    const { full_name, email, password, phone } = req.body || {};

    if (
      typeof full_name !== "string" ||
      !full_name.trim() ||
      full_name.trim().length > 100 ||
      typeof email !== "string" ||
      !email.trim() ||
      email.length > 254 ||
      typeof password !== "string" ||
      !password ||
      password.length > 128 ||
      (phone !== undefined &&
        phone !== null &&
        (typeof phone !== "string" || phone.length > 20))
    ) {
      return res.status(400).json({
        success: false,
        message: "Name, email and password are required.",
      });
    }

    if (password.length < 8) {
      return res.status(400).json({
        success: false,
        message: "Password must be at least 8 characters.",
      });
    }

    const normalizedEmail = email.toLowerCase().trim();

    const existingUser = await pool.query(
      "SELECT id, role, is_email_verified FROM users WHERE email = $1",
      [normalizedEmail]
    );

    if (
      existingUser.rows.length > 0 &&
      (existingUser.rows[0].is_email_verified ||
        existingUser.rows[0].role !== "student")
    ) {
      return res.status(409).json({
        success: false,
        message:
          "An account with this email already exists. Please sign in instead.",
      });
    }

    const passwordHash = await bcrypt.hash(password, 12);

    // Public registration always creates a student account. An
    // unverified student left over from an earlier failed attempt
    // (e.g. OTP email could not be delivered) can register again:
    // their details/password are refreshed and a new OTP is issued.
    const result =
      existingUser.rows.length > 0
        ? await pool.query(
            `UPDATE users
             SET full_name = $1, password_hash = $2, phone = $3
             WHERE id = $4
             RETURNING id, full_name, email, role`,
            [
              full_name.trim(),
              passwordHash,
              phone || null,
              existingUser.rows[0].id,
            ]
          )
        : await pool.query(
            `INSERT INTO users
              (full_name, email, password_hash, role, phone, is_email_verified)
             VALUES ($1, $2, $3, 'student', $4, FALSE)
             RETURNING id, full_name, email, role`,
            [
              full_name.trim(),
              normalizedEmail,
              passwordHash,
              phone || null,
            ]
          );

    const user = result.rows[0];

    const otpResult = await generateAndSendOTP(
      user.id,
      user.email,
      "register"
    );

    if (otpResult.limited) {
      return res.status(429).json({
        success: false,
        message: "Please wait before requesting another OTP.",
      });
    }

    return res.status(201).json({
      success: true,
      requiresOTP: true,
      purpose: "register",
      ...otpResponseFields(otpResult),
      email: user.email,
    });
  } catch (error) {
    console.error("Registration error:", error.message);

    res.status(500).json({
      success: false,
      message:
        "We could not create your account right now. Please wait a minute and try again.",
    });
  }
};

// User login: password first, email OTP second
const login = async (req, res) => {
  try {
    const { email, password } = req.body || {};

    if (
      typeof email !== "string" ||
      !email.trim() ||
      email.length > 254 ||
      typeof password !== "string" ||
      !password ||
      password.length > 128
    ) {
      return res.status(400).json({
        success: false,
        message: "Email and password are required.",
      });
    }

    const result = await pool.query(
      `SELECT id, full_name, email, password_hash, role,
              is_email_verified
       FROM users
       WHERE email = $1`,
      [email.toLowerCase().trim()]
    );

    if (result.rows.length === 0) {
      return res.status(401).json({
        success: false,
        message: "Invalid email or password.",
      });
    }

    const user = result.rows[0];

    const passwordMatch = await bcrypt.compare(
      password,
      user.password_hash
    );

    if (!passwordMatch) {
      return res.status(401).json({
        success: false,
        message: "Invalid email or password.",
      });
    }

    const purpose = user.is_email_verified
      ? "login"
      : "register";

    const otpResult = await generateAndSendOTP(
      user.id,
      user.email,
      purpose
    );

    if (otpResult.limited) {
      return res.status(429).json({
        success: false,
        message: "Please wait 60 seconds before requesting another OTP.",
      });
    }

    return res.json({
      success: true,
      requiresOTP: true,
      purpose,
      ...otpResponseFields(otpResult),
      email: user.email,
    });
  } catch (error) {
    console.error("Login error:", error.message);

    res.status(500).json({
      success: false,
      message: "Login failed. Please try again.",
    });
  }
};

// Verify email OTP

const verifyOTP = async (req, res) => {
  const client = await pool.connect();
  let transactionStarted = false;

  try {
    const { email, otp, purpose } = req.body || {};

    if (
      typeof email !== "string" ||
      !email.trim() ||
      email.length > 254 ||
      (typeof otp !== "string" && typeof otp !== "number") ||
      !purpose
    ) {
      return res.status(400).json({
        success: false,
        message: "Email, OTP and purpose are required.",
      });
    }

    if (!/^\d{6}$/.test(String(otp))) {
      return res.status(400).json({
        success: false,
        message: "Enter a valid 6-digit OTP.",
      });
    }

    if (!["register", "login"].includes(purpose)) {
      return res.status(400).json({
        success: false,
        message: "Invalid verification purpose.",
      });
    }

    await client.query("BEGIN");
    transactionStarted = true;

    const userResult = await client.query(
      `SELECT id, full_name, email, role, is_email_verified
       FROM users
       WHERE email = $1`,
      [email.toLowerCase().trim()]
    );

    if (userResult.rows.length === 0) {
      await client.query("ROLLBACK");
      transactionStarted = false;

      return res.status(400).json({
        success: false,
        message: "Invalid or expired verification code.",
      });
    }

    const user = userResult.rows[0];

    // Prevent login OTP verification for unverified accounts
    if (purpose === "login" && !user.is_email_verified) {
      await client.query("ROLLBACK");
      transactionStarted = false;

      return res.status(403).json({
        success: false,
        message: "Please verify your email first.",
      });
    }

    // Prevent registration OTP from being used for an already verified account
    if (purpose === "register" && user.is_email_verified) {
      await client.query("ROLLBACK");
      transactionStarted = false;

      return res.status(400).json({
        success: false,
        message: "Email is already verified. Please log in.",
      });
    }

    const otpResult = await client.query(
      `SELECT id, otp_hash, attempts
       FROM email_otps
       WHERE user_id = $1
         AND purpose = $2
         AND consumed_at IS NULL
         AND expires_at > NOW()
       ORDER BY created_at DESC
       LIMIT 1
       FOR UPDATE`,
      [user.id, purpose]
    );

    if (otpResult.rows.length === 0) {
      await client.query("ROLLBACK");
      transactionStarted = false;

      return res.status(400).json({
        success: false,
        message: "Invalid or expired verification code.",
      });
    }

    const savedOTP = otpResult.rows[0];

    if (savedOTP.attempts >= 5) {
      await client.query(
        `UPDATE email_otps
         SET consumed_at = NOW()
         WHERE id = $1`,
        [savedOTP.id]
      );

      await client.query("COMMIT");
      transactionStarted = false;

      return res.status(429).json({
        success: false,
        message: "Too many attempts. Request a new OTP.",
      });
    }

    const otpMatches = await bcrypt.compare(
      String(otp),
      savedOTP.otp_hash
    );

    if (!otpMatches) {
      await client.query(
        `UPDATE email_otps
         SET attempts = attempts + 1
         WHERE id = $1`,
        [savedOTP.id]
      );

      await client.query("COMMIT");
      transactionStarted = false;

      return res.status(400).json({
        success: false,
        message: "Incorrect OTP.",
      });
    }

    await client.query(
      `UPDATE email_otps
       SET consumed_at = NOW()
       WHERE id = $1`,
      [savedOTP.id]
    );

    if (purpose === "register") {
      await client.query(
        `UPDATE users
         SET is_email_verified = TRUE
         WHERE id = $1`,
        [user.id]
      );

      user.is_email_verified = true;
    }

    await client.query("COMMIT");
    transactionStarted = false;

    return createAuthResponse(res, user);

  } catch (error) {
    if (transactionStarted) {
      try {
        await client.query("ROLLBACK");
      } catch (rollbackError) {
        console.error("Transaction rollback error:", rollbackError.message);
      }
    }

    console.error("OTP verification error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Verification failed. Please try again.",
    });

  } finally {
    client.release();
  }
};


// Resend OTP with password verification
const resendOTP = async (req, res) => {
  try {
    const { email, password, purpose } = req.body || {};

    if (
  !email ||
  typeof email !== "string" ||
  email.length > 254 ||
  !password ||
  typeof password !== "string" ||
  password.length > 128 ||
  !["register", "login"].includes(purpose)
) {
      return res.status(400).json({
        success: false,
        message: "Email, password and valid purpose are required.",
      });
    }

    const result = await pool.query(
      `SELECT id, email, password_hash, is_email_verified
       FROM users
       WHERE email = $1`,
      [email.toLowerCase().trim()]
    );

    if (result.rows.length === 0) {
      return res.status(401).json({
        success: false,
        message: "Invalid email or password.",
      });
    }

    const user = result.rows[0];

    // Verify password before sending another OTP
    const passwordMatch = await bcrypt.compare(
      password,
      user.password_hash
    );

    if (!passwordMatch) {
      return res.status(401).json({
        success: false,
        message: "Invalid email or password.",
      });
    }

    // Check whether the requested OTP purpose is valid
    if (
      (purpose === "register" && user.is_email_verified) ||
      (purpose === "login" && !user.is_email_verified)
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid OTP request.",
      });
    }

    const otpResult = await generateAndSendOTP(
      user.id,
      user.email,
      purpose
    );

    if (otpResult.limited) {
      return res.status(429).json({
        success: false,
        message: "Please wait 60 seconds before requesting another OTP.",
      });
    }

    return res.json({
      success: true,
      ...otpResponseFields(otpResult),
    });
  } catch (error) {
    console.error("Resend OTP error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Could not resend OTP.",
    });
  }
};

// Forgot password: same flow for student, staff and admin accounts.
// The response is always generic so it never reveals whether an
// account exists for the submitted email (no user enumeration).
const forgotPassword = async (req, res) => {
  const genericMessage =
    "If an account with this email exists, a password reset code has been sent.";

  try {
    const { email } = req.body || {};

    if (
      typeof email !== "string" ||
      !email.trim() ||
      email.length > 254
    ) {
      return res.status(400).json({
        success: false,
        message: "A valid email address is required.",
      });
    }

    const result = await pool.query(
      "SELECT id, email FROM users WHERE email = $1",
      [email.toLowerCase().trim()]
    );

    if (result.rows.length > 0) {
      const user = result.rows[0];

      try {
        // OTP is bcrypt-hashed, expires in 5 minutes, 60s resend cooldown.
        // A "limited" result or a mail failure stays hidden behind the
        // generic response.
        await generateAndSendOTP(user.id, user.email, "password_reset");
      } catch (mailError) {
        console.error("Password reset email error:", mailError.message);
      }
    }

    return res.json({
      success: true,
      message: genericMessage,
    });
  } catch (error) {
    console.error("Forgot password error:", error.message);

    // Still generic: do not leak account existence through errors.
    return res.json({
      success: true,
      message: genericMessage,
    });
  }
};

// Reset password with the emailed OTP (all roles).
const resetPassword = async (req, res) => {
  const client = await pool.connect();
  let transactionStarted = false;

  try {
    const { email, otp } = req.body || {};
    const newPassword =
      (req.body || {}).newPassword ??
      (req.body || {}).new_password ??
      (req.body || {}).password;

    if (
      typeof email !== "string" ||
      !email.trim() ||
      email.length > 254 ||
      (typeof otp !== "string" && typeof otp !== "number") ||
      typeof newPassword !== "string" ||
      !newPassword ||
      newPassword.length > 128
    ) {
      return res.status(400).json({
        success: false,
        message: "Email, reset code and new password are required.",
      });
    }

    if (!/^\d{6}$/.test(String(otp))) {
      return res.status(400).json({
        success: false,
        message: "Enter a valid 6-digit reset code.",
      });
    }

    if (newPassword.length < 8) {
      return res.status(400).json({
        success: false,
        message: "Password must be at least 8 characters.",
      });
    }

    await client.query("BEGIN");
    transactionStarted = true;

    const userResult = await client.query(
      "SELECT id, email FROM users WHERE email = $1",
      [email.toLowerCase().trim()]
    );

    if (userResult.rows.length === 0) {
      await client.query("ROLLBACK");
      transactionStarted = false;

      return res.status(400).json({
        success: false,
        message: "Invalid or expired reset code.",
      });
    }

    const user = userResult.rows[0];

    const otpResult = await client.query(
      `SELECT id, otp_hash, attempts
       FROM email_otps
       WHERE user_id = $1
         AND purpose = 'password_reset'
         AND consumed_at IS NULL
         AND expires_at > NOW()
       ORDER BY created_at DESC
       LIMIT 1
       FOR UPDATE`,
      [user.id]
    );

    if (otpResult.rows.length === 0) {
      await client.query("ROLLBACK");
      transactionStarted = false;

      return res.status(400).json({
        success: false,
        message: "Invalid or expired reset code.",
      });
    }

    const savedOTP = otpResult.rows[0];

    if (savedOTP.attempts >= 5) {
      await client.query(
        "UPDATE email_otps SET consumed_at = NOW() WHERE id = $1",
        [savedOTP.id]
      );
      await client.query("COMMIT");
      transactionStarted = false;

      return res.status(429).json({
        success: false,
        message: "Too many attempts. Request a new reset code.",
      });
    }

    const otpMatches = await bcrypt.compare(
      String(otp),
      savedOTP.otp_hash
    );

    if (!otpMatches) {
      await client.query(
        "UPDATE email_otps SET attempts = attempts + 1 WHERE id = $1",
        [savedOTP.id]
      );
      await client.query("COMMIT");
      transactionStarted = false;

      return res.status(400).json({
        success: false,
        message: "Incorrect reset code.",
      });
    }

    const passwordHash = await bcrypt.hash(newPassword, 12);

    // The OTP proves email ownership, so the account is verified too.
    await client.query(
      `UPDATE users
       SET password_hash = $1, is_email_verified = TRUE
       WHERE id = $2`,
      [passwordHash, user.id]
    );

    // Invalidate the reset OTP and every other outstanding OTP.
    await client.query(
      `UPDATE email_otps
       SET consumed_at = NOW()
       WHERE user_id = $1 AND consumed_at IS NULL`,
      [user.id]
    );

    await client.query("COMMIT");
    transactionStarted = false;

    return res.json({
      success: true,
      message: "Password reset successful. Please log in with your new password.",
    });
  } catch (error) {
    if (transactionStarted) {
      try {
        await client.query("ROLLBACK");
      } catch (rollbackError) {
        console.error("Transaction rollback error:", rollbackError.message);
      }
    }

    console.error("Reset password error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Password reset failed. Please try again.",
    });
  } finally {
    client.release();
  }
};

module.exports = {
  register,
  login,
  verifyOTP,
  resendOTP,
  forgotPassword,
  resetPassword,
  logout,
  getCsrfToken,
};
