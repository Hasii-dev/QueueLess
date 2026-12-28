const nodemailer = require("nodemailer");

// OTP email delivery, in priority order:
// 1. Resend HTTPS API when RESEND_API_KEY is set (works on hosts
//    that block SMTP, e.g. Render/Cloudflare). Sender comes from
//    EMAIL_FROM. Note: Resend's onboarding@resend.dev sender can
//    only deliver to the Resend account owner's own email until a
//    domain is verified.
// 2. Gmail SMTP via EMAIL_USER + EMAIL_APP_PASSWORD (local dev).

const buildMessage = (otp, purpose) => {
  const subject =
    purpose === "register"
      ? "Verify Your QueueLess Account"
      : purpose === "password_reset"
        ? "Reset Your QueueLess Password"
        : "QueueLess Login Verification";

  const text = `Your QueueLess verification code is ${otp}. It expires in 5 minutes. Do not share this code with anyone.`;

  const html = `
      <div style="font-family: Arial, sans-serif; max-width: 500px; margin: auto; padding: 25px; border: 1px solid #e5e7eb; border-radius: 12px;">
        <h2 style="color: #2563eb;">QueueLess Verification</h2>
        <p>Your verification code is:</p>
        <h1 style="letter-spacing: 8px; color: #1e293b;">${otp}</h1>
        <p>This code expires in <strong>5 minutes</strong>.</p>
        <p>Never share this code with anyone.</p>
        <p style="color: #64748b;">
          If you did not request this code, please ignore this email.
        </p>
      </div>
    `;

  return { subject, text, html };
};

const sendViaResend = async (email, otp, purpose) => {
  const { subject, text, html } = buildMessage(otp, purpose);
  const from = process.env.EMAIL_FROM || "onboarding@resend.dev";

  const response = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${process.env.RESEND_API_KEY}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      from: `QueueLess <${from}>`,
      to: [email],
      subject,
      text,
      html,
    }),
  });

  if (!response.ok) {
    const detail = await response.text().catch(() => "");
    throw new Error(
      `Resend email failed (${response.status}): ${detail.slice(0, 200)}`
    );
  }
};

const sendViaGmail = async (email, otp, purpose) => {
  const { subject, text, html } = buildMessage(otp, purpose);

  const transporter = nodemailer.createTransport({
    service: "gmail",
    auth: {
      user: process.env.EMAIL_USER,
      pass: process.env.EMAIL_APP_PASSWORD,
    },
  });

  await transporter.sendMail({
    from: `"QueueLess" <${process.env.EMAIL_USER}>`,
    to: email,
    subject,
    text,
    html,
  });
};

const sendOTPEmail = async (email, otp, purpose) => {
  if (process.env.RESEND_API_KEY) {
    return sendViaResend(email, otp, purpose);
  }
  if (process.env.EMAIL_USER && process.env.EMAIL_APP_PASSWORD) {
    return sendViaGmail(email, otp, purpose);
  }
  throw new Error(
    "Email is not configured: set RESEND_API_KEY (+ EMAIL_FROM) " +
      "or EMAIL_USER + EMAIL_APP_PASSWORD."
  );
};

module.exports = { sendOTPEmail };
