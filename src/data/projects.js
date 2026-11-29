// PLACEHOLDER PROJECTS — fictional brands. Replace with real case studies.
// `size` drives the asymmetric portfolio grid: "tall" | "wide" | "square".
// The order below is tuned so the grid packs without gaps when "All" is selected.

export const projectCategories = ["All", "Social Media", "Meta Ads", "Branding", "Websites", "Video Content"];

// Links each portfolio category to the matching service page.
export const categoryService = {
  "Social Media": "social-media-marketing",
  "Meta Ads": "meta-ads-management",
  Branding: "branding-graphic-design",
  Websites: "website-development",
  "Video Content": "content-creation-video-editing",
};

export const imageSizes = {
  tall: { width: 800, height: 1000 },
  wide: { width: 1200, height: 750 },
  square: { width: 900, height: 900 },
};

export const projects = [
  {
    slug: "northwind-cafe-social",
    client: "Northwind Café",
    category: "Social Media",
    title: "Turning a neighbourhood café into a local favourite",
    short: "An always-on Instagram presence built around regulars, recipes and weekend rituals.",
    image: "/images/projects/northwind-cafe.svg",
    size: "tall",
    challenge:
      "Northwind had loyal regulars but almost no online presence. Their feed was irregular, photos were inconsistent and nothing told new people why the café was worth a visit.",
    solution:
      "We built three content pillars (the menu, the people, the neighbourhood), shot a monthly content bank and introduced a weekly community series featuring regulars. Stories drove limited-time offers that could only be claimed in store.",
    results: [
      "A consistent, recognisable feed published on schedule every week",
      "Noticeably more weekend walk-ins referencing Instagram offers",
      "A growing library of customer stories the team can reuse",
    ],
  },
  {
    slug: "atlas-realty-lead-engine",
    client: "Atlas Realty",
    category: "Meta Ads",
    title: "A lead engine for premium apartments",
    short: "Full-funnel Meta campaigns with instant forms and WhatsApp follow-ups for site visits.",
    image: "/images/projects/atlas-realty.svg",
    size: "wide",
    challenge:
      "Atlas was getting plenty of leads from portals, but very few turned into site visits. The sales team spent most of their day chasing unqualified enquiries.",
    solution:
      "We rebuilt the funnel around qualifying questions, layered video walkthroughs for warm audiences and connected lead forms to an automated WhatsApp flow that booked site visits directly into the sales calendar.",
    results: [
      "Better-qualified enquiries reaching the sales team",
      "Faster first response through automated WhatsApp follow-ups",
      "Clear reporting on which creatives drive booked visits",
    ],
  },
  {
    slug: "bloom-co-identity",
    client: "Bloom & Co.",
    category: "Branding",
    title: "A fresh identity for a floral studio",
    short: "A playful, premium brand system across packaging, signage and social.",
    image: "/images/projects/bloom-co.svg",
    size: "square",
    challenge:
      "Bloom & Co. had outgrown its DIY logo. The studio was moving into weddings and corporate gifting and needed a brand that felt premium without losing its warmth.",
    solution:
      "We developed a botanical monogram, a soft but confident colour palette and a flexible template kit, then rolled it out across packaging, the studio sign and social media.",
    results: [
      "A cohesive brand used consistently across every touchpoint",
      "Template kit that lets the team produce on-brand posts in minutes",
      "Packaging customers proudly share online",
    ],
  },
  {
    slug: "orbit-fitness-reels",
    client: "Orbit Fitness",
    category: "Video Content",
    title: "A reels series for a boutique gym",
    short: "High-energy short-form video that shows the community, not just the workouts.",
    image: "/images/projects/orbit-fitness.svg",
    size: "tall",
    challenge:
      "Orbit's content was mostly stock-style workout clips that looked like every other gym. Prospective members couldn't feel what made the community special.",
    solution:
      "We created a recurring reels format built on member transformations, coach tips and behind-the-scenes moments, shot in monthly batches and edited for strong hooks and captions.",
    results: [
      "A recognisable reels format the audience looks forward to",
      "More trial-class enquiries mentioning specific videos",
      "Batch production that keeps publishing consistent",
    ],
  },
  {
    slug: "lumen-studio-website",
    client: "Lumen Studio",
    category: "Websites",
    title: "A portfolio site for an architecture studio",
    short: "An editorial, image-led website that lets the work speak and makes enquiring easy.",
    image: "/images/projects/lumen-studio.svg",
    size: "wide",
    challenge:
      "Lumen's previous site was slow, hard to update and buried their best projects several clicks deep. Enquiries came through a generic email link with little context.",
    solution:
      "We designed an editorial layout with large imagery, case-study templates and a guided enquiry form, then built it for speed with a CMS the team can update themselves.",
    results: [
      "A fast, mobile-friendly site that showcases flagship projects first",
      "Structured enquiries that capture budget and timeline up front",
      "In-house team publishing new projects without developer help",
    ],
  },
  {
    slug: "ember-coffee-packaging",
    client: "Ember Coffee",
    category: "Branding",
    title: "Packaging and identity for a craft roastery",
    short: "A bold, warm identity that stands out on crowded retail shelves.",
    image: "/images/projects/ember-coffee.svg",
    size: "tall",
    challenge:
      "Ember was launching retail coffee bags but its branding had been designed for a single café counter. It needed to work on shelves, online and on social.",
    solution:
      "We created a spark-inspired mark, a colour-coded roast system and a packaging range that makes each blend instantly identifiable from a distance.",
    results: [
      "A packaging system that scales to new blends easily",
      "Clear roast colour-coding customers recognise at a glance",
      "Matching launch assets for web, social and in-store",
    ],
  },
  {
    slug: "nova-skincare-launch",
    client: "Nova Skincare",
    category: "Meta Ads",
    title: "A launch campaign for a new skincare line",
    short: "Creator-led ads and retargeting that turned launch buzz into first orders.",
    image: "/images/projects/nova-skincare.svg",
    size: "wide",
    challenge:
      "Nova was launching into a crowded category with a modest budget and needed to build trust quickly with a brand-new audience.",
    solution:
      "We paired creator-style UGC with ingredient explainers, ran a structured testing phase for hooks and offers, and retargeted engaged viewers with social proof and a launch bundle.",
    results: [
      "A tested library of winning hooks for future campaigns",
      "Efficient retargeting of engaged video viewers",
      "Launch bundle established as the lead entry offer",
    ],
  },
  {
    slug: "kinfolk-kitchen-content",
    client: "Kinfolk Kitchen",
    category: "Social Media",
    title: "Recipe-led content for a cloud kitchen",
    short: "Mouth-watering short recipes and menu drops that keep the brand top of mind.",
    image: "/images/projects/kinfolk-kitchen.svg",
    size: "square",
    challenge:
      "As a delivery-only brand, Kinfolk had no storefront. Social media was its only shop window, and the feed wasn't doing the food justice.",
    solution:
      "We introduced a food styling guide, a weekly menu-drop format and quick recipe teasers that link straight to ordering.",
    results: [
      "A feed that finally reflects the quality of the food",
      "Weekly menu drops customers watch out for",
      "Smoother path from post to order",
    ],
  },
  {
    slug: "tidewater-travel-films",
    client: "Tidewater Travel",
    category: "Video Content",
    title: "Destination films for a boutique travel brand",
    short: "Cinematic short films and cut-downs that sell the feeling of the trip.",
    image: "/images/projects/tidewater-travel.svg",
    size: "square",
    challenge:
      "Tidewater's itineraries were beautiful on paper, but their marketing relied on generic stock footage that didn't capture the experience.",
    solution:
      "We produced a set of destination films with matching vertical cut-downs, captions and story sequences for every platform.",
    results: [
      "A reusable library of owned destination footage",
      "Vertical edits tailored for reels, shorts and stories",
      "Stronger, more distinctive brand storytelling",
    ],
  },
];

export const getProject = (slug) => projects.find((p) => p.slug === slug);
