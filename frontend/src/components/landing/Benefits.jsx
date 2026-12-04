import {
  ArrowRight,
  CalendarDays,
  CheckCircle2,
  Clock3,
  MapPin,
} from "lucide-react";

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

export default Benefits;
