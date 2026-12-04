import { Link } from "react-router-dom";
import { Activity, CalendarCheck, Ticket, Radio } from "lucide-react";
import { cx } from "../../utils/classNames";
import "./auth.css";

const POINTS = [
  { icon: CalendarCheck, text: "Book your appointment online" },
  { icon: Ticket, text: "Receive a digital token" },
  { icon: Radio, text: "Track your queue without standing in line" },
];

function Brand({ className }) {
  return (
    <Link to="/" className={cx("ql-auth__brand", className)} aria-label="QueueLess home">
      <span className="ql-auth__brand-mark" aria-hidden="true">
        <Activity size={22} />
      </span>
      <span>
        Queue<span className="ql-auth__brand-accent">Less</span>
      </span>
    </Link>
  );
}

/**
 * AuthLayout
 *
 * Shared page shell for every authentication screen (login, register, OTP...).
 * Wide screens show a brand panel beside the form; narrow screens show a
 * compact brand header above it.
 *
 * title:       page heading (rendered as the single <h1>)
 * description: text or node under the heading
 * icon:        optional node shown in a badge above the heading
 * footer:      node rendered below the form (links to other auth pages)
 * children:    the form / content
 */
function AuthLayout({ title, description, icon, footer, children }) {
  return (
    <div className="ql-auth">
      <aside className="ql-auth__aside">
        <Brand className="ql-auth__brand--light" />

        <div className="ql-auth__pitch">
          <p className="ql-auth__pitch-title">
            Your time matters. Skip the waiting.
          </p>
          <ul className="ql-auth__points">
            {POINTS.map(({ icon: Icon, text }) => (
              <li key={text}>
                <span className="ql-auth__point-icon" aria-hidden="true">
                  <Icon size={18} />
                </span>
                {text}
              </li>
            ))}
          </ul>
        </div>

        <p className="ql-auth__aside-note">
          Designed to make university services easier and faster.
        </p>
      </aside>

      <main className="ql-auth__main">
        <div className="ql-auth__panel">
          <Brand className="ql-auth__brand--compact" />

          <header className="ql-auth__header">
            {icon && (
              <span className="ql-auth__badge" aria-hidden="true">
                {icon}
              </span>
            )}
            <h1 className="ql-auth__title">{title}</h1>
            {description && (
              <p className="ql-auth__description">{description}</p>
            )}
          </header>

          {children}

          {footer && <div className="ql-auth__footer">{footer}</div>}
        </div>
      </main>
    </div>
  );
}

export default AuthLayout;
