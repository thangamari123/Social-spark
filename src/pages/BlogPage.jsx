import { ArrowUpRight } from "lucide-react";
import SectionHeading from "../components/SectionHeading";
import Button from "../components/Button";
import Reveal, { RevealItem } from "../components/Reveal";
import CtaBand from "../components/CtaBand";
import useDocumentTitle from "../hooks/useDocumentTitle";
import { useContent } from "../context/ContentContext";

const posts = [
  {
    category: "Paid Ads",
    title: "Facebook Ads vs Google Ads: Which Brings Faster Leads in Chennai?",
    excerpt:
      "Learn how local service businesses and brands combine Meta Ads for demand creation with Google Search Ads for high-intent enquiries.",
    to: "/services/meta-ads",
  },
  {
    category: "Local SEO",
    title: "How to Rank on Google Maps with Google Business Profile Optimization",
    excerpt:
      "A practical checklist for clinics, restaurants, and retail stores in Anna Nagar, T. Nagar, OMR, and Guindy to win nearby searches.",
    to: "/services/google-business-profile",
  },
  {
    category: "Video Marketing",
    title: "Why In-House Reels Shoots & Ad Video Editing Lower Your Cost Per Lead",
    excerpt:
      "Hooks, pacing, and creative testing frameworks our Chennai video production studio uses to lift click-through rates and ROAS.",
    to: "/services/video-production",
  },
];

export default function BlogPage() {
  const { settings } = useContent();
  useDocumentTitle(`Digital Marketing Blog & Insights | ${settings.name}`);

  return (
    <>
      <section aria-labelledby="blog-title" className="grain relative overflow-hidden bg-paper pt-32 pb-20 md:pt-40 md:pb-28">
        <div aria-hidden="true" className="dot-grid absolute inset-0 -z-10 [mask-image:linear-gradient(to_bottom,#000,transparent_75%)]" />
        <div className="container-x">
          <SectionHeading
            id="blog-title"
            eyebrow="Insights"
            title="Digital Marketing Guides & Insights"
            description="Practical playbooks on Meta Ads, Google Ads, local SEO, websites, and video production for businesses in Chennai."
          />

          <Reveal stagger className="mt-14 grid gap-6 md:grid-cols-3">
            {posts.map((post) => (
              <RevealItem
                key={post.title}
                className="flex flex-col rounded-3xl border border-line bg-mist/60 p-7 shadow-soft sm:p-8"
              >
                <span className="self-start rounded-full bg-paper px-3.5 py-1 font-sub text-xs font-semibold tracking-[0.14em] text-ink uppercase ring-1 ring-line">
                  {post.category}
                </span>
                <h2 className="mt-6 text-h3">{post.title}</h2>
                <p className="mt-3 text-[15px] leading-relaxed text-muted">{post.excerpt}</p>
                <Button to={post.to} variant="outline" size="sm" icon={ArrowUpRight} className="mt-8 self-start">
                  Explore Service
                </Button>
              </RevealItem>
            ))}
          </Reveal>
        </div>
      </section>

      <div className="bg-paper">
        <CtaBand
          title="Want a growth plan built for your brand?"
          text="Speak with our digital marketing experts in Chennai for a free audit and consultation."
        />
      </div>
    </>
  );
}
