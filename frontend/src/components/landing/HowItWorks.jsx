import { Activity, CalendarDays, CheckCircle2 } from "lucide-react";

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

export default HowItWorks;
