import { ChevronRight, Mail, MapPin, MessageCircle } from "lucide-react";

function CTA() {
  return (
    <section className="cta-section" id="contact">
      <div className="container cta-inner">
        <div className="cta-copy">
          <span className="cta-label">CONTACT</span>
          <h2>Get in touch with Hasib Zahid</h2>
          <p>
            Questions about QueueLess, or want a queue / appointment system
            for your university, clinic or business? Reach out directly.
          </p>
          <div className="contact-grid">
            <a className="contact-card" href="mailto:hasibzahid12@gmail.com">
              <Mail size={18} />
              <span>
                <small>Email</small>
                hasibzahid12@gmail.com
              </span>
            </a>
            <a
              className="contact-card"
              href="https://wa.me/923359542742"
              target="_blank"
              rel="noreferrer"
            >
              <MessageCircle size={18} />
              <span>
                <small>WhatsApp</small>
                +92 335 9542742
              </span>
            </a>
            <span className="contact-card">
              <MapPin size={18} />
              <span>
                <small>Location</small>
                Rawalpindi, Pakistan
              </span>
            </span>
            <a
              className="contact-card"
              href="https://github.com/Hasii-dev"
              target="_blank"
              rel="noreferrer"
            >
              <span>
                <small>GitHub</small>
                Hasii-dev
              </span>
            </a>
            <a
              className="contact-card"
              href="https://www.linkedin.com/in/haseeb-gul-zahid-a97848343/"
              target="_blank"
              rel="noreferrer"
            >
              <span>
                <small>LinkedIn</small>
                haseeb-gul-zahid
              </span>
            </a>
          </div>
        </div>
        <a href="#services" className="btn cta-button">
          Explore services <ChevronRight size={19} />
        </a>
      </div>
    </section>
  );
}

export default CTA;
