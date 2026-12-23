import { Navigate, useLocation, useParams, useNavigate } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Skeleton } from "@/components/ui/skeleton";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { NoIndex } from "@/components/SEO/NoIndex";
import { useAuthReady, useLearningCourse } from "@/hooks/useLearningCourse";
import { useIsChecker } from "@/hooks/useIsChecker";
import { NO_SUBJECT_SEGMENT, buildLearningPath, tabFromSlug } from "@/lib/learningUrls";
import Learning from "./Learning";
import { useAutoFreeEnroll } from "@/hooks/useFreeAccess";

interface CourseBySlug {
  id: string;
  name: string;
  slug: string;
  is_coming_soon: boolean | null;
}

const useCourseBySlug = (slug?: string) =>
  useQuery({
    queryKey: ["course-learning-route", slug],
    enabled: !!slug,
    retry: 2,
    queryFn: async (): Promise<CourseBySlug | null> => {
      const { data, error } = await supabase
        .from("courses")
        .select("id, name, slug, is_coming_soon")
        .eq("slug", slug!)
        .eq("is_active", true)
        .maybeSingle();
      if (error) throw error;
      return (data as CourseBySlug) || null;
    },
  });

/**
 * /course/:slug/:subjectSlug[/:tabSlug[/:chapterSlug[/:topicSlug]]]  (and /course/:slug/learn/)
 * Old ?chapter=&topic= query URLs are redirected (replace) to the path form first.
 * Purchased students and checkers get the full learning page; everyone else
 * (logged out, or logged in without purchase) gets the free preview.
 */
export default function CourseLearningRoute() {
  const { slug, subjectSlug, tabSlug, chapterSlug } = useParams();
  const location = useLocation();
  const qs = new URLSearchParams(location.search);
  const queryChapter = qs.get("chapter");
  if (slug && subjectSlug && subjectSlug !== NO_SUBJECT_SEGMENT && !chapterSlug && queryChapter) {
    const queryTopic = qs.get("topic");
    qs.delete("chapter");
    qs.delete("topic");
    const path = buildLearningPath(slug, subjectSlug, tabFromSlug(tabSlug), queryChapter, queryTopic);
    const search = qs.toString();
    return <Navigate to={`${path}${search ? `?${search}` : ""}${location.hash}`} replace />;
  }
  return <CourseLearningRouteInner />;
}

function CourseLearningRouteInner() {
  const { slug } = useParams();
  const navigate = useNavigate();
  const { data: course, isLoading: courseLoading } = useCourseBySlug(slug);
  const { isReady: authReady, userId } = useAuthReady();
  const { isChecker, isLoading: checkerLoading } = useIsChecker();
  const { data: owned, isLoading: ownedLoading } = useLearningCourse(userId ? course?.id : undefined);

  const { pending: freeEnrolling } = useAutoFreeEnroll(
    course?.id,
    !!userId && !checkerLoading && !ownedLoading && !isChecker && !owned?.isEnrolled,
  );

  const deciding =
    courseLoading || !authReady || freeEnrolling || (!!userId && (checkerLoading || ownedLoading));

  if (deciding) {
    return (
      <div className="flex flex-col h-screen">
        <div className="h-14 border-b bg-card">
          <Skeleton className="h-full w-full" />
        </div>
        <div className="flex flex-1 p-6 gap-6">
          <Skeleton className="w-80 h-full" />
          <Skeleton className="flex-1 h-96" />
        </div>
      </div>
    );
  }

  if (!course) {
    return (
      <div className="flex items-center justify-center min-h-screen p-6">
        <NoIndex />
        <Card className="max-w-md">
          <CardContent className="pt-6 text-center">
            <h2 className="text-xl font-semibold mb-2">Course not found</h2>
            <Button onClick={() => navigate("/programs/")}>Browse Programs</Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  const hasFullAccess = !!userId && (isChecker || !!owned?.isEnrolled);

  if (hasFullAccess) {
    return <Learning key={`full-${course.id}`} routeCourseId={course.id} routeCourseSlug={course.slug} />;
  }

  return (
    <Learning
      key={`preview-${course.id}`}
      previewMode
      previewCourseId={course.id}
      previewCourseSlug={course.slug}
      previewCourseName={course.name}
      previewCourseComingSoon={!!course.is_coming_soon}
      routeCourseSlug={course.slug}
    />
  );
}
