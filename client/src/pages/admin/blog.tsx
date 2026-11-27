import { useState, useMemo } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { useAuth } from "@/hooks/useAuth";
import { useLocation } from "wouter";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Checkbox } from "@/components/ui/checkbox";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Separator } from "@/components/ui/separator";
import { queryClient, apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { 
  Pencil, Trash2, Plus, FileText, Eye, EyeOff, Search, Target, 
  TrendingUp, Calendar, MoreHorizontal, ArrowUpDown, ArrowUp, ArrowDown,
  CheckSquare, XSquare, Star, Filter, X, RefreshCw, ExternalLink, Copy,
  Sparkles, BookOpen, DollarSign, HelpCircle, Layout, MousePointerClick,
  Shield, Award, Link2, ChevronRight, ChevronLeft, Zap, Brain, BarChart3,
  Network, MessageSquare, List, Globe, Timer, Loader2, Play, Check
} from "lucide-react";
import { BlogSEOEditor, BlogFormData } from "@/components/admin/BlogSEOEditor";
import { PremiumBlogAnalysis } from "@/components/admin/PremiumBlogAnalysis";
import { format } from "date-fns";

interface BlogPost {
  id: string;
  title: string;
  slug: string;
  content: string;
  excerpt: string;
  authorId: string;
  authorName: string;
  category: string;
  subcategory: string;
  tags: string[];
  published: boolean;
  featured: boolean;
  featuredImage: string | null;
  featuredImageAlt: string | null;
  metaTitle: string;
  metaDescription: string | null;
  focusKeyphrases: string[] | null;
  canonicalUrl: string | null;
  ogTitle: string | null;
  ogDescription: string | null;
  ogImage: string | null;
  twitterTitle: string | null;
  twitterDescription: string | null;
  twitterImage: string | null;
  pageType: string | null;
  articleType: string | null;
  seoScore: number | null;
  readabilityScore: number | null;
  views: number;
  conversions: number;
  organicTraffic: number;
  createdAt: string;
  updatedAt: string;
  datePublished: string;
}

type SortField = 'title' | 'createdAt' | 'views' | 'seoScore';
type SortDirection = 'asc' | 'desc';
type StatusFilter = 'all' | 'published' | 'draft' | 'featured';

const CATEGORIES = [
  { value: "all", label: "All Categories" },
  { value: "general", label: "General" },
  { value: "industry-news", label: "Industry News" },
  { value: "guides", label: "Guides" },
  { value: "case-studies", label: "Case Studies" },
  { value: "tools", label: "Tools" },
  { value: "equipment", label: "Equipment" },
  { value: "operations", label: "Operations" },
  { value: "marketing", label: "Marketing" },
  { value: "finance", label: "Finance" },
  { value: "growth", label: "Growth" },
];

const defaultFormData: BlogFormData = {
  title: "",
  content: "",
  excerpt: "",
  category: "general",
  subcategory: "",
  tags: "",
  published: false,
  featured: false,
  featuredImage: "",
  featuredImageAlt: "",
  metaTitle: "",
  metaDescription: "",
  focusKeyphrase: "",
  secondaryKeyphrases: "",
  slug: "",
  canonicalUrl: "",
  breadcrumbTitle: "",
  pageType: "WebPage",
  articleType: "BlogPosting",
  ogTitle: "",
  ogDescription: "",
  ogImage: "",
  twitterTitle: "",
  twitterDescription: "",
  twitterImage: "",
  authorName: "WashBizHub Research Team",
};

export default function AdminBlog() {
  const { user, isAuthenticated, isLoading: authLoading } = useAuth();
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  
  // Editor state
  const [isEditorOpen, setIsEditorOpen] = useState(false);
  const [editingPost, setEditingPost] = useState<BlogPost | null>(null);
  const [formData, setFormData] = useState<BlogFormData>(defaultFormData);
  const [showPremiumPanel, setShowPremiumPanel] = useState(true);
  
  // Search, filter, sort state
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [sortField, setSortField] = useState<SortField>("createdAt");
  const [sortDirection, setSortDirection] = useState<SortDirection>("desc");
  
  // Bulk selection state
  const [selectedPosts, setSelectedPosts] = useState<Set<string>>(new Set());

  const { data: posts = [], isLoading, refetch } = useQuery<BlogPost[]>({
    queryKey: ['/api/admin/blog/posts'],
    enabled: isAuthenticated && user?.isAdmin,
  });

  // Filtered and sorted posts
  const filteredPosts = useMemo(() => {
    let result = [...posts];
    
    // Search filter
    if (searchQuery) {
      const query = searchQuery.toLowerCase();
      result = result.filter(post => 
        post.title.toLowerCase().includes(query) ||
        post.excerpt.toLowerCase().includes(query) ||
        post.slug.toLowerCase().includes(query) ||
        post.tags?.some(tag => tag.toLowerCase().includes(query)) ||
        post.focusKeyphrases?.some(kp => kp.toLowerCase().includes(query))
      );
    }
    
    // Status filter
    if (statusFilter === "published") {
      result = result.filter(post => post.published);
    } else if (statusFilter === "draft") {
      result = result.filter(post => !post.published);
    } else if (statusFilter === "featured") {
      result = result.filter(post => post.featured);
    }
    
    // Category filter
    if (categoryFilter !== "all") {
      result = result.filter(post => post.category === categoryFilter);
    }
    
    // Sort
    result.sort((a, b) => {
      let comparison = 0;
      switch (sortField) {
        case 'title':
          comparison = a.title.localeCompare(b.title);
          break;
        case 'createdAt':
          comparison = new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime();
          break;
        case 'views':
          comparison = (a.views || 0) - (b.views || 0);
          break;
        case 'seoScore':
          comparison = (a.seoScore || 0) - (b.seoScore || 0);
          break;
      }
      return sortDirection === 'asc' ? comparison : -comparison;
    });
    
    return result;
  }, [posts, searchQuery, statusFilter, categoryFilter, sortField, sortDirection]);

  const createMutation = useMutation({
    mutationFn: async (data: BlogFormData) => {
      const payload = {
        title: data.title,
        content: data.content,
        excerpt: data.excerpt,
        category: data.category,
        subcategory: data.subcategory || null,
        tags: data.tags.split(',').map(t => t.trim()).filter(Boolean),
        published: data.published,
        featured: data.featured,
        featuredImage: data.featuredImage || null,
        featuredImageAlt: data.featuredImageAlt || null,
        metaTitle: data.metaTitle || data.title,
        metaDescription: data.metaDescription || data.excerpt,
        focusKeyphrases: [data.focusKeyphrase, ...data.secondaryKeyphrases.split(',').map(k => k.trim())].filter(Boolean),
        slug: data.slug || data.title.toLowerCase().replace(/[^a-z0-9]+/g, '-'),
        canonicalUrl: data.canonicalUrl || null,
        ogTitle: data.ogTitle || null,
        ogDescription: data.ogDescription || null,
        ogImage: data.ogImage || null,
        twitterTitle: data.twitterTitle || null,
        twitterDescription: data.twitterDescription || null,
        twitterImage: data.twitterImage || null,
        schemaMarkup: {
          pageType: data.pageType,
          articleType: data.articleType,
          breadcrumbTitle: data.breadcrumbTitle
        },
        authorName: data.authorName || "WashBizHub Research Team",
        type: "manual",
        market: "global",
        language: "en",
      };
      const response = await apiRequest("POST", "/api/admin/blog/posts", payload);
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/admin/blog/posts'] });
      queryClient.invalidateQueries({ queryKey: ['/api/blog/posts'] });
      setIsEditorOpen(false);
      resetForm();
      toast({ title: "Blog post created successfully", description: "Your post has been saved with full SEO optimization." });
    },
    onError: (error: Error) => {
      toast({ title: "Error", description: error.message, variant: "destructive" });
    },
  });

  const updateMutation = useMutation({
    mutationFn: async ({ id, data }: { id: string; data: BlogFormData }) => {
      const payload = {
        title: data.title,
        content: data.content,
        excerpt: data.excerpt,
        category: data.category,
        subcategory: data.subcategory || null,
        tags: data.tags.split(',').map(t => t.trim()).filter(Boolean),
        published: data.published,
        featured: data.featured,
        featuredImage: data.featuredImage || null,
        featuredImageAlt: data.featuredImageAlt || null,
        metaTitle: data.metaTitle || data.title,
        metaDescription: data.metaDescription || data.excerpt,
        focusKeyphrases: [data.focusKeyphrase, ...data.secondaryKeyphrases.split(',').map(k => k.trim())].filter(Boolean),
        slug: data.slug || data.title.toLowerCase().replace(/[^a-z0-9]+/g, '-'),
        canonicalUrl: data.canonicalUrl || null,
        ogTitle: data.ogTitle || null,
        ogDescription: data.ogDescription || null,
        ogImage: data.ogImage || null,
        twitterTitle: data.twitterTitle || null,
        twitterDescription: data.twitterDescription || null,
        twitterImage: data.twitterImage || null,
        schemaMarkup: {
          pageType: data.pageType,
          articleType: data.articleType,
          breadcrumbTitle: data.breadcrumbTitle
        },
        authorName: data.authorName || "WashBizHub Research Team",
      };
      const response = await apiRequest("PATCH", `/api/admin/blog/posts/${id}`, payload);
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/admin/blog/posts'] });
      queryClient.invalidateQueries({ queryKey: ['/api/blog/posts'] });
      setIsEditorOpen(false);
      setEditingPost(null);
      resetForm();
      toast({ title: "Blog post updated successfully", description: "All SEO settings have been saved." });
    },
    onError: (error: Error) => {
      toast({ title: "Error", description: error.message, variant: "destructive" });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      await apiRequest("DELETE", `/api/admin/blog/posts/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/admin/blog/posts'] });
      queryClient.invalidateQueries({ queryKey: ['/api/blog/posts'] });
      toast({ title: "Blog post deleted successfully" });
    },
    onError: (error: Error) => {
      toast({ title: "Error", description: error.message, variant: "destructive" });
    },
  });

  const togglePublishMutation = useMutation({
    mutationFn: async ({ id, published }: { id: string; published: boolean }) => {
      const response = await apiRequest("PATCH", `/api/admin/blog/posts/${id}`, { published });
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/admin/blog/posts'] });
      queryClient.invalidateQueries({ queryKey: ['/api/blog/posts'] });
      toast({ title: "Post status updated" });
    },
  });

  const bulkPublishMutation = useMutation({
    mutationFn: async (postIds: string[]) => {
      await Promise.all(postIds.map(id => 
        apiRequest("PATCH", `/api/admin/blog/posts/${id}`, { published: true })
      ));
      return postIds.length;
    },
    onSuccess: (count) => {
      queryClient.invalidateQueries({ queryKey: ['/api/admin/blog/posts'] });
      queryClient.invalidateQueries({ queryKey: ['/api/blog/posts'] });
      setSelectedPosts(new Set());
      toast({ title: "Posts published", description: `${count} posts have been published.` });
    },
  });

  const bulkUnpublishMutation = useMutation({
    mutationFn: async (postIds: string[]) => {
      await Promise.all(postIds.map(id => 
        apiRequest("PATCH", `/api/admin/blog/posts/${id}`, { published: false })
      ));
      return postIds.length;
    },
    onSuccess: (count) => {
      queryClient.invalidateQueries({ queryKey: ['/api/admin/blog/posts'] });
      queryClient.invalidateQueries({ queryKey: ['/api/blog/posts'] });
      setSelectedPosts(new Set());
      toast({ title: "Posts unpublished", description: `${count} posts have been unpublished.` });
    },
  });

  const bulkDeleteMutation = useMutation({
    mutationFn: async (postIds: string[]) => {
      await Promise.all(postIds.map(id => 
        apiRequest("DELETE", `/api/admin/blog/posts/${id}`)
      ));
      return postIds.length;
    },
    onSuccess: (count) => {
      queryClient.invalidateQueries({ queryKey: ['/api/admin/blog/posts'] });
      queryClient.invalidateQueries({ queryKey: ['/api/blog/posts'] });
      setSelectedPosts(new Set());
      toast({ title: "Posts deleted", description: `${count} posts have been deleted.` });
    },
  });

  const resetForm = () => {
    setFormData(defaultFormData);
  };

  const handleEdit = (post: BlogPost) => {
    setEditingPost(post);
    const keyphrases = post.focusKeyphrases || [];
    const schemaData = (post as any).schemaMarkup || {};
    
    setFormData({
      title: post.title,
      content: post.content,
      excerpt: post.excerpt,
      category: post.category,
      subcategory: post.subcategory || "",
      tags: post.tags.join(', '),
      published: post.published,
      featured: post.featured,
      featuredImage: post.featuredImage || "",
      featuredImageAlt: post.featuredImageAlt || "",
      metaTitle: post.metaTitle || "",
      metaDescription: post.metaDescription || "",
      focusKeyphrase: keyphrases[0] || "",
      secondaryKeyphrases: keyphrases.slice(1).join(', '),
      slug: post.slug,
      canonicalUrl: post.canonicalUrl || "",
      breadcrumbTitle: schemaData.breadcrumbTitle || "",
      pageType: schemaData.pageType || post.pageType || "WebPage",
      articleType: schemaData.articleType || post.articleType || "BlogPosting",
      ogTitle: post.ogTitle || "",
      ogDescription: post.ogDescription || "",
      ogImage: post.ogImage || "",
      twitterTitle: post.twitterTitle || "",
      twitterDescription: post.twitterDescription || "",
      twitterImage: post.twitterImage || "",
      authorName: post.authorName || "WashBizHub Research Team",
    });
    setIsEditorOpen(true);
  };

  const handleSave = () => {
    if (editingPost) {
      updateMutation.mutate({ id: editingPost.id, data: formData });
    } else {
      createMutation.mutate(formData);
    }
  };

  const handleCancel = () => {
    setIsEditorOpen(false);
    setEditingPost(null);
    resetForm();
  };

  const handleNewPost = () => {
    setEditingPost(null);
    resetForm();
    setIsEditorOpen(true);
  };

  const toggleSort = (field: SortField) => {
    if (sortField === field) {
      setSortDirection(prev => prev === 'asc' ? 'desc' : 'asc');
    } else {
      setSortField(field);
      setSortDirection('desc');
    }
  };

  const toggleSelectPost = (postId: string) => {
    setSelectedPosts(prev => {
      const next = new Set(prev);
      if (next.has(postId)) {
        next.delete(postId);
      } else {
        next.add(postId);
      }
      return next;
    });
  };

  const toggleSelectAll = () => {
    if (selectedPosts.size === filteredPosts.length) {
      setSelectedPosts(new Set());
    } else {
      setSelectedPosts(new Set(filteredPosts.map(p => p.id)));
    }
  };

  const clearFilters = () => {
    setSearchQuery("");
    setStatusFilter("all");
    setCategoryFilter("all");
    setSortField("createdAt");
    setSortDirection("desc");
  };

  const hasActiveFilters = searchQuery || statusFilter !== "all" || categoryFilter !== "all";

  const getSEOScoreBadge = (score: number | null) => {
    if (score === null) return null;
    if (score >= 70) return <Badge className="bg-green-600 gap-1"><Target className="w-3 h-3" />{score}</Badge>;
    if (score >= 40) return <Badge className="bg-[#C8A661] gap-1"><Target className="w-3 h-3" />{score}</Badge>;
    return <Badge variant="destructive" className="gap-1"><Target className="w-3 h-3" />{score}</Badge>;
  };

  const copySlug = (slug: string) => {
    navigator.clipboard.writeText(`/blog/${slug}`);
    toast({ title: "Copied!", description: "Blog URL copied to clipboard." });
  };

  if (authLoading) {
    return <div className="flex items-center justify-center h-screen">Loading...</div>;
  }

  if (!isAuthenticated || !user?.isAdmin) {
    setLocation('/');
    return null;
  }

  const SortButton = ({ field, label }: { field: SortField; label: string }) => (
    <Button
      variant={sortField === field ? "secondary" : "ghost"}
      size="sm"
      onClick={() => toggleSort(field)}
      className="gap-1"
      data-testid={`button-sort-${field}`}
    >
      {label}
      {sortField === field ? (
        sortDirection === 'asc' ? <ArrowUp className="h-3 w-3" /> : <ArrowDown className="h-3 w-3" />
      ) : (
        <ArrowUpDown className="h-3 w-3 opacity-50" />
      )}
    </Button>
  );

  return (
    <div className="container mx-auto px-4 py-8">
      {/* Header */}
      <div className="flex justify-between items-center gap-4 mb-8 flex-wrap">
        <div>
          <h1 className="text-3xl font-bold mb-2" data-testid="text-page-heading">Blog Management</h1>
          <p className="text-muted-foreground">Create and manage SEO-optimized blog posts with enterprise-grade tools</p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" onClick={() => refetch()} data-testid="button-refresh">
            <RefreshCw className="w-4 h-4" />
          </Button>
          <Button onClick={handleNewPost} size="lg" data-testid="button-create-post">
            <Plus className="w-4 h-4 mr-2" />
            New Post
          </Button>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-8">
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-blue-100 dark:bg-blue-900/30 rounded-lg">
                <FileText className="h-5 w-5 text-blue-600" />
              </div>
              <div>
                <p className="text-2xl font-bold">{posts.length}</p>
                <p className="text-sm text-muted-foreground">Total Posts</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-green-100 dark:bg-green-900/30 rounded-lg">
                <Eye className="h-5 w-5 text-green-600" />
              </div>
              <div>
                <p className="text-2xl font-bold">{posts.filter(p => p.published).length}</p>
                <p className="text-sm text-muted-foreground">Published</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-[#C8A661]/10 rounded-lg">
                <EyeOff className="h-5 w-5 text-[#C8A661]" />
              </div>
              <div>
                <p className="text-2xl font-bold">{posts.filter(p => !p.published).length}</p>
                <p className="text-sm text-muted-foreground">Drafts</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-purple-100 dark:bg-purple-900/30 rounded-lg">
                <TrendingUp className="h-5 w-5 text-purple-600" />
              </div>
              <div>
                <p className="text-2xl font-bold">{posts.reduce((sum, p) => sum + (p.views || 0), 0).toLocaleString()}</p>
                <p className="text-sm text-muted-foreground">Total Views</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Search and Filters */}
      <Card className="mb-6">
        <CardContent className="pt-6">
          <div className="flex flex-col lg:flex-row gap-4">
            {/* Search */}
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search posts by title, content, tags, or keywords..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-10"
                data-testid="input-search"
              />
            </div>
            
            {/* Status Filter */}
            <Select value={statusFilter} onValueChange={(v) => setStatusFilter(v as StatusFilter)}>
              <SelectTrigger className="w-[150px]" data-testid="select-status-filter">
                <SelectValue placeholder="Status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Status</SelectItem>
                <SelectItem value="published">Published</SelectItem>
                <SelectItem value="draft">Drafts</SelectItem>
                <SelectItem value="featured">Featured</SelectItem>
              </SelectContent>
            </Select>
            
            {/* Category Filter */}
            <Select value={categoryFilter} onValueChange={setCategoryFilter}>
              <SelectTrigger className="w-[180px]" data-testid="select-category-filter">
                <SelectValue placeholder="Category" />
              </SelectTrigger>
              <SelectContent>
                {CATEGORIES.map(cat => (
                  <SelectItem key={cat.value} value={cat.value}>{cat.label}</SelectItem>
                ))}
              </SelectContent>
            </Select>
            
            {hasActiveFilters && (
              <Button variant="ghost" onClick={clearFilters} className="gap-2" data-testid="button-clear-filters">
                <X className="h-4 w-4" />
                Clear Filters
              </Button>
            )}
          </div>
          
          {/* Sort Options */}
          <div className="flex items-center gap-2 mt-4 pt-4 border-t">
            <span className="text-sm text-muted-foreground">Sort by:</span>
            <SortButton field="createdAt" label="Date" />
            <SortButton field="title" label="Title" />
            <SortButton field="views" label="Views" />
            <SortButton field="seoScore" label="SEO Score" />
            
            <div className="ml-auto text-sm text-muted-foreground">
              Showing {filteredPosts.length} of {posts.length} posts
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Bulk Actions Bar */}
      {selectedPosts.size > 0 && (
        <Card className="mb-4 border-primary bg-primary/5">
          <CardContent className="py-3">
            <div className="flex items-center justify-between gap-4 flex-wrap">
              <div className="flex items-center gap-4">
                <Checkbox 
                  checked={selectedPosts.size === filteredPosts.length}
                  onCheckedChange={toggleSelectAll}
                  data-testid="checkbox-select-all"
                />
                <span className="text-sm font-medium">
                  {selectedPosts.size} post{selectedPosts.size !== 1 ? 's' : ''} selected
                </span>
              </div>
              <div className="flex items-center gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => bulkPublishMutation.mutate(Array.from(selectedPosts))}
                  disabled={bulkPublishMutation.isPending}
                  data-testid="button-bulk-publish"
                >
                  <CheckSquare className="h-4 w-4 mr-1" />
                  Publish All
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => bulkUnpublishMutation.mutate(Array.from(selectedPosts))}
                  disabled={bulkUnpublishMutation.isPending}
                  data-testid="button-bulk-unpublish"
                >
                  <XSquare className="h-4 w-4 mr-1" />
                  Unpublish All
                </Button>
                <Button
                  variant="destructive"
                  size="sm"
                  onClick={() => {
                    if (confirm(`Are you sure you want to delete ${selectedPosts.size} posts?`)) {
                      bulkDeleteMutation.mutate(Array.from(selectedPosts));
                    }
                  }}
                  disabled={bulkDeleteMutation.isPending}
                  data-testid="button-bulk-delete"
                >
                  <Trash2 className="h-4 w-4 mr-1" />
                  Delete All
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setSelectedPosts(new Set())}
                >
                  <X className="h-4 w-4" />
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Posts List */}
      {isLoading ? (
        <div className="grid gap-4">
          {[1, 2, 3].map(i => (
            <Card key={i} className="animate-pulse">
              <CardHeader>
                <div className="h-6 bg-muted rounded w-3/4"></div>
                <div className="h-4 bg-muted rounded w-1/2"></div>
              </CardHeader>
            </Card>
          ))}
        </div>
      ) : filteredPosts.length === 0 ? (
        <Card>
          <CardContent className="text-center py-12">
            {posts.length === 0 ? (
              <>
                <FileText className="w-16 h-16 mx-auto mb-4 text-muted-foreground" />
                <h3 className="text-xl font-semibold mb-2">No blog posts yet</h3>
                <p className="text-muted-foreground mb-4">Create your first SEO-optimized blog post to get started</p>
                <Button onClick={handleNewPost}>
                  <Plus className="w-4 h-4 mr-2" />
                  Create First Post
                </Button>
              </>
            ) : (
              <>
                <Search className="w-16 h-16 mx-auto mb-4 text-muted-foreground" />
                <h3 className="text-xl font-semibold mb-2">No posts match your filters</h3>
                <p className="text-muted-foreground mb-4">Try adjusting your search or filter criteria</p>
                <Button variant="outline" onClick={clearFilters}>
                  <X className="w-4 h-4 mr-2" />
                  Clear All Filters
                </Button>
              </>
            )}
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-4">
          {filteredPosts.map((post) => (
            <Card key={post.id} className="hover-elevate" data-testid={`card-post-${post.id}`}>
              <CardHeader>
                <div className="flex items-start gap-4">
                  {/* Checkbox */}
                  <Checkbox 
                    checked={selectedPosts.has(post.id)}
                    onCheckedChange={() => toggleSelectPost(post.id)}
                    className="mt-1"
                    data-testid={`checkbox-post-${post.id}`}
                  />
                  
                  {/* Featured Image Thumbnail */}
                  {post.featuredImage && (
                    <div className="hidden sm:block w-24 h-16 rounded-lg overflow-hidden bg-muted flex-shrink-0">
                      <img 
                        src={post.featuredImage} 
                        alt={post.featuredImageAlt || ""}
                        className="w-full h-full object-cover"
                        loading="lazy"
                        onError={(e) => {
                          (e.target as HTMLImageElement).style.display = 'none';
                        }}
                      />
                    </div>
                  )}
                  
                  {/* Content */}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-2 flex-wrap">
                      <CardTitle className="text-lg truncate">{post.title}</CardTitle>
                      {post.published ? (
                        <Badge variant="default" className="bg-green-600">
                          <Eye className="w-3 h-3 mr-1" />
                          Published
                        </Badge>
                      ) : (
                        <Badge variant="secondary">
                          <EyeOff className="w-3 h-3 mr-1" />
                          Draft
                        </Badge>
                      )}
                      {post.featured && (
                        <Badge className="bg-[#C8A661] gap-1">
                          <Star className="w-3 h-3" />
                          Featured
                        </Badge>
                      )}
                      <Badge variant="outline">{post.category}</Badge>
                      {getSEOScoreBadge(post.seoScore)}
                    </div>
                    
                    <CardDescription className="line-clamp-2 mb-2">{post.excerpt}</CardDescription>
                    
                    <div className="flex items-center gap-4 text-xs text-muted-foreground flex-wrap">
                      <span className="flex items-center gap-1">
                        <Calendar className="h-3 w-3" />
                        {format(new Date(post.datePublished || post.createdAt), 'MMM d, yyyy')}
                      </span>
                      <span className="flex items-center gap-1">
                        <Eye className="h-3 w-3" />
                        {(post.views || 0).toLocaleString()} views
                      </span>
                      <span className="flex items-center gap-1" title="Qualifier leads from this post">
                        <MousePointerClick className="h-3 w-3 text-green-600" />
                        {(post.conversions || 0).toLocaleString()} leads
                      </span>
                      <span className="flex items-center gap-1" title="Organic traffic">
                        <TrendingUp className="h-3 w-3 text-blue-600" />
                        {(post.organicTraffic || 0).toLocaleString()} organic
                      </span>
                      {post.focusKeyphrases?.[0] && (
                        <span className="flex items-center gap-1">
                          <Search className="h-3 w-3" />
                          {post.focusKeyphrases[0]}
                        </span>
                      )}
                      <button 
                        onClick={() => copySlug(post.slug)}
                        className="flex items-center gap-1 hover:text-foreground transition-colors"
                      >
                        <Copy className="h-3 w-3" />
                        /blog/{post.slug}
                      </button>
                    </div>
                    
                    <div className="flex flex-wrap gap-1 mt-2">
                      {post.tags?.slice(0, 4).map((tag) => (
                        <Badge key={tag} variant="secondary" className="text-xs">
                          {tag}
                        </Badge>
                      ))}
                      {post.tags?.length > 4 && (
                        <Badge variant="secondary" className="text-xs">
                          +{post.tags.length - 4} more
                        </Badge>
                      )}
                    </div>
                  </div>
                  
                  {/* Actions */}
                  <div className="flex gap-2 flex-shrink-0">
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button variant="outline" size="icon" data-testid={`button-menu-${post.id}`} aria-label="More options">
                          <MoreHorizontal className="h-4 w-4" />
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end">
                        <DropdownMenuItem onClick={() => handleEdit(post)}>
                          <Pencil className="h-4 w-4 mr-2" />
                          Edit Post
                        </DropdownMenuItem>
                        <DropdownMenuItem onClick={() => togglePublishMutation.mutate({ id: post.id, published: !post.published })}>
                          {post.published ? (
                            <>
                              <EyeOff className="h-4 w-4 mr-2" />
                              Unpublish
                            </>
                          ) : (
                            <>
                              <Eye className="h-4 w-4 mr-2" />
                              Publish
                            </>
                          )}
                        </DropdownMenuItem>
                        <DropdownMenuItem onClick={() => window.open(`/blog/${post.slug}`, '_blank')}>
                          <ExternalLink className="h-4 w-4 mr-2" />
                          View Post
                        </DropdownMenuItem>
                        <DropdownMenuItem onClick={() => copySlug(post.slug)}>
                          <Copy className="h-4 w-4 mr-2" />
                          Copy URL
                        </DropdownMenuItem>
                        <DropdownMenuSeparator />
                        <DropdownMenuItem 
                          onClick={() => {
                            if (confirm('Are you sure you want to delete this post?')) {
                              deleteMutation.mutate(post.id);
                            }
                          }}
                          className="text-destructive"
                        >
                          <Trash2 className="h-4 w-4 mr-2" />
                          Delete
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                    <Button
                      variant="outline"
                      size="icon" aria-label="Edit"
                      onClick={() => handleEdit(post)}
                      data-testid={`button-edit-${post.id}`}
                    >
                      <Pencil className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              </CardHeader>
            </Card>
          ))}
        </div>
      )}

      {/* Editor Dialog with Premium Panel */}
      <Dialog open={isEditorOpen} onOpenChange={(open) => {
        if (!open) handleCancel();
      }}>
        <DialogContent className={`max-h-[95vh] overflow-hidden p-0 ${showPremiumPanel ? 'max-w-[95vw]' : 'max-w-7xl'}`}>
          <DialogTitle className="sr-only">Blog Post Editor</DialogTitle>
          <div className="flex h-[90vh]">
            {/* Main Editor */}
            <div className={`flex-1 overflow-y-auto p-6 ${showPremiumPanel ? 'border-r' : ''}`}>
              <BlogSEOEditor
                formData={formData}
                setFormData={setFormData}
                isEditing={!!editingPost}
                onSave={handleSave}
                onCancel={handleCancel}
                isSaving={createMutation.isPending || updateMutation.isPending}
              />
            </div>
            
            {/* Premium Analysis Panel */}
            {showPremiumPanel && (
              <div className="w-full max-w-[420px] flex-shrink-0 overflow-y-auto bg-gradient-to-b from-[#001F3F]/5 to-background">
                <div className="sticky top-0 z-10 bg-gradient-to-r from-[#001F3F] to-[#001F3F]/90 text-white p-4 flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Sparkles className="h-5 w-5 text-[#C8A661]" />
                    <span className="font-semibold">Premium Analysis</span>
                    <Badge className="bg-[#C8A661] text-[#001F3F] text-xs">PRO</Badge>
                  </div>
                  <Button 
                    variant="ghost" 
                    size="icon" aria-label="Next" 
                    onClick={() => setShowPremiumPanel(false)}
                    className="text-white hover:bg-white/20"
                    data-testid="button-close-premium-panel"
                  >
                    <ChevronRight className="h-4 w-4" />
                  </Button>
                </div>
                <div className="p-4">
                  <PremiumBlogAnalysis 
                    formData={formData}
                    setFormData={setFormData}
                    isEditing={!!editingPost}
                  />
                </div>
              </div>
            )}
            
            {/* Toggle Button when panel is hidden */}
            {!showPremiumPanel && (
              <Button
                variant="default"
                size="sm"
                onClick={() => setShowPremiumPanel(true)}
                className="absolute right-4 top-4 bg-gradient-to-r from-[#001F3F] to-[#C8A661] text-white gap-2"
                data-testid="button-show-premium-panel"
              >
                <Sparkles className="h-4 w-4" />
                Premium Analysis
                <ChevronLeft className="h-4 w-4" />
              </Button>
            )}
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
