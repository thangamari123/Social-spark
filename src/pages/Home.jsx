import Hero from "../sections/Hero";
import TrustedClients from "../sections/TrustedClients";
import Results from "../sections/Results";
import About from "../sections/About";
import Services from "../sections/Services";
import Portfolio from "../sections/Portfolio";
import Testimonials from "../sections/Testimonials";
import WhyChooseUs from "../sections/WhyChooseUs";
import Industries from "../sections/Industries";
import Faq from "../sections/Faq";
import Contact from "../sections/Contact";
import useDocumentTitle from "../hooks/useDocumentTitle";
import { useContent } from "../context/ContentContext";

export default function Home() {
  const { settings } = useContent();
  useDocumentTitle(settings.seo?.title, settings.seo?.description);

  return (
    <>
      <Hero />
      <TrustedClients />
      <Results />
      <About />
      <Services />
      <Portfolio />
      <Testimonials />
      <WhyChooseUs />
      <Industries />
      <Faq />
      <Contact />
    </>
  );
}
