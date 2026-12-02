import { useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, Menu, X, Activity } from "lucide-react";

function Navbar() {
  const [menuOpen, setMenuOpen] = useState(false);

  const closeMenu = () => setMenuOpen(false);

  return (
    <header className="navbar">
      <div className="container nav-container">
        <a href="#home" className="brand" onClick={closeMenu}>
          <span className="brand-icon">
            <Activity size={23} strokeWidth={2.5} />
          </span>
          <span>
            Queue<span className="brand-accent">Less</span>
            <small>UNIVERSITY SERVICES</small>
          </span>
        </a>

        <button
          className="menu-toggle"
          onClick={() => setMenuOpen(!menuOpen)}
          aria-label="Toggle navigation"
          aria-expanded={menuOpen}
        >
          {menuOpen ? <X /> : <Menu />}
        </button>

        <nav className={`nav-links ${menuOpen ? "nav-open" : ""}`}>
          <a href="#home" onClick={closeMenu}>
            Home
          </a>
          <a href="#services" onClick={closeMenu}>
            Services
          </a>
          <a href="#how-it-works" onClick={closeMenu}>
            How it works
          </a>
          <a href="#about" onClick={closeMenu}>
            About us
          </a>
          <div className="nav-actions">
            <Link to="/login" className="nav-login" onClick={closeMenu}>
              Login
            </Link>

            <Link
              to="/register"
              className="btn btn-primary nav-btn"
              onClick={closeMenu}
            >
              Get started <ArrowRight size={16} />
            </Link>
          </div>
        </nav>
      </div>
    </header>
  );
}

export default Navbar;
