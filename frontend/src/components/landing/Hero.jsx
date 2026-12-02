import { Link } from "react-router-dom";
import {
  ArrowRight,
  Bell,
  CheckCircle2,
  Clock3,
  ShieldCheck,
  Users,
  Zap,
} from "lucide-react";

function Hero() {
  return (
    <section className="hero" id="home">
      <div className="hero-glow hero-glow-one" />
      <div className="hero-glow hero-glow-two" />

      <div className="container hero-grid">
        <div className="hero-content">
          <div className="eyebrow">
            <span className="eyebrow-dot" />A smarter way to access university
            services
          </div>

          <h1>
            Your time matters.
            <br />
            <span>Skip the waiting.</span>
          </h1>

          <p className="hero-description">
            University visits should be simple. Book your appointment, receive a
            digital token, and track your queue without standing in long lines.
          </p>

          <div className="hero-buttons">
            <Link to="/register" className="btn btn-primary btn-large">
              Book an appointment <ArrowRight size={18} />
            </Link>
            <a href="#how-it-works" className="btn btn-outline btn-large">
              Discover how it works
            </a>
          </div>

          <div className="hero-trust">
            <div className="trust-icon">
              <ShieldCheck size={19} />
            </div>
            <span>Designed to make university services easier and faster.</span>
          </div>
        </div>

        <div className="hero-visual">
          <div className="dashboard-card">
            <div className="dashboard-top">
              <div>
                <span className="dashboard-label">QUEUE OVERVIEW</span>
                <h3>Today's activity</h3>
              </div>
              <span className="live-badge">
                <span /> Demo preview
              </span>
            </div>

            <div className="dashboard-stats">
              <div className="stat-card">
                <span className="stat-icon stat-blue">
                  <Users size={18} />
                </span>
                <span className="stat-number">24</span>
                <span className="stat-caption">Waiting</span>
              </div>
              <div className="stat-card">
                <span className="stat-icon stat-green">
                  <CheckCircle2 size={18} />
                </span>
                <span className="stat-number">86</span>
                <span className="stat-caption">Served today</span>
              </div>
            </div>

            <div className="queue-section">
              <div className="queue-heading">
                <div>
                  <span className="dashboard-label">YOUR QUEUE STATUS</span>
                  <h3>Document Verification</h3>
                </div>
                <span className="queue-status">Waiting</span>
              </div>

              <div className="token-box">
                <div>
                  <span className="token-label">YOUR TOKEN</span>
                  <strong>A025</strong>
                </div>
                <div className="token-position">
                  <span>People ahead</span>
                  <strong>04</strong>
                </div>
              </div>

              <div className="progress-heading">
                <span>Queue progress</span>
                <strong>80%</strong>
              </div>
              <div className="progress-track">
                <div className="progress-fill" />
              </div>

              <div className="queue-bottom">
                <div>
                  <Clock3 size={16} />
                  <span>Estimated wait</span>
                </div>
                <strong>~20 minutes</strong>
              </div>
            </div>

            <div className="dashboard-note">
              <Bell size={16} />
              You'll be notified when your turn approaches.
            </div>
          </div>

          <div className="floating-card floating-top">
            <span className="floating-icon">
              <Zap size={18} />
            </span>
            <div>
              <strong>Simple booking</strong>
              <span>Just a few clicks</span>
            </div>
          </div>

          <div className="floating-card floating-bottom">
            <span className="floating-icon floating-green">
              <CheckCircle2 size={18} />
            </span>
            <div>
              <strong>Less waiting</strong>
              <span>More productive time</span>
            </div>
          </div>
        </div>
      </div>

      <div className="container hero-bottom">
        <span>MADE FOR BETTER UNIVERSITY EXPERIENCES</span>
        <div className="hero-bottom-line" />
      </div>
    </section>
  );
}

export default Hero;
