
const express = require("express");
const cors = require("cors");
const http = require("http");
const { Server } = require("socket.io");
const jwt = require("jsonwebtoken");
require("dotenv").config();
if (!process.env.JWT_SECRET) {
  throw new Error("JWT_SECRET is missing from environment variables.");
}

// Database connection
const pool = require("./config/db");

// Socket service
const { setIO } = require("./services/socketService");

// Routes
const authRoutes = require("./routes/authRoutes");
const appointmentRoutes = require("./routes/appointmentRoutes");
const staffRoutes = require("./routes/staffRoutes");
const adminRoutes = require("./routes/adminRoutes");
const departmentRoutes = require("./routes/departmentRoutes");

// Authentication middleware
const {
  protect,
  authorize,
} = require("./middleware/authMiddleware");

const app = express();

// Behind Render/Railway/Vercel proxies, trust one proxy hop so
// rate limiting sees the real client IP instead of a shared
// proxy IP bucket.
app.set("trust proxy", 1);
app.disable("x-powered-by");

// Global middleware
// FRONTEND_URL may list several origins comma-separated
// (production + preview deployments).
const frontendOrigins = (
  process.env.FRONTEND_URL || "http://localhost:5173"
)
  .split(",")
  .map((origin) => origin.trim())
  .filter(Boolean);

// Security headers (Helmet-equivalent for this JSON API, no extra
// dependency): deny framing, no MIME sniffing, strict referrer,
// HSTS, and a CSP that allows nothing to load from API responses.
app.use((req, res, next) => {
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("X-Frame-Options", "DENY");
  res.setHeader("Referrer-Policy", "no-referrer");
  res.setHeader(
    "Strict-Transport-Security",
    "max-age=31536000; includeSubDomains"
  );
  res.setHeader(
    "Content-Security-Policy",
    "default-src 'none'; frame-ancestors 'none'"
  );
  res.setHeader("Cross-Origin-Resource-Policy", "same-site");
  next();
});

app.use(
  cors({
    origin: frontendOrigins,
  })
);

app.use(express.json({ limit: "100kb" }));

// Create HTTP server
const server = http.createServer(app);

// Create Socket.IO server
const io = new Server(server, {
  cors: {
  origin: frontendOrigins,
  methods: ["GET", "POST"],
},
});

// Authenticate Socket.IO connections using JWT
io.use(async (socket, next) => {
  try {
    const token = socket.handshake.auth?.token;

    if (!token) {
      return next(new Error("Authentication required."));
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET, {
      algorithms: ["HS256"],
    });

const result = await pool.query(
  `SELECT id, role, department_id
   FROM users
   WHERE id = $1 AND role = $2`,
  [decoded.id, decoded.role]
);

    if (result.rows.length === 0) {
      return next(new Error("User not found."));
    }

    socket.user = result.rows[0];

    next();
  } catch (error) {
    next(new Error("Invalid or expired token."));
  }
});

// Handle authenticated socket connections
io.on("connection", (socket) => {
  console.log(
    `Socket connected: User ${socket.user.id} (${socket.user.role})`
  );

  // Every user joins their own private room
  socket.join(`user:${socket.user.id}`);

  // Staff joins their assigned department room
  if (
    socket.user.role === "staff" &&
    socket.user.department_id
  ) {
    socket.join(`department:${socket.user.department_id}`);
  }

  socket.on("disconnect", () => {
    console.log(`Socket disconnected: User ${socket.user.id}`);
  });
});

// Make Socket.IO available to other backend files
setIO(io);

// Home route
app.get("/", (req, res) => {
  res.send("QueueLess API is running successfully!");
});

// Database test route
app.get("/api/db-test", async (req, res) => {
  try {
    const result = await pool.query("SELECT NOW()");

    res.json({
      success: true,
      message: "Database connected successfully!",
      databaseTime: result.rows[0].now,
    });
  } catch (error) {
    console.error("Database error:", error.message);

    res.status(500).json({
      success: false,
      message: "Database connection failed.",
    });
  }
});

// Authentication routes
app.use("/api/auth", authRoutes);

// Appointment routes
app.use("/api/appointments", appointmentRoutes);

// Staff routes
app.use("/api/staff", staffRoutes);

// Admin routes
app.use("/api/admin", adminRoutes);

// Department routes
app.use("/api/admin/departments", departmentRoutes);

// Protected student profile route
app.get("/api/profile", protect, async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT id, full_name, email, role, phone
       FROM users
       WHERE id = $1`,
      [req.user.id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: "User not found.",
      });
    }

    res.json({
      success: true,
      user: result.rows[0],
    });
  } catch (error) {
    console.error("Profile error:", error.message);

    res.status(500).json({
      success: false,
      message: "Could not load profile.",
    });
  }
});

// Admin-only test route
app.get(
  "/api/admin-test",
  protect,
  authorize("admin"),
  (req, res) => {
    res.json({
      success: true,
      message: "Admin access granted.",
    });
  }
);

// Start HTTP server with Socket.IO
const PORT = process.env.PORT || 5000;

server.listen(PORT, () => {
  console.log(`QueueLess server running on port ${PORT}`);
  console.log("Socket.IO server is ready!");
});
