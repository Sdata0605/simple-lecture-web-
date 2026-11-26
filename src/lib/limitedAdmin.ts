/**
 * Limited admin accounts: admins whose access is restricted to a fixed set of admin pages.
 * The sidebar (LimitedAdminSidebar) and the route guard (AdminProtectedRoute) both read from here,
 * so the menu and the actual URL access stay in sync.
 */
export const LIMITED_ADMIN_EMAILS = ["admin@digital.marketing.com"];

/** Exact match for /admin (dashboard); everything else matches the path and its sub-paths. */
const LIMITED_ADMIN_PATHS = [
  "/admin/analytics",
  "/admin/sales-leads",
  "/admin/visitor-analytics",
  // Manage Category
  "/admin/categories",
  "/admin/explore-by-goal",
  "/admin/settings/featured-courses",
  // Manage Programs
  "/admin/courses",
  "/admin/popular-subjects",
  "/admin/subjects",
  "/admin/question-bank",
  "/admin/assignments",
  // Enrollments
  "/admin/users",
  "/admin/batches",
  "/admin/orders",
  "/admin/promo-codes",
  "/admin/parents",
  "/admin/instructors",
  "/admin/staff",
];

export const isLimitedAdminEmail = (email?: string | null): boolean =>
  !!email && LIMITED_ADMIN_EMAILS.includes(email.toLowerCase());

export const isLimitedAdminPathAllowed = (pathname: string): boolean => {
  const path = pathname.replace(/\/+$/, "") || "/";
  if (path === "/admin") return true;
  return LIMITED_ADMIN_PATHS.some((p) => path === p || path.startsWith(p + "/"));
};

export const LIMITED_ADMIN_HOME = "/admin/analytics";
