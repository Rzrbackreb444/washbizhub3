import { useQuery } from "@tanstack/react-query";
import { Link } from "wouter";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { BookOpen, ArrowRight, Calendar } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";

interface RelatedBlogPostsProps {
  searchTerms: string;
  title?: string;
  subtitle?: string;
  limit?: number;
  className?: string;
}

export function RelatedBlogPosts({
  searchTerms,
  title = "Related Articles",
  subtitle,
  limit = 6,
  className = "",
}: RelatedBlogPostsProps) {
  const { data, isLoading } = useQuery<{ posts: any[] }>({
    queryKey: [`/api/blog/posts?limit=${limit}&search=${encodeURIComponent(searchTerms)}`],
  });

  const posts = data?.posts || [];

  if (!isLoading && posts.length === 0) return null;

  return (
    <section className={`py-12 ${className}`} data-testid="section-related-blog-posts">
      <div className="max-w-7xl mx-auto px-6 lg:px-8">
        <div className="flex items-center gap-3 mb-2">
          <BookOpen className="w-5 h-5 text-[#C8A661]" />
          <h2 className="text-xl font-bold text-white">{title}</h2>
        </div>
        {subtitle && <p className="text-white/50 text-sm mb-6 ml-8">{subtitle}</p>}
        {!subtitle && <div className="mb-6" />}

        {isLoading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {Array.from({ length: 3 }).map((_, i) => (
              <Skeleton key={i} className="h-32 rounded-lg" />
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {posts.slice(0, limit).map((post: any) => (
              <Link key={post.id} href={`/blog/${post.slug}`}>
                <Card className="h-full bg-white/[0.03] border-white/5 hover-elevate cursor-pointer group" data-testid={`card-blog-${post.id}`}>
                  <CardContent className="p-4">
                    <div className="flex items-center gap-2 mb-2">
                      {post.category && (
                        <Badge variant="outline" className="text-xs py-0 px-1.5 border-[#C8A661]/30 text-[#C8A661] no-default-hover-elevate no-default-active-elevate">
                          {post.category}
                        </Badge>
                      )}
                      {post.publishedAt && (
                        <span className="text-xs text-white/30 flex items-center gap-1">
                          <Calendar className="w-3 h-3" />
                          {new Date(post.publishedAt).toLocaleDateString("en-US", { month: "short", year: "numeric" })}
                        </span>
                      )}
                    </div>
                    <h3 className="text-sm font-semibold text-white line-clamp-2 group-hover:text-[#C8A661] transition-colors mb-1">
                      {post.title}
                    </h3>
                    {post.metaDescription && (
                      <p className="text-xs text-white/40 line-clamp-2">{post.metaDescription}</p>
                    )}
                    <div className="flex items-center gap-1 mt-2 text-[#C8A661] text-xs opacity-0 group-hover:opacity-100 transition-opacity">
                      Read more <ArrowRight className="w-3 h-3" />
                    </div>
                  </CardContent>
                </Card>
              </Link>
            ))}
          </div>
        )}

        <div className="mt-6 text-center">
          <Link href={`/blog?search=${encodeURIComponent(searchTerms)}`}>
            <span className="text-sm text-[#C8A661] hover:underline cursor-pointer inline-flex items-center gap-1" data-testid="link-view-all-articles">
              View all articles <ArrowRight className="w-3.5 h-3.5" />
            </span>
          </Link>
        </div>
      </div>
    </section>
  );
}
