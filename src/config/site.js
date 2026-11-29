// Central business details. Edit these values; every component reads from here.
export const site = {
  name: "Social Spark",
  tagline: "Good marketing gets noticed. Great marketing gets results.",
  description:
    "Good marketing gets noticed. Great marketing gets results. Full Service Digital Marketing Agency in Chennai, Tamil Nadu (Serving Anna Nagar, T. Nagar, OMR, Guindy & across Tamil Nadu).",
  email: "hello@mysocialspark.com",
  phone: "+91 00000 00000",
  whatsapp: "910000000000", // digits only, used in the wa.me link
  whatsappMessage: "Hi Social Spark, I'd like to book a free digital marketing consultation.",
  address: "Chennai, Tamil Nadu, India (Anna Nagar, T. Nagar, OMR, Guindy)",
  hours: "Mon – Sat, 10:00 – 19:00 IST",
  website: "www.mysocialspark.com",
  websiteUrl: "https://www.mysocialspark.com",
  mapEmbedUrl:
    "https://www.google.com/maps?q=Chennai,Tamil+Nadu,India&output=embed",
  socials: {
    instagram: "https://www.instagram.com/",
    facebook: "https://www.facebook.com/",
    linkedin: "https://www.linkedin.com/",
  },
  formEndpoint: import.meta.env.VITE_FORM_ENDPOINT || "", // empty = demo mode
  formAccessKey: import.meta.env.VITE_FORM_ACCESS_KEY || "", // optional, e.g. Web3Forms
  seo: {
    title: "Digital Marketing Agency in Chennai | Social Spark",
    description:
      "Social Spark is a digital marketing agency in Chennai for Meta Ads, Google Ads, websites, and video production. Get more leads. Book a free consultation.",
  },
};

export const navLinks = [
  { id: "home", label: "Home" },
  { id: "about", label: "About" },
  { id: "services", label: "Services", to: "/services" },
  { id: "work", label: "Our Work", to: "/work" },
  { id: "testimonials", label: "Testimonials", to: "/testimonials" },
  { id: "contact", label: "Contact" },
  { id: "admin", label: "Admin", to: "/admin" },
];

export const footerQuickLinks = [
  { label: "Home", to: "/" },
  { label: "About", to: "/about-us" },
  { label: "Services", to: "/services" },
  { label: "Portfolio", to: "/work" },
  { label: "Pricing", to: "/pricing" },
  { label: "Blog", to: "/blog" },
  { label: "Contact", to: "/contact" },
];

export const footerServiceLinks = [
  { label: "Meta Ads", to: "/services/meta-ads" },
  { label: "Google Ads", to: "/services/google-ads" },
  { label: "SEO", to: "/services/seo" },
  { label: "Social Media Marketing", to: "/services/social-media-marketing" },
  { label: "Video Production", to: "/services/video-production" },
  { label: "Video Editing", to: "/services/video-editing" },
  { label: "Website Development", to: "/services/website-development" },
];

export const whatsappUrl = `https://wa.me/${site.whatsapp}?text=${encodeURIComponent(site.whatsappMessage)}`;
export const phoneUrl = `tel:${site.phone.replace(/[^\d+]/g, "")}`;
export const emailUrl = `mailto:${site.email}`;
