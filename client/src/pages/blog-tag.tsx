import { useParams, Link } from "wouter";
import { useQuery } from "@tanstack/react-query";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { SEO } from "@/components/SEO";
import { ArrowRight, Tag, Clock, ChevronLeft } from "lucide-react";
import { defaultBlogImages } from "@/lib/laundromat-images";

function calculateReadingTime(content: string): number {
  const text = content.replace(/<[^>]*>/g, "").trim();
  return Math.max(1, Math.ceil(text.split(/\s+/).length / 225));
}

function formatDate(date: string | Date | null | undefined): string {
  if (!date) return "";
  const d = new Date(date);
  if (isNaN(d.getTime())) return "";
  return d.toLocaleDateString("en-US", { year: "numeric", month: "short", day: "numeric" });
}

const TAG_LABELS: Record<string, string> = {
  "laundromat": "Laundromat",
  "startup": "Startup & Opening",
  "equipment": "Equipment",
  "financing": "Financing",
  "operations": "Operations",
  "valuation": "Valuation",
  "selling": "Selling",
  "buying": "Buying",
  "city-guide": "City Guides",
  "cleanbi": "CLEANBI",
  "marketing": "Marketing",
  "due-diligence": "Due Diligence",
  "sba-loan": "SBA Loans",
  "wash-dry-fold": "Wash-Dry-Fold",
  "real-estate": "Real Estate",
  "dexter": "Dexter Equipment",
  "atm": "ATM Revenue",
  "insurance": "Insurance",
  "lease": "Lease Negotiation",
  "2026": "2026 Guides",
  "2025": "2025 Guides",
  "investment": "Investment",
  "guide": "Guides",
  "aadvantage": "AAdvantage",
  "texas": "Texas",
  "california": "California",
  "south": "Southern US",
  "midwest": "Midwest",
  "northeast": "Northeast",
  "west": "Western US",
};

export default function BlogTagPage() {
  const { tag } = useParams<{ tag: string }>();

  const { data: posts = [], isLoading } = useQuery<any[]>({
    queryKey: ["/api/blog", { tag }],
    queryFn: async () => {
      const res = await fetch(`/api/blog?tag=${encodeURIComponent(tag)}`);
      if (!res.ok) throw new Error("Failed to load posts");
      return res.json();
    },
    enabled: !!tag,
  });

  const { data: allTags = [] } = useQuery<{ tag: string; count: number }[]>({
    queryKey: ["/api/blog/tags"],
  });

  const tagLabel = TAG_LABELS[tag] || tag.replace(/-/g, " ").replace(/\b\w/g, c => c.toUpperCase());

  const topTags = allTags
    .filter(t => t.tag !== tag && t.count > 5)
    .slice(0, 20);

  return (
    <>
      <SEO
        title={`${tagLabel} Articles — Laundromat Blog`}
        description={`Browse all ${tagLabel.toLowerCase()} articles on WashBizHub — expert guides, industry insights, and practical resources for laundromat owners and investors.`}
        canonicalUrl={`/blog/tag/${tag}`}
        keywords={[
          `laundromat ${tagLabel.toLowerCase()}`,
          `${tagLabel.toLowerCase()} laundromat guide`,
          "laundromat industry",
          "washbizhub blog",
        ]}
        breadcrumbs={[
          { name: "Home", url: "/" },
          { name: "Blog", url: "/blog" },
          { name: tagLabel, url: `/blog/tag/${tag}` },
        ]}
      />

      <div className="min-h-screen bg-background">

        {/* Header */}
        <div className="bg-[#09152B] text-white py-10 px-4">
          <div className="max-w-5xl mx-auto">
            <Link href="/blog">
              <Button variant="ghost" className="text-white/60 hover:text-white mb-4 -ml-2 h-8" size="sm">
                <ChevronLeft className="h-4 w-4 mr-1" /> Back to Blog
              </Button>
            </Link>
            <div className="flex items-center gap-3 mb-3">
              <div className="w-9 h-9 rounded-lg bg-[#C8A661]/20 flex items-center justify-center">
                <Tag className="h-4 w-4 text-[#C8A661]" />
              </div>
              <Badge className="no-default-hover-elevate no-default-active-elevate bg-[#C8A661]/20 text-[#C8A661] border-[#C8A661]/30 text-xs">
                Tag Archive
              </Badge>
            </div>
            <h1 className="text-3xl sm:text-4xl font-black mb-2" data-testid="heading-tag">
              {tagLabel}
            </h1>
            <p className="text-white/60">
              {isLoading ? "Loading..." : `${posts.length} article${posts.length !== 1 ? "s" : ""} tagged "${tag}"`}
            </p>
          </div>
        </div>

        <div className="max-w-5xl mx-auto px-4 py-10 grid lg:grid-cols-[1fr_280px] gap-8">

          {/* Posts grid */}
          <div>
            {isLoading ? (
              <div className="space-y-4">
                {[1, 2, 3, 4, 5].map(i => (
                  <Card key={i}>
                    <CardContent className="p-5">
                      <Skeleton className="h-4 w-24 mb-3" />
                      <Skeleton className="h-6 w-full mb-2" />
                      <Skeleton className="h-4 w-3/4 mb-4" />
                      <div className="flex gap-2">
                        <Skeleton className="h-5 w-16" />
                        <Skeleton className="h-5 w-16" />
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            ) : posts.length === 0 ? (
              <div className="text-center py-16">
                <Tag className="h-12 w-12 text-muted-foreground/30 mx-auto mb-3" />
                <h3 className="text-lg font-semibold text-foreground mb-1">No articles found</h3>
                <p className="text-muted-foreground text-sm mb-4">No articles are tagged with "{tag}" yet.</p>
                <Link href="/blog">
                  <Button variant="outline">Browse All Articles</Button>
                </Link>
              </div>
            ) : (
              <div className="space-y-4" data-testid="tag-posts-list">
                {posts.map(post => {
                  const readTime = calculateReadingTime(post.content || "");
                  const postTags = Array.isArray(post.tags) ? post.tags as string[] : [];
                  const catImg = defaultBlogImages[post.category || ""] || defaultBlogImages.default;
                  const img = post.featuredImage || catImg.src;
                  const postUrl = `/blog/${post.slug || post.id}`;

                  return (
                    <Card key={post.id} className="overflow-hidden hover-elevate" data-testid={`post-${post.id}`}>
                      <div className="flex flex-col sm:flex-row">
                        {/* Thumbnail */}
                        <Link href={postUrl}>
                          <div className="sm:w-44 h-36 sm:h-auto shrink-0 bg-muted overflow-hidden cursor-pointer">
                            <img
                              src={img}
                              alt={post.featuredImageAlt || post.title}
                              className="w-full h-full object-cover"
                              loading="lazy"
                              onError={e => { (e.target as HTMLImageElement).src = catImg.src; }}
                            />
                          </div>
                        </Link>
                        <CardContent className="p-4 sm:p-5 flex-1 min-w-0">
                          {/* Category + meta */}
                          <div className="flex items-center gap-2 mb-2 flex-wrap">
                            <Badge variant="outline" className="text-xs py-0 h-5 shrink-0">
                              {post.category}
                            </Badge>
                            <span className="text-muted-foreground text-xs flex items-center gap-1">
                              <Clock className="h-3 w-3" />
                              {readTime} min read
                            </span>
                            <span className="text-muted-foreground text-xs hidden sm:inline">
                              {formatDate(post.datePublished || post.createdAt)}
                            </span>
                          </div>

                          {/* Title */}
                          <Link href={postUrl}>
                            <h2 className="font-bold text-foreground text-base sm:text-lg leading-snug mb-1.5 hover:text-[#C8A661] transition-colors cursor-pointer line-clamp-2">
                              {post.title}
                            </h2>
                          </Link>

                          {/* Excerpt */}
                          <p className="text-sm text-muted-foreground line-clamp-2 mb-3">
                            {post.excerpt || (post.content || "").replace(/<[^>]*>/g, "").substring(0, 130)}
                          </p>

                          {/* Tags */}
                          <div className="flex items-center gap-1.5 flex-wrap">
                            {postTags.slice(0, 5).map(t => (
                              <Link key={t} href={`/blog/tag/${t}`}>
                                <Badge
                                  variant="outline"
                                  className={`text-xs py-0 h-5 cursor-pointer transition-colors ${
                                    t === tag
                                      ? "border-[#C8A661]/40 text-[#C8A661] bg-[#C8A661]/8"
                                      : "hover:border-[#C8A661]/30 hover:text-[#C8A661]"
                                  }`}
                                  data-testid={`tag-${t}`}
                                >
                                  {t}
                                </Badge>
                              </Link>
                            ))}
                            <Link href={postUrl} className="ml-auto">
                              <Button size="sm" variant="ghost" className="h-7 text-xs">
                                Read <ArrowRight className="h-3 w-3 ml-1" />
                              </Button>
                            </Link>
                          </div>
                        </CardContent>
                      </div>
                    </Card>
                  );
                })}
              </div>
            )}
          </div>

          {/* Sidebar: other tags */}
          <aside>
            <div className="sticky top-4 space-y-5">
              <Card>
                <CardContent className="p-5">
                  <h3 className="font-bold text-foreground text-sm mb-3">Browse More Topics</h3>
                  <div className="flex flex-wrap gap-2">
                    {topTags.map(t => (
                      <Link key={t.tag} href={`/blog/tag/${t.tag}`}>
                        <Badge
                          variant="outline"
                          className="cursor-pointer hover:border-[#C8A661]/40 hover:text-[#C8A661] text-xs"
                          data-testid={`sidebar-tag-${t.tag}`}
                        >
                          {TAG_LABELS[t.tag] || t.tag.replace(/-/g, " ")}
                          <span className="ml-1 text-muted-foreground/60">{t.count}</span>
                        </Badge>
                      </Link>
                    ))}
                  </div>
                </CardContent>
              </Card>

              <Card className="bg-[#09152B] border-[#C8A661]/20">
                <CardContent className="p-5">
                  <h3 className="font-bold text-white text-sm mb-2">Score Any Location Free</h3>
                  <p className="text-white/60 text-xs mb-4">
                    CLEANBI rates any laundromat location on 17 factors including demographics, competition, and foot traffic.
                  </p>
                  <Link href="/cleanbi-explorer">
                    <Button size="sm" className="w-full font-semibold" style={{ backgroundColor: "#C8A661", color: "#09152B" }}>
                      Try CLEANBI Free
                    </Button>
                  </Link>
                </CardContent>
              </Card>
            </div>
          </aside>
        </div>
      </div>
    </>
  );
}
