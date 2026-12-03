// Structured Data (JSON-LD) generators for SEO

// Single source of truth for the Organization node. index.html carries the same
// node (pre-rendered for non-JS crawlers) with the same @id, so crawlers merge them.
export const ORGANIZATION_ID = "https://simplelecture.com/#org";

export const generateOrganizationSchema = () => ({
  "@context": "https://schema.org",
  "@type": "Organization",
  "@id": ORGANIZATION_ID,
  "name": "SimpleLecture",
  "description": "AI-powered learning platform for board exams, entrance tests, and skill development. Affordable per-course prices.",
  "url": "https://simplelecture.com",
  "logo": "https://simplelecture.com/logo.png",
  "foundingDate": "2024",
  "areaServed": "IN",
  "legalName": "Krupa Knowledge Store Pvt Ltd (OPC)",
  "telephone": "+919900065021",
  "email": "contact@simplelecture.com",
  "taxID": "29AAFCK7824C1ZH",
  "address": {
    "@type": "PostalAddress",
    "streetAddress": "#201 RJ Manor, 1st Block, Koramangala",
    "addressLocality": "Bangalore",
    "addressRegion": "Karnataka",
    "postalCode": "560034",
    "addressCountry": "IN"
  },
  "sameAs": [
    "https://www.facebook.com/profile.php?id=61588319520885",
    "https://www.youtube.com/@simplelecture",
    "https://www.instagram.com/simplelecture_1/"
  ],
  "contactPoint": {
    "@type": "ContactPoint",
    "contactType": "Customer Service",
    "telephone": "+919900065021",
    "email": "contact@simplelecture.com",
    "availableLanguage": ["English", "Hindi", "Kannada"]
  }
});

// Maps the courses.available_languages values (lowercase names) to BCP 47 codes.
const LANGUAGE_CODES: Record<string, string> = { english: "en", kannada: "kn", hindi: "hi" };

export const generateCourseSchema = (course: {
  name: string;
  description: string;
  provider?: string;
  /** Regular price in INR, GST-inclusive (courses.price_inr). */
  price?: number;
  originalPrice?: number;
  rating?: number;
  studentCount?: number;
  /** Course length in months (courses.duration_months). */
  duration?: number;
  /** Course language names from courses.available_languages, e.g. ["english", "kannada"]. */
  languages?: string[];
  subjects?: string[];
  /** Coming-soon courses cannot be bought, so they get no Offer. */
  comingSoon?: boolean;
}) => {
  const languageCodes = (course.languages ?? [])
    .map(l => LANGUAGE_CODES[l.toLowerCase()])
    .filter((code): code is string => Boolean(code));
  const isPaid = typeof course.price === "number" && course.price > 0;

  return {
    "@context": "https://schema.org",
    "@type": "Course",
    "name": course.name,
    "description": course.description,
    "provider": {
      "@type": "Organization",
      ...(!course.provider && { "@id": ORGANIZATION_ID }),
      "name": course.provider || "SimpleLecture",
      "sameAs": "https://simplelecture.com"
    },
    "inLanguage": languageCodes.length > 0 ? languageCodes : ["en"],
    "isAccessibleForFree": !isPaid,
    ...(course.rating && course.studentCount && {
      "aggregateRating": {
        "@type": "AggregateRating",
        "ratingValue": course.rating,
        "bestRating": 5,
        "ratingCount": course.studentCount
      }
    }),
    "hasCourseInstance": {
      "@type": "CourseInstance",
      "courseMode": "Online",
      ...(course.duration && { "duration": `P${course.duration}M` })
    },
    ...(course.subjects && course.subjects.length > 0 && {
      "syllabusSections": course.subjects.map(s => ({
        "@type": "Syllabus",
        "name": s
      }))
    }),
    ...(isPaid && !course.comingSoon && {
      "offers": {
        "@type": "Offer",
        "price": course.price,
        "priceCurrency": "INR",
        "category": "Paid",
        "availability": "https://schema.org/InStock"
      }
    })
  };
};

export const generateBreadcrumbSchema = (items: { name: string; url: string }[]) => ({
  "@context": "https://schema.org",
  "@type": "BreadcrumbList",
  "itemListElement": items.map((item, index) => ({
    "@type": "ListItem",
    "position": index + 1,
    "name": item.name,
    "item": item.url
  }))
});

export const generateWebsiteSchema = () => ({
  "@context": "https://schema.org",
  "@type": "WebSite",
  "name": "SimpleLecture",
  "url": "https://simplelecture.com",
  "potentialAction": {
    "@type": "SearchAction",
    "target": "https://simplelecture.com/programs?q={search_term_string}",
    "query-input": "required name=search_term_string"
  }
});

export const generateHomepageFAQSchema = () => ({
  "@context": "https://schema.org",
  "@type": "FAQPage",
  "mainEntity": [
    {
      "@type": "Question",
      "name": "What subjects does SimpleLecture cover?",
      "acceptedAnswer": {
        "@type": "Answer",
        "text": "SimpleLecture covers all major subjects for SSLC 10th board exams including Maths, Science, Social Studies, English, Kannada, and Hindi. We also offer courses for PUC, NEET, JEE, Pharmacy (D.Pharm/B.Pharm), and Nursing (GNM/B.Sc Nursing) preparation."
      }
    },
    {
      "@type": "Question",
      "name": "How much does SimpleLecture cost?",
      "acceptedAnswer": {
        "@type": "Answer",
        "text": "Our AI-powered courses are priced per course, with GST-inclusive prices shown on each course page — far less than traditional coaching centres. Live classes and language add-ons are available at affordable top-up prices."
      }
    },
    {
      "@type": "Question",
      "name": "Is SimpleLecture available in Kannada and Hindi?",
      "acceptedAnswer": {
        "@type": "Answer",
        "text": "Yes! Our AI tutors can explain concepts and clear doubts in Kannada, Hindi, and English. Video lessons are primarily in English with multilingual AI support available 24/7."
      }
    },
    {
      "@type": "Question",
      "name": "How does the AI tutor work?",
      "acceptedAnswer": {
        "@type": "Answer",
        "text": "Our AI tutor uses adaptive learning technology to understand your strengths and weaknesses. It provides personalised explanations, generates targeted practice questions, and clears doubts instantly — available around the clock."
      }
    },
    {
      "@type": "Question",
      "name": "Can SimpleLecture help me score 90+ in board exams?",
      "acceptedAnswer": {
        "@type": "Answer",
        "text": "Absolutely. Our mastery-based approach ensures you don't move ahead until you've truly understood each concept. With unlimited practice, AI doubt clearing, and board-pattern mock tests, students use SimpleLecture to build exam confidence."
      }
    },
    {
      "@type": "Question",
      "name": "Is there a free trial?",
      "acceptedAnswer": {
        "@type": "Answer",
        "text": "Yes, you can explore free sample lessons and try our AI tutor before purchasing. Sign up for a free account to get started — no credit card required."
      }
    },
    {
      "@type": "Question",
      "name": "How is SimpleLecture different from YouTube or free resources?",
      "acceptedAnswer": {
        "@type": "Answer",
        "text": "Unlike passive video watching, SimpleLecture actively adapts to your learning gaps. Our AI identifies weak topics, generates personalised tests, and provides step-by-step solutions — something no free resource can offer."
      }
    },
    {
      "@type": "Question",
      "name": "Do I get a certificate after completing a course?",
      "acceptedAnswer": {
        "@type": "Answer",
        "text": "Yes, you receive a digital certificate of completion for each course. Certificates can be downloaded and shared, and they reflect your mastery level and exam readiness."
      }
    },
    {
      "@type": "Question",
      "name": "Does SimpleLecture offer Pharmacy and Nursing entrance preparation?",
      "acceptedAnswer": {
        "@type": "Answer",
        "text": "Yes! We offer comprehensive preparation for Pharmacy (D.Pharm & B.Pharm) and Nursing (GNM & B.Sc Nursing) entrance exams with AI-powered doubt clearing, chapter-wise lessons, and practice tests tailored to these streams."
      }
    }
  ]
});

export const generateFAQSchema = (faqs: { question: string; answer: string }[]) => ({
  "@context": "https://schema.org",
  "@type": "FAQPage",
  "mainEntity": faqs.map(faq => ({
    "@type": "Question",
    "name": faq.question,
    "acceptedAnswer": {
      "@type": "Answer",
      "text": faq.answer
    }
  }))
});

export const generateCollectionPageSchema = (
  collectionName: string,
  collectionUrl: string,
  description: string,
  items: { name: string; url: string }[]
) => ({
  "@context": "https://schema.org",
  "@type": "CollectionPage",
  "name": collectionName,
  "url": collectionUrl,
  "description": description,
  "isPartOf": {
    "@type": "WebSite",
    "name": "SimpleLecture",
    "url": "https://simplelecture.com"
  },
  "mainEntity": {
    "@type": "ItemList",
    "numberOfItems": items.length,
    "itemListElement": items.map((item, index) => ({
      "@type": "ListItem",
      "position": index + 1,
      "name": item.name,
      "url": item.url
    }))
  }
});
