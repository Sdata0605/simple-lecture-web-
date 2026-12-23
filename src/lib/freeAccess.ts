import { buildTrialSignupUrl } from "@/lib/trialLeads";
import { buildLearningPath } from "@/lib/learningUrls";

/**
 * Free-access period for the Class 10 SSLC course.
 *
 * The switch is the course price set by the admin: while it is ₹0 the site shows
 * the free-access banner and signed-in students are enrolled without paying.
 * Set a price again and all of it turns off.
 */
export const FREE_ACCESS_SLUG = "class-10-sslc-karnataka";

/** Where a "Get free access" button should lead. */
export const freeAccessHref = (signedIn: boolean): string => {
  const learn = buildLearningPath(FREE_ACCESS_SLUG);
  return signedIn ? learn : buildTrialSignupUrl(learn);
};
