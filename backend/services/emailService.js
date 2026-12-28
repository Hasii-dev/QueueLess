const nodemailer = require("nodemailer");

// OTP email delivery. The code is ALWAYS emailed to the user; it is
// never returned in an API response. Providers, in priority order:
//
// 1. Gmail API over HTTPS with OAuth2 refresh token
//    (GMAIL_CLIENT_ID + GMAIL_CLIENT_SECRET + GMAIL_REFRESH_TOKEN +
//    GMAIL_USER). No SMTP sockets, so it works on hosts that block
//    outbound SMTP (e.g. Railway). Sends to everyone from GMAIL_USER.
//    Create OAuth credentials in Google Cloud Console, enable the
//    Gmail API, and obtain a refresh token with the gmail.send scope.
// 2. MailerSend HTTPS API (MAILERSEND_API_KEY + EMAIL_FROM). Free
//    plan: verify a sender/domain in MailerSend, set EMAIL_FROM to
//    that exact address, create an API token (Integrations -> API
//    tokens), and OTPs can be sent to everyone.
// 3. SendGrid HTTPS API (SENDGRID_API_KEY + EMAIL_FROM). Free plan,
//    no domain needed: verify ONE Single Sender email address in
//    SendGrid (Settings -> Sender Authentication -> Verify a Single
//    Sender -> click the confirmation link in that inbox), set
//    EMAIL_FROM to that exact address, create an API key with Mail
//    Send permission (Settings -> API Keys), and OTPs can be sent
//    to everyone.
// 4. Mailjet HTTPS API (MAILJET_API_KEY + MAILJET_SECRET_KEY +
//    EMAIL_FROM). Free plan, no domain needed: add and validate ONE
//    sender email address in Mailjet (Account Settings -> Sender
//    addresses & domains -> Add a sender address -> click the
//    confirmation link in that inbox), set EMAIL_FROM to that exact
//    address, and OTPs can be sent to everyone (200 emails/day free).
//    The API key and secret key are under Account Settings -> API
//    Key Management (primary account).
// 5. Brevo HTTPS API (BREVO_API_KEY + EMAIL_FROM). Free plan, no
//    domain needed: verify ONE sender email address in Brevo
//    (Settings -> Senders -> Add a sender -> click the confirmation
//    link in that inbox), set EMAIL_FROM to that exact address, and
//    OTPs can be sent to everyone (300 emails/day free).
// 6. Gmail SMTP (EMAIL_USER + EMAIL_APP_PASSWORD). Requires a Google
//    App Password (2-Step Verification on, then myaccount.google.com
//    -> App passwords). Sends to everyone from your Gmail address.
// 7. Resend HTTPS API (RESEND_API_KEY + EMAIL_FROM). Only delivers
//    to everyone when EMAIL_FROM is on a domain verified in Resend.
//    The onboarding@resend.dev sender can ONLY email the Resend
//    account owner, so it is kept last as an owner-only fallback
//    until Gmail API/MailerSend/SendGrid/Mailjet/Brevo/Gmail SMTP is configured.
//
// If no provider can deliver, sendOTPEmail throws an error with
// code "EMAIL_DELIVERY_FAILED" / "EMAIL_NOT_CONFIGURED" and the
// auth controller returns a specific 503 instead of a generic 500.

class EmailError extends Error {
  constructor(message, code) {
    super(message);
    this.name = "EmailError";
    this.code = code;
  }
}

// Read an env var defensively: hosts/dashboards (Railway, Render, .env
// files) often store pasted values with surrounding whitespace, newlines,
// or wrapping single/double quotes. Google rejects a refresh token or
// client secret carrying any of those with "invalid_grant", so strip
// them here. Internal spaces are preserved (App Password handling below
// removes its own). Returns "" when unset/blank so callers can treat
// whitespace-only values as not configured.
const env = (name) => {
  let value = String(process.env[name] ?? "").trim();
  while (
    value.length >= 2 &&
    ((value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'")))
  ) {
    value = value.slice(1, -1).trim();
  }
  return value;
};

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

// A usable EMAIL_FROM for MailerSend/SendGrid/Mailjet/Brevo/Resend: set, and not Resend's
// owner-only onboarding sender.
const verifiedSender = () => {
  const from = env("EMAIL_FROM");
  if (!from || from === "onboarding@resend.dev") return null;
  return from;
};


// --- Gmail API (HTTPS OAuth2, no SMTP) ---
let cachedGmailAccessToken = null;
let cachedGmailAccessTokenExpiresAt = 0;

const headerSafe = (value) =>
  String(value ?? "").replace(/[\r\n]+/g, " ").trim();

// Google OAuth credential shapes are distinctive:
//   client_id     -> "...apps.googleusercontent.com"
//   client_secret -> "GOCSPX-..."
//   refresh_token -> "1//..."
//   user          -> an email address
// If the four Railway variables were pasted into each other's fields
// (a common dashboard mistake, and exactly what produces invalid_grant
// while the same values work in OAuth Playground), classify by shape
// and use each value in its correct role. Only reassigns when every
// shape is found exactly once; otherwise values are used as named.
const cleanCredential = (value) => {
  // No legitimate OAuth credential contains whitespace; strip it all
  // (line-wrapped pastes). Decode once if pasted URL-encoded.
  let cleaned = String(value ?? "").replace(/\s+/g, "");
  if (/%[0-9a-fA-F]{2}/.test(cleaned)) {
    try {
      cleaned = decodeURIComponent(cleaned);
    } catch {
      // keep as-is
    }
  }
  return cleaned;
};

const resolveGmailCredentials = () => {
  const named = {
    clientId: cleanCredential(env("GMAIL_CLIENT_ID")),
    clientSecret: cleanCredential(env("GMAIL_CLIENT_SECRET")),
    refreshToken: cleanCredential(env("GMAIL_REFRESH_TOKEN")),
    user: env("GMAIL_USER"),
  };
  const values = [named.clientId, named.clientSecret, named.refreshToken, named.user];
  const byShape = {
    clientId: values.filter((v) => v.endsWith(".apps.googleusercontent.com")),
    clientSecret: values.filter((v) => v.startsWith("GOCSPX-")),
    refreshToken: values.filter((v) => v.startsWith("1//")),
    user: values.filter((v) => /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(v)),
  };
  if (Object.values(byShape).every((matches) => matches.length === 1)) {
    return {
      clientId: byShape.clientId[0],
      clientSecret: byShape.clientSecret[0],
      refreshToken: byShape.refreshToken[0],
      user: byShape.user[0],
      reassigned:
        byShape.clientId[0] !== named.clientId ||
        byShape.clientSecret[0] !== named.clientSecret ||
        byShape.refreshToken[0] !== named.refreshToken ||
        byShape.user[0] !== named.user,
    };
  }
  return { ...named, reassigned: false };
};

// Safe diagnostics: lengths and shape flags only, never values.
const gmailCredentialShape = () => {
  const describe = (name) => {
    const raw = String(process.env[name] ?? "");
    const value = cleanCredential(env(name));
    return (
      `${name}[len=${value.length}` +
      ` clientIdShape=${value.endsWith(".apps.googleusercontent.com")}` +
      ` secretShape=${value.startsWith("GOCSPX-")}` +
      ` refreshShape=${value.startsWith("1//")}` +
      ` emailShape=${/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(value)}` +
      ` hadWhitespace=${/\s/.test(raw.trim())}` +
      ` hadQuotes=${/^["']|["']$/.test(raw.trim())}]`
    );
  };
  return [
    "GMAIL_CLIENT_ID",
    "GMAIL_CLIENT_SECRET",
    "GMAIL_REFRESH_TOKEN",
    "GMAIL_USER",
  ]
    .map(describe)
    .join(" ");
};

const requestGmailToken = async (credentials, useBasicAuth) => {
  // Refresh-token grant. No redirect_uri (that belongs to the
  // authorization-code grant; Google rejects a mismatched one here).
  const fields = {
    refresh_token: credentials.refreshToken,
    grant_type: "refresh_token",
  };
  const headers = { "Content-Type": "application/x-www-form-urlencoded" };
  if (useBasicAuth) {
    // client_secret_basic: credentials in the Authorization header.
    headers.Authorization =
      "Basic " +
      Buffer.from(`${credentials.clientId}:${credentials.clientSecret}`).toString(
        "base64"
      );
  } else {
    // client_secret_post: credentials in the form body (Playground style).
    fields.client_id = credentials.clientId;
    fields.client_secret = credentials.clientSecret;
  }
  const response = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers,
    body: new URLSearchParams(fields).toString(),
    signal: AbortSignal.timeout(10_000),
  });
  const data = await response.json().catch(() => null);
  return { response, data };
};

const getGmailAccessToken = async () => {
  if (
    cachedGmailAccessToken &&
    Date.now() < cachedGmailAccessTokenExpiresAt - 60_000
  ) {
    return cachedGmailAccessToken;
  }

  const credentials = resolveGmailCredentials();
  // Body credentials first (what OAuth Playground uses); if Google
  // rejects, retry once with HTTP Basic client authentication.
  let { response, data } = await requestGmailToken(credentials, false);
  let attempt = "client_secret_post";
  if (!response.ok || !data?.access_token) {
    const firstDetail = [data?.error, data?.error_description]
      .filter(Boolean)
      .join(": ");
    const retry = await requestGmailToken(credentials, true);
    if (retry.response.ok && retry.data?.access_token) {
      response = retry.response;
      data = retry.data;
      attempt = "client_secret_basic";
    } else {
      // error + error_description are Google's generic codes (e.g.
      // invalid_grant / "Token has been expired or revoked."); they
      // never echo submitted credentials. Shape diagnostics show
      // whether Railway values landed in the wrong variables.
      const detail = [retry.data?.error, retry.data?.error_description]
        .filter(Boolean)
        .join(": ");
      console.error(
        "Gmail API token request failed:",
        `post(${response.status}) ${firstDetail || "no detail"};`,
        `basic(${retry.response.status}) ${detail || "no detail"};`,
        `reassignedByShape=${credentials.reassigned};`,
        gmailCredentialShape()
      );
      throw new EmailError(
        `Gmail API token request failed (${retry.response.status})` +
          (detail ? `: ${String(detail).slice(0, 200)}` : ""),
        "EMAIL_DELIVERY_FAILED"
      );
    }
  }
  if (credentials.reassigned || attempt === "client_secret_basic") {
    console.warn(
      "Gmail API token obtained via",
      attempt,
      `reassignedByShape=${credentials.reassigned};`,
      "check Railway GMAIL_* variable assignment.",
      gmailCredentialShape()
    );
  }

  cachedGmailAccessToken = data.access_token;
  cachedGmailAccessTokenExpiresAt =
    Date.now() + (data.expires_in || 3600) * 1000;
  return cachedGmailAccessToken;
};

const sendViaGmailApi = async (email, otp, purpose) => {
  const missing = [
    "GMAIL_CLIENT_ID",
    "GMAIL_CLIENT_SECRET",
    "GMAIL_REFRESH_TOKEN",
    "GMAIL_USER",
  ].filter((name) => !env(name));
  if (missing.length) {
    throw new EmailError(
      "Gmail API is partially configured. Set " +
        missing.join(", ") +
        " (Google Cloud OAuth2 credentials with the gmail.send scope).",
      "EMAIL_NOT_CONFIGURED"
    );
  }

  const { subject, text, html } = buildMessage(otp, purpose);
  const accessToken = await getGmailAccessToken();
  const boundary = "queueless_boundary";
  const message = [
    `From: QueueLess <${headerSafe(resolveGmailCredentials().user)}>`,
    `To: ${headerSafe(email)}`,
    `Subject: ${headerSafe(subject)}`,
    "MIME-Version: 1.0",
    `Content-Type: multipart/alternative; boundary="${boundary}"`,
    "",
    `--${boundary}`,
    'Content-Type: text/plain; charset="UTF-8"',
    "",
    text,
    `--${boundary}`,
    'Content-Type: text/html; charset="UTF-8"',
    "",
    html,
    `--${boundary}--`,
  ].join("\r\n");

  const raw = Buffer.from(message, "utf8")
    .toString("base64")
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/, "");

  const response = await fetch(
    "https://gmail.googleapis.com/gmail/v1/users/me/messages/send",
    {
      method: "POST",
      headers: {
        Authorization: `Bearer ${accessToken}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ raw }),
      signal: AbortSignal.timeout(10_000),
    }
  );

  if (!response.ok) {
    const data = await response.json().catch(() => null);
    const reason =
      data?.error?.status || data?.error?.errors?.[0]?.reason || "";
    // Invalidate cached token on auth failure so next attempt refreshes.
    if (response.status === 401) {
      cachedGmailAccessToken = null;
      cachedGmailAccessTokenExpiresAt = 0;
    }
    throw new EmailError(
      `Gmail API email failed (${response.status})` +
        (reason ? `: ${String(reason).slice(0, 100)}` : ""),
      "EMAIL_DELIVERY_FAILED"
    );
  }
};

const sendViaMailerSend = async (email, otp, purpose) => {
  const { subject, text, html } = buildMessage(otp, purpose);
  const sender = verifiedSender();
  if (!sender) {
    throw new EmailError(
      "MailerSend is configured but EMAIL_FROM is not a verified " +
        "sender. Verify a sender/domain in MailerSend and set " +
        "EMAIL_FROM to it.",
      "EMAIL_NOT_CONFIGURED"
    );
  }

  const response = await fetch("https://api.mailersend.com/v1/email", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${env("MAILERSEND_API_KEY")}`,
      "Content-Type": "application/json",
      Accept: "application/json",
    },
    body: JSON.stringify({
      from: { email: sender, name: "QueueLess" },
      to: [{ email }],
      subject,
      text,
      html,
    }),
  });

  if (!response.ok) {
    const detail = await response.text().catch(() => "");
    throw new EmailError(
      `MailerSend email failed (${response.status}): ${detail.slice(0, 200)}`,
      "EMAIL_DELIVERY_FAILED"
    );
  }
};

const sendViaSendGrid = async (email, otp, purpose) => {
  const { subject, text, html } = buildMessage(otp, purpose);
  const sender = verifiedSender();
  if (!sender) {
    throw new EmailError(
      "SendGrid is configured but EMAIL_FROM is not a verified Single " +
        "Sender. Verify one sender email in SendGrid (Settings -> " +
        "Sender Authentication) and set EMAIL_FROM to it.",
      "EMAIL_NOT_CONFIGURED"
    );
  }

  const response = await fetch("https://api.sendgrid.com/v3/mail/send", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${env("SENDGRID_API_KEY")}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      personalizations: [{ to: [{ email }] }],
      from: { email: sender, name: "QueueLess" },
      subject,
      content: [
        { type: "text/plain", value: text },
        { type: "text/html", value: html },
      ],
    }),
  });

  if (!response.ok) {
    const detail = await response.text().catch(() => "");
    throw new EmailError(
      `SendGrid email failed (${response.status}): ${detail.slice(0, 200)}`,
      "EMAIL_DELIVERY_FAILED"
    );
  }
};

const sendViaMailjet = async (email, otp, purpose) => {
  const { subject, text, html } = buildMessage(otp, purpose);
  const sender = verifiedSender();
  if (!sender) {
    throw new EmailError(
      "Mailjet is configured but EMAIL_FROM is not a validated sender. " +
        "Validate one sender email in Mailjet and set EMAIL_FROM to it.",
      "EMAIL_NOT_CONFIGURED"
    );
  }
  if (!env("MAILJET_API_KEY") || !env("MAILJET_SECRET_KEY")) {
    throw new EmailError(
      "Mailjet is partially configured. Set both MAILJET_API_KEY and " +
        "MAILJET_SECRET_KEY (Account Settings -> API Key Management).",
      "EMAIL_NOT_CONFIGURED"
    );
  }

  const auth = Buffer.from(
    `${env("MAILJET_API_KEY")}:${env("MAILJET_SECRET_KEY")}`
  ).toString("base64");

  const response = await fetch("https://api.mailjet.com/v3.1/send", {
    method: "POST",
    headers: {
      Authorization: `Basic ${auth}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      Messages: [
        {
          From: { Email: sender, Name: "QueueLess" },
          To: [{ Email: email }],
          Subject: subject,
          TextPart: text,
          HTMLPart: html,
        },
      ],
    }),
  });

  const data = await response.json().catch(() => null);
  const status = data?.Messages?.[0]?.Status;
  if (!response.ok || status !== "success") {
    const detail = data ? JSON.stringify(data) : "";
    throw new EmailError(
      `Mailjet email failed (${response.status}): ${detail.slice(0, 200)}`,
      "EMAIL_DELIVERY_FAILED"
    );
  }
};

const sendViaBrevo = async (email, otp, purpose) => {
  const { subject, text, html } = buildMessage(otp, purpose);
  const sender = verifiedSender();
  if (!sender) {
    throw new EmailError(
      "Brevo is configured but EMAIL_FROM is not a verified sender. " +
        "Verify one sender email in Brevo and set EMAIL_FROM to it.",
      "EMAIL_NOT_CONFIGURED"
    );
  }

  const response = await fetch("https://api.brevo.com/v3/smtp/email", {
    method: "POST",
    headers: {
      "api-key": env("BREVO_API_KEY"),
      "Content-Type": "application/json",
      Accept: "application/json",
    },
    body: JSON.stringify({
      sender: { name: "QueueLess", email: sender },
      to: [{ email }],
      subject,
      textContent: text,
      htmlContent: html,
    }),
  });

  if (!response.ok) {
    const detail = await response.text().catch(() => "");
    throw new EmailError(
      `Brevo email failed (${response.status}): ${detail.slice(0, 200)}`,
      "EMAIL_DELIVERY_FAILED"
    );
  }
};

const sendViaGmail = async (email, otp, purpose) => {
  const { subject, text, html } = buildMessage(otp, purpose);

  const transporter = nodemailer.createTransport({
    service: "gmail",
    auth: {
      user: env("EMAIL_USER"),
      // Google shows App Passwords with spaces; strip them.
      pass: env("EMAIL_APP_PASSWORD").replace(/\s+/g, ""),
    },
    // Fail fast: hosts that block outbound SMTP (Railway) otherwise
    // hang the OTP request until the platform timeout.
    connectionTimeout: 10_000,
    greetingTimeout: 10_000,
    socketTimeout: 15_000,
  });

  try {
    await transporter.sendMail({
      from: `"QueueLess" <${env("EMAIL_USER")}>`,
      to: email,
      subject,
      text,
      html,
    });
  } catch (error) {
    throw new EmailError(
      `Gmail email failed: ${error.message}`,
      "EMAIL_DELIVERY_FAILED"
    );
  }
};

const sendViaResend = async (email, otp, purpose) => {
  const { subject, text, html } = buildMessage(otp, purpose);
  const from = env("EMAIL_FROM") || "onboarding@resend.dev";

  const response = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${env("RESEND_API_KEY")}`,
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
    throw new EmailError(
      `Resend email failed (${response.status}): ${detail.slice(0, 200)}`,
      "EMAIL_DELIVERY_FAILED"
    );
  }
};

const sendOTPEmail = async (email, otp, purpose) => {
  // Fail fast: exactly one provider is tried. In particular, when the
  // Gmail API is configured, its failure (e.g. invalid_grant) surfaces
  // immediately instead of falling through to Gmail SMTP, whose
  // blocked-port timeout would delay the OTP response by minutes.
  if (
    env("GMAIL_CLIENT_ID") ||
    env("GMAIL_CLIENT_SECRET") ||
    env("GMAIL_REFRESH_TOKEN") ||
    env("GMAIL_USER")
  ) {
    return sendViaGmailApi(email, otp, purpose);
  }
  if (env("MAILERSEND_API_KEY")) {
    return sendViaMailerSend(email, otp, purpose);
  }
  if (env("SENDGRID_API_KEY")) {
    return sendViaSendGrid(email, otp, purpose);
  }
  if (env("MAILJET_API_KEY") || env("MAILJET_SECRET_KEY")) {
    return sendViaMailjet(email, otp, purpose);
  }
  if (env("BREVO_API_KEY")) {
    return sendViaBrevo(email, otp, purpose);
  }
  if (env("EMAIL_USER") && env("EMAIL_APP_PASSWORD")) {
    return sendViaGmail(email, otp, purpose);
  }
  if (env("RESEND_API_KEY")) {
    return sendViaResend(email, otp, purpose);
  }
  throw new EmailError(
    "Email sending is not configured. Set GMAIL_CLIENT_ID + " +
      "GMAIL_CLIENT_SECRET + GMAIL_REFRESH_TOKEN + GMAIL_USER " +
      "(Gmail API over HTTPS), or MAILERSEND_API_KEY + " +
      "EMAIL_FROM (verified MailerSend sender), or SENDGRID_API_KEY + " +
      "EMAIL_FROM (verified SendGrid Single Sender), or MAILJET_API_KEY + " +
      "MAILJET_SECRET_KEY + EMAIL_FROM (validated Mailjet sender), or " +
      "BREVO_API_KEY + EMAIL_FROM (verified Brevo sender), or " +
      "EMAIL_USER + EMAIL_APP_PASSWORD " +
      "(Gmail App Password), or RESEND_API_KEY + EMAIL_FROM on a " +
      "verified domain.",
    "EMAIL_NOT_CONFIGURED"
  );
};

module.exports = { sendOTPEmail, EmailError };
