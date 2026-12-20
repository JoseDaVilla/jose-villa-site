import details from "./details.json";
// All site content lives here. Edit this file to change text, projects or links.

export type Project = {
  id: string;
  name: string;
  year?: string;
  role?: string;
  kind: string;
  category: "Platforms" | "Client work" | "Labs";
  desc: string;
  stack: string[];
  img?: { src: string; w: number; h: number };
  url?: string;
  // filled from details.json: screenshots, long description and links for the project window
  gallery?: { src: string; w: number; h: number }[];
  body?: string;
  embed?: string;
  repo?: string;
  when?: string;
};

export const site = {
  name: "Jose Villa",
  fullName: "Jose Daniel Villa",
  role: "Lead Full-Stack Developer",
  tagline: "Developer & consultant",
  headline: "I build the web applications businesses run on.",
  heroBlurb:
    "SaaS platforms, lead marketplaces, POS systems and the automations behind them.",
  roles: ["Lead full-stack developer", "Consultant", "Automation"],
  intro:
    "Years of delivery for marketing agencies give me a sharp focus on lead generation, conversion and automation: SaaS and B2B platforms, POS systems, and the internal tools that keep operations moving.",
  status: "Open to new projects",
  email: "josedvilla18@gmail.com",
  github: "https://github.com/JoseDaVilla",
  linkedin: "https://www.linkedin.com/in/jose-daniel-villa-712133204",
  cv: "/Jose-Daniel-Villa-Resume.pdf",
  url: "https://jose-villa-site.vercel.app",
};

export const stats = [
  { value: "3+ yrs", label: "shipping web and mobile" },
  { value: "$6k+", label: "daily profit on ProAxis Call Exchange" },
];

const img = (name: string, h: number) => ({ src: `/img/${name}.webp`, w: 1200, h });

export const projects: Project[] = [
  { id: "callexchange", name: "ProAxis Call Exchange", year: "2026", role: "Lead engineer", kind: "Platform", category: "Platforms",
    desc: "Multi-tenant, white-label pay-per-call and lead exchange with real-time bidding, integrated with eLocal, Ringba and Twilio. Over $6k in daily profit.",
    stack: ["Next.js", "Node.js", "Twilio", "AI", "RTB", "Multi-tenant"], img: img("callexchange", 553), url: "https://proaxis.ai" },
  { id: "bildeo", name: "Bildeo", year: "2026", role: "Founder", kind: "Studio & platform", category: "Platforms",
    desc: "My own digital studio in Medellín: businesses tell us their idea and we build their website, app, automation or AI assistant, with a client portal to request and follow each project.",
    stack: ["Astro", "Cloudflare Pages", "TypeScript"], img: img("bildeo-co", 675), url: "https://bildeo.co" },
  { id: "proaxis", name: "ProAxis", year: "2025", role: "Lead engineer", kind: "Platform", category: "Platforms",
    desc: "White-label SaaS that lets entrepreneurs launch and run their own digital marketing agency.",
    stack: ["Next.js", "Node.js", "PostgreSQL", "Stripe Connect", "AWS"], img: img("proaxis", 521) },
  { id: "elc", name: "ELC Call Exchange", year: "2025", role: "Lead engineer", kind: "Platform", category: "Platforms",
    desc: "Call exchange powering a real-time leads marketplace, matching buyers and sellers live.",
    stack: ["Node.js", "PostgreSQL", "Real-time", "Marketplace"], img: img("elc", 525) },
  { id: "grascan", name: "Grascan Build", kind: "Client site", category: "Client work",
    desc: "Corporate website for the building division of Grascan, a Toronto-area construction group active since 1987.",
    stack: ["Astro", "Tailwind", "TypeScript"], img: img("grascan", 674) },
  { id: "hammercrest", name: "Hammercrest", kind: "Client platform", category: "Client work",
    desc: "Customer-facing web platform for a Toronto property maintenance and contracting company, with every call to action routed to WhatsApp.",
    stack: ["Astro", "React", "Tailwind"], img: img("hammercrest", 542) },
  { id: "legal", name: "Legal Document Automation", kind: "Automation", category: "Client work",
    desc: "Turns client form submissions into ready-to-review legal documents for a law firm.",
    stack: ["Node.js", "Python"], img: img("legal", 564) },
  { id: "bot", name: "Real-time Microtrade Bot", kind: "Python", category: "Labs",
    desc: "Python bot running microtrade strategies on real-time tick data across 20+ symbols.",
    stack: ["Python", "Alpaca", "EODHD"] },
  { id: "galaxy", name: "Galaxy Generator", kind: "3D experiment", category: "Labs",
    desc: "Generative galaxies built with Three.js and custom GLSL shaders, tuned live in the browser.",
    stack: ["Three.js", "GLSL"], img: img("galaxy", 674) },
  { id: "portal", name: "Portal Entry", kind: "3D experiment", category: "Labs",
    desc: "A 3D gallery you can walk through in the browser, modeled in Blender.",
    stack: ["Blender", "3D web"], img: img("portal", 674) },
];

// merge the long-form details (gallery, write-up, links) into each project
type Detail = { gallery: { src: string; w: number; h: number }[]; body: string; stack: string[]; role: string | null; year: string | null; when: string | null; live: string | null; embed: string | null; repo: string | null };
for (const p of projects) {
  const d = (details as Record<string, Detail>)[p.id];
  if (!d) continue;
  p.gallery = d.gallery; p.body = d.body;
  if (d.stack.length) p.stack = d.stack;
  if (d.role) p.role = d.role;
  if (d.when) p.when = d.when;
  if (d.live && !p.url) p.url = d.live;
  if (d.embed) p.embed = d.embed;
  if (d.repo) p.repo = d.repo;
}

export const jobs = [
  { title: "Professional Services Consultant", org: "Kaseya", when: "Mar 2026 — Present",
    points: ["Help Kaseya customers implement and configure their IT management tools.",
             "Guide new customers through onboarding and answer their questions during setup."] },
  { title: "Full Stack Developer", org: "Geeks5G Marketing Agency", when: "Jan 2025 — Present",
    points: ["Design, build, deploy and maintain web platforms and client dashboards.",
             "Lead the development team: plan timelines, assign tasks and make sure projects ship on time.",
             "Meet with clients to define requirements and turn them into working features.",
             "Build automations and data pipelines with n8n and Python that cut manual work and improve marketing results."] },
  { title: "Freelance Full-Stack Developer", org: "Independent clients", when: "Freelance",
    points: ["Designed and built the corporate website for Grascan Build, with an animated, vectorised logo and 15 content pages.",
             "Designed and built Hammercrest’s customer-facing platform, with every call to action routed to WhatsApp for same-day quotes.",
             "Delivered a 3-month document automation engagement for a law firm: form submissions become ready-to-review legal documents."] },
];

export const clientRoles = [
  { title: "Bilingual Customer Service Representative", org: "Spirit Airlines", via: "Solvo Global", when: "May 2023 — Feb 2025",
    desc: "Bookings, flight changes, cancellations and refunds by chat; helped lead the service team to meet KPIs and resolve complex cases." },
  { title: "Bilingual Executive Assistant", org: "TravelPerk", via: "IGT Solutions", when: "Jul 2022 — Apr 2023",
    desc: "Booked flights, hotels, trains, transfers and meeting rooms for business travelers using Amadeus GDS, NDC and supplier platforms." },
  { title: "Bilingual Customer Service Representative", org: "LATAM Airlines", via: "Almacontact Colombia", when: "Dec 2021 — Jul 2022",
    desc: "Bookings, changes, cancellations and baggage claims using Sabre GDS, Sabre Red 360 and Zendesk." },
];

export const languages = [["Spanish", "Native"], ["English", "Advanced"]] as const;

export const about = [
  "I'm a Lead Full-Stack Developer who builds production systems that solve real business problems: SaaS platforms, lead marketplaces, POS systems, document automation and trading bots.",
  "I lead engineering teams, run client relationships directly, and ship systems end-to-end, from architecture through deployment. Four years of bilingual client-facing work means I can turn a business problem into a clear technical plan in English or Spanish.",
  "Across every engagement, I look for chances to automate manual processes, replacing slow, error-prone work with reliable self-serve workflows.",
];

export const toolkit = [
  "JavaScript", "Next.js", "React", "React Native", "Astro", "Tailwind", "Three.js",
  "Node.js", "Python", "PostgreSQL", "MySQL", "Docker", "AWS",
  "Stripe Connect", "Twilio", "SendGrid", "Webhooks", "REST APIs",
  "n8n", "Zapier", "Make", "Data pipelines", "Machine learning",
];

export const topics = ["Product build", "Tech leadership", "Automation", "Just saying hi"];

// Concept websites built under Bildeo (bildeo.co/proyectos). Each has a live demo.
export type Site = { id: string; name: string; sector: string; style: string; desc: string; url: string };
export const bildeo: Site[] = [
  { id: "zanco", name: "ZANCO", sector: "Footwear", style: "3D product", desc: "A sneaker you spin with your finger before you buy it.", url: "https://zanco.bildeo.co" },
  { id: "fragua", name: "FRAGUA", sector: "Gym", style: "Industrial", desc: "A strength club with schedules, spots and plans in plain sight.", url: "https://fragua.bildeo.co" },
  { id: "altamira", name: "Altamira", sector: "Law firm", style: "Typographic", desc: "A firm that shows how it marks up a contract.", url: "https://altamira.bildeo.co" },
  { id: "tuetano", name: "Tuétano", sector: "Pet food", style: "Pop", desc: "Dog food with the whole recipe on show.", url: "https://tuetano.bildeo.co" },
  { id: "arrayan", name: "Clínica Arrayán", sector: "Health", style: "Modular", desc: "A clinic where booking an appointment takes four steps.", url: "https://arrayan.bildeo.co" },
  { id: "ladera", name: "LADERA", sector: "Clothing", style: "Editorial", desc: "A natural-fibre shop you browse like a magazine.", url: "https://ladera.bildeo.co" },
  { id: "aguacero", name: "Aguacero", sector: "Rainwear", style: "Atmospheric", desc: "Raincoats sold from behind a rain-streaked window.", url: "https://aguacero.bildeo.co" },
  { id: "terco", name: "Terco", sector: "Ceramics", style: "3D potter’s wheel", desc: "A ceramics shop where you shape the piece before you order it.", url: "https://terco.bildeo.co" },
  { id: "madrugon", name: "Madrugón", sector: "Coffee", style: "Engraving", desc: "Coffee you choose by the time you wake up.", url: "https://madrugon.bildeo.co" },
  { id: "duermevela", name: "Duermevela", sector: "Hotel", style: "Desert light", desc: "A desert hotel that looks the way it does at the hour on your clock.", url: "https://duermevela.bildeo.co" },
  { id: "entrepiso", name: "Entrepiso", sector: "Real estate", style: "Self-assembling plan", desc: "An off-plan apartment that builds itself and lets you walk through it on screen.", url: "https://entrepiso.bildeo.co" },
  { id: "tajo", name: "Tajo", sector: "Architecture", style: "Section models", desc: "An architecture studio where you slice the houses open to see inside.", url: "https://tajo.bildeo.co" },
  { id: "otrosi", name: "Otrosí", sector: "Law", style: "Live documents", desc: "Type the details once and the contract drafts itself.", url: "https://otrosi.bildeo.co" },
  { id: "cargamanto", name: "Cargamanto", sector: "Grain distributor", style: "Sales dashboard", desc: "A messy spreadsheet that cleans itself into a sales dashboard.", url: "https://cargamanto.bildeo.co" },
];
