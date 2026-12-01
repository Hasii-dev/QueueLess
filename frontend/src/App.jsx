import haseebPhoto from "./assets/team/haseeb.jpeg";
import balajPhoto from "./assets/team/balaj.jpeg";
import { useEffect, useState } from "react";
import { Link, Routes, Route, Navigate } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";

import Login from "./pages/Login";
import Register from "./pages/Register";
import Dashboard from "./pages/Dashboard";
import ProtectedRoute from "./components/ProtectedRoute";

import { fetchProfile } from "./features/authSlice";
import {
  ArrowRight,
  ArrowUpRight,
  Clock3,
  ShieldCheck,
  CalendarDays,
  Users,
  GraduationCap,
  Wallet,
  FileCheck,
  Headphones,
  Menu,
  X,
  CheckCircle2,
  Zap,
  Bell,
  Activity,
  ChevronRight,
  Heart,
  MapPin,
} from "lucide-react";
import "./App.css";

const services = [
  {
    icon: GraduationCap,
    title: "Admissions Office",
    description:
      "Get help with admissions, applications and enrollment queries.",
    color: "blue",
    time: "10–15 min",
  },
  {
    icon: Wallet,
    title: "Accounts & Fees",
    description: "Resolve fee issues, payment records and financial queries.",
    color: "green",
    time: "5–10 min",
  },
  {
    icon: FileCheck,
    title: "Examination Branch",
    description: "Manage examination forms, results and academic documents.",
    color: "purple",
    time: "10–20 min",
  },
  {
    icon: Headphones,
    title: "Student Affairs",
    description: "Get assistance with student services and general concerns.",
    color: "orange",
    time: "5–15 min",
  },
];

const steps = [
  {
    number: "01",
    icon: CalendarDays,
    title: "Choose your service",
    description:
      "Select the university department you need help from and find a suitable appointment slot.",
  },
  {
    number: "02",
    icon: CheckCircle2,
    title: "Get your digital token",
    description:
      "Confirm your appointment and receive a unique token number for your visit.",
  },
  {
    number: "03",
    icon: Activity,
    title: "Track your queue",
    description:
      "Keep an eye on your queue position and estimated waiting time from your dashboard.",
  },
];

const team = [
  {
    initials: "HZ",
    name: "Haseeb Zahid",
    role: "Project Developer",
    image: haseebPhoto,
    featured: true,
  },
  {
    initials: "B",
    name: "Balaj",
    role: "Project Developer",
    image: balajPhoto,
  },
  {
    initials: "A",
    name: "Atif",
    role: "Project Developer",
  },
];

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

function Services() {
  return (
    <section className="section services-section" id="services">
      <div className="container">
        <div className="section-heading">
          <span className="section-tag">UNIVERSITY SERVICES</span>
          <h2>
            One platform. <span>Every service.</span>
          </h2>
          <p>
            Find the department you need and manage your visit without
            unnecessary waiting.
          </p>
        </div>

        <div className="services-grid">
          {services.map((service) => {
            const Icon = service.icon;

            return (
              <article className="service-card" key={service.title}>
                <div className={`service-icon ${service.color}`}>
                  <Icon size={25} />
                </div>
                <div className="service-time">
                  <Clock3 size={13} /> {service.time}
                </div>
                <h3>{service.title}</h3>
                <p>{service.description}</p>
                <a href="#contact" className="service-link">
                  Explore service <ArrowUpRight size={16} />
                </a>
              </article>
            );
          })}
        </div>

        <div className="services-note">
          <ShieldCheck size={18} />
          <span>
            Service availability and appointment slots are managed by university
            staff.
          </span>
        </div>
      </div>
    </section>
  );
}

function HowItWorks() {
  return (
    <section className="section how-section" id="how-it-works">
      <div className="container">
        <div className="section-heading">
          <span className="section-tag">A SIMPLE PROCESS</span>
          <h2>
            Three steps. <span>Zero hassle.</span>
          </h2>
          <p>
            We've made managing your university visit straightforward from
            beginning to end.
          </p>
        </div>

        <div className="steps-grid">
          {steps.map((step) => {
            const Icon = step.icon;

            return (
              <article className="step-card" key={step.number}>
                <div className="step-top">
                  <span className="step-number">{step.number}</span>
                  <span className="step-icon">
                    <Icon size={25} />
                  </span>
                </div>
                <h3>{step.title}</h3>
                <p>{step.description}</p>
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
}

function Benefits() {
  const benefits = [
    "Book appointments from anywhere",
    "Get a unique digital queue token",
    "Know your position in the queue",
    "Avoid unnecessary physical waiting",
    "Receive turn-related notifications",
  ];

  return (
    <section className="benefits-section" id="about">
      <div className="container benefits-grid">
        <div className="benefits-content">
          <span className="section-tag">WHY QUEUELESS?</span>
          <h2>
            Make every university visit <span>count.</span>
          </h2>
          <p>
            Your time is valuable. QueueLess brings appointment booking and
            queue management together to make everyday university services more
            organized.
          </p>

          <div className="benefit-list">
            {benefits.map((benefit) => (
              <div className="benefit-item" key={benefit}>
                <CheckCircle2 size={19} />
                <span>{benefit}</span>
              </div>
            ))}
          </div>

          <a href="#services" className="btn btn-primary">
            Explore services <ArrowRight size={17} />
          </a>
        </div>

        <div className="benefits-visual">
          <div className="benefit-main-card">
            <div className="benefit-card-header">
              <span className="benefit-icon">
                <Clock3 size={22} />
              </span>
              <span className="benefit-chip">Illustrative preview</span>
            </div>
            <span className="benefit-big-text">Your time,</span>
            <span className="benefit-big-accent">your schedule.</span>
            <p>
              Plan your university visit with a more organized queue experience.
            </p>
            <div className="benefit-divider" />
            <div className="benefit-mini-row">
              <span>
                <MapPin size={16} /> University services
              </span>
              <span>
                <CalendarDays size={16} /> Easy scheduling
              </span>
            </div>
          </div>
          <div className="benefit-decoration decoration-one" />
          <div className="benefit-decoration decoration-two" />
        </div>
      </div>
    </section>
  );
}


function Team() {
  return (
    <section className="section team-section" id="team">
      <div className="container">
        <div className="section-heading">
          <span className="section-tag">THE PEOPLE BEHIND THE PROJECT</span>
          <h2>
            Built with purpose. <span>Built together.</span>
          </h2>
          <p>
            Meet the developers working on a simpler way to manage
            university queues and appointments.
          </p>
        </div>

        <div className="team-grid">
          {team.map((member) => (
            <article
              className={`team-card ${member.featured ? "team-card-featured" : ""}`}
              key={member.name}
            >
              <div className="team-avatar">
                {member.image ? (
                  <img src={member.image} alt={member.name} />
                ) : (
                  member.initials
                )}
              </div>

              {member.featured && (
                <span className="team-lead-badge">TEAM LEAD</span>
              )}

              <h3>{member.name}</h3>
              <p>{member.role}</p>

              <span className="team-member-label">QUEUELESS TEAM</span>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}


function CTA() {
  return (
    <section className="cta-section" id="contact">
      <div className="container cta-inner">
        <div>
          <span className="cta-label">A BETTER WAY TO WAIT</span>
          <h2>Ready for a smoother university visit?</h2>
          <p>
            Explore university services and discover a more organized
            experience.
          </p>
        </div>
        <a href="#services" className="btn cta-button">
          Explore services <ChevronRight size={19} />
        </a>
      </div>
    </section>
  );
}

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

function App() {
  const dispatch = useDispatch();
  const { token, user } = useSelector((state) => state.auth);

  useEffect(() => {
    if (token && !user) {
      dispatch(fetchProfile());
    }
  }, [dispatch, token, user]);

  return (
    <Routes>
      {/* Public landing page */}
      <Route
        path="/"
        element={
          <>
            <Navbar />
            <main>
              <Hero />
              <Services />
              <HowItWorks />
              <Benefits />
              <Team />
              <CTA />
            </main>
            <Footer />
          </>
        }
      />

      {/* Public authentication pages */}
      <Route path="/login" element={<Login />} />
      <Route path="/register" element={<Register />} />

      {/* Student routes */}
      <Route element={<ProtectedRoute allowedRoles={["student"]} />}>
        <Route
          path="/student/dashboard"
          element={<Dashboard title="Student Dashboard" />}
        />
      </Route>

      {/* Staff routes */}
      <Route element={<ProtectedRoute allowedRoles={["staff"]} />}>
        <Route
          path="/staff/dashboard"
          element={<Dashboard title="Staff Dashboard" />}
        />
      </Route>

      {/* Admin routes */}
      <Route element={<ProtectedRoute allowedRoles={["admin"]} />}>
        <Route
          path="/admin/dashboard"
          element={<Dashboard title="Admin Dashboard" />}
        />
      </Route>

      {/* Unknown URLs */}
      <Route path="*" element={<NavigateHome />} />
    </Routes>
  );
}

function NavigateHome() {
  return <Navigate to="/" replace />;
}

export default App;
