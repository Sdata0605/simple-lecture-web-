import { useEffect, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { FREE_ACCESS_SLUG } from "@/lib/freeAccess";

/** The free course's id while its price is ₹0, otherwise null. */
export const useFreeAccessCourse = () =>
  useQuery({
    queryKey: ["free-access-course"],
    queryFn: async (): Promise<{ id: string; original_price_inr: number | null; offer_content: unknown } | null> => {
      const { data, error } = await supabase
        .from("courses")
        .select("id, original_price_inr, offer_content")
        .eq("slug", FREE_ACCESS_SLUG)
        .eq("price_inr", 0)
        .eq("is_active", true)
        .maybeSingle();
      if (error) throw error;
      return data;
    },
    staleTime: 60_000,
  });

/**
 * Enrolls a signed-in student into the free course the first time they open it.
 * `pending` stays true until the enrollment is in place or has failed.
 */
export const useAutoFreeEnroll = (courseId: string | undefined, needed: boolean) => {
  const queryClient = useQueryClient();
  const { data: freeCourse, isLoading } = useFreeAccessCourse();
  const [failedId, setFailedId] = useState<string | null>(null);
  const eligible = needed && !!courseId && freeCourse?.id === courseId && failedId !== courseId;

  useEffect(() => {
    if (!eligible) return;
    let cancelled = false;
    (async () => {
      const { data, error } = await supabase.functions.invoke("enroll-free-course", {
        body: { courseId },
      });
      if (error || !data?.enrolled) {
        console.error("Free enrollment failed:", error || data);
        if (!cancelled) setFailedId(courseId!);
        return;
      }
      await Promise.all(
        ["learning-course", "enrollment-check-slug", "enrollment-check-for-preview"].map((key) =>
          queryClient.invalidateQueries({ queryKey: [key] }),
        ),
      );
    })();
    return () => {
      cancelled = true;
    };
  }, [eligible, courseId, queryClient]);

  return { pending: eligible || (needed && isLoading) };
};
