import haseebPhoto from "../../assets/team/haseeb.jpeg";
import balajPhoto from "../../assets/team/balaj.jpeg";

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

export default Team;
