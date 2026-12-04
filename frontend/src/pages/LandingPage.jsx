import Navbar from "../components/landing/Navbar";
import Hero from "../components/landing/Hero";
import Services from "../components/landing/Services";
import HowItWorks from "../components/landing/HowItWorks";
import Benefits from "../components/landing/Benefits";
import Team from "../components/landing/Team";
import CTA from "../components/landing/CTA";
import Footer from "../components/landing/Footer";

// Public landing page (route "/"). Section order matches the original App.jsx.
function LandingPage() {
  return (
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
  );
}

export default LandingPage;
