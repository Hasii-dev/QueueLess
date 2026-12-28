import { Link } from "react-router-dom";
import { Activity, Mail, MapPin, MessageCircle } from "lucide-react";

function Footer() {
  return (
    <footer className="footer">
      <div className="container footer-main">
        <div className="footer-brand">
          <a href="#home" className="brand footer-logo">
            <span className="brand-icon">
              <Activity size={22} />
            </span>
            <span>
              Queue<span className="brand-accent">Less</span>
              <small>UNIVERSITY SERVICES</small>
            </span>
          </a>
          <p>
            Making university services more accessible, organized and
            convenient.
          </p>
        </div>

        <div className="footer-links">
          <h4>Explore</h4>
          <a href="#home">Home</a>
          <a href="#services">Services</a>
          <a href="#how-it-works">How it works</a>
          <a href="#about">About us</a>
          <a href="#contact">Contact</a>
          <Link to="/privacy">Privacy Policy</Link>
          <Link to="/terms">Terms of Service</Link>
        </div>

        <div className="footer-links footer-contact">
          <h4>Contact</h4>
          <span className="footer-contact-name">Hasib Zahid</span>
          <a href="mailto:hasibzahid12@gmail.com">
            <Mail size={15} /> hasibzahid12@gmail.com
          </a>
          <a
            href="https://wa.me/923359542742"
            target="_blank"
            rel="noreferrer"
          >
            <MessageCircle size={15} /> WhatsApp: +92 335 9542742
          </a>
          <span className="footer-contact-item">
            <MapPin size={15} /> Rawalpindi, Pakistan
          </span>
          <a
            href="https://github.com/Hasii-dev"
            target="_blank"
            rel="noreferrer"
          >
            GitHub: Hasii-dev
          </a>
          <a
            href="https://www.linkedin.com/in/haseeb-gul-zahid-a97848343/"
            target="_blank"
            rel="noreferrer"
          >
            LinkedIn: haseeb-gul-zahid
          </a>
        </div>
      </div>

      <div className="container footer-bottom">
        <span>© 2026 QueueLess. University Queue Management System.</span>
        <span className="footer-made">Skip the line. Save your time.</span>
      </div>
    </footer>
  );
}

export default Footer;
