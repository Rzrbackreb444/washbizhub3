import { useMemo } from "react";
import { Link } from "wouter";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { ArrowRight } from "lucide-react";

interface BlogPostLite {
  id: string;
  slug: string;
  title: string;
  excerpt?: string;
  category?: string | null;
  subcategory?: string | null;
  metaKeywords?: string[] | null;
  focusKeyphrases?: string[] | null;
  ogImage?: string | null;
  datePublished?: string | Date | null;
  published?: boolean;
}

interface Props {
  currentPost: BlogPostLite;
  allPosts: BlogPostLite[];
  limit?: number;
  className?: string;
}

/**
 * Personalized "You might also like" — replaces static lookup.
 * Scores candidate posts by:
 *   +5 same category
 *   +3 same subcategory
 *   +2 per shared keyword/keyphrase (cap +6)
 *   +1 if post is < 90 days old (recency boost)
 * Excludes current post and any unpublished. Returns top N by score.
 */
export function RelatedPostsSmart({ currentPost, allPosts, limit = 3, className = "" }: Props) {
  const ranked = useMemo(() => {
    const myKeywords = new Set([
      ...(Array.isArray(currentPost.metaKeywords) ? currentPost.metaKeywords : []),
      ...(Array.isArray(currentPost.focusKeyphrases) ? currentPost.focusKeyphrases : []),
    ].map((k) => String(k).toLowerCase()));

    const cutoffMs = Date.now() - 90 * 24 * 3600 * 1000;

    const scored = allPosts
      .filter((p) => p.id !== currentPost.id && p.published !== false)
      .map((p) => {
        let score = 0;
        if (p.category && p.category === currentPost.category) score += 5;
        if (p.subcategory && p.subcategory === currentPost.subcategory) score += 3;
        const theirKeywords = [
          ...(Array.isArray(p.metaKeywords) ? p.metaKeywords : []),
          ...(Array.isArray(p.focusKeyphrases) ? p.focusKeyphrases : []),
        ].map((k) => String(k).toLowerCase());
        let kwBoost = 0;
        for (const k of theirKeywords) {
          if (myKeywords.has(k)) kwBoost = Math.min(6, kwBoost + 2);
        }
        score += kwBoost;
        const ts = p.datePublished ? new Date(p.datePublished as any).getTime() : 0;
        if (ts > cutoffMs) score += 1;
        return { post: p, score };
      })
      .filter((x) => x.score > 0)
      .sort((a, b) => b.score - a.score)
      .slice(0, limit);
    return scored;
  }, [currentPost, allPosts, limit]);

  if (ranked.length === 0) return null;

  return (
    <section className={`mt-12 ${className}`} data-testid="related-posts-smart">
      <div className="flex items-center justify-between mb-5 gap-4 flex-wrap">
        <h3 className="text-2xl font-black text-white">You might also like</h3>
        <Badge variant="secondary" className="bg-white/5 text-white/60 border-white/10">
          Picked for this article
        </Badge>
      </div>
      <div className="grid gap-4 md:grid-cols-3">
        {ranked.map(({ post }) => (
          <Link key={post.id} href={`/blog/${post.slug}`}>
            <Card className="overflow-hidden bg-white/[0.02] border-white/10 hover-elevate cursor-pointer h-full" data-testid={`related-post-${post.slug}`}>
              {post.ogImage && (
                <div className="aspect-video bg-cover bg-center" style={{ backgroundImage: `url('${post.ogImage}')` }} />
              )}
              <CardContent className="p-4">
                {post.category && (
                  <div className="text-[10px] text-[#C8A661] font-bold uppercase tracking-widest mb-1.5">
                    {post.category.replace(/_/g, " ")}
                  </div>
                )}
                <h4 className="text-white font-semibold text-base mb-2 line-clamp-2">{post.title}</h4>
                {post.excerpt && (
                  <p className="text-white/50 text-sm line-clamp-2 mb-3">{post.excerpt}</p>
                )}
                <div className="flex items-center text-[#C8A661] text-xs font-semibold">
                  Read more <ArrowRight className="w-3.5 h-3.5 ml-1" />
                </div>
              </CardContent>
            </Card>
          </Link>
        ))}
      </div>
    </section>
  );
}

export default RelatedPostsSmart;
