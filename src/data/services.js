import { BrandingDesign, ContentCreation, GoogleAds, GoogleBusinessProfile, LeadGeneration, Meta, SeoIcon, SocialMediaMarketing, WebsiteDevelopment } from "../components/BrandIcons";

export const services = [
  {
    slug: "meta-ads",
    title: "Meta Ads",
    icon: Meta,
    iconName: "Meta",
    short:
      "Work with a dedicated Meta ads agency in Chennai. Reach the right audience on Facebook and Instagram with paid social media advertising and lead generation through Facebook ads that turn interest into enquiries.",
    description:
      "Work with a dedicated Meta ads agency in Chennai. Reach the right audience on Facebook and Instagram with paid social media advertising and lead generation through Facebook ads that turn interest into enquiries.",
    deliverables: [
      "Pixel, Conversions API and event setup",
      "Audience research and funnel planning",
      "Ad creative concepts, statics and short video",
      "A/B testing roadmap",
      "Budget pacing and bid optimisation",
      "Weekly performance check-ins",
    ],
  },
  {
    slug: "google-ads",
    title: "Google Ads",
    icon: GoogleAds,
    iconName: "GoogleAds",
    short:
      "Partner with a certified Google Ads agency in Chennai. Get your business in front of people already searching for what you offer through targeted Google search ads for local business, YouTube ads services, and pay per click advertising services.",
    description:
      "Partner with a certified Google Ads agency in Chennai. Get your business in front of people already searching for what you offer through targeted Google search ads for local business, YouTube ads services, and pay per click advertising services.",
    deliverables: [
      "Keyword and competitor research",
      "Google search ads for local business",
      "YouTube ads services and Performance Max",
      "Conversion tracking via Google Tag Manager",
      "Negative keyword and search term management",
      "Landing page alignment and optimization",
    ],
  },
  {
    slug: "lead-generation",
    title: "Lead Generation",
    icon: LeadGeneration,
    iconName: "LeadGeneration",
    short:
      "More than just clicks. As a results-driven PPC company in Chennai, we focus on Meta ads for small business and search campaigns that attract people who are genuinely ready to buy.",
    description:
      "More than just clicks. As a results-driven PPC company in Chennai, we focus on Meta ads for small business and search campaigns that attract people who are genuinely ready to buy.",
    deliverables: [
      "Offer and lead magnet strategy",
      "High-converting landing pages",
      "Form, WhatsApp and CRM integrations",
      "Lead qualification and scoring setup",
      "Email and WhatsApp nurture sequences",
      "Source-level lead quality and ROAS reporting",
    ],
  },
  {
    slug: "social-media-marketing",
    title: "Social Media Marketing",
    icon: SocialMediaMarketing,
    iconName: "SocialMediaMarketing",
    short:
      "Keep your brand active, relevant, and worth following with our social media marketing agency in Chennai. We provide complete social media management services in Chennai, Instagram page management, and social media handling for business.",
    description:
      "Keep your brand active, relevant, and worth following with our social media marketing agency in Chennai. We provide complete social media management services in Chennai, Instagram page management, and social media handling for business.",
    deliverables: [
      "Platform audit and channel strategy",
      "Monthly content calendar and creative direction",
      "Instagram page management and grid planning",
      "Caption writing and hashtag research",
      "Social media handling for business & DM support",
      "Monthly performance report with next steps",
    ],
  },
  {
    slug: "video-production",
    secondarySlug: "video-editing",
    title: "Content Creation, Video Production & Video Editing",
    icon: ContentCreation,
    iconName: "ContentCreation",
    short:
      "Scroll-stopping videos, engaging posts, and creative post design services that get people talking. As a content creation agency in Chennai and video production company in Chennai, we handle reels shoot for business, commercial ad shoots, reels editing services, and ad video editing for brands.",
    description:
      "Scroll-stopping videos, engaging posts, and creative post design services that get people talking. As a content creation agency in Chennai and video production company in Chennai, we handle reels shoot for business, commercial ad shoots, reels editing services, and ad video editing for brands.",
    deliverables: [
      "Content pillars and script writing",
      "Reels shoot for business and commercial ad shoots",
      "Reels editing services and ad video editing",
      "Creative post design services",
      "Motion graphics and dynamic captions",
      "Repurposing across Instagram, YouTube & Meta Ads",
    ],
  },
  {
    slug: "seo",
    title: "Search Engine Optimization",
    icon: SeoIcon,
    iconName: "SeoIcon",
    short:
      "Help customers discover your business when they search online with a trusted SEO company in Chennai. We deliver SEO for small business in Chennai and local SEO services that drive long-term organic traffic.",
    description:
      "Help customers discover your business when they search online with a trusted SEO company in Chennai. We deliver SEO for small business in Chennai and local SEO services that drive long-term organic traffic.",
    deliverables: [
      "Technical SEO audit and fixes",
      "Keyword and content gap research",
      "On-page SEO optimisation",
      "Local SEO services for Chennai searches",
      "Blog and landing page content plans",
      "Monthly ranking and organic traffic reporting",
    ],
  },
  {
    slug: "website-development",
    title: "Website Design & Development",
    icon: WebsiteDevelopment,
    iconName: "WebsiteDevelopment",
    short:
      "Fast, clean, responsive website design and custom website development that make a strong first impression. As a website development company in Chennai, we build WordPress website development, ecommerce website development, and SEO friendly website design with affordable website design packages.",
    description:
      "Fast, clean, responsive website design and custom website development that make a strong first impression. As a website development company in Chennai, we build WordPress website development, ecommerce website development, and SEO friendly website design with affordable website design packages.",
    deliverables: [
      "Responsive website design and UI/UX",
      "Custom website development",
      "WordPress website development",
      "Ecommerce website development",
      "SEO friendly website design & speed optimisation",
      "Analytics and conversion tracking setup",
    ],
  },
  {
    slug: "google-business-profile",
    title: "Google Business Profile",
    icon: GoogleBusinessProfile,
    iconName: "GoogleBusinessProfile",
    short:
      "Show up in local searches and learn how to rank on Google Maps with expert Google Business Profile optimization so nearby customers find you first.",
    description:
      "Show up in local searches and learn how to rank on Google Maps with expert Google Business Profile optimization so nearby customers find you first.",
    deliverables: [
      "Google Business Profile audit and setup",
      "Local category and keyword optimization",
      "Google Maps ranking improvements",
      "Geo-tagged photos and regular profile updates",
      "Review generation and response workflows",
      "Monthly local search calls & direction tracking",
    ],
  },
  {
    slug: "branding-design",
    title: "Branding & Design",
    icon: BrandingDesign,
    iconName: "BrandingDesign",
    short:
      "Build a brand people recognise, remember, and trust through high-converting ad creative design, brand video shoots, and motion graphics services.",
    description:
      "Build a brand people recognise, remember, and trust through high-converting ad creative design, brand video shoots, and motion graphics services.",
    deliverables: [
      "Brand identity and visual system",
      "High-converting ad creative design",
      "Brand video shoots and storytelling",
      "Motion graphics services",
      "Brand guidelines document",
      "Social and print template kit",
    ],
  },
];

const extraServiceRoutes = {
  "video-editing": {
    ...services[4],
    slug: "video-editing",
    title: "Video Editing",
    short:
      "Reels editing services, ad video editing for brands, motion graphics, and snappy hooks crafted by our in-house creative studio in Chennai.",
    description:
      "As a dedicated video editing and content creation agency in Chennai, we turn raw footage into high-retention Reels, Shorts, and commercial ad edits built to stop the scroll and drive enquiries.",
  },
  "meta-ads-management": services[0],
  "google-ads-ppc": services[1],
  "branding-graphic-design": services[8],
  "content-creation-video-editing": services[4],
};

export const getService = (slug) =>
  services.find((s) => s.slug === slug) ?? extraServiceRoutes[slug];
