import {
  ArrowUpRight,
  Clock3,
  FileCheck,
  GraduationCap,
  Headphones,
  ShieldCheck,
  Wallet,
} from "lucide-react";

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

export default Services;
