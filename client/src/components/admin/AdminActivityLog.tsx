import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useState } from "react";
import { formatDistanceToNow } from "date-fns";
import { 
  Activity, User, FileText, ShoppingBag, Trash2, Edit, 
  Plus, Eye, Archive, Upload, Download, RefreshCw, Filter
} from "lucide-react";

interface ActivityLogEntry {
  id: string;
  type: string;
  description: string;
  userId: string | null;
  email: string | null;
  metadata: Record<string, any>;
  createdAt: string;
}

const actionIcons: Record<string, any> = {
  user_signup: User,
  user_update: Edit,
  user_delete: Trash2,
  blog_create: Plus,
  blog_update: Edit,
  blog_publish: Upload,
  blog_delete: Trash2,
  listing_create: Plus,
  listing_update: Edit,
  listing_delete: Trash2,
  export: Download,
  import: Upload,
  view: Eye,
  archive: Archive,
};

const actionColors: Record<string, string> = {
  create: 'bg-green-500/10 text-green-500 border-green-500/20',
  update: 'bg-blue-500/10 text-blue-500 border-blue-500/20',
  delete: 'bg-red-500/10 text-red-500 border-red-500/20',
  publish: 'bg-purple-500/10 text-purple-500 border-purple-500/20',
  archive: 'bg-[#C8A661]/10 text-[#C8A661] border-[#C8A661]/20',
  export: 'bg-cyan-500/10 text-cyan-500 border-cyan-500/20',
  signup: 'bg-emerald-500/10 text-emerald-500 border-emerald-500/20',
};

export function AdminActivityLog() {
  const [filter, setFilter] = useState("all");
  const [limit, setLimit] = useState(50);

  const { data: activities = [], isLoading, refetch } = useQuery<ActivityLogEntry[]>({
    queryKey: ['/api/admin/activity-log', filter, limit],
    queryFn: async () => {
      const params = new URLSearchParams({ limit: limit.toString() });
      if (filter !== 'all') params.set('type', filter);
      const res = await fetch(`/api/admin/activity-log?${params}`, { credentials: 'include' });
      if (!res.ok) return [];
      return res.json();
    },
  });

  const getActionColor = (type: string) => {
    for (const [key, color] of Object.entries(actionColors)) {
      if (type.includes(key)) return color;
    }
    return 'bg-muted text-muted-foreground';
  };

  const getIcon = (type: string) => {
    const Icon = actionIcons[type] || Activity;
    return Icon;
  };

  return (
    <Card>
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <div>
            <CardTitle className="flex items-center gap-2">
              <Activity className="w-5 h-5" />
              Activity Log
            </CardTitle>
            <CardDescription>Recent actions across the platform</CardDescription>
          </div>
          <div className="flex items-center gap-2">
            <Select value={filter} onValueChange={setFilter}>
              <SelectTrigger className="w-[150px]" data-testid="select-activity-filter">
                <Filter className="w-4 h-4 mr-2" />
                <SelectValue placeholder="Filter" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Activity</SelectItem>
                <SelectItem value="user">Users</SelectItem>
                <SelectItem value="blog">Blog Posts</SelectItem>
                <SelectItem value="listing">Listings</SelectItem>
                <SelectItem value="purchase">Purchases</SelectItem>
                <SelectItem value="subscription">Subscriptions</SelectItem>
              </SelectContent>
            </Select>
            <Button variant="outline" size="icon" aria-label="Refresh" onClick={() => refetch()} data-testid="button-refresh-activity">
              <RefreshCw className="w-4 h-4" />
            </Button>
          </div>
        </div>
      </CardHeader>
      <CardContent>
        <ScrollArea className="h-[400px] pr-4">
          {isLoading ? (
            <div className="flex items-center justify-center py-8">
              <RefreshCw className="w-6 h-6 animate-spin text-muted-foreground" />
            </div>
          ) : activities.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground">
              No activity recorded yet
            </div>
          ) : (
            <div className="space-y-3">
              {activities.map((activity) => {
                const Icon = getIcon(activity.type);
                const colorClass = getActionColor(activity.type);
                
                return (
                  <div 
                    key={activity.id}
                    className="flex items-start gap-3 p-3 rounded-md border bg-card hover:bg-accent/30 transition-colors"
                    data-testid={`activity-log-${activity.id}`}
                  >
                    <div className={`p-2 rounded-md border ${colorClass}`}>
                      <Icon className="w-4 h-4" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium">{activity.description}</p>
                      <div className="flex items-center gap-2 mt-1">
                        {activity.email && (
                          <Badge variant="outline" className="text-xs">
                            {activity.email}
                          </Badge>
                        )}
                        <span className="text-xs text-muted-foreground">
                          {formatDistanceToNow(new Date(activity.createdAt), { addSuffix: true })}
                        </span>
                      </div>
                    </div>
                    <Badge variant="secondary" className="shrink-0 text-xs">
                      {activity.type.replace(/_/g, ' ')}
                    </Badge>
                  </div>
                );
              })}
            </div>
          )}
        </ScrollArea>
        
        {activities.length >= limit && (
          <div className="mt-4 text-center">
            <Button 
              variant="outline" 
              onClick={() => setLimit(l => l + 50)}
              data-testid="button-load-more-activity"
            >
              Load More
            </Button>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
