import { ChevronRight } from "lucide-react";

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

export default CTA;
