import { useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import {
  buildCourseCategoryMap,
  type PricingCategory,
  type PricingCourseRow,
} from "@/lib/pricingPage";

/**
 * Public pricing data: every active course that is not restricted to a single user,
 * plus the active category tree used to group them.
 *
 * `restricted_to_user_id IS NULL` is required here. RLS would let the owner of a
 * restricted course see it, so the public page must filter it explicitly.
 */
export function usePricingCourses() {
  const coursesQuery = useQuery({
    queryKey: ["pricing-courses"],
    staleTime: 60_000,
    queryFn: async (): Promise<PricingCourseRow[]> => {
      const { data, error } = await supabase
        .from("courses")
        .select(`
          id, name, slug, price_inr, original_price_inr, duration_months,
          instructor_name, is_coming_soon, sequence_order, offer_active, offer_content,
          ai_tutoring_enabled, ai_tutoring_price, live_classes_enabled, live_classes_price,
          course_categories(category_id, categories(id, name, slug, parent_id, level, display_order))
        `)
        .eq("is_active", true)
        .is("restricted_to_user_id", null)
        .order("sequence_order", { ascending: true, nullsFirst: false })
        .order("name", { ascending: true });

      if (error) throw error;
      return (data ?? []) as unknown as PricingCourseRow[];
    },
  });

  const categoriesQuery = useQuery({
    queryKey: ["categories-list-seo"],
    staleTime: 300000,
    queryFn: async (): Promise<PricingCategory[]> => {
      const { data, error } = await supabase
        .from("categories")
        .select("id, name, slug, parent_id, level, icon, description, display_order, meta_title, meta_description, meta_keywords")
        .eq("is_active", true)
        .order("display_order");

      if (error) throw error;
      return (data ?? []) as unknown as PricingCategory[];
    },
  });

  const courseRows = useMemo(() => coursesQuery.data ?? [], [coursesQuery.data]);
  const courseCategories = useMemo(() => buildCourseCategoryMap(courseRows), [courseRows]);
  const categories = useMemo(() => categoriesQuery.data ?? [], [categoriesQuery.data]);

  return {
    courseRows,
    categories,
    courseCategories,
    isLoading: coursesQuery.isLoading || categoriesQuery.isLoading,
    isError: coursesQuery.isError || categoriesQuery.isError,
    refetch: () => {
      void coursesQuery.refetch();
      void categoriesQuery.refetch();
    },
  };
}
