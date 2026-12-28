import { useEffect, useRef, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { useNavigate } from "react-router-dom";
import { Activity, LogOut, Menu, UserRound, X } from "lucide-react";

import { logoutUser } from "../../features/authSlice";
import { Button } from "../ui";
import { cx } from "../../utils/classNames";
// The shell reuses the Phase 4 `sd-*` layout classes unchanged (student.css is
// not edited). It is imported here so the shell never depends on another
// dashboard having loaded the stylesheet first.
import "../student/student.css";

const DESKTOP_QUERY = "(min-width: 961px)";

/**
 * StaffShell
 *
 * Sidebar + sticky topbar layout for the Staff dashboard. It mirrors the
 * Student DashboardShell (which is intentionally left untouched) with
 * staff wording.
 *
 * navItems:   [{ id, label, icon }]  - `id` is the id of an element on the
 *             page; links are plain in-page anchors (#id), so no routes are
 *             added. The link of the section being viewed is highlighted.
 *             Pass a stable (module-level) array.
 * connection: node shown in the topbar (the live connection indicator).
 * portalName / roleLabel / navLabel: optional wording. They default to the
 *             Staff text, so the Staff dashboard renders exactly as before;
 *             the Admin dashboard reuses this shell by passing its own.
 *
 * Logout behaves exactly like the shared DashboardHeader: it dispatches
 * logoutUser() and navigates to /login.
 *
 * On screens up to 960px the sidebar becomes a drawer opened from the topbar.
 * It closes on Escape, on overlay click, on link click and when the screen
 * grows back to desktop width.
 */
function StaffShell({
  navItems = [],
  connection = null,
  portalName = "Staff Portal",
  roleLabel = "Staff",
  navLabel = "Staff sections",
  children,
}) {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { user } = useSelector((state) => state.auth);

  const [menuOpen, setMenuOpen] = useState(false);
  const [activeId, setActiveId] = useState(navItems[0]?.id ?? "");
  const toggleRef = useRef(null);

  const handleLogout = () => {
    dispatch(logoutUser());
    navigate("/login", { replace: true });
  };

  // While the drawer is open: Escape closes it and the page behind it does
  // not scroll. Everything is restored on close / unmount.
  useEffect(() => {
    if (!menuOpen) return;

    const handleKeyDown = (event) => {
      if (event.key === "Escape") {
        setMenuOpen(false);
        toggleRef.current?.focus();
      }
    };

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    document.addEventListener("keydown", handleKeyDown);

    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [menuOpen]);

  // Close the drawer if the screen becomes desktop-sized while it is open.
  useEffect(() => {
    if (typeof window.matchMedia !== "function") return;

    const query = window.matchMedia(DESKTOP_QUERY);
    const handleChange = (event) => {
      if (event.matches) setMenuOpen(false);
    };

    query.addEventListener("change", handleChange);
    return () => query.removeEventListener("change", handleChange);
  }, []);

  // Highlight the nav link of the section currently in view.
  useEffect(() => {
    if (typeof IntersectionObserver === "undefined") return;

    const targets = navItems
      .map((item) => document.getElementById(item.id))
      .filter(Boolean);
    if (targets.length === 0) return;

    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((entry) => entry.isIntersecting)
          .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);

        if (visible.length > 0) setActiveId(visible[0].target.id);
      },
      { rootMargin: "-20% 0px -65% 0px" },
    );

    targets.forEach((target) => observer.observe(target));
    return () => observer.disconnect();
  }, [navItems]);

  const handleNavClick = (id) => {
    setActiveId(id);
    setMenuOpen(false);
  };

  const initial = user?.full_name?.trim().charAt(0).toUpperCase();

  return (
    <div className="sd-shell">
      <a className="sd-skip-link" href="#sd-main">
        Skip to main content
      </a>

      {menuOpen && (
        <div
          className="sd-overlay"
          onClick={() => setMenuOpen(false)}
          aria-hidden="true"
        />
      )}

      <aside
        id="sd-sidebar"
        className={cx("sd-sidebar", menuOpen && "is-open")}
      >
        <div className="sd-sidebar__top">
          <div className="sd-brand">
            <span className="sd-brand__icon" aria-hidden="true">
              <Activity size={22} />
            </span>
            <span className="sd-brand__name">
              Queue<span className="sd-brand__accent">Less</span>
            </span>
          </div>

          <button
            type="button"
            className="sd-icon-button sd-sidebar__close"
            onClick={() => setMenuOpen(false)}
            aria-label="Close menu"
          >
            <X size={20} />
          </button>
        </div>

        <nav className="sd-nav" aria-label={navLabel}>
          <ul className="sd-nav__list">
            {navItems.map((item) => {
              const isActive = activeId === item.id;

              return (
                <li key={item.id}>
                  <a
                    href={`#${item.id}`}
                    className={cx("sd-nav__link", isActive && "is-active")}
                    aria-current={isActive ? "location" : undefined}
                    onClick={() => handleNavClick(item.id)}
                  >
                    <span className="sd-nav__icon" aria-hidden="true">
                      {item.icon}
                    </span>
                    {item.label}
                  </a>
                </li>
              );
            })}
          </ul>
        </nav>

        <div className="sd-sidebar__user">
          <span className="sd-avatar" aria-hidden="true">
            {initial || <UserRound size={18} />}
          </span>
          <div className="sd-sidebar__user-text">
            <span className="sd-sidebar__user-name ql-truncate">
              {user?.full_name}
            </span>
            <span className="sd-sidebar__user-role">{roleLabel}</span>
          </div>
        </div>
      </aside>

      <div className="sd-content">
        <header className="sd-topbar">
          <div className="sd-topbar__left">
            <button
              ref={toggleRef}
              type="button"
              className="sd-icon-button sd-topbar__menu"
              onClick={() => setMenuOpen((open) => !open)}
              aria-label="Open menu"
              aria-expanded={menuOpen}
              aria-controls="sd-sidebar"
            >
              <Menu size={22} />
            </button>
            <p className="sd-topbar__title">{portalName}</p>
          </div>

          <div className="sd-topbar__right">
            {connection}
            <Button
              variant="outline"
              size="sm"
              className="sd-logout"
              icon={<LogOut size={16} />}
              onClick={handleLogout}
              aria-label="Logout"
            >
              Logout
            </Button>
          </div>
        </header>

        <main id="sd-main" className="sd-main">
          {children}
        </main>
      </div>
    </div>
  );
}

export default StaffShell;
