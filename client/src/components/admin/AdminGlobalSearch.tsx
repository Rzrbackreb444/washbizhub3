import { useState, useEffect, useRef, useCallback } from "react";
import { useQuery } from "@tanstack/react-query";
import { useLocation } from "wouter";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import { 
  Search, FileText, Users, ShoppingBag, BookOpen, Mail, 
  Building2, Wrench, MessageSquare, X, ArrowRight, Loader2 
} from "lucide-react";

interface SearchResult {
  id: string;
  type: 'blog_post' | 'user' | 'listing' | 'course' | 'subscriber' | 'equipment' | 'service' | 'topic';
  title: string;
  subtitle?: string;
  href: string;
  status?: string;
}

interface AdminGlobalSearchProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

const typeConfig: Record<string, { icon: any; color: string; label: string }> = {
  blog_post: { icon: FileText, color: 'text-purple-500', label: 'Blog' },
  user: { icon: Users, color: 'text-blue-500', label: 'User' },
  listing: { icon: Building2, color: 'text-[#C8A661]', label: 'Listing' },
  course: { icon: BookOpen, color: 'text-yellow-500', label: 'Course' },
  subscriber: { icon: Mail, color: 'text-green-500', label: 'Subscriber' },
  equipment: { icon: Wrench, color: 'text-red-500', label: 'Equipment' },
  service: { icon: ShoppingBag, color: 'text-pink-500', label: 'Service' },
  topic: { icon: MessageSquare, color: 'text-indigo-500', label: 'Topic' },
};

export function AdminGlobalSearch({ open, onOpenChange }: AdminGlobalSearchProps) {
  const [, setLocation] = useLocation();
  const [query, setQuery] = useState("");
  const [debouncedQuery, setDebouncedQuery] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);
  const [selectedIndex, setSelectedIndex] = useState(0);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedQuery(query);
    }, 300);
    return () => clearTimeout(timer);
  }, [query]);

  useEffect(() => {
    if (open && inputRef.current) {
      setTimeout(() => inputRef.current?.focus(), 100);
    }
    if (!open) {
      setQuery("");
      setSelectedIndex(0);
    }
  }, [open]);

  const { data: results = [], isLoading } = useQuery<SearchResult[]>({
    queryKey: ['/api/admin/search', debouncedQuery],
    enabled: debouncedQuery.length >= 2,
    queryFn: async () => {
      const res = await fetch(`/api/admin/search?q=${encodeURIComponent(debouncedQuery)}`, {
        credentials: 'include'
      });
      if (!res.ok) return [];
      return res.json();
    },
  });

  const handleKeyDown = useCallback((e: React.KeyboardEvent) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setSelectedIndex(i => Math.min(i + 1, results.length - 1));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setSelectedIndex(i => Math.max(i - 1, 0));
    } else if (e.key === 'Enter' && results[selectedIndex]) {
      e.preventDefault();
      setLocation(results[selectedIndex].href);
      onOpenChange(false);
    } else if (e.key === 'Escape') {
      onOpenChange(false);
    }
  }, [results, selectedIndex, setLocation, onOpenChange]);

  const navigateTo = (href: string) => {
    setLocation(href);
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[600px] p-0 gap-0">
        <DialogHeader className="p-4 pb-0">
          <DialogTitle className="sr-only">Search</DialogTitle>
        </DialogHeader>
        
        <div className="flex items-center gap-2 px-4 pb-4 border-b">
          <Search className="w-5 h-5 text-muted-foreground" />
          <Input
            ref={inputRef}
            placeholder="Search users, posts, listings, courses..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={handleKeyDown}
            className="border-0 focus-visible:ring-0 text-base"
            data-testid="input-admin-search"
          />
          {query && (
            <button onClick={() => setQuery("")} className="text-muted-foreground hover:text-foreground">
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        <ScrollArea className="max-h-[400px]">
          {isLoading && (
            <div className="flex items-center justify-center py-8">
              <Loader2 className="w-6 h-6 animate-spin text-muted-foreground" />
            </div>
          )}

          {!isLoading && debouncedQuery.length >= 2 && results.length === 0 && (
            <div className="py-8 text-center text-muted-foreground">
              No results found for "{debouncedQuery}"
            </div>
          )}

          {!isLoading && debouncedQuery.length < 2 && (
            <div className="py-8 text-center text-muted-foreground">
              Type at least 2 characters to search
            </div>
          )}

          {results.length > 0 && (
            <div className="p-2">
              {results.map((result, index) => {
                const config = typeConfig[result.type] || typeConfig.blog_post;
                const Icon = config.icon;
                
                return (
                  <button
                    key={`${result.type}-${result.id}`}
                    onClick={() => navigateTo(result.href)}
                    className={`w-full flex items-center gap-3 p-3 rounded-md text-left transition-colors ${
                      index === selectedIndex ? 'bg-accent' : 'hover:bg-accent/50'
                    }`}
                    data-testid={`search-result-${result.type}-${result.id}`}
                  >
                    <div className={`p-2 rounded-md bg-background border ${config.color}`}>
                      <Icon className="w-4 h-4" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="font-medium truncate">{result.title}</div>
                      {result.subtitle && (
                        <div className="text-sm text-muted-foreground truncate">{result.subtitle}</div>
                      )}
                    </div>
                    <Badge variant="outline" className="shrink-0">
                      {config.label}
                    </Badge>
                    {result.status && (
                      <Badge 
                        variant={result.status === 'published' || result.status === 'active' ? 'default' : 'secondary'}
                        className="shrink-0"
                      >
                        {result.status}
                      </Badge>
                    )}
                    <ArrowRight className="w-4 h-4 text-muted-foreground shrink-0" />
                  </button>
                );
              })}
            </div>
          )}
        </ScrollArea>

        <div className="flex items-center justify-between px-4 py-2 border-t bg-muted/30 text-xs text-muted-foreground">
          <div className="flex gap-2">
            <kbd className="px-1.5 py-0.5 bg-background border rounded">↑↓</kbd>
            <span>Navigate</span>
          </div>
          <div className="flex gap-2">
            <kbd className="px-1.5 py-0.5 bg-background border rounded">Enter</kbd>
            <span>Select</span>
          </div>
          <div className="flex gap-2">
            <kbd className="px-1.5 py-0.5 bg-background border rounded">Esc</kbd>
            <span>Close</span>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}

export function useAdminSearch() {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === 'k') {
        e.preventDefault();
        setOpen(true);
      }
    };
    
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, []);

  return { open, setOpen };
}
