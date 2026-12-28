import { Link } from "react-router-dom";
import { Activity, ArrowLeft, Mail } from "lucide-react";

const CONTACT_EMAIL = "hasibzahid12@gmail.com";
const LAST_UPDATED = "28 December 2026";

function LegalLayout({ title, intro, children }) {
  return (
    <div className="legal-page">
      <header className="legal-header">
        <div className="container legal-header-inner">
          <Link to="/" className="brand legal-logo">
            <span className="brand-icon">
              <Activity size={22} />
            </span>
            <span>
              Queue<span className="brand-accent">Less</span>
              <small>UNIVERSITY SERVICES</small>
            </span>
          </Link>
          <Link to="/" className="legal-back">
            <ArrowLeft size={16} /> Back to home
          </Link>
        </div>
      </header>

      <main className="container legal-main">
        <p className="legal-eyebrow">QueueLess</p>
        <h1>{title}</h1>
        <p className="legal-updated">Last updated: {LAST_UPDATED}</p>
        <p className="legal-intro">{intro}</p>
        {children}

        <section className="legal-contact">
          <h2>Contact</h2>
          <p>
            Questions about this page can be sent to{" "}
            <a href={`mailto:${CONTACT_EMAIL}`}>
              <Mail size={15} /> {CONTACT_EMAIL}
            </a>
            .
          </p>
        </section>

        <nav className="legal-nav" aria-label="Legal pages">
          <Link to="/privacy">Privacy Policy</Link>
          <Link to="/terms">Terms of Service</Link>
          <Link to="/">Home</Link>
        </nav>
      </main>
    </div>
  );
}

export function Privacy() {
  return (
    <LegalLayout
      title="Privacy Policy"
      intro="QueueLess is a university queue management system that helps students book department appointments, receive digital queue tokens, and follow their turn in real time. This policy explains what information the service collects and how it is used."
    >
      <section>
        <h2>Information we collect</h2>
        <ul>
          <li>
            <strong>Account information:</strong> your name, email address,
            role (student, staff, or admin), and department where applicable.
          </li>
          <li>
            <strong>Appointment and queue information:</strong> the department
            and service you book, appointment date and status, queue token
            number, and related queue activity.
          </li>
          <li>
            <strong>Security information:</strong> passwords are stored only as
            secure hashes, never in plain text. One-time verification codes
            sent by email are also stored as hashes and expire shortly after
            they are issued.
          </li>
          <li>
            <strong>Technical information:</strong> basic information needed to
            operate and secure the service, such as request logs used for
            rate limiting and abuse prevention.
          </li>
        </ul>
      </section>

      <section>
        <h2>How we use information</h2>
        <ul>
          <li>To create and secure your account, including email verification.</li>
          <li>To process appointments and manage department queues.</li>
          <li>
            To send transactional emails such as registration verification
            codes and password reset codes.
          </li>
          <li>
            To show staff and administrators the appointments and queue
            information they need to serve students.
          </li>
          <li>To protect the service against misuse, fraud, and attacks.</li>
        </ul>
        <p>
          We do not sell your personal information, and we do not use it for
          advertising.
        </p>
      </section>

      <section>
        <h2>Email</h2>
        <p>
          QueueLess sends one-time codes to the email address you register
          with so that only the owner of that inbox can verify the account or
          reset its password. We do not send marketing email.
        </p>
      </section>

      <section>
        <h2>Cookies</h2>
        <p>
          QueueLess uses essential cookies only: a secure, HttpOnly session
          cookie that keeps you signed in, and a cookie used to protect
          requests against cross-site request forgery. We do not use
          advertising or cross-site tracking cookies.
        </p>
      </section>

      <section>
        <h2>Sharing</h2>
        <p>
          Your appointment and queue information is visible to the staff and
          administrators of the relevant department so they can provide the
          service. We may use trusted infrastructure providers (such as
          hosting, database, and email delivery services) solely to operate
          QueueLess. Information may also be disclosed if required by law.
        </p>
      </section>

      <section>
        <h2>Retention and security</h2>
        <p>
          Account and appointment records are kept while your account is
          active and as needed to operate the queue service. Verification
          codes expire within minutes. We apply access controls, password
          hashing, rate limiting, and encrypted connections to protect your
          information, although no online service can guarantee absolute
          security.
        </p>
      </section>

      <section>
        <h2>Your choices</h2>
        <p>
          You may contact us to ask about the information associated with your
          account, request a correction, or request deletion of your account
          and associated personal information, subject to any records the
          institution must retain.
        </p>
      </section>

      <section>
        <h2>Changes to this policy</h2>
        <p>
          If this policy changes, the updated version will be published on
          this page with a new “Last updated” date.
        </p>
      </section>
    </LegalLayout>
  );
}

export function Terms() {
  return (
    <LegalLayout
      title="Terms of Service"
      intro="These terms govern your use of QueueLess, a university queue management system for booking department appointments and receiving digital queue tokens. By creating an account or using the service, you agree to these terms."
    >
      <section>
        <h2>The service</h2>
        <p>
          QueueLess lets students request appointments with university
          departments, lets staff approve or reject those requests, issues a
          digital queue token for approved appointments, and shows live queue
          updates. QueueLess is a queue management tool; it does not guarantee
          that a department will approve an appointment or provide a
          particular service.
        </p>
      </section>

      <section>
        <h2>Your account</h2>
        <ul>
          <li>
            Provide accurate information and register with an email address
            you control. You will need to enter the verification code sent to
            that email to activate your account.
          </li>
          <li>
            Keep your password confidential. You are responsible for activity
            that occurs under your account.
          </li>
          <li>
            Use only the role and department access assigned to you. Staff and
            admin features may only be used by authorized users.
          </li>
        </ul>
      </section>

      <section>
        <h2>Acceptable use</h2>
        <p>You agree not to:</p>
        <ul>
          <li>Book appointments using another person's identity or email.</li>
          <li>
            Create duplicate or fraudulent bookings to block queue places for
            others.
          </li>
          <li>
            Attempt to access accounts, departments, or data you are not
            authorized to use.
          </li>
          <li>
            Interfere with the service, probe it for vulnerabilities without
            permission, or use automated tools to overload it.
          </li>
          <li>Use the service for any unlawful purpose.</li>
        </ul>
      </section>

      <section>
        <h2>Appointments and queue tokens</h2>
        <ul>
          <li>
            An appointment request is confirmed only when department staff
            approve it and a queue token is issued.
          </li>
          <li>
            Arrive when your token is called. If you miss your turn, staff may
            mark the appointment as a no-show and you may need to book again.
          </li>
          <li>
            Departments may change availability, reject requests, or reschedule
            services. Queue times shown in the app are estimates, not
            guarantees.
          </li>
        </ul>
      </section>

      <section>
        <h2>Availability</h2>
        <p>
          We work to keep QueueLess available and accurate, but the service is
          provided “as is” and may occasionally be unavailable for maintenance
          or reasons outside our control. Features may be improved, changed,
          or removed over time.
        </p>
      </section>

      <section>
        <h2>Limitation of liability</h2>
        <p>
          To the maximum extent permitted by law, QueueLess and its operator
          are not liable for indirect or consequential losses arising from use
          of the service, including missed appointments caused by downtime,
          incorrect information entered by users, or department decisions.
          Nothing in these terms limits liability that cannot legally be
          limited.
        </p>
      </section>

      <section>
        <h2>Suspension</h2>
        <p>
          Accounts that misuse the service, attempt unauthorized access, or
          violate these terms may be suspended or removed.
        </p>
      </section>

      <section>
        <h2>Changes to these terms</h2>
        <p>
          If these terms change, the updated version will be published on this
          page with a new “Last updated” date. Continuing to use QueueLess
          after a change means you accept the updated terms.
        </p>
      </section>
    </LegalLayout>
  );
}
