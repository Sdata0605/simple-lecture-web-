import { Helmet } from "react-helmet-async";
import { useLocation } from "react-router-dom";

// Path prefixes that should never be indexed by search engines.
// Mirrors public/robots.txt — this is page-level defense in depth.
const PRIVATE_PATH_PREFIXES = [
  "/dashboard",
  "/student-dashboard",
  "/admin",
  "/instructor",
  "/checker",
  "/learning",
  "/auth",
  "/forgot-password",
  "/profile",
  "/my-courses",
  "/my-rewards",
  "/cart",
  "/checkout",
  "/payment-success",
  "/payment-failed",
  "/payment-callback",
  "/ai-tutorial",
  "/language-topup",
  "/doubt",
  "/recordings",
  "/v3-player",
  "/watch",
  "/live",
  "/timetable",
  "/enroll",
  "/forum",
  "/explore",
  "/implementation",
];

const isPrivatePath = (pathname: string) =>
  PRIVATE_PATH_PREFIXES.some((p) => pathname === p || pathname.startsWith(`${p}/`));

export const RouteNoIndex = () => {
  const { pathname } = useLocation();
  // Always render robots: react-helmet-async removes a data-rh tag that no Helmet block replaces,
  // so public pages need an explicit index,follow and private pages noindex,nofollow.
  if (!isPrivatePath(pathname)) {
    return (
      <Helmet>
        <meta name="robots" content="index, follow" />
      </Helmet>
    );
  }
  return (
    <Helmet>
      <meta name="robots" content="noindex, nofollow" />
      <meta name="googlebot" content="noindex, nofollow" />
    </Helmet>
  );
};
