import { Building2, Car, GraduationCap, Sparkles, Stethoscope, UtensilsCrossed } from "lucide-react";

export const industries = [
  {
    slug: "automobile-ev",
    title: "Automobile & EV Dealerships",
    icon: Car,
    description: "Targeted local lead generation and showroom footfall campaigns.",
    overview:
      "We help automobile and EV dealerships across Chennai generate qualified test-drive bookings, finance enquiries, and showroom visits through hyper-local Meta Ads and Google Search campaigns.",
    highlights: [
      "Hyper-local Meta & Instagram lead ads by Chennai pin codes",
      "High-intent Google Search ads for specific models & EVs",
      "Walkaround reels and commercial showroom video shoots",
      "WhatsApp & CRM lead routing for instant sales follow-up",
    ],
  },
  {
    slug: "clinics",
    title: "Healthcare & Dental Clinics",
    icon: Stethoscope,
    description: "High-intent Google ads for clinics and custom websites for clinics.",
    overview:
      "Patients search online before booking an appointment. We pair high-intent Google ads for clinics and custom websites for clinics with local Google Maps SEO so nearby patients choose your practice first.",
    highlights: [
      "High-intent Google Ads for dental, skin & specialty clinics",
      "Custom websites for clinics with fast appointment booking",
      "Google Business Profile optimization to rank on Google Maps",
      "Educational doctor reels & patient trust videos",
    ],
  },
  {
    slug: "real-estate",
    title: "Real Estate",
    icon: Building2,
    description: "High-converting real estate lead generation and real estate website development.",
    overview:
      "From plotted developments to luxury apartments across OMR, Anna Nagar, and Guindy, we build real estate lead generation funnels and real estate website development tailored to serious buyers.",
    highlights: [
      "High-converting real estate lead generation on Meta & Google",
      "Custom real estate website development with project landing pages",
      "Drone, walkthrough & project highlight reels",
      "Lead qualification forms that reduce junk enquiries",
    ],
  },
  {
    slug: "restaurants",
    title: "Restaurants, Retail & Local Businesses",
    icon: UtensilsCrossed,
    description:
      "Facebook ads for restaurants, Instagram ads for local business, and website design for restaurants.",
    overview:
      "Drive more table bookings, store visits, and local orders with Facebook ads for restaurants, Instagram ads for local business, mouth-watering reels, and conversion-focused website design for restaurants.",
    highlights: [
      "Facebook ads for restaurants & local neighbourhood promotions",
      "Instagram ads for local business & retail store footfall",
      "Website design for restaurants with menus & reservation links",
      "In-house food, product & ambience reels production",
    ],
  },
  {
    slug: "schools",
    title: "Education, Schools & Professional Services",
    icon: GraduationCap,
    description: "Enrolment-focused ads and school website design.",
    overview:
      "Attract parents and students during peak admission windows with enrolment-focused ad campaigns, parent-trusted storytelling, and clean, accessible school website design.",
    highlights: [
      "Enrolment-focused Meta & Google Search ad campaigns",
      "Responsive school website design and admission landing pages",
      "Campus tour films and faculty highlight videos",
      "Consistent social media management for parent engagement",
    ],
  },
  {
    slug: null,
    title: "And More.",
    icon: Sparkles,
    description:
      "Custom digital marketing strategies for D2C brands, wellness studios, B2B companies, and growing local businesses across Chennai.",
    overview: "",
    highlights: [],
  },
];

export const getIndustry = (slug) => industries.find((item) => item.slug === slug);
