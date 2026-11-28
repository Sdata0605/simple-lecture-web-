import { Navigate, useLocation, useParams, useSearchParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Skeleton } from "@/components/ui/skeleton";
import { buildLearningPath, tabFromSlug } from "@/lib/learningUrls";
import Learning from "./Learning";

/**
 * Old UUID URLs: /learning/:courseId[/:subjectId[/:tab]] (also ?subject=&tab=).
 * Looks up the course and subject slugs and redirects (replace) to the readable
 * /course/<course-slug>/<subject-slug>/<tab-slug>/ URL. ?topic= / ?chapter= are kept;
 * the learning page rewrites them to slugs once chapters load.
 * Falls back to the old page when the course id is unknown.
 */
export default function LegacyLearningRedirect() {
  const params = useParams();
  const [searchParams] = useSearchParams();
  const location = useLocation();
  const courseId = params.courseId;
  const subjectId = params.subjectId ?? searchParams.get("subject") ?? null;
  const tabSegment = params.tab ?? searchParams.get("tab");

  const { data, isLoading, isError } = useQuery({
    queryKey: ["legacy-learning-redirect", courseId, subjectId],
    enabled: !!courseId,
    retry: 1,
    queryFn: async () => {
      const { data: course, error } = await supabase
        .from("courses")
        .select("slug")
        .eq("id", courseId!)
        .maybeSingle();
      if (error) throw error;
      let subjectSlug: string | null = null;
      if (subjectId) {
        const { data: subject } = await supabase
          .from("popular_subjects")
          .select("slug")
          .eq("id", subjectId)
          .maybeSingle();
        subjectSlug = subject?.slug ?? null;
      }
      return { courseSlug: (course?.slug as string | undefined) ?? null, subjectSlug };
    },
  });

  if (isLoading) {
    return (
      <div className="p-6 space-y-4">
        <Skeleton className="h-10 w-1/3" />
        <Skeleton className="h-80 w-full" />
      </div>
    );
  }

  if (isError || !data?.courseSlug) {
    // Unknown course: keep the old behaviour.
    return <Learning />;
  }

  const qs = new URLSearchParams(location.search);
  qs.delete("subject");
  qs.delete("tab");
  const search = qs.toString();
  const path = buildLearningPath(data.courseSlug, data.subjectSlug, tabFromSlug(tabSegment));
  return <Navigate to={search ? `${path}?${search}` : path} replace />;
}
