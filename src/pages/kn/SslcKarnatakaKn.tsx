import { useEffect } from "react";
import { Link } from "react-router-dom";
import { Helmet } from "react-helmet-async";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { SmartHeader } from "@/components/SmartHeader";
import { Footer } from "@/components/Footer";
import { BottomNav } from "@/components/mobile/BottomNav";
import { SEOHead } from "@/components/SEO";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { CheckCircle2, ArrowRight, Sparkles } from "lucide-react";

/**
 * Kannada version of the SSLC Karnataka course page.
 * Copy is a static translation of the English SSLC copy (Hero, SSLCPromoDialog,
 * CourseAIContentSection, HomepageFAQSection). The price is read at runtime from
 * the same RPC the English course page uses, so it is never hard-coded here.
 */

const COURSE_SLUG = "class-10-sslc-karnataka";
const EN_URL = `https://simplelecture.com/course/${COURSE_SLUG}/`;
const KN_URL = "https://simplelecture.com/kn/sslc-karnataka/";
const COURSE_PATH = `/course/${COURSE_SLUG}/`;

const KANNADA_FONT_STACK =
  '"Noto Sans Kannada", "Nirmala UI", "Tunga", "Kedage", system-ui, sans-serif';

const TITLE = "ಎಸ್‌ಎಸ್‌ಎಲ್‌ಸಿ ಕರ್ನಾಟಕ 10ನೇ ತರಗತಿ ಆನ್‌ಲೈನ್ ಕೋರ್ಸ್";
const DESCRIPTION =
  "ಕರ್ನಾಟಕ ಎಸ್‌ಎಸ್‌ಎಲ್‌ಸಿ 10ನೇ ತರಗತಿ ಬೋರ್ಡ್ ಪರೀಕ್ಷೆಗೆ ಸಂಪೂರ್ಣ ತಯಾರಿ: ಗಣಿತ, ವಿಜ್ಞಾನ, ಸಮಾಜ ವಿಜ್ಞಾನ ಸೇರಿದಂತೆ ಎಲ್ಲಾ ವಿಷಯಗಳು, ಕನ್ನಡ, ಹಿಂದಿ ಮತ್ತು ಇಂಗ್ಲಿಷ್‌ನಲ್ಲಿ 24/7 AI ಸಂದೇಹ ಪರಿಹಾರ, ಅನಿಯಮಿತ ಅಭ್ಯಾಸ ಪ್ರಶ್ನೆಗಳು ಮತ್ತು ಮಾದರಿ ಪರೀಕ್ಷೆಗಳು.";

const H1 = "ನಿಮ್ಮ ಎಸ್‌ಎಸ್‌ಎಲ್‌ಸಿ ಬೋರ್ಡ್ ಪರೀಕ್ಷೆಯಲ್ಲಿ 90+ ಅಂಕ ಗಳಿಸಿ";

const HERO_POINTS = [
  "ಎಲ್ಲಾ ವಿಷಯಗಳು ಒಳಗೊಂಡಿವೆ – ಗಣಿತ, ವಿಜ್ಞಾನ, ಸಮಾಜ ವಿಜ್ಞಾನ ಮತ್ತು ಇನ್ನಷ್ಟು",
  "ಕನ್ನಡ, ಹಿಂದಿ ಮತ್ತು ಇಂಗ್ಲಿಷ್‌ನಲ್ಲಿ 24/7 AI ಸಂದೇಹ ಪರಿಹಾರ",
  "ಅನಿಯಮಿತ ಅಭ್ಯಾಸ ಪ್ರಶ್ನೆಗಳು ಮತ್ತು ಮಾದರಿ ಪರೀಕ್ಷೆಗಳು (mock tests)",
];

const WHAT_YOU_GET = [
  "24/7 AI ಬೋಧನೆ (AI Tutoring)",
  "ವೀಡಿಯೊ ಪಾಠಗಳೊಂದಿಗೆ ಎಲ್ಲಾ ವಿಷಯಗಳು",
  "ಅಭ್ಯಾಸ ಪರೀಕ್ಷೆಗಳು ಮತ್ತು ಹಿಂದಿನ ವರ್ಷಗಳ ಪ್ರಶ್ನೆಪತ್ರಿಕೆಗಳು",
  "ನಿಮ್ಮ ಸಾಮರ್ಥ್ಯ ಮತ್ತು ದೌರ್ಬಲ್ಯಗಳಿಗೆ ತಕ್ಕಂತೆ ಬದಲಾಗುವ ಕಲಿಕೆಯ ಮಾರ್ಗಗಳು (adaptive learning paths)",
  "ತಕ್ಷಣದ AI ಸಂದೇಹ ಪರಿಹಾರ — ಯಾವಾಗ ಬೇಕಾದರೂ ಪ್ರಶ್ನೆ ಕೇಳಿ, ಕೆಲವೇ ಸೆಕೆಂಡುಗಳಲ್ಲಿ ಉತ್ತರ ಪಡೆಯಿರಿ",
  "ನೀವು ಇನ್ನೂ ಕರಗತ ಮಾಡಿಕೊಳ್ಳದ ವಿಷಯಗಳ ಮೇಲೆ ಗಮನ ಹರಿಸುವ ಸ್ಮಾರ್ಟ್ ಅಭ್ಯಾಸ ಪರೀಕ್ಷೆಗಳು",
  "ಪೋಷಕರು ಮತ್ತು ವಿದ್ಯಾರ್ಥಿಗಳಿಗೆ ಉಪಯುಕ್ತ ಒಳನೋಟಗಳೊಂದಿಗೆ ಪ್ರಗತಿ ಟ್ರ್ಯಾಕಿಂಗ್ (progress tracking)",
];

const WHO_FOR = [
  "ಕರ್ನಾಟಕ ಎಸ್‌ಎಸ್‌ಎಲ್‌ಸಿ ಬೋರ್ಡ್ ಪರೀಕ್ಷೆಗೆ ತಯಾರಾಗುತ್ತಿರುವ 10ನೇ ತರಗತಿ ವಿದ್ಯಾರ್ಥಿಗಳು",
  "ಗಣಿತ, ವಿಜ್ಞಾನ ಮತ್ತು ಸಮಾಜ ವಿಜ್ಞಾನದಲ್ಲಿ 90+ ಅಂಕ ಗಳಿಸಲು ಬಯಸುವ ವಿದ್ಯಾರ್ಥಿಗಳು",
  "ಕೈಗೆಟುಕುವ, ಉತ್ತಮ ಗುಣಮಟ್ಟದ ಕೋಚಿಂಗ್ ಪರ್ಯಾಯವನ್ನು ಹುಡುಕುತ್ತಿರುವ ಪೋಷಕರು",
  "ಕನ್ನಡ, ಹಿಂದಿ ಅಥವಾ ಇಂಗ್ಲಿಷ್‌ನಲ್ಲಿ 24/7 ಸಂದೇಹ ಪರಿಹಾರ ಬೇಕಾದ ವಿದ್ಯಾರ್ಥಿಗಳು",
];

const SUBJECTS = [
  { kn: "ಗಣಿತ", en: "Maths" },
  { kn: "ವಿಜ್ಞಾನ", en: "Science" },
  { kn: "ಸಮಾಜ ವಿಜ್ಞಾನ", en: "Social Studies" },
  { kn: "ಇಂಗ್ಲಿಷ್", en: "English" },
  { kn: "ಕನ್ನಡ", en: "Kannada" },
  { kn: "ಹಿಂದಿ", en: "Hindi" },
];

const FAQS = [
  {
    q: "SimpleLecture ಯಾವ ವಿಷಯಗಳನ್ನು ಒಳಗೊಂಡಿದೆ?",
    a: "SimpleLecture ಎಸ್‌ಎಸ್‌ಎಲ್‌ಸಿ 10ನೇ ತರಗತಿ ಬೋರ್ಡ್ ಪರೀಕ್ಷೆಯ ಗಣಿತ, ವಿಜ್ಞಾನ, ಸಮಾಜ ವಿಜ್ಞಾನ, ಇಂಗ್ಲಿಷ್, ಕನ್ನಡ ಮತ್ತು ಹಿಂದಿ ಸೇರಿದಂತೆ ಎಲ್ಲಾ ಪ್ರಮುಖ ವಿಷಯಗಳನ್ನು ಒಳಗೊಂಡಿದೆ.",
  },
  {
    q: "ಈ ಕೋರ್ಸ್‌ನ ಬೆಲೆ ಎಷ್ಟು?",
    a: "ನಮ್ಮ AI ಆಧಾರಿತ ಕೋರ್ಸ್‌ಗಳಿಗೆ ಪ್ರತಿ ಕೋರ್ಸ್‌ಗೆ ಬೆಲೆ ನಿಗದಿಯಾಗಿದೆ. ಜಿಎಸ್‌ಟಿ (GST) ಸೇರಿದ ಬೆಲೆಯನ್ನು ಪ್ರತಿ ಕೋರ್ಸ್ ಪುಟದಲ್ಲಿ ತೋರಿಸಲಾಗಿದೆ — ಇದು ಸಾಂಪ್ರದಾಯಿಕ ಕೋಚಿಂಗ್ ಕೇಂದ್ರಗಳಿಗಿಂತ ತುಂಬಾ ಕಡಿಮೆ. ಲೈವ್ ತರಗತಿಗಳು ಮತ್ತು ಭಾಷಾ ಆಡ್-ಆನ್‌ಗಳು (add-ons) ಕೈಗೆಟುಕುವ ಟಾಪ್-ಅಪ್ (top-up) ಬೆಲೆಯಲ್ಲಿ ಲಭ್ಯವಿವೆ.",
  },
  {
    q: "SimpleLecture ಕನ್ನಡ ಮತ್ತು ಹಿಂದಿಯಲ್ಲಿ ಲಭ್ಯವಿದೆಯೇ?",
    a: "ಹೌದು! ನಮ್ಮ AI ಶಿಕ್ಷಕರು (AI tutors) ಕನ್ನಡ, ಹಿಂದಿ ಮತ್ತು ಇಂಗ್ಲಿಷ್‌ನಲ್ಲಿ ಪರಿಕಲ್ಪನೆಗಳನ್ನು ವಿವರಿಸುತ್ತಾರೆ ಮತ್ತು ಸಂದೇಹಗಳನ್ನು ಪರಿಹರಿಸುತ್ತಾರೆ. ವೀಡಿಯೊ ಪಾಠಗಳು ಮುಖ್ಯವಾಗಿ ಇಂಗ್ಲಿಷ್‌ನಲ್ಲಿವೆ; ಬಹುಭಾಷಾ AI ನೆರವು 24/7 ಲಭ್ಯವಿದೆ.",
  },
  {
    q: "AI ಶಿಕ್ಷಕ (AI tutor) ಹೇಗೆ ಕೆಲಸ ಮಾಡುತ್ತದೆ?",
    a: "ನಮ್ಮ AI ಶಿಕ್ಷಕ ಹೊಂದಾಣಿಕೆಯ ಕಲಿಕಾ ತಂತ್ರಜ್ಞಾನವನ್ನು (adaptive learning) ಬಳಸಿ ನಿಮ್ಮ ಸಾಮರ್ಥ್ಯ ಮತ್ತು ದೌರ್ಬಲ್ಯಗಳನ್ನು ಅರ್ಥಮಾಡಿಕೊಳ್ಳುತ್ತದೆ. ಇದು ನಿಮಗೆ ತಕ್ಕ ವಿವರಣೆಗಳನ್ನು ನೀಡುತ್ತದೆ, ಗುರಿಯಾಧಾರಿತ ಅಭ್ಯಾಸ ಪ್ರಶ್ನೆಗಳನ್ನು ರಚಿಸುತ್ತದೆ ಮತ್ತು ದಿನದ ಯಾವುದೇ ಸಮಯದಲ್ಲಿ ತಕ್ಷಣ ಸಂದೇಹಗಳನ್ನು ಪರಿಹರಿಸುತ್ತದೆ.",
  },
  {
    q: "ಬೋರ್ಡ್ ಪರೀಕ್ಷೆಯಲ್ಲಿ 90+ ಅಂಕ ಗಳಿಸಲು SimpleLecture ಸಹಾಯ ಮಾಡಬಹುದೇ?",
    a: "ಖಂಡಿತ. ಪ್ರತಿಯೊಂದು ಪರಿಕಲ್ಪನೆಯನ್ನು ನೀವು ಸರಿಯಾಗಿ ಅರ್ಥಮಾಡಿಕೊಳ್ಳುವವರೆಗೆ ಮುಂದೆ ಹೋಗದಂತೆ ನಮ್ಮ ಪಾಂಡಿತ್ಯ ಆಧಾರಿತ ವಿಧಾನ (mastery-based approach) ನೋಡಿಕೊಳ್ಳುತ್ತದೆ. ಅನಿಯಮಿತ ಅಭ್ಯಾಸ, AI ಸಂದೇಹ ಪರಿಹಾರ ಮತ್ತು ಬೋರ್ಡ್ ಮಾದರಿಯ ಅಣಕು ಪರೀಕ್ಷೆಗಳ (mock tests) ಮೂಲಕ ವಿದ್ಯಾರ್ಥಿಗಳು ಪರೀಕ್ಷೆಯ ಆತ್ಮವಿಶ್ವಾಸ ಬೆಳೆಸಿಕೊಳ್ಳಲು SimpleLecture ಬಳಸುತ್ತಾರೆ.",
  },
  {
    q: "ಉಚಿತ ಪ್ರಯೋಗ (free trial) ಇದೆಯೇ?",
    a: "ಹೌದು, ಖರೀದಿಸುವ ಮೊದಲು ನೀವು ಉಚಿತ ಮಾದರಿ ಪಾಠಗಳನ್ನು ನೋಡಬಹುದು ಮತ್ತು ನಮ್ಮ AI ಶಿಕ್ಷಕರನ್ನು ಪ್ರಯತ್ನಿಸಬಹುದು. ಪ್ರಾರಂಭಿಸಲು ಉಚಿತ ಖಾತೆಗೆ ಸೈನ್ ಅಪ್ ಮಾಡಿ — ಕ್ರೆಡಿಟ್ ಕಾರ್ಡ್ ಅಗತ್ಯವಿಲ್ಲ.",
  },
  {
    q: "YouTube ಅಥವಾ ಉಚಿತ ಸಂಪನ್ಮೂಲಗಳಿಗಿಂತ SimpleLecture ಹೇಗೆ ಭಿನ್ನ?",
    a: "ಕೇವಲ ವೀಡಿಯೊ ನೋಡುವುದಕ್ಕಿಂತ ಭಿನ್ನವಾಗಿ, SimpleLecture ನಿಮ್ಮ ಕಲಿಕೆಯ ಕೊರತೆಗಳಿಗೆ ತಕ್ಕಂತೆ ಹೊಂದಿಕೊಳ್ಳುತ್ತದೆ. ನಮ್ಮ AI ದುರ್ಬಲ ವಿಷಯಗಳನ್ನು ಗುರುತಿಸುತ್ತದೆ, ನಿಮಗಾಗಿ ಪರೀಕ್ಷೆಗಳನ್ನು ರಚಿಸುತ್ತದೆ ಮತ್ತು ಹಂತ-ಹಂತದ ಪರಿಹಾರಗಳನ್ನು ನೀಡುತ್ತದೆ.",
  },
];

const structuredData = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "WebPage",
      "@id": KN_URL,
      url: KN_URL,
      name: TITLE,
      description: DESCRIPTION,
      inLanguage: "kn",
      isPartOf: {
        "@type": "WebSite",
        name: "SimpleLecture",
        url: "https://simplelecture.com",
      },
    },
    {
      "@type": "FAQPage",
      inLanguage: "kn",
      mainEntity: FAQS.map((f) => ({
        "@type": "Question",
        name: f.q,
        acceptedAnswer: { "@type": "Answer", text: f.a },
      })),
    },
  ],
};

const formatInr = (n: number) => `₹${n.toLocaleString("en-IN")}`;

const SslcKarnatakaKn = () => {
  // <html lang="kn"> on this page only; restore the previous value on unmount.
  useEffect(() => {
    const root = document.documentElement;
    const previous = root.getAttribute("lang");
    root.setAttribute("lang", "kn");
    return () => {
      if (previous === null) root.removeAttribute("lang");
      else root.setAttribute("lang", previous);
    };
  }, []);

  // Same read-only RPC and query key as the English course page, so the price
  // shown here always matches it (and the cache is shared).
  const { data: course, isLoading, isError } = useQuery({
    queryKey: ["program-detail", COURSE_SLUG],
    queryFn: async () => {
      const { data, error } = await supabase.rpc("get_course_detail", { p_slug: COURSE_SLUG });
      if (error) throw error;
      return data as any;
    },
    staleTime: 1000 * 60 * 10,
    gcTime: 1000 * 60 * 30,
    retry: 1,
  });

  const price = Number(course?.price_inr) || 0;
  const originalPrice = Number(course?.original_price_inr) || 0;

  return (
    <div
      lang="kn"
      className="min-h-screen flex flex-col bg-background"
      style={{ fontFamily: KANNADA_FONT_STACK }}
    >
      <SEOHead title={TITLE} description={DESCRIPTION} canonicalUrl={KN_URL} structuredData={structuredData} />
      <Helmet>
        <link rel="alternate" hrefLang="en" href={EN_URL} />
        <link rel="alternate" hrefLang="kn" href={KN_URL} />
      </Helmet>
      <SmartHeader />

      <main className="flex-1 pb-24 md:pb-0">
        {/* Language switch */}
        <div className="container mx-auto px-4 pt-4 flex justify-end">
          <Link
            to={COURSE_PATH}
            hrefLang="en"
            lang="en"
            className="text-sm font-medium text-primary underline-offset-4 hover:underline"
          >
            English version
          </Link>
        </div>

        {/* Hero */}
        <section className="bg-gradient-to-b from-primary/5 to-background border-b">
          <div className="container mx-auto px-4 py-10 md:py-16">
            <div className="max-w-3xl mx-auto text-center">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-primary/10 text-primary text-sm font-medium mb-4">
                <Sparkles className="w-4 h-4" /> ಕರ್ನಾಟಕ ಎಸ್‌ಎಸ್‌ಎಲ್‌ಸಿ · 10ನೇ ತರಗತಿ
              </div>
              <h1 className="text-3xl md:text-5xl font-bold leading-snug md:leading-tight mb-4">{H1}</h1>
              <p className="text-lg md:text-xl text-muted-foreground leading-relaxed mb-6">
                AI ಬೋಧನೆಯೊಂದಿಗೆ (AI Tutoring) 10ನೇ ತರಗತಿ ಬೋರ್ಡ್ ಪರೀಕ್ಷೆಗೆ ಸಂಪೂರ್ಣ ತಯಾರಿ
              </p>
              <ul className="space-y-2 text-left max-w-xl mx-auto mb-8">
                {HERO_POINTS.map((p) => (
                  <li key={p} className="flex items-start gap-2">
                    <CheckCircle2 className="w-5 h-5 text-primary mt-0.5 shrink-0" />
                    <span className="leading-relaxed">{p}</span>
                  </li>
                ))}
              </ul>
              <div className="flex flex-col sm:flex-row gap-3 justify-center">
                <Button size="lg" asChild className="w-full sm:w-auto">
                  <Link to={COURSE_PATH}>
                    ಇಂದೇ ಕಲಿಯಲು ಪ್ರಾರಂಭಿಸಿ <ArrowRight className="ml-2 w-4 h-4" />
                  </Link>
                </Button>
                <Button size="lg" variant="outline" asChild className="w-full sm:w-auto">
                  <a href="#price">ಬೆಲೆ ನೋಡಿ</a>
                </Button>
              </div>
            </div>
          </div>
        </section>

        {/* What you get */}
        <section className="container mx-auto px-4 py-10 md:py-14">
          <h2 className="text-2xl md:text-3xl font-bold text-center mb-8">ನಿಮಗೆ ಏನು ಸಿಗುತ್ತದೆ</h2>
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4 max-w-6xl mx-auto">
            {WHAT_YOU_GET.map((item) => (
              <Card key={item} className="h-full">
                <CardContent className="p-5 flex items-start gap-3">
                  <CheckCircle2 className="w-5 h-5 text-primary mt-0.5 shrink-0" />
                  <span className="leading-relaxed">{item}</span>
                </CardContent>
              </Card>
            ))}
          </div>
        </section>

        {/* Who it is for */}
        <section className="bg-muted/40 py-10 md:py-14">
          <div className="container mx-auto px-4">
            <div className="max-w-3xl mx-auto">
              <h2 className="text-2xl md:text-3xl font-bold mb-6 text-center">ಈ ಕೋರ್ಸ್ ಯಾರಿಗಾಗಿ?</h2>
              <ul className="space-y-3">
                {WHO_FOR.map((w) => (
                  <li key={w} className="flex items-start gap-3">
                    <CheckCircle2 className="w-5 h-5 text-primary mt-0.5 shrink-0" />
                    <span className="text-foreground/90 leading-relaxed">{w}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </section>

        {/* Subjects */}
        <section className="container mx-auto px-4 py-10 md:py-14">
          <div className="max-w-3xl mx-auto text-center">
            <h2 className="text-2xl md:text-3xl font-bold mb-3">ವಿಷಯಗಳು</h2>
            <p className="text-muted-foreground mb-6">ಎಸ್‌ಎಸ್‌ಎಲ್‌ಸಿ 10ನೇ ತರಗತಿ ಬೋರ್ಡ್ ಪರೀಕ್ಷೆಯ ಪ್ರಮುಖ ವಿಷಯಗಳು:</p>
            <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
              {SUBJECTS.map((s) => (
                <div key={s.en} className="rounded-lg border bg-card px-3 py-3">
                  <div className="font-semibold">{s.kn}</div>
                  <div className="text-xs text-muted-foreground" lang="en">
                    {s.en}
                  </div>
                </div>
              ))}
            </div>
            <p className="text-xs text-muted-foreground mt-4">
              ಕೋರ್ಸ್‌ನ ಸಂಪೂರ್ಣ ಅಧ್ಯಾಯಗಳ ಪಟ್ಟಿಯನ್ನು <Link to={COURSE_PATH} className="text-primary hover:underline">ಕೋರ್ಸ್ ಪುಟದಲ್ಲಿ</Link> ನೋಡಿ.
            </p>
          </div>
        </section>

        {/* Price */}
        <section id="price" className="container mx-auto px-4 py-10 md:py-14 scroll-mt-20">
          <Card className="max-w-md mx-auto border-primary/30">
            <CardContent className="p-6 text-center space-y-3">
              <h2 className="text-2xl font-bold">ಬೆಲೆ</h2>
              {isLoading ? (
                <p className="text-muted-foreground">ಬೆಲೆ ಲೋಡ್ ಆಗುತ್ತಿದೆ…</p>
              ) : !isError && price > 0 ? (
                <div className="space-y-1">
                  <div className="flex items-baseline justify-center gap-3">
                    <span className="text-4xl font-bold text-primary">{formatInr(price)}</span>
                    {originalPrice > price && (
                      <span className="text-lg text-muted-foreground line-through">{formatInr(originalPrice)}</span>
                    )}
                  </div>
                  <p className="text-sm text-muted-foreground">18% ಜಿಎಸ್‌ಟಿ (GST) ಸೇರಿದೆ</p>
                </div>
              ) : (
                <p className="text-muted-foreground">ಇತ್ತೀಚಿನ ಬೆಲೆಯನ್ನು ಕೋರ್ಸ್ ಪುಟದಲ್ಲಿ ನೋಡಿ.</p>
              )}
              <Button size="lg" asChild className="w-full">
                <Link to={COURSE_PATH}>ಕೋರ್ಸ್ ಖರೀದಿಸಿ</Link>
              </Button>
              <p className="text-xs text-muted-foreground">ನೋಂದಣಿ ಮತ್ತು ಪಾವತಿ ಇಂಗ್ಲಿಷ್ ಕೋರ್ಸ್ ಪುಟದಲ್ಲಿ ನಡೆಯುತ್ತದೆ.</p>
            </CardContent>
          </Card>
        </section>

        {/* FAQ */}
        <section className="container mx-auto px-4 py-10 md:py-14">
          <div className="max-w-3xl mx-auto">
            <h2 className="text-2xl md:text-3xl font-bold mb-6 text-center">ಪದೇ ಪದೇ ಕೇಳಲಾಗುವ ಪ್ರಶ್ನೆಗಳು</h2>
            <Accordion type="single" collapsible className="w-full">
              {FAQS.map((f, i) => (
                <AccordionItem key={i} value={`faq-${i}`}>
                  <AccordionTrigger className="text-left leading-relaxed">{f.q}</AccordionTrigger>
                  <AccordionContent className="text-muted-foreground leading-relaxed">{f.a}</AccordionContent>
                </AccordionItem>
              ))}
            </Accordion>
          </div>
        </section>
      </main>

      <Footer />
      <BottomNav />
    </div>
  );
};

export default SslcKarnatakaKn;
