import About from "../sections/About";
import Results from "../sections/Results";
import Industries from "../sections/Industries";
import CtaBand from "../components/CtaBand";
import useDocumentTitle from "../hooks/useDocumentTitle";
import { useContent } from "../context/ContentContext";

export default function AboutPage() {
  const { settings } = useContent();
  useDocumentTitle(`About Us | ${settings.name} Chennai`);

  return (
    <div className="pt-14">
      <About />
      <Results />
      <Industries />
      <div className="bg-paper">
        <CtaBand
          title="Ready to work with Chennai's growth-focused agency?"
          text="Book a free digital marketing consultation and let's map out your next stage of growth."
        />
      </div>
    </div>
  );
}
