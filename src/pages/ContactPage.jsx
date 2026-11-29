import Contact from "../sections/Contact";
import Faq from "../sections/Faq";
import useDocumentTitle from "../hooks/useDocumentTitle";
import { site } from "../config/site";

export default function ContactPage() {
  useDocumentTitle(`Contact Us | ${site.name} Chennai`);

  return (
    <div className="bg-ink pt-14">
      <Contact />
      <Faq />
    </div>
  );
}
