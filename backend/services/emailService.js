
const nodemailer = require("nodemailer");

const transporter = nodemailer.createTransport({
  service: "gmail",
  auth: {
    user: process.env.EMAIL_USER,
    pass: process.env.EMAIL_APP_PASSWORD,
  },
});

// Send OTP verification email
const sendOTPEmail = async (email, otp, purpose) => {
  const subject =
    purpose === "register"
      ? "Verify Your QueueLess Account"
      : purpose === "password_reset"
        ? "Reset Your QueueLess Password"
        : "QueueLess Login Verification";

  await transporter.sendMail({
    from: `"QueueLess" <${process.env.EMAIL_USER}>`,
    to: email,
    subject,

    text: `Your QueueLess verification code is ${otp}. It expires in 5 minutes. Do not share this code with anyone.`,

    html: `
      <div style="font-family: Arial, sans-serif; max-width: 500px; margin: auto; padding: 25px; border: 1px solid #e5e7eb; border-radius: 12px;">
        <h2 style="color: #2563eb;">QueueLess Verification</h2>

        <p>Your verification code is:</p>

        <h1 style="letter-spacing: 8px; color: #1e293b;">
          ${otp}
        </h1>

        <p>This code expires in <strong>5 minutes</strong>.</p>

        <p>Never share this code with anyone.</p>

        <p style="color: #64748b;">
          If you did not request this code, please ignore this email.
        </p>
      </div>
    `,
  });
};

module.exports = { sendOTPEmail };
