import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Helmet } from "react-helmet-async";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { SmartHeader } from "@/components/SmartHeader";
import { Footer } from "@/components/Footer";
import { BottomNav } from "@/components/mobile/BottomNav";
import { SEOHead } from "@/components/SEO";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import {
  ArrowLeft,
  BookOpen,
  Brain,
  CheckCircle,
  CheckCircle2,
  ChevronRight,
  Clock,
  FileText,
  Globe,
  GraduationCap,
  HeadphonesIcon,
  Play,
  ShoppingCart,
  Sparkles,
  Target,
  Trophy,
  TrendingUp,
  Users,
  Zap,
} from "lucide-react";
import { OfferBadge, OfferBanner, OfferPrice, AboutTheBatch, type OfferLabels } from "@/components/offers/OfferComponents";
import { FreePreviewCard } from "@/components/course/FreePreviewCard";
import { isOfferLive, type BatchInfo } from "@/lib/offers";
import { extractYouTubeVideoId, getYouTubeEmbedUrl } from "@/utils/videoUtils";
import { rewriteStorageUrl, resizedStorageUrl } from "@/lib/proxyUrl";
import { useIsMobile } from "@/hooks/use-mobile";
import { useCourseFreeAccess } from "@/hooks/useCourseFreeAccess";

/**
 * Kannada version of the SSLC Karnataka course page.
 * Layout mirrors src/pages/ProgramDetail.tsx (desktop and mobile) section by section
 * and reuses its shared components (OfferBanner, OfferBadge, OfferPrice, AboutTheBatch,
 * FreePreviewCard) with Kannada text passed as props. Copy brief: docs/briefs/kn-sslc-design.md.
 * Price, offer state, subjects, duration, batch info and the video come from the same
 * read-only RPC the English page uses (get_course_detail); nothing price-related is hard-coded.
 * Ratings, student counts and other unverified claims are intentionally left out.
 */

const COURSE_SLUG = "class-10-sslc-karnataka";
const EN_URL = `https://simplelecture.com/course/${COURSE_SLUG}/`;
const KN_URL = "https://simplelecture.com/kn/sslc-karnataka/";
const COURSE_PATH = `/course/${COURSE_SLUG}/`;
const ENROLL_PATH = `/enroll/${COURSE_SLUG}`;

const KANNADA_FONT_STACK =
  '"Noto Sans Kannada", "Nirmala UI", "Tunga", "Kedage", system-ui, sans-serif';

const TITLE = "ಎಸ್‌ಎಸ್‌ಎಲ್‌ಸಿ ಕರ್ನಾಟಕ 10ನೇ ತರಗತಿ ಆನ್‌ಲೈನ್ ಕೋರ್ಸ್";
const DESCRIPTION =
  "ಕರ್ನಾಟಕ ಎಸ್‌ಎಸ್‌ಎಲ್‌ಸಿ 10ನೇ ತರಗತಿ ಬೋರ್ಡ್ ಪರೀಕ್ಷೆಗೆ ಸಂಪೂರ್ಣ ತಯಾರಿ: ಗಣಿತ, ವಿಜ್ಞಾನ, ಸಮಾಜ ವಿಜ್ಞಾನ ಸೇರಿದಂತೆ ಎಲ್ಲಾ ವಿಷಯಗಳು, ಕನ್ನಡ, ಹಿಂದಿ ಮತ್ತು ಇಂಗ್ಲಿಷ್‌ನಲ್ಲಿ 24/7 AI ಸಂದೇಹ ಪರಿಹಾರ, ಅನಿಯಮಿತ ಅಭ್ಯಾಸ ಪ್ರಶ್ನೆಗಳು ಮತ್ತು ಮಾದರಿ ಪರೀಕ್ಷೆಗಳು.";

// ---------- Kannada copy (see docs/briefs/kn-sslc-design.md) ----------

const T = {
  home: "ಮುಖಪುಟ",
  programs: "ಕೋರ್ಸ್‌ಗಳು",
  courseName: "10ನೇ ತರಗತಿ (ಎಸ್‌ಎಸ್‌ಎಲ್‌ಸಿ - ಕರ್ನಾಟಕ)",
  englishVersion: "English version",
  shortDescription:
    "ಸುಲಭವಾಗಿ ಅರ್ಥವಾಗುವ ಪಾಠಗಳು, ಸ್ಮಾರ್ಟ್ ಅಭ್ಯಾಸ, ವೈಯಕ್ತಿಕ ಕಲಿಕೆ ಮತ್ತು ಯಾವಾಗ ಬೇಕಾದರೂ ಸಂದೇಹ ಪರಿಹರಿಸುವ ನಿಮ್ಮ AI ಶಿಕ್ಷಕರೊಂದಿಗೆ 10ನೇ ತರಗತಿ ಎಸ್‌ಎಸ್‌ಎಲ್‌ಸಿ ಬೋರ್ಡ್ ಪರೀಕ್ಷೆಗೆ ಸಿದ್ಧರಾಗಿ. ಆತ್ಮವಿಶ್ವಾಸದಿಂದ ಕಲಿಯಿರಿ, ಜಾಣತನದಿಂದ ತಯಾರಾಗಿ.",
  subjectsLabel: "ವಿಷಯಗಳು:",
  months: (n: number) => `${n} ತಿಂಗಳು`,
  gstOffer: "18% ಜಿಎಸ್‌ಟಿ ಸೇರಿ · ಸೀಮಿತ ಅವಧಿ",
  gst: "18% ಜಿಎಸ್‌ಟಿ ಸೇರಿ",
  free: "ಉಚಿತ",
  priceFallback: "ಇತ್ತೀಚಿನ ಬೆಲೆಯನ್ನು ಕೋರ್ಸ್ ಪುಟದಲ್ಲಿ ನೋಡಿ.",
  enrollNow: "ಈಗಲೇ ನೋಂದಾಯಿಸಿ",
  subjectsTitle: "ನೀವು ಕರಗತ ಮಾಡಿಕೊಳ್ಳುವ ವಿಷಯಗಳು",
  subjectsHint: "ಸಂಪೂರ್ಣ ಪಠ್ಯಕ್ರಮ ನೋಡಲು ಯಾವುದೇ ವಿಷಯದ ಮೇಲೆ ಕ್ಲಿಕ್ ಮಾಡಿ",
  exploreCurriculum: "ಪಠ್ಯಕ್ರಮ ನೋಡಿ",
  explore: "ನೋಡಿ",
  aboutProgram: "ಈ ಕೋರ್ಸ್ ಬಗ್ಗೆ",
  whatYoullLearn: "ನೀವು ಏನು ಕಲಿಯುವಿರಿ",
  courseFeatures: "ಕೋರ್ಸ್ ವೈಶಿಷ್ಟ್ಯಗಳು",
  whoFor: "ಈ ಕೋರ್ಸ್ ಯಾರಿಗಾಗಿ?",
  howAi: "AI ವೈಯಕ್ತೀಕರಣ ಹೇಗೆ ಕೆಲಸ ಮಾಡುತ್ತದೆ?",
  howAiBody:
    "ನಮ್ಮ AI ಶಿಕ್ಷಕ ನಿಮ್ಮ ಕಲಿಕೆಯ ವೇಗಕ್ಕೆ ಹೊಂದಿಕೊಳ್ಳುತ್ತದೆ. ಇದು ದುರ್ಬಲ ವಿಷಯಗಳನ್ನು ಗುರುತಿಸುತ್ತದೆ, ಗುರಿಯಾಧಾರಿತ ಅಭ್ಯಾಸ ಪ್ರಶ್ನೆಗಳನ್ನು ರಚಿಸುತ್ತದೆ ಮತ್ತು ಹಂತ-ಹಂತದ ವಿವರಣೆಗಳನ್ನು ನೀಡುತ್ತದೆ — ಇಂಗ್ಲಿಷ್, ಹಿಂದಿ ಮತ್ತು ಕನ್ನಡದಲ್ಲಿ 24/7 ಲಭ್ಯ.",
  whyChoose: "ಸಾಂಪ್ರದಾಯಿಕ ಕೋಚಿಂಗ್‌ಗಿಂತ ಈ ಕೋರ್ಸ್ ಏಕೆ?",
  faqTitle: "ಪದೇ ಪದೇ ಕೇಳಲಾಗುವ ಪ್ರಶ್ನೆಗಳು",
  highlights: "ಕೋರ್ಸ್ ಮುಖ್ಯಾಂಶಗಳು",
  hlSubjects: "ವಿಷಯಗಳು",
  hlDuration: "ಅವಧಿ",
  ctaTitle: "ನಿಮ್ಮ ಕಲಿಕೆಯ ಪಯಣವನ್ನು ಬದಲಾಯಿಸಲು ಸಿದ್ಧರಿದ್ದೀರಾ?",
  ctaBody: "10ನೇ ತರಗತಿ (ಎಸ್‌ಎಸ್‌ಎಲ್‌ಸಿ - ಕರ್ನಾಟಕ) ಕೋರ್ಸ್‌ನೊಂದಿಗೆ ಕಲಿಯುತ್ತಿರುವ ವಿದ್ಯಾರ್ಥಿಗಳನ್ನು ಸೇರಿ",
  ctaButton: "ಇಂದೇ ಪ್ರಾರಂಭಿಸಿ",
};

const OFFER_CONTENT = {
  label: "ಪರೀಕ್ಷಾ ಸೀಸನ್ ಆಫರ್",
  banner_title: "ಪರೀಕ್ಷಾ ಸೀಸನ್ ಆಫರ್ ಈಗ ಲಭ್ಯವಿದೆ",
  banner_cta: "ಆಫರ್ ಬೆಲೆಯಲ್ಲಿ ನೋಂದಾಯಿಸಿ",
};
const OFFER_SUBTITLE = "10ನೇ ತರಗತಿ ಕರ್ನಾಟಕ ಎಸ್‌ಎಸ್‌ಎಲ್‌ಸಿ ಸಂಪೂರ್ಣ ಕೋರ್ಸ್ ವಿಶೇಷ ಬೆಲೆಯಲ್ಲಿ.";

const OFFER_LABELS: OfferLabels = {
  liveNow: "ಈಗ ಲೈವ್",
  limitedTime: "ಸೀಮಿತ ಅವಧಿ",
  save: "ಉಳಿತಾಯ",
  off: "ರಿಯಾಯಿತಿ",
  validity: "ಕೋರ್ಸ್ ಮಾನ್ಯತೆ:",
  keyFeature: "ಪ್ರಮುಖ ವೈಶಿಷ್ಟ್ಯ",
};

const FREE_PREVIEW_COPY = (n: number) => ({
  eyebrow: "ಉಚಿತ ಪೂರ್ವವೀಕ್ಷಣೆ ಲಭ್ಯ",
  title: `${n} ಅಧ್ಯಾಯಗಳನ್ನು ಉಚಿತವಾಗಿ ಪ್ರಯತ್ನಿಸಿ`,
  body: "ಖರೀದಿಸುವ ಮೊದಲು ಕೋರ್ಸ್‌ನ ನಿಜವಾದ ಅನುಭವ ಪಡೆಯಿರಿ.",
  cta: "ಈಗ ನೋಡಿ",
});

/** Database names (English) -> Kannada. Unknown names fall back to the database value. */
const CATEGORY_KN: Record<string, string> = {
  "Board Exams (SSLC)": "ಬೋರ್ಡ್ ಪರೀಕ್ಷೆಗಳು (ಎಸ್‌ಎಸ್‌ಎಲ್‌ಸಿ)",
  "Karnataka SSLC": "ಕರ್ನಾಟಕ ಎಸ್‌ಎಸ್‌ಎಲ್‌ಸಿ",
};
const SUBJECT_KN: Record<string, string> = {
  Science: "ವಿಜ್ಞಾನ",
  Maths: "ಗಣಿತ",
  Mathematics: "ಗಣಿತ",
  "Social Science": "ಸಮಾಜ ವಿಜ್ಞಾನ",
};
const SUBJECT_DESC_KN: Record<string, string> = {
  Science:
    "ಭೌತಶಾಸ್ತ್ರ, ರಸಾಯನಶಾಸ್ತ್ರ ಮತ್ತು ಜೀವಶಾಸ್ತ್ರದ ಪರಿಕಲ್ಪನೆಗಳನ್ನು ಸರಳವಾಗಿ ಕಲಿಯಿರಿ ಮತ್ತು ಜಗತ್ತು ಹೇಗೆ ಕೆಲಸ ಮಾಡುತ್ತದೆ ಎಂಬುದನ್ನು ಅರ್ಥಮಾಡಿಕೊಳ್ಳಿ.",
  Maths:
    "ಬೀಜಗಣಿತ, ರೇಖಾಗಣಿತ ಮತ್ತು ಇತರ ಅಧ್ಯಾಯಗಳಲ್ಲಿ ಬಲವಾದ ಅಡಿಪಾಯ ಬೆಳೆಸಿ ಮತ್ತು ಸಮಸ್ಯೆ ಬಿಡಿಸುವ ಕೌಶಲ್ಯವನ್ನು ಹೆಚ್ಚಿಸಿ.",
  "Social Science":
    "ಇತಿಹಾಸ, ಭೂಗೋಳ, ರಾಜ್ಯಶಾಸ್ತ್ರ ಮತ್ತು ಅರ್ಥಶಾಸ್ತ್ರದ ಮೂಲಕ ಸಮಾಜ ಮತ್ತು ಜಗತ್ತನ್ನು ಅರ್ಥಮಾಡಿಕೊಳ್ಳಿ.",
};
const FALLBACK_SUBJECTS = [
  { id: "science", slug: "science", name: "Science" },
  { id: "maths", slug: "maths", name: "Maths" },
  { id: "social-science", slug: "social-science", name: "Social Science" },
];
const BATCH_FEATURE_KN: Record<string, string> = {
  "Complete Karnataka SSLC Board Syllabus Coverage": "ಕರ್ನಾಟಕ ಎಸ್‌ಎಸ್‌ಎಲ್‌ಸಿ ಬೋರ್ಡ್‌ನ ಸಂಪೂರ್ಣ ಪಠ್ಯಕ್ರಮ",
  "24/7 AI-Powered Personal Tutor": "24/7 AI ವೈಯಕ್ತಿಕ ಶಿಕ್ಷಕ",
  "One-to-One Interactive Learning Sessions with Our AI Tutor":
    "ನಮ್ಮ AI ಶಿಕ್ಷಕರೊಂದಿಗೆ ಒಬ್ಬರಿಗೊಬ್ಬರ ಸಂವಾದಾತ್ಮಕ ಕಲಿಕೆಯ ಅವಧಿಗಳು",
  "Instant Doubt Solving and Personalised Explanations": "ತಕ್ಷಣದ ಸಂದೇಹ ಪರಿಹಾರ ಮತ್ತು ವೈಯಕ್ತಿಕ ವಿವರಣೆಗಳು",
  "Model Question Papers": "ಮಾದರಿ ಪ್ರಶ್ನೆಪತ್ರಿಕೆಗಳು",
  "Mock Tests": "ಅಣಕು ಪರೀಕ್ಷೆಗಳು (Mock Tests)",
  "Daily Practice Problems (DPPs)": "ದೈನಂದಿನ ಅಭ್ಯಾಸ ಪ್ರಶ್ನೆಗಳು (DPP)",
  "Free Demo Chapters": "ಉಚಿತ ಡೆಮೊ ಅಧ್ಯಾಯಗಳು",
};
const MONTH_KN: Record<string, string> = {
  January: "ಜನವರಿ", February: "ಫೆಬ್ರವರಿ", March: "ಮಾರ್ಚ್", April: "ಏಪ್ರಿಲ್", May: "ಮೇ", June: "ಜೂನ್",
  July: "ಜುಲೈ", August: "ಆಗಸ್ಟ್", September: "ಸೆಪ್ಟೆಂಬರ್", October: "ಅಕ್ಟೋಬರ್", November: "ನವೆಂಬರ್", December: "ಡಿಸೆಂಬರ್",
};

/** "November 2026 to April 2027" -> "ನವೆಂಬರ್ 2026 ರಿಂದ ಏಪ್ರಿಲ್ 2027". Other formats are shown unchanged. */
function validityKn(v?: string): string | undefined {
  if (!v) return undefined;
  const m = v.trim().match(/^([A-Za-z]+) (\d{4}) to ([A-Za-z]+) (\d{4})$/);
  if (!m || !MONTH_KN[m[1]] || !MONTH_KN[m[3]]) return v;
  return `${MONTH_KN[m[1]]} ${m[2]} ರಿಂದ ${MONTH_KN[m[3]]} ${m[4]}`;
}

const ABOUT_PROGRAM = `ಸಿಂಪಲ್‌ಲೆಕ್ಚರ್‌ನೊಂದಿಗೆ ಕರ್ನಾಟಕ ಎಸ್‌ಎಸ್‌ಎಲ್‌ಸಿ 10ನೇ ತರಗತಿ ಪರೀಕ್ಷೆಗೆ ತಯಾರಾಗಿ

10ನೇ ತರಗತಿ ಮಹತ್ವದ ವರ್ಷ. ಸರಿಯಾದ ತಯಾರಿ ಕಲಿಕೆಯನ್ನು ಸುಲಭ, ಸ್ಪಷ್ಟ ಮತ್ತು ಹೆಚ್ಚು ಪರಿಣಾಮಕಾರಿಯಾಗಿಸುತ್ತದೆ. ಈ ಕೋರ್ಸ್ ಅನ್ನು ವಿಶೇಷವಾಗಿ ಕರ್ನಾಟಕ ಎಸ್‌ಎಸ್‌ಎಲ್‌ಸಿ ವಿದ್ಯಾರ್ಥಿಗಳಿಗಾಗಿ ರೂಪಿಸಲಾಗಿದೆ; ಪರೀಕ್ಷೆಗೆ ಆತ್ಮವಿಶ್ವಾಸದಿಂದ ತಯಾರಾಗಲು ಬೇಕಾದ ಪ್ರಮುಖ ಪರಿಕಲ್ಪನೆಗಳು ಮತ್ತು ಕೌಶಲ್ಯಗಳನ್ನು ಇದು ಒಳಗೊಂಡಿದೆ.

ಸಂಪೂರ್ಣ ಪಠ್ಯಕ್ರಮ, ವೈಯಕ್ತಿಕ ಕಲಿಕೆ, ಅಭ್ಯಾಸ ಮತ್ತು ನಿಮ್ಮ AI ಶಿಕ್ಷಕರೊಂದಿಗೆ ನೀವು ನಿಮ್ಮದೇ ವೇಗದಲ್ಲಿ ಪರಿಕಲ್ಪನೆಗಳನ್ನು ಕಲಿಯಬಹುದು, ತಕ್ಷಣ ಸಂದೇಹಗಳನ್ನು ಪರಿಹರಿಸಿಕೊಳ್ಳಬಹುದು ಮತ್ತು ಹೆಚ್ಚು ಅಭ್ಯಾಸ ಬೇಕಾದ ಭಾಗಗಳನ್ನು ಬಲಪಡಿಸಿಕೊಳ್ಳಬಹುದು.

ನಿಮಗೆ ಸಿಗುವುದು:

- ವಿಜ್ಞಾನ, ಗಣಿತ ಮತ್ತು ಸಮಾಜ ವಿಜ್ಞಾನದ ಸಂಪೂರ್ಣ ಎಸ್‌ಎಸ್‌ಎಲ್‌ಸಿ ಪಠ್ಯಕ್ರಮ
- ಪರಿಕಲ್ಪನೆಗಳನ್ನು ವಿವರಿಸಲು, ಪ್ರಶ್ನೆಗಳಿಗೆ ಉತ್ತರಿಸಲು ಮತ್ತು ಸಂದೇಹ ಪರಿಹರಿಸಲು AI ಶಿಕ್ಷಕ
- ನಿಮ್ಮ ಪ್ರಗತಿ ಮತ್ತು ಅಗತ್ಯಕ್ಕೆ ತಕ್ಕ ವೈಯಕ್ತಿಕ ಕಲಿಕೆ
- ನಿಮ್ಮ ತಿಳುವಳಿಕೆಯನ್ನು ಪರೀಕ್ಷಿಸಲು ಅಭ್ಯಾಸ ಪ್ರಶ್ನೆಗಳು ಮತ್ತು ಮೌಲ್ಯಮಾಪನಗಳು
- ಕಠಿಣ ಪರಿಕಲ್ಪನೆಗಳಿಗೆ ಹಂತ-ಹಂತದ ವಿವರಣೆಗಳು
- ಸರಿಯಾದ ದಾರಿಯಲ್ಲಿ ಮುಂದುವರಿಯಲು ಪ್ರಗತಿ ಟ್ರ್ಯಾಕಿಂಗ್

ನಿಮ್ಮ ವೇಗದಲ್ಲಿ ಕಲಿಯಿರಿ. ಮುಕ್ತವಾಗಿ ಪ್ರಶ್ನೆ ಕೇಳಿ. ಜಾಣತನದಿಂದ ಅಭ್ಯಾಸ ಮಾಡಿ. ಪರೀಕ್ಷೆಗೆ ಸಿದ್ಧರಾಗಿ.`;

const WHAT_YOU_LEARN = [
  "ಕರ್ನಾಟಕ ಎಸ್‌ಎಸ್‌ಎಲ್‌ಸಿ 10ನೇ ತರಗತಿಯ ಸಂಪೂರ್ಣ ಪಠ್ಯಕ್ರಮ",
  "ಅಧ್ಯಾಯವಾರು, ಸುಲಭವಾಗಿ ಅರ್ಥವಾಗುವ ವೀಡಿಯೊ ಪಾಠಗಳು",
  "ತಕ್ಷಣದ ಸಂದೇಹ ಪರಿಹಾರ ಮತ್ತು ಪರಿಕಲ್ಪನೆ ವಿವರಣೆಗೆ AI ಶಿಕ್ಷಕ",
  "ನಿಮ್ಮ ಪ್ರಗತಿಗೆ ತಕ್ಕ ವೈಯಕ್ತಿಕ ಕಲಿಕೆ",
  "ಅಭ್ಯಾಸ ಪ್ರಶ್ನೆಗಳು ಮತ್ತು ಮೌಲ್ಯಮಾಪನಗಳು",
  "ಸರಿಯಾದ ದಾರಿಯಲ್ಲಿ ಮುಂದುವರಿಯಲು ಪ್ರಗತಿ ಟ್ರ್ಯಾಕಿಂಗ್",
  "ಯಾವಾಗ ಬೇಕಾದರೂ, ಎಲ್ಲಿ ಬೇಕಾದರೂ, ನಿಮ್ಮದೇ ವೇಗದಲ್ಲಿ ಕಲಿಕೆ",
];

// English "Course Features" minus "Live Classes" and "Certificates" (not verified for this course).
const FEATURES = [
  { icon: FileText, title: "ಅಧ್ಯಯನ ಸಾಮಗ್ರಿಗಳು", description: "ಸಮಗ್ರ ಟಿಪ್ಪಣಿಗಳು ಮತ್ತು ಸಂಪನ್ಮೂಲಗಳು" },
  { icon: Target, title: "ಅಭ್ಯಾಸ ಪರೀಕ್ಷೆಗಳು", description: "ನಿಯಮಿತ ಮೌಲ್ಯಮಾಪನಗಳು ಮತ್ತು ಅಣಕು ಪರೀಕ್ಷೆಗಳು" },
  { icon: HeadphonesIcon, title: "ಸಂದೇಹ ಪರಿಹಾರ", description: "24/7 AI ಆಧಾರಿತ ಸಂದೇಹ ನಿವಾರಣೆ" },
  { icon: TrendingUp, title: "ಪ್ರಗತಿ ಟ್ರ್ಯಾಕಿಂಗ್", description: "ನಿಮ್ಮ ಕಲಿಕೆಯ ಪಯಣವನ್ನು ಗಮನಿಸಿ" },
];

const WHO_FOR = [
  "ಪರೀಕ್ಷೆಗಳಲ್ಲಿ ಉತ್ತಮ ಸಾಧನೆ ಮಾಡಲು ಬಯಸುವ ವಿದ್ಯಾರ್ಥಿಗಳು",
  "ವೈಯಕ್ತಿಕ, AI ಆಧಾರಿತ ಅಧ್ಯಯನ ಯೋಜನೆಗಳನ್ನು ಬಯಸುವ ಕಲಿಕಾರ್ಥಿಗಳು",
  "ಕೈಗೆಟುಕುವ, ಉತ್ತಮ ಗುಣಮಟ್ಟದ ಆನ್‌ಲೈನ್ ಶಿಕ್ಷಣವನ್ನು ಹುಡುಕುತ್ತಿರುವ ಪೋಷಕರು",
  "24/7 ಸಂದೇಹ ಪರಿಹಾರ ಮತ್ತು ಅಭ್ಯಾಸ ಪರೀಕ್ಷೆಗಳು ಬೇಕಾದ ವಿದ್ಯಾರ್ಥಿಗಳು",
];

const AI_POINTS = [
  "ನಿಮ್ಮ ಸಾಮರ್ಥ್ಯ ಮತ್ತು ದೌರ್ಬಲ್ಯಗಳಿಗೆ ತಕ್ಕಂತೆ ಬದಲಾಗುವ ಕಲಿಕೆಯ ಮಾರ್ಗಗಳು",
  "ತಕ್ಷಣದ AI ಸಂದೇಹ ಪರಿಹಾರ — ಯಾವಾಗ ಬೇಕಾದರೂ ಪ್ರಶ್ನೆ ಕೇಳಿ, ಕೆಲವೇ ಸೆಕೆಂಡುಗಳಲ್ಲಿ ಉತ್ತರ ಪಡೆಯಿರಿ",
  "ನೀವು ಇನ್ನೂ ಕರಗತ ಮಾಡಿಕೊಳ್ಳದ ವಿಷಯಗಳ ಮೇಲೆ ಗಮನ ಹರಿಸುವ ಸ್ಮಾರ್ಟ್ ಅಭ್ಯಾಸ ಪರೀಕ್ಷೆಗಳು",
  "ಪೋಷಕರು ಮತ್ತು ವಿದ್ಯಾರ್ಥಿಗಳಿಗೆ ಉಪಯುಕ್ತ ಒಳನೋಟಗಳೊಂದಿಗೆ ಪ್ರಗತಿ ಟ್ರ್ಯಾಕಿಂಗ್",
];

// English comparison minus the "Cost" row (its coaching-fee range is not sourced).
const COMPARISON = [
  { label: "ಸಂದೇಹ ಪರಿಹಾರ", traditional: "ತರಗತಿ ಸಮಯಕ್ಕೆ ಮಾತ್ರ ಸೀಮಿತ", ours: "24/7 AI ಆಧಾರಿತ, ತಕ್ಷಣದ ಉತ್ತರಗಳು" },
  { label: "ವೈಯಕ್ತೀಕರಣ", traditional: "ಎಲ್ಲರಿಗೂ ಒಂದೇ ರೀತಿಯ ಬ್ಯಾಚ್ ಬೋಧನೆ", ours: "ನಿಮ್ಮ ದುರ್ಬಲ ವಿಷಯಗಳಿಗೆ AI ಹೊಂದಿಕೊಳ್ಳುತ್ತದೆ" },
  { label: "ಲಭ್ಯತೆ", traditional: "ಪ್ರತಿದಿನ ಕೋಚಿಂಗ್ ಕೇಂದ್ರಕ್ಕೆ ಪ್ರಯಾಣ", ours: "ಮೊಬೈಲ್ ಅಥವಾ ಡೆಸ್ಕ್‌ಟಾಪ್‌ನಲ್ಲಿ ಎಲ್ಲಿಂದ ಬೇಕಾದರೂ ಕಲಿಯಿರಿ" },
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
      "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: T.home, item: "https://simplelecture.com/" },
        { "@type": "ListItem", position: 2, name: T.programs, item: "https://simplelecture.com/programs" },
        { "@type": "ListItem", position: 3, name: T.courseName, item: KN_URL },
      ],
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

const inr = (n: number) => `₹${n.toLocaleString("en-IN")}`;

/** Same YouTube facade as ProgramDetail (thumbnail + play button, iframe on click). */
const YouTubeFacade = ({ videoId, title, className }: { videoId: string; title: string; className?: string }) => {
  const [loaded, setLoaded] = useState(false);
  if (loaded) {
    return (
      <iframe
        src={getYouTubeEmbedUrl(videoId, true)}
        className={className || "w-full h-full"}
        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
        allowFullScreen
        title={title}
      />
    );
  }
  return (
    <button
      onClick={() => setLoaded(true)}
      className="relative w-full h-full group cursor-pointer bg-black"
      aria-label={`${title} ಪ್ಲೇ ಮಾಡಿ`}
    >
      <img
        src={`https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`}
        alt={title}
        className="w-full h-full object-cover"
        width={480}
        height={360}
        loading="lazy" decoding="async"
      />
      <div className="absolute inset-0 flex items-center justify-center bg-black/20 group-hover:bg-black/30 transition-colors">
        <div className="w-16 h-16 md:w-20 md:h-20 rounded-full bg-red-600 flex items-center justify-center shadow-xl group-hover:scale-110 transition-transform">
          <Play className="h-7 w-7 md:h-9 md:w-9 text-white fill-white ml-1" />
        </div>
      </div>
    </button>
  );
};

/** Check-list card used by the "learn", "who for" and "AI" sections (same style as the English cards). */
const ListCard = ({
  icon: Icon,
  title,
  intro,
  items,
  twoCol,
  mobile,
}: {
  icon: typeof Trophy;
  title: string;
  intro?: string;
  items: string[];
  twoCol?: boolean;
  mobile?: boolean;
}) => (
  <Card className={mobile ? "border" : "border"}>
    <CardHeader className={mobile ? "p-3 pb-1" : "pb-2"}>
      <CardTitle className={`flex items-center gap-2 ${mobile ? "text-sm font-bold" : "text-lg md:text-xl"}`}>
        <Icon className={mobile ? "h-4 w-4 text-primary" : "h-5 w-5 text-primary"} />
        {title}
      </CardTitle>
    </CardHeader>
    <CardContent className={mobile ? "p-3 pt-2 space-y-3" : "pt-2 space-y-3"}>
      {intro && <p className={`${mobile ? "text-xs" : "text-sm"} text-muted-foreground leading-relaxed`}>{intro}</p>}
      <ul className={`grid gap-2 ${twoCol && !mobile ? "md:grid-cols-2" : ""}`}>
        {items.map((item) => (
          <li key={item} className="flex items-start gap-2">
            <CheckCircle className={`${mobile ? "h-3.5 w-3.5" : "h-4 w-4"} text-primary shrink-0 mt-0.5`} />
            <span className={`${mobile ? "text-xs" : "text-sm"} text-muted-foreground leading-relaxed`}>{item}</span>
          </li>
        ))}
      </ul>
    </CardContent>
  </Card>
);

const SslcKarnatakaKn = () => {
  const isMobile = useIsMobile();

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
  const { data: course, isLoading } = useQuery({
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

  const { data: freeChapters } = useCourseFreeAccess(course?.id);
  const freeChapterCount = freeChapters?.length || 0;

  const price = Number(course?.price_inr) || 0;
  const originalPrice = Number(course?.original_price_inr) || 0;
  const offerLive = isOfferLive(course);
  const hasOfferPrice = price > 0 && offerLive && originalPrice > price;
  const durationMonths: number | null = course?.duration_months || null;

  const subjectOrder = new Map<string, number>(
    (course?.course_subjects || []).map((cs: any) => [cs.popular_subjects?.id || cs.subject_id, cs.display_order ?? 0])
  );
  const dbSubjects = (course?.course_subjects || [])
    .map((cs: any) => cs.popular_subjects)
    .filter(Boolean)
    .sort((a: any, b: any) => (subjectOrder.get(a.id) ?? 0) - (subjectOrder.get(b.id) ?? 0));
  const subjects: { id: string; slug: string; name: string; thumbnail_url?: string | null }[] =
    dbSubjects.length > 0 ? dbSubjects : FALLBACK_SUBJECTS;
  const subjectKn = (name: string) => SUBJECT_KN[name] || name;

  const categories: { id: string; name: string }[] =
    course?.course_categories?.map((cc: any) => cc.categories).filter(Boolean) || [];

  const batch: BatchInfo | null = course?.batch_info?.enabled
    ? {
        enabled: true,
        heading: "ಬ್ಯಾಚ್ ಬಗ್ಗೆ",
        validity: validityKn(course.batch_info.validity),
        subjects: (course.batch_info.subjects || []).map((s: string) => subjectKn(s)),
        features: (course.batch_info.features || []).map((f: any) => ({
          ...f,
          title: BATCH_FEATURE_KN[f.title] || f.title,
        })),
      }
    : null;
  const validity = batch?.validity;
  const offerContent = {
    ...OFFER_CONTENT,
    banner_subtitle: validity ? `${OFFER_SUBTITLE} ಮಾನ್ಯತೆ: ${validity}.` : OFFER_SUBTITLE,
  };

  const promoVideoUrl = course?.promotional_video_url;
  const videoId = promoVideoUrl ? extractYouTubeVideoId(promoVideoUrl) : null;
  const ct = course?.course_thumbnails;
  const storageUrl = Array.isArray(ct) ? ct[0]?.storage_url : ct?.storage_url;
  const bannerThumbnail = rewriteStorageUrl(
    storageUrl || (course?.thumbnail_url && !course.thumbnail_url.startsWith("data:") ? course.thumbnail_url : null)
  );

  const head = (
    <>
      <SEOHead title={TITLE} description={DESCRIPTION} canonicalUrl={KN_URL} structuredData={structuredData} />
      <Helmet>
        <link rel="alternate" hrefLang="en-IN" href={EN_URL} />
        <link rel="alternate" hrefLang="kn-IN" href={KN_URL} />
        <link rel="alternate" hrefLang="x-default" href={EN_URL} />
      </Helmet>
    </>
  );

  const englishLink = (
    <Link
      to={COURSE_PATH}
      hrefLang="en"
      lang="en"
      className="text-primary font-medium underline-offset-4 hover:underline whitespace-nowrap"
    >
      {T.englishVersion}
    </Link>
  );

  const rootProps = { lang: "kn", style: { fontFamily: KANNADA_FONT_STACK } };

  // ============ LOADING ============
  if (isLoading) {
    return (
      <div {...rootProps} className="min-h-screen flex flex-col bg-background">
        {head}
        <SmartHeader />
        <main className="flex-1">
          <div className="container mx-auto px-4 py-12">
            <Skeleton className="h-96 mb-8 rounded-xl" />
            <div className="grid md:grid-cols-3 gap-8">
              <div className="md:col-span-2 space-y-6">
                <Skeleton className="h-64" />
                <Skeleton className="h-96" />
              </div>
              <Skeleton className="h-[600px]" />
            </div>
          </div>
        </main>
        <BottomNav />
      </div>
    );
  }

  // ============ MOBILE LAYOUT (mirrors ProgramDetail mobile) ============
  if (isMobile) {
    return (
      <div {...rootProps} className="min-h-screen bg-background pb-36">
        {head}

        {/* Exam offer banner (only while the offer is live) */}
        <div className="px-4 pb-3 pt-3">
          <OfferBanner course={course} to={ENROLL_PATH} content={offerContent} labels={OFFER_LABELS} />
        </div>

        {/* Mobile header */}
        <div className="sticky top-0 z-50 bg-background/95 backdrop-blur-md border-b">
          <div className="flex items-center gap-3 px-4 py-3">
            <Link to="/programs/" className="p-1.5 rounded-full hover:bg-muted transition-colors" aria-label={T.programs}>
              <ArrowLeft className="h-5 w-5" />
            </Link>
            <h1 className="flex-1 font-semibold text-sm line-clamp-1">{T.courseName}</h1>
          </div>
        </div>

        {/* Breadcrumb */}
        <nav className="px-4 py-2 text-xs text-muted-foreground flex items-center justify-between gap-2" aria-label="Breadcrumb">
          <ol className="flex items-center gap-1 flex-wrap">
            <li><Link to="/" className="hover:text-foreground">{T.home}</Link></li>
            <li><ChevronRight className="h-3 w-3 inline" /></li>
            <li><Link to="/programs/" className="hover:text-foreground">{T.programs}</Link></li>
            <li><ChevronRight className="h-3 w-3 inline" /></li>
            <li className="text-foreground font-medium truncate max-w-[200px]">{T.courseName}</li>
          </ol>
          {englishLink}
        </nav>

        {/* Video / thumbnail */}
        <div className="mx-4 mt-3">
          {videoId ? (
            <div className="aspect-video rounded-xl overflow-hidden shadow-md">
              <YouTubeFacade videoId={videoId} title={`${T.courseName} ವೀಡಿಯೊ`} className="w-full h-full" />
            </div>
          ) : bannerThumbnail ? (
            <img src={bannerThumbnail} alt={T.courseName} width={640} height={360} loading="lazy" decoding="async" className="w-full aspect-video rounded-xl object-cover shadow-md" />
          ) : null}
        </div>

        {/* Course info */}
        <div className="px-4 mt-4 space-y-3">
          {categories.length > 0 && (
            <div className="flex flex-wrap gap-1.5">
              {categories.map((cat) => (
                <Badge key={cat.id} variant="secondary" className="text-[10px] px-2 py-0.5">
                  {CATEGORY_KN[cat.name] || cat.name}
                </Badge>
              ))}
            </div>
          )}
          <h2 className="text-lg font-bold leading-snug">{T.courseName}</h2>
          <p className="text-xs text-muted-foreground leading-relaxed">{T.shortDescription}</p>

          {freeChapterCount > 0 && (
            <div className="-mx-4">
              <FreePreviewCard courseSlug={COURSE_SLUG} chapterCount={freeChapterCount} copy={FREE_PREVIEW_COPY(freeChapterCount)} />
            </div>
          )}

          {durationMonths && (
            <div className="flex flex-wrap gap-2">
              <div className="flex items-center gap-1 bg-muted rounded-full px-2.5 py-1">
                <Clock className="h-3 w-3 text-muted-foreground" />
                <span className="text-xs font-semibold">{T.months(durationMonths)}</span>
              </div>
            </div>
          )}
        </div>

        {/* Content sections */}
        <div className="px-4 mt-5 space-y-4">
          <div className="space-y-2.5">
            <h3 className="flex items-center gap-2 font-bold text-base">
              <GraduationCap className="h-4 w-4 text-primary" />
              {T.subjectsTitle}
            </h3>
            <div className="flex gap-3 overflow-x-auto pb-2 -mx-4 px-4 scrollbar-hide">
              {subjects.map((subject) => (
                <Link key={subject.id} to={`/subject/${subject.slug}?course=${COURSE_SLUG}`} className="flex-shrink-0 w-36">
                  <Card className="h-full hover:shadow-md transition-shadow border">
                    <CardContent className="p-3">
                      <div className="flex flex-col items-center text-center gap-2">
                        {rewriteStorageUrl(subject.thumbnail_url) ? (
                          <img
                            src={resizedStorageUrl(subject.thumbnail_url, 96, 96)!}
                            alt={subjectKn(subject.name)}
                            width={48}
                            height={48}
                            loading="lazy"
                            className="w-12 h-12 rounded-lg object-cover"
                          />
                        ) : (
                          <div className="w-12 h-12 rounded-lg bg-primary/10 flex items-center justify-center">
                            <BookOpen className="h-6 w-6 text-primary" />
                          </div>
                        )}
                        <span className="text-xs font-semibold line-clamp-2">{subjectKn(subject.name)}</span>
                        <div className="flex items-center gap-0.5 text-[10px] text-primary font-medium">
                          <span>{T.explore}</span>
                          <ChevronRight className="h-3 w-3" />
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                </Link>
              ))}
            </div>
          </div>

          {offerLive && batch && <AboutTheBatch batch={batch} labels={OFFER_LABELS} />}

          <Card className="border">
            <CardHeader className="p-3 pb-1">
              <CardTitle className="flex items-center gap-2 text-sm font-bold">
                <BookOpen className="h-4 w-4 text-primary" />
                {T.aboutProgram}
              </CardTitle>
            </CardHeader>
            <CardContent className="p-3 pt-1">
              <p className="text-xs text-muted-foreground leading-relaxed whitespace-pre-wrap line-clamp-6">{ABOUT_PROGRAM}</p>
            </CardContent>
          </Card>

          <ListCard mobile icon={Target} title={T.whatYoullLearn} items={WHAT_YOU_LEARN} />

          <Card className="border">
            <CardHeader className="p-3 pb-1">
              <CardTitle className="flex items-center gap-2 text-sm font-bold">
                <Zap className="h-4 w-4 text-primary" />
                {T.courseFeatures}
              </CardTitle>
            </CardHeader>
            <CardContent className="p-3 pt-2">
              <div className="grid grid-cols-2 gap-2">
                {FEATURES.map((f) => (
                  <div key={f.title} className="flex items-center gap-2 p-2 rounded-lg bg-muted/50">
                    <div className="p-1.5 rounded-md bg-primary/10">
                      <f.icon className="h-3.5 w-3.5 text-primary" />
                    </div>
                    <span className="text-[11px] font-medium leading-tight">{f.title}</span>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>

          <ListCard mobile icon={Users} title={T.whoFor} items={WHO_FOR} />
          <ListCard mobile icon={Brain} title={T.howAi} intro={T.howAiBody} items={AI_POINTS} />

          <Card className="border">
            <CardHeader className="p-3 pb-1">
              <CardTitle className="flex items-center gap-2 text-sm font-bold">
                <Globe className="h-4 w-4 text-primary" />
                {T.faqTitle}
              </CardTitle>
            </CardHeader>
            <CardContent className="p-3 pt-1">
              <Accordion type="single" collapsible className="space-y-1">
                {FAQS.map((f, i) => (
                  <AccordionItem key={i} value={`faq-${i}`} className="border rounded-lg px-3">
                    <AccordionTrigger className="hover:no-underline py-2.5 text-xs">
                      <span className="text-left font-medium leading-relaxed">{f.q}</span>
                    </AccordionTrigger>
                    <AccordionContent>
                      <p className="text-xs text-muted-foreground pt-1 leading-relaxed">{f.a}</p>
                    </AccordionContent>
                  </AccordionItem>
                ))}
              </Accordion>
            </CardContent>
          </Card>

          <Card className="border">
            <CardHeader className="p-3 pb-1">
              <CardTitle className="text-sm font-bold">{T.highlights}</CardTitle>
            </CardHeader>
            <CardContent className="p-3 pt-1">
              <div className="divide-y">
                <div className="flex items-center justify-between py-2">
                  <span className="text-xs text-muted-foreground">{T.hlSubjects}</span>
                  <span className="text-xs font-semibold">{subjects.length}</span>
                </div>
                {durationMonths && (
                  <div className="flex items-center justify-between py-2">
                    <span className="text-xs text-muted-foreground">{T.hlDuration}</span>
                    <span className="text-xs font-semibold">{T.months(durationMonths)}</span>
                  </div>
                )}
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Sticky bottom CTA bar */}
        <div className="fixed bottom-16 left-0 right-0 bg-background border-t shadow-[0_-4px_12px_rgba(0,0,0,0.08)] z-40 px-4 py-3">
          <div className="flex items-center justify-between max-w-md mx-auto gap-3">
            <div>
              {hasOfferPrice ? (
                <div className="space-y-0.5">
                  <div className="flex items-baseline gap-1.5">
                    <span className="text-2xl font-black leading-none text-primary">{inr(price)}</span>
                    <span className="text-xs line-through text-muted-foreground">{inr(originalPrice)}</span>
                  </div>
                  <span className="offer-gold inline-block rounded px-1.5 py-0.5 text-[10px] font-extrabold">
                    {OFFER_LABELS.save} {inr(originalPrice - price)} · {T.gst}
                  </span>
                </div>
              ) : price > 0 ? (
                <div className="flex items-baseline gap-1.5 flex-wrap">
                  <span className="text-lg font-bold">{inr(price)}</span>
                  {originalPrice > price && <span className="text-xs line-through text-muted-foreground">{inr(originalPrice)}</span>}
                  <span className="text-xs text-muted-foreground">{T.gst}</span>
                </div>
              ) : course ? (
                <span className="text-lg font-bold text-green-600">{T.free}</span>
              ) : (
                <span className="text-xs text-muted-foreground">{T.priceFallback}</span>
              )}
            </div>
            <Button size="sm" className="px-6 shadow-md" asChild>
              <Link to={ENROLL_PATH}>{T.enrollNow}</Link>
            </Button>
          </div>
        </div>

        <BottomNav />
      </div>
    );
  }

  // ============ DESKTOP LAYOUT (mirrors ProgramDetail desktop) ============
  return (
    <div {...rootProps} className="min-h-screen flex flex-col">
      {head}
      <SmartHeader />

      <main className="flex-1">
        {/* Breadcrumb + language switch */}
        <nav className="container mx-auto px-4 py-3 text-sm text-muted-foreground flex items-center justify-between gap-4" aria-label="Breadcrumb">
          <ol className="flex items-center gap-1.5">
            <li><Link to="/" className="hover:text-foreground transition-colors">{T.home}</Link></li>
            <li><ChevronRight className="h-3.5 w-3.5 inline" /></li>
            <li><Link to="/programs/" className="hover:text-foreground transition-colors">{T.programs}</Link></li>
            <li><ChevronRight className="h-3.5 w-3.5 inline" /></li>
            <li className="text-foreground font-medium">{T.courseName}</li>
          </ol>
          {englishLink}
        </nav>

        {/* Exam offer banner (only while the offer is live) */}
        <div className="container mx-auto px-4 pb-4 pt-4">
          <OfferBanner course={course} to={ENROLL_PATH} content={offerContent} labels={OFFER_LABELS} />
        </div>

        {/* Hero */}
        <section className="relative bg-gradient-to-br from-primary via-primary/90 to-primary/70 text-primary-foreground overflow-hidden">
          <div className="absolute inset-0 bg-grid-white/10 [mask-image:linear-gradient(0deg,transparent,black)]" />
          <div className="container mx-auto px-4 py-1 relative">
            <div className="grid lg:grid-cols-2 gap-4 items-center">
              <div className="space-y-2">
                {categories.length > 0 && (
                  <div className="flex flex-wrap gap-2">
                    {categories.map((cat) => (
                      <Badge key={cat.id} variant="secondary" className="text-xs px-2 py-0.5">
                        {CATEGORY_KN[cat.name] || cat.name}
                      </Badge>
                    ))}
                  </div>
                )}

                <OfferBadge course={course} label={OFFER_CONTENT.label} className="mb-1" />
                <h1 className="text-2xl md:text-3xl lg:text-4xl font-bold leading-tight md:leading-snug">{T.courseName}</h1>
                <p className="text-sm md:text-base opacity-90 leading-relaxed">{T.shortDescription}</p>

                <div className="flex flex-wrap gap-2 items-center bg-white/10 rounded-lg px-2 py-1">
                  <span className="text-xs font-semibold opacity-80">{T.subjectsLabel}</span>
                  {subjects.map((subject) => (
                    <Badge key={subject.id} variant="secondary" className="text-xs bg-white/20 hover:bg-white/30 border-white/30">
                      {subjectKn(subject.name)}
                    </Badge>
                  ))}
                </div>

                {durationMonths && (
                  <div className="flex flex-wrap gap-4">
                    <div className="flex items-center gap-2 bg-white/20 rounded-full px-2 py-0.5">
                      <Clock className="h-4 w-4" />
                      <span className="text-sm font-semibold">{T.months(durationMonths)}</span>
                    </div>
                  </div>
                )}

                <div className="flex flex-wrap items-center gap-4">
                  <div>
                    {hasOfferPrice ? (
                      <div className="space-y-1">
                        <OfferPrice tone="dark" price={price} originalPrice={originalPrice} course={course} labels={OFFER_LABELS} />
                        <span className="text-xs opacity-80">{T.gstOffer}</span>
                      </div>
                    ) : price > 0 ? (
                      <div className="flex items-baseline gap-2">
                        <span className="text-3xl font-bold">{inr(price)}</span>
                        {originalPrice > price && (
                          <>
                            <span className="text-lg line-through opacity-60">{inr(originalPrice)}</span>
                            <Badge variant="secondary" className="bg-green-500 text-white text-xs">
                              {Math.round((1 - price / originalPrice) * 100)}% {OFFER_LABELS.off}
                            </Badge>
                          </>
                        )}
                        <span className="text-xs opacity-80">{T.gst}</span>
                      </div>
                    ) : course ? (
                      <span className="text-3xl font-bold text-green-400">{T.free}</span>
                    ) : (
                      <span className="text-sm opacity-90">{T.priceFallback}</span>
                    )}
                  </div>
                  <Button size="sm" variant="secondary" className="px-6 shadow-xl hover:shadow-2xl" asChild>
                    <Link to={ENROLL_PATH}>
                      <ShoppingCart className="h-4 w-4 mr-2" />
                      {T.enrollNow}
                    </Link>
                  </Button>
                </div>
              </div>

              {/* Right side: video (facade) or image */}
              {videoId ? (
                <div className="relative rounded-2xl overflow-hidden shadow-2xl border-4 border-white/20 aspect-video">
                  <YouTubeFacade videoId={videoId} title={`${T.courseName} ವೀಡಿಯೊ`} className="absolute inset-0 w-full h-full" />
                </div>
              ) : bannerThumbnail ? (
                <div className="relative rounded-2xl overflow-hidden shadow-2xl border-4 border-white/20 aspect-video bg-gradient-to-br from-primary/20 to-accent/20">
                  <div className="absolute inset-0 bg-gradient-to-tr from-primary/50 to-transparent z-10" />
                  <img src={bannerThumbnail} alt={T.courseName} width={640} height={360} loading="lazy" decoding="async" className="w-full h-full object-contain" />
                  <div className="absolute -bottom-4 -right-4 bg-white text-foreground rounded-xl p-4 shadow-xl z-20">
                    <Sparkles className="h-8 w-8 text-primary" />
                  </div>
                </div>
              ) : null}
            </div>
          </div>
        </section>

        {freeChapterCount > 0 && (
          <FreePreviewCard courseSlug={COURSE_SLUG} chapterCount={freeChapterCount} copy={FREE_PREVIEW_COPY(freeChapterCount)} />
        )}

        <div className="container mx-auto px-4 py-6 md:py-12">
          <div className="grid lg:grid-cols-3 gap-6 md:gap-8">
            {/* Main content */}
            <div className="lg:col-span-2 space-y-6 md:space-y-8">
              <Card className="border-2 border-primary/20 shadow-lg overflow-hidden">
                <CardHeader className="bg-gradient-to-r from-primary/10 to-transparent pb-2 md:pb-4">
                  <CardTitle className="flex items-center gap-2 text-xl md:text-2xl">
                    <GraduationCap className="h-5 w-5 md:h-6 md:w-6 text-primary" />
                    {T.subjectsTitle}
                  </CardTitle>
                  <p className="text-sm text-muted-foreground mt-1 md:mt-2">{T.subjectsHint}</p>
                </CardHeader>
                <CardContent className="pt-4 md:pt-6">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3 md:gap-4">
                    {subjects.map((subject) => (
                      <Link key={subject.id} to={`/subject/${subject.slug}?course=${COURSE_SLUG}`} className="block group">
                        <Card className="h-full hover:shadow-xl transition-all duration-300 hover:scale-[1.02] border-2 hover:border-primary cursor-pointer bg-gradient-to-br from-background to-muted/20">
                          <CardContent className="p-4 md:p-5">
                            <div className="flex items-start gap-3 md:gap-4">
                              {rewriteStorageUrl(subject.thumbnail_url) ? (
                                <img
                                  src={rewriteStorageUrl(subject.thumbnail_url)!}
                                  alt={subjectKn(subject.name)}
                                  width={64}
                                  height={64}
                                  loading="lazy"
                                  className="w-12 h-12 md:w-16 md:h-16 rounded-lg object-cover group-hover:scale-110 transition-transform duration-300"
                                />
                              ) : (
                                <div className="w-12 h-12 md:w-16 md:h-16 rounded-lg bg-gradient-to-br from-primary/30 to-primary/10 flex items-center justify-center">
                                  <BookOpen className="h-6 w-6 md:h-8 md:w-8 text-primary" />
                                </div>
                              )}
                              <div className="flex-1 min-w-0">
                                <h4 className="font-bold text-base md:text-lg group-hover:text-primary transition-colors mb-1 line-clamp-1">
                                  {subjectKn(subject.name)}
                                </h4>
                                {SUBJECT_DESC_KN[subject.name] && (
                                  <p className="text-xs md:text-sm text-muted-foreground line-clamp-2 mb-2 leading-relaxed">
                                    {SUBJECT_DESC_KN[subject.name]}
                                  </p>
                                )}
                                <div className="flex items-center gap-2 text-xs text-primary font-medium">
                                  <span>{T.exploreCurriculum}</span>
                                  <span className="group-hover:translate-x-1 transition-transform">→</span>
                                </div>
                              </div>
                            </div>
                          </CardContent>
                        </Card>
                      </Link>
                    ))}
                  </div>
                </CardContent>
              </Card>

              {offerLive && batch && <AboutTheBatch batch={batch} labels={OFFER_LABELS} />}

              <Card className="border-2">
                <CardHeader className="pb-2 md:pb-4">
                  <CardTitle className="flex items-center gap-2 text-xl md:text-2xl">
                    <BookOpen className="h-5 w-5 md:h-6 md:w-6 text-primary" />
                    {T.aboutProgram}
                  </CardTitle>
                </CardHeader>
                <CardContent className="pt-0">
                  <p className="text-sm md:text-lg text-muted-foreground leading-relaxed whitespace-pre-wrap">{ABOUT_PROGRAM}</p>
                </CardContent>
              </Card>

              {/* What you'll learn */}
              <Card className="border-2 bg-gradient-to-br from-primary/5 to-background">
                <CardHeader className="pb-2 md:pb-4">
                  <CardTitle className="flex items-center gap-2 text-xl md:text-2xl">
                    <Target className="h-5 w-5 md:h-6 md:w-6 text-primary" />
                    {T.whatYoullLearn}
                  </CardTitle>
                </CardHeader>
                <CardContent className="pt-0">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3 md:gap-4">
                    {WHAT_YOU_LEARN.map((point) => (
                      <div key={point} className="flex items-start gap-2 md:gap-3">
                        <CheckCircle2 className="h-4 w-4 md:h-5 md:w-5 text-primary shrink-0 mt-0.5" />
                        <p className="text-sm md:text-base text-muted-foreground leading-relaxed">{point}</p>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>

              {/* Course features */}
              <Card className="border-2">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2 text-2xl">
                    <Zap className="h-6 w-6 text-primary" />
                    {T.courseFeatures}
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="grid md:grid-cols-2 gap-4">
                    {FEATURES.map((f) => (
                      <div key={f.title} className="flex items-start gap-3 p-3 rounded-lg bg-muted/50 hover:bg-muted transition-colors">
                        <div className="p-2 rounded-lg bg-primary/10">
                          <f.icon className="h-5 w-5 text-primary" />
                        </div>
                        <div>
                          <h4 className="font-semibold mb-1">{f.title}</h4>
                          <p className="text-sm text-muted-foreground">{f.description}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>

              {/* AI content section (same cards as CourseAIContentSection) */}
              <section className="space-y-6">
                <ListCard icon={Users} title={T.whoFor} items={WHO_FOR} />
                <ListCard icon={Brain} title={T.howAi} intro={T.howAiBody} items={AI_POINTS} />
                <Card className="border">
                  <CardHeader className="pb-2">
                    <CardTitle className="flex items-center gap-2 text-lg md:text-xl">
                      <Trophy className="h-5 w-5 text-primary" />
                      {T.whyChoose}
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="pt-2">
                    <div className="grid gap-3 md:grid-cols-2">
                      {COMPARISON.map((row) => (
                        <div key={row.label} className="rounded-lg border p-3 space-y-1">
                          <p className="text-xs font-semibold text-primary">{row.label}</p>
                          <p className="text-xs text-muted-foreground line-through">{row.traditional}</p>
                          <p className="text-sm font-medium">{row.ours}</p>
                        </div>
                      ))}
                    </div>
                  </CardContent>
                </Card>
              </section>

              {/* FAQ (Kannada; same card style as the English course FAQ) */}
              <Card className="border-2">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2 text-2xl">
                    <Globe className="h-6 w-6 text-primary" />
                    {T.faqTitle}
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <Accordion type="single" collapsible className="space-y-2">
                    {FAQS.map((f, i) => (
                      <AccordionItem key={i} value={`faq-${i}`} className="border rounded-lg px-4">
                        <AccordionTrigger className="hover:no-underline">
                          <span className="text-left font-medium leading-relaxed">{f.q}</span>
                        </AccordionTrigger>
                        <AccordionContent>
                          <p className="text-muted-foreground pt-2 leading-relaxed">{f.a}</p>
                        </AccordionContent>
                      </AccordionItem>
                    ))}
                  </Accordion>
                </CardContent>
              </Card>
            </div>

            {/* Sidebar (sticky) */}
            <div className="lg:sticky lg:top-24 h-fit space-y-6">
              <Card className={`border-2 bg-gradient-to-br from-primary/10 to-background shadow-xl ${offerLive ? "border-warning offer-card-ring" : "border-primary"}`}>
                <CardContent className="pt-6 text-center space-y-4">
                  <div>
                    {hasOfferPrice ? (
                      <>
                        <OfferPrice align="center" price={price} originalPrice={originalPrice} course={course} labels={OFFER_LABELS} />
                        <div className="mt-1 text-xs text-muted-foreground">{T.gstOffer}</div>
                      </>
                    ) : price > 0 ? (
                      <>
                        <div className="text-3xl font-bold mb-1">{inr(price)}</div>
                        <div className="text-xs text-muted-foreground mb-1">{T.gst}</div>
                        {originalPrice > price && (
                          <div className="text-sm text-muted-foreground">
                            <span className="line-through">{inr(originalPrice)}</span>
                            <Badge variant="secondary" className="ml-2 bg-green-500 text-white">
                              {OFFER_LABELS.save} {inr(originalPrice - price)}
                            </Badge>
                          </div>
                        )}
                      </>
                    ) : course ? (
                      <div className="text-3xl font-bold text-green-600">{T.free}</div>
                    ) : (
                      <div className="text-sm text-muted-foreground">{T.priceFallback}</div>
                    )}
                  </div>
                  <Button size="lg" className="w-full text-lg shadow-lg" asChild>
                    <Link to={ENROLL_PATH}>
                      <ShoppingCart className="h-5 w-5 mr-2" />
                      {T.enrollNow}
                    </Link>
                  </Button>
                </CardContent>
              </Card>

              <Card className="border-2 bg-gradient-to-br from-primary/5 to-background">
                <CardHeader>
                  <CardTitle className="text-xl">{T.highlights}</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="flex items-center justify-between py-3 border-b">
                    <span className="text-muted-foreground">{T.hlSubjects}</span>
                    <span className="font-semibold text-lg">{subjects.length}</span>
                  </div>
                  {durationMonths && (
                    <div className="flex items-center justify-between py-3 border-b">
                      <span className="text-muted-foreground">{T.hlDuration}</span>
                      <span className="font-semibold text-lg">{T.months(durationMonths)}</span>
                    </div>
                  )}
                </CardContent>
              </Card>
            </div>
          </div>
        </div>

        {/* Final CTA */}
        <section className="bg-gradient-to-r from-primary via-primary/95 to-primary/90 text-primary-foreground py-16">
          <div className="container mx-auto px-4 text-center">
            <h2 className="text-3xl md:text-4xl font-bold mb-4 leading-snug">{T.ctaTitle}</h2>
            <p className="text-xl opacity-90 mb-8 max-w-2xl mx-auto leading-relaxed">{T.ctaBody}</p>
            <Button size="lg" variant="secondary" className="text-lg px-8 shadow-xl" asChild>
              <Link to={ENROLL_PATH}>
                <ShoppingCart className="h-5 w-5 mr-2" />
                {T.ctaButton}
              </Link>
            </Button>
          </div>
        </section>
      </main>

      <Footer />
      <BottomNav />
    </div>
  );
};

export default SslcKarnatakaKn;
