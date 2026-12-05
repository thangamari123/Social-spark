import Portfolio from "../sections/Portfolio";
import Testimonials from "../sections/Testimonials";
import CtaBand from "../components/CtaBand";
import useDocumentTitle from "../hooks/useDocumentTitle";
import { useContent } from "../context/ContentContext";

export default function PortfolioPage() {
  const { settings } = useContent();
  useDocumentTitle(`Portfolio & Case Studies | ${settings.name}`);

  return (
    <div className="pt-14">
      <Portfolio />
      <Testimonials />
      <div className="bg-paper pt-20 md:pt-28">
        <CtaBand
          title="Want results like these for your brand?"
          text="Let's build a campaign and creative engine designed to deliver measurable leads and sales."
        />
      </div>
    </div>
  );
}
