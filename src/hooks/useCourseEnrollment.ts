import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

/**
 * Whether the signed-in student already bought this course. Uses the same query key as the course page,
 * so the two share one cached answer. Logged-out visitors are never enrolled.
 */
export function useCourseEnrollment(slug: string | null | undefined) {
  const { data } = useQuery({
    queryKey: ["enrollment-check-slug", slug],
    queryFn: async () => {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session?.user) return false;
      const { data, error } = await supabase.rpc("check_course_enrollment", { p_course_slug: slug! });
      if (error) return false;
      return !!data;
    },
    enabled: !!slug,
    staleTime: 1000 * 60 * 5,
  });
  return !!data;
}
