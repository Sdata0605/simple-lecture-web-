import { useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";

export interface BlogPostSummary {
  id: string;
  title: string;
  slug: string;
  meta_description: string;
  keywords: string[];
  featured_image_url: string | null;
  published_at: string;
  course_id: string | null;
  courses?: { name: string; slug: string } | null;
}

/**
 * Shared query for the published-posts list. BlogListing and the related-posts
 * block on each post use the same queryKey, so they share one cached request.
 */
export const publishedBlogPostsQuery = {
  queryKey: ["blog-posts"],
  queryFn: async (): Promise<BlogPostSummary[]> => {
    const { data, error } = await supabase
      .from("blog_posts")
      .select("id, title, slug, meta_description, keywords, featured_image_url, published_at, course_id, courses(name, slug)")
      .eq("status", "published")
      .order("published_at", { ascending: false });
    if (error) throw error;
    return data as unknown as BlogPostSummary[];
  },
  staleTime: 1000 * 60 * 5,
  refetchOnWindowFocus: false,
};

const MAX_RELATED = 3;

interface RelatedPostsProps {
  currentSlug: string;
}

/** Up to three other published posts, linked with trailing-slash URLs. */
export const RelatedPosts = ({ currentSlug }: RelatedPostsProps) => {
  const { data: posts } = useQuery(publishedBlogPostsQuery);

  const related = useMemo(
    () => (posts ?? []).filter((p) => p.slug !== currentSlug).slice(0, MAX_RELATED),
    [posts, currentSlug],
  );

  if (related.length === 0) return null;

  return (
    <section aria-labelledby="related-posts-heading" className="mt-16 pt-10 border-t border-border/50">
      <h2 id="related-posts-heading" className="text-2xl font-bold text-foreground mb-6">
        Related articles
      </h2>
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {related.map((post) => (
          <Link
            key={post.id}
            to={`/blog/${post.slug}/`}
            className="group block h-full rounded-xl border border-border/40 bg-card p-5 hover:shadow-lg hover:border-primary/20 transition-all duration-300"
          >
            <h3 className="text-base font-semibold text-foreground line-clamp-2 leading-snug group-hover:text-primary transition-colors mb-2">
              {post.title}
            </h3>
            {post.meta_description && (
              <p className="text-sm text-muted-foreground line-clamp-3 leading-relaxed">{post.meta_description}</p>
            )}
          </Link>
        ))}
      </div>
    </section>
  );
};
