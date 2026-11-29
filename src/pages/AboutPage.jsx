import About from "../sections/About";
import Results from "../sections/Results";
import Industries from "../sections/Industries";
import CtaBand from "../components/CtaBand";
import useDocumentTitle from "../hooks/useDocumentTitle";
import { site } from "../config/site";

export default function AboutPage() {
  useDocumentTitle(`About Us | ${site.name} Chennai`);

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
