import { Helmet } from "react-helmet-async";

const EN_SSLC_URL = "https://simplelecture.com/course/class-10-sslc-karnataka/";
const KN_SSLC_URL = "https://simplelecture.com/kn/sslc-karnataka/";

// hreflang alternates for the Karnataka SSLC course in English and Kannada.
// Both pages must list each other, so both render this component (or the same tags).
export function CourseLanguageAlternates({ slug }: { slug: string }) {
  if (slug !== "class-10-sslc-karnataka") return null;
  return (
    <Helmet>
      <link rel="alternate" hrefLang="en-IN" href={EN_SSLC_URL} />
      <link rel="alternate" hrefLang="kn-IN" href={KN_SSLC_URL} />
      <link rel="alternate" hrefLang="x-default" href={EN_SSLC_URL} />
    </Helmet>
  );
}
