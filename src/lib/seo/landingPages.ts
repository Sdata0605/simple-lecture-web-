// Programmatic SEO landing page configuration
// Each entry maps a URL path to high-intent keyword-rich content.
//
// Rule: every entry here is for a course that is NOT open for purchase yet (comingSoon: true).
// Do not describe live classes, free demos, medium-of-instruction claims or 2026 dates.
// The test in landingPages.test.ts enforces this, so a wrong claim fails the build.
// Only SSLC Karnataka is live today (see the courses table); add a non-coming-soon entry
// here only after that course is live and its copy has been checked.

export interface LandingFAQ {
  q: string;
  a: string;
}

export interface LandingPageConfig {
  slug: string; // path under /learn, e.g. "jee-main-online-coaching"
  comingSoon: boolean; // true = show notify CTA, no purchase or demo buttons
  notifyCourseSlug?: string; // DB course whose page has the Notify me button
  h1: string;
  title: string; // <60 chars for <title>
  description: string; // <160 chars for meta
  keywords: string;
  heroSubtitle: string;
  intro: string; // 1-2 paragraphs of keyword-rich copy
  features: { title: string; body: string }[];
  whyUs: string[];
  faqs: LandingFAQ[];
  ctaCourseSlug?: string; // optional course to point CTA to (live courses only)
  ctaText?: string;
  relatedLinks?: { label: string; href: string }[];
}

export const LANDING_PAGES: LandingPageConfig[] = [
  {
    slug: "jee-main-online-coaching",
    comingSoon: true,
    notifyCourseSlug: "jee-neet",
    h1: "JEE Main 2027 Online Coaching: Coming Soon",
    title: "JEE Main 2027 Online Course | Coming Soon | SimpleLecture",
    description:
      "SimpleLecture's JEE Main 2027 online course is coming soon. Join the notify list to hear when enrolment opens.",
    keywords:
      "JEE Main 2027 online coaching, JEE Main preparation, JEE Main mock test, JEE Main PYQs, JEE AI doubt solver, JEE coaching India",
    heroSubtitle:
      "Our JEE Main 2027 course is being prepared. Join the notify list to be told when enrolment opens.",
    intro:
      "SimpleLecture's JEE Main 2027 course is coming soon. It will cover Physics, Chemistry and Mathematics with recorded video lectures, daily practice problems, full-length mock tests modelled on the NTA pattern, previous year questions and an AI tutor for doubts. Enrolment is not open yet. Course fees will be listed on the pricing page when enrolment opens.",
    features: [
      { title: "Recorded Video Lectures", body: "Structured video lectures for Physics, Chemistry and Mathematics, planned for study at any time." },
      { title: "AI Doubt Solver", body: "Step-by-step AI help with Physics, Chemistry and Maths doubts." },
      { title: "Mock Tests & PYQs", body: "Full-length JEE Main style mock tests and previous year question practice with solutions." },
      { title: "Daily Practice Problems", body: "Topic-wise practice to build problem-solving speed and accuracy." },
    ],
    whyUs: [
      "Physics, Chemistry and Mathematics in one structured course",
      "Syllabus planned around the JEE Main 2027 pattern",
      "Join the notify list to hear when enrolment opens",
    ],
    faqs: [
      {
        q: "When does the JEE Main 2027 course open?",
        a: "The launch date has not been announced yet. Join the notify list to be told when enrolment opens.",
      },
      {
        q: "How much will the JEE Main 2027 course cost?",
        a: "Course fees will be published on the pricing page when enrolment opens.",
      },
      {
        q: "Will the course include previous year questions?",
        a: "Yes. The course plans previous year question practice with solutions and full-length tests.",
      },
    ],
    ctaText: "Get notified when it opens",
    relatedLinks: [
      { label: "NEET 2027 Online Coaching", href: "/learn/neet-2027-online-coaching/" },
      { label: "Course prices", href: "/pricing/" },
    ],
  },
  {
    slug: "neet-2027-online-coaching",
    comingSoon: true,
    notifyCourseSlug: "jee-neet",
    h1: "NEET 2027 Online Coaching: Coming Soon",
    title: "NEET 2027 Online Course | Coming Soon | SimpleLecture",
    description:
      "SimpleLecture's NEET 2027 online course is coming soon, with NCERT biology, physics, chemistry and mock tests. Join the notify list.",
    keywords:
      "NEET 2027 online coaching, NEET preparation, NEET online course, NEET biology course, NEET mock test, NEET PYQs, NCERT biology online",
    heroSubtitle:
      "NCERT-focused biology, problem-solving physics and concept-based chemistry in one NEET 2027 program. Join the notify list.",
    intro:
      "SimpleLecture's NEET 2027 course is coming soon. It is designed for medical aspirants who want NCERT mastery and will cover Biology, Physics and Chemistry with recorded video lectures, NEET-pattern mock tests, chapter-wise previous year questions and an AI tutor for doubts. Enrolment is not open yet. Course fees will be listed on the pricing page when enrolment opens.",
    features: [
      { title: "NCERT-First Biology", body: "Line-by-line NCERT biology coverage, the backbone of NEET preparation." },
      { title: "Recorded Video Lectures", body: "Physics, Chemistry and Biology lectures planned for study at any time." },
      { title: "AI Doubt Solver", body: "Help with a biology diagram or a physics numerical, with step-by-step AI explanations." },
      { title: "NEET Mock Tests & PYQs", body: "Full-length and chapter-wise mock tests and previous year questions with solutions." },
    ],
    whyUs: [
      "Biology, Physics and Chemistry in one NEET program",
      "Syllabus planned around the latest NTA pattern",
      "Join the notify list to hear when enrolment opens",
    ],
    faqs: [
      {
        q: "When does the NEET 2027 course open?",
        a: "The launch date has not been announced yet. Join the notify list to be told when enrolment opens.",
      },
      {
        q: "How much will the NEET 2027 course cost?",
        a: "Course fees will be published on the pricing page when enrolment opens.",
      },
      {
        q: "Will the biology follow NCERT?",
        a: "Yes. The planned biology course follows NCERT line by line, with diagrams, MCQs and assertion-reason practice.",
      },
    ],
    ctaText: "Get notified when it opens",
    relatedLinks: [
      { label: "JEE Main 2027 Online Coaching", href: "/learn/jee-main-online-coaching/" },
      { label: "Course prices", href: "/pricing/" },
    ],
  },
  {
    slug: "online-coaching-india",
    comingSoon: false, // the platform is live with the SSLC Karnataka course; other courses are coming soon
    h1: "Online Coaching Platform in India for School & Competitive Exams",
    title: "Online Coaching in India | SimpleLecture",
    description:
      "SimpleLecture is an online coaching platform for Indian students. Karnataka SSLC is open now; more courses are coming soon.",
    keywords:
      "online coaching platform India, online classes India, online tuition India, e-learning platform India, online education India, affordable online coaching",
    heroSubtitle:
      "AI-powered learning for Indian students. Karnataka SSLC is open now, and more courses are coming soon.",
    intro:
      "SimpleLecture is an AI-powered online coaching platform for Indian students. The Karnataka SSLC course is open for enrolment now. Courses for CBSE, JEE and NEET are coming soon, and their fees will be listed on the pricing page when they open.",
    features: [
      { title: "Karnataka SSLC: Open Now", body: "The SSLC Karnataka course is available for enrolment today." },
      { title: "More Courses Coming Soon", body: "CBSE, JEE and NEET courses are being prepared." },
      { title: "Clear Pricing", body: "Course fees, with GST shown, are on the pricing page." },
    ],
    whyUs: [
      "Karnataka SSLC open for enrolment now",
      "CBSE, JEE and NEET courses coming soon",
    ],
    faqs: [
      {
        q: "Which courses are open for enrolment now?",
        a: "The Karnataka SSLC course. Other courses are listed on the pricing page as coming soon.",
      },
    ],
    ctaCourseSlug: "class-10-sslc-karnataka",
    ctaText: "View Karnataka SSLC course",
    relatedLinks: [
      { label: "Course prices", href: "/pricing/" },
      { label: "JEE Main 2027 Online Coaching", href: "/learn/jee-main-online-coaching/" },
      { label: "NEET 2027 Online Coaching", href: "/learn/neet-2027-online-coaching/" },
    ],
  },
];

export const LANDING_PAGE_MAP: Record<string, LandingPageConfig> =
  LANDING_PAGES.reduce((acc, p) => {
    acc[p.slug] = p;
    return acc;
  }, {} as Record<string, LandingPageConfig>);
