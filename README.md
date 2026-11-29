# Social Spark: Agency Website

A responsive, multi-page website for **Social Spark**, a full-service digital marketing agency.
Built with React, Vite, Tailwind CSS v4, React Router, Motion and lucide-react.

Business content (contact details, services, projects, testimonials, stats, clients) lives in
config and data files, so you can update the site without touching components.

---

## Quick start

```bash
npm install       # install dependencies
npm run dev       # start the dev server at http://localhost:5173
npm run build     # production build into /dist
npm run preview   # serve the production build locally
```

Requires Node.js 20 or newer.

---

## Project structure

```
public/
  images/            About images + project images (images/projects/*.svg)
  logos/             Client logo SVGs used in the marquee
  videos/            Testimonial videos (testimonial-N.mp4) + posters (testimonial-N.svg)
  favicon.svg
  _redirects         SPA rewrite for Netlify
src/
  config/site.js     Brand name, email, phone, WhatsApp, address, socials, form endpoint, SEO
  data/              services, projects, testimonials, stats, clients, whyChooseUs, approach
  hooks/             useScrollToHash, useCountUp, useMediaQuery, useDocumentTitle
  components/        Navbar, Footer, Button, cards, TestimonialPhone, VideoTestimonialCarousel…
  sections/          Home page sections (Hero, Services, About, Portfolio, Testimonials…)
  pages/             Home, ServiceDetail (/services/:slug), ProjectDetail (/work/:slug), NotFound
  layouts/           MainLayout (Navbar + page + Footer + WhatsApp button)
vercel.json          SPA rewrite for Vercel
```

---

## Editing content

### Contact details, WhatsApp number and socials
Edit **`src/config/site.js`**:

```js
email: "hello@yourdomain.com",
phone: "+91 98765 43210",
whatsapp: "919876543210",                 // digits only, with country code, no + or spaces
whatsappMessage: "Hi Social Spark, I'd like to discuss a project.",
address: "Mumbai, Maharashtra, India",
socials: {
  instagram: "https://www.instagram.com/yourhandle",
  facebook: "https://www.facebook.com/yourpage",
  linkedin: "https://www.linkedin.com/company/yourcompany",
},
```

The navbar menu, footer, contact section and floating WhatsApp button all update automatically.
To hide a social network, set its value to `""`.

### Stats
Edit **`src/data/stats.js`**. The current values are **placeholders**: replace them with real numbers.

```js
{ label: "Projects Completed", value: 150, suffix: "+", prefix: "", note: "…" }
```

### Clients (logo marquee)
1. Put each logo in `public/logos/` (SVG preferred; a transparent PNG/WebP also works).
2. Edit **`src/data/clients.js`**: `{ name: "Brand Name", logo: "/logos/brand.svg" }`.

Logos are shown in greyscale and turn full colour on hover.

### Projects (portfolio + case-study pages)
Edit **`src/data/projects.js`**. Each project becomes a card on the home page and a page at `/work/<slug>`.

- `category` must be one of: `Social Media`, `Meta Ads`, `Branding`, `Websites`, `Video Content`.
- `size` controls the card's shape in the grid: `"tall"`, `"wide"` or `"square"`.
  The current order packs the grid with no gaps. If you add or remove projects, keep a mix of sizes.
- Put images in `public/images/projects/`. Recommended sizes: tall 800×1000, wide 1200×750, square 900×900 (WebP or JPG).
- `results` are placeholder outcomes. Replace them with real, verified results.

### Services
Edit **`src/data/services.js`**. Each service gets a card, a footer link, a contact-form option and a
page at `/services/<slug>`. Icons are any [lucide](https://lucide.dev/icons) icon component.

### Testimonials
Edit **`src/data/testimonials.js`** (name, role, company, quote, video, poster). The current entries are placeholders.

---

## Replacing the testimonial videos

The testimonial carousel expects vertical **9:16** videos.

1. Export each video as **MP4 (H.264 + AAC)**, **1080×1920** or 720×1280, ideally under ~15 MB.
2. Save them as:
   ```
   public/videos/testimonial-1.mp4
   public/videos/testimonial-2.mp4
   …
   public/videos/testimonial-5.mp4
   ```
3. (Optional) Replace the poster images. Export a frame from each video as WebP/JPG
   (e.g. `public/videos/testimonial-1.webp`) and update the `poster` path in `src/data/testimonials.js`.
   The SVG posters that ship with the site are placeholders.

Using different file names? Just update the `video` and `poster` paths in `src/data/testimonials.js`.

How the player behaves:
- Videos never autoplay. Sound plays only after a visitor taps play.
- Files load lazily (`preload="none"`, and the source is attached only when the phone is near the viewport).
- Only one video plays at a time. Videos pause on slide change or when the section scrolls out of view.
- If a video file is missing or fails to load, the phone shows its poster with a **"Video coming soon"** chip,
  so you can launch before all videos are ready.

Tip: for accessibility, consider burning captions into the videos (most viewers watch muted first).

---

## Connecting the contact form

The form validates on the client and POSTs JSON to the endpoint you configure.

1. Copy `.env.example` to `.env`.
2. Set your endpoint:

```bash
# Formspree
VITE_FORM_ENDPOINT=https://formspree.io/f/your-form-id

# or Web3Forms (also needs the access key)
VITE_FORM_ENDPOINT=https://api.web3forms.com/submit
VITE_FORM_ACCESS_KEY=your-web3forms-access-key

# or your own API
VITE_FORM_ENDPOINT=https://api.yourdomain.com/contact
```

3. Restart `npm run dev` (or rebuild). On hosts like Netlify/Vercel, add the same variables in the dashboard.

Payload sent:

```json
{
  "name": "Jane Doe",
  "email": "jane@company.com",
  "phone": "+91 98765 43210",
  "company": "Acme",
  "service": "SEO",
  "details": "…",
  "source": "Social Spark website",
  "submittedAt": "2026-01-01T10:00:00.000Z"
}
```

A non-2xx response (or `{ "success": false }`) shows the error state with a Retry button.

**Demo mode:** if `VITE_FORM_ENDPOINT` is empty, the form simulates success after 1.2 s, logs the
payload with `console.info`, and shows a small "Demo mode" note on the success screen.
Nothing is sent anywhere.

**Preselecting a service:** linking to `/?service=<service-slug>#contact` preselects that service in the
dropdown. The "Start a Project" buttons on service pages use this.

---

## Deployment

The site is a static single-page app. `npm run build` outputs `/dist`.

Deep links like `/services/seo` need every path rewritten to `index.html`:
- **Netlify:** handled by `public/_redirects`.
- **Vercel:** handled by `vercel.json`.
- **Other hosts:** configure an SPA fallback to `/index.html`.

For richer link previews, add a 1200×630 `public/og-image.jpg` and include
`<meta property="og:image" content="https://yourdomain.com/og-image.jpg" />` in `index.html`
(switch `twitter:card` to `summary_large_image` at the same time).

---

## Notes

- **Accessibility:** skip link, visible orange focus rings, labelled icon buttons, `aria-*` on the menu,
  carousel and form, and keyboard support (←/→ on the testimonial carousel, Esc closes the mobile menu).
  Primary buttons use ink text on orange because white text on `#FF6B35` fails WCAG AA contrast.
- **Reduced motion:** the site respects `prefers-reduced-motion`. The marquee becomes a static row,
  floating loops stop, count-ups show final values, and the carousel doesn't auto-advance.
- **Fonts:** Clash Display + Satoshi (Fontshare) and Inter (Google Fonts), all with `display=swap`.

# Social-spark
