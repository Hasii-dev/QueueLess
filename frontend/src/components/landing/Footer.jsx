import { Activity, Heart } from "lucide-react";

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
        </div>

        <div className="footer-links">
          <h4>Project</h4>
          <a href="#team">Development team</a>
          <a href="#contact">Contact</a>
          <a href="#home">Back to top</a>
        </div>
      </div>

      <div className="container footer-bottom">
        <span>© 2026 QueueLess. University Queue Management System.</span>
        <span className="footer-made">
          Made by our team <Heart size={14} />
        </span>
      </div>
    </footer>
  );
}

export default Footer;
