import { useState, useEffect } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import {
  Download, FileSpreadsheet, FolderOpen, Loader2, CheckCircle2,
  AlertTriangle, Database, FileText, ArrowRight, ExternalLink,
  RefreshCw,
} from "lucide-react";

interface ExportPreview {
  success: boolean;
  summary: {
    totalPosts: number;
    published: number;
    draft: number;
    archived: number;
    categories: { name: string; count: number }[];
  };
}

interface ExportProgress {
  status: "idle" | "running" | "complete" | "error";
  total: number;
  processed: number;
  folderId?: string;
  folderUrl?: string;
  spreadsheetUrl?: string;
  error?: string;
  startedAt?: string;
  completedAt?: string;
}

export default function AdminExport() {
  const { toast } = useToast();
  const [polling, setPolling] = useState(false);

  const { data: preview, isLoading: previewLoading } = useQuery<ExportPreview>({
    queryKey: ["/api/google/bulk-export/preview"],
  });

  const { data: progressData, refetch: refetchProgress } = useQuery<{ success: boolean; progress: ExportProgress }>({
    queryKey: ["/api/google/bulk-export/progress"],
    refetchInterval: polling ? 2000 : false,
  });

  const progress = progressData?.progress;

  useEffect(() => {
    if (progress?.status === "complete" || progress?.status === "error") {
      setPolling(false);
    }
  }, [progress?.status]);

  const sheetsExport = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("POST", "/api/google/bulk-export/to-sheets");
      return res.json();
    },
    onSuccess: (data) => {
      toast({ title: "Export Complete", description: `${data.totalExported} posts exported to Google Sheets` });
      if (data.spreadsheetUrl) {
        window.open(data.spreadsheetUrl, "_blank");
      }
      refetchProgress();
    },
    onError: (err: any) => {
      toast({ title: "Export Failed", description: err.message, variant: "destructive" });
    },
  });

  const driveExport = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("POST", "/api/google/bulk-export/to-drive", { includeContent: true });
      return res.json();
    },
    onSuccess: () => {
      setPolling(true);
      toast({ title: "Export Started", description: "Blog posts are being uploaded to Google Drive. This may take a few minutes." });
    },
    onError: (err: any) => {
      toast({ title: "Export Failed", description: err.message, variant: "destructive" });
    },
  });

  const summary = preview?.summary;
  const isExporting = sheetsExport.isPending || driveExport.isPending || progress?.status === "running";
  const progressPercent = progress?.total ? Math.round((progress.processed / progress.total) * 100) : 0;

  return (
    <div className="min-h-screen bg-[#09152B]">
      <div className="max-w-4xl mx-auto px-4 py-8">
        <div className="mb-8">
          <h1 className="text-2xl font-bold text-white mb-2">Export to Google</h1>
          <p className="text-white/50 text-sm">
            Export all your blogs and content from WashBizHub to Google Drive and Google Sheets.
          </p>
        </div>

        {previewLoading ? (
          <Card className="bg-white/[0.04] border-white/[0.06]">
            <CardContent className="p-8 text-center">
              <Loader2 className="w-8 h-8 animate-spin text-[#C8A661] mx-auto mb-3" />
              <p className="text-white/40">Loading content summary...</p>
            </CardContent>
          </Card>
        ) : summary ? (
          <>
            <Card className="bg-white/[0.04] border-white/[0.06] mb-6">
              <CardHeader>
                <CardTitle className="text-white flex items-center gap-2">
                  <Database className="w-5 h-5 text-[#C8A661]" />
                  Content Summary
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mb-6">
                  <div className="bg-white/[0.04] rounded-lg p-3 border border-white/[0.06]">
                    <p className="text-2xl font-bold text-white">{summary.totalPosts}</p>
                    <p className="text-xs text-white/40">Total Posts</p>
                  </div>
                  <div className="bg-white/[0.04] rounded-lg p-3 border border-white/[0.06]">
                    <p className="text-2xl font-bold text-green-400">{summary.published}</p>
                    <p className="text-xs text-white/40">Published</p>
                  </div>
                  <div className="bg-white/[0.04] rounded-lg p-3 border border-white/[0.06]">
                    <p className="text-2xl font-bold text-yellow-400">{summary.draft}</p>
                    <p className="text-xs text-white/40">Drafts</p>
                  </div>
                  <div className="bg-white/[0.04] rounded-lg p-3 border border-white/[0.06]">
                    <p className="text-2xl font-bold text-white/40">{summary.categories.length}</p>
                    <p className="text-xs text-white/40">Categories</p>
                  </div>
                </div>
                <div className="space-y-1.5">
                  <p className="text-xs font-semibold text-white/50 uppercase tracking-wider mb-2">By Category</p>
                  <div className="flex flex-wrap gap-1.5">
                    {summary.categories.map(cat => (
                      <Badge key={cat.name} variant="outline" className="text-white/60 border-white/10 no-default-hover-elevate no-default-active-elevate">
                        {cat.name.replace(/_/g, " ")} ({cat.count})
                      </Badge>
                    ))}
                  </div>
                </div>
              </CardContent>
            </Card>

            {progress?.status === "running" && (
              <Card className="bg-[#C8A661]/10 border-[#C8A661]/20 mb-6">
                <CardContent className="p-6">
                  <div className="flex items-center gap-3 mb-3">
                    <Loader2 className="w-5 h-5 animate-spin text-[#C8A661]" />
                    <span className="text-white font-semibold">Exporting to Google Drive...</span>
                  </div>
                  <Progress value={progressPercent} className="h-2 mb-2" />
                  <p className="text-xs text-white/50">
                    {progress.processed} of {progress.total} posts ({progressPercent}%)
                  </p>
                </CardContent>
              </Card>
            )}

            {progress?.status === "complete" && (progress.folderUrl || progress.spreadsheetUrl) && (
              <Card className="bg-green-500/10 border-green-500/20 mb-6">
                <CardContent className="p-6">
                  <div className="flex items-center gap-3 mb-3">
                    <CheckCircle2 className="w-5 h-5 text-green-400" />
                    <span className="text-white font-semibold">Export Complete</span>
                  </div>
                  <p className="text-sm text-white/60 mb-3">
                    {progress.processed} posts exported successfully.
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {progress.folderUrl && (
                      <Button
                        size="sm"
                        onClick={() => window.open(progress.folderUrl, "_blank")}
                        className="bg-[#C8A661] text-[#0A1628]"
                        data-testid="button-open-drive-folder"
                      >
                        <FolderOpen className="w-4 h-4 mr-1" /> Open in Google Drive
                        <ExternalLink className="w-3 h-3 ml-1" />
                      </Button>
                    )}
                    {progress.spreadsheetUrl && (
                      <Button
                        size="sm"
                        onClick={() => window.open(progress.spreadsheetUrl, "_blank")}
                        className="bg-[#C8A661] text-[#0A1628]"
                        data-testid="button-open-sheets"
                      >
                        <FileSpreadsheet className="w-4 h-4 mr-1" /> Open Spreadsheet
                        <ExternalLink className="w-3 h-3 ml-1" />
                      </Button>
                    )}
                  </div>
                </CardContent>
              </Card>
            )}

            {progress?.status === "error" && (
              <Card className="bg-red-500/10 border-red-500/20 mb-6">
                <CardContent className="p-6">
                  <div className="flex items-center gap-3 mb-2">
                    <AlertTriangle className="w-5 h-5 text-red-400" />
                    <span className="text-white font-semibold">Export Failed</span>
                  </div>
                  <p className="text-sm text-red-300/70">{progress.error}</p>
                </CardContent>
              </Card>
            )}

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <Card className="bg-white/[0.04] border-white/[0.06]">
                <CardHeader>
                  <CardTitle className="text-white flex items-center gap-2 text-lg">
                    <FileSpreadsheet className="w-5 h-5 text-green-400" />
                    Export to Google Sheets
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-sm text-white/50 mb-4">
                    Creates one spreadsheet with all {summary.totalPosts} blog posts — titles, slugs, categories, SEO metadata, dates, views, and content previews. Opens instantly when done.
                  </p>
                  <ul className="space-y-1.5 mb-6 text-xs text-white/40">
                    <li className="flex items-center gap-2"><CheckCircle2 className="w-3 h-3 text-green-400 shrink-0" /> All metadata in sortable columns</li>
                    <li className="flex items-center gap-2"><CheckCircle2 className="w-3 h-3 text-green-400 shrink-0" /> Branded header formatting</li>
                    <li className="flex items-center gap-2"><CheckCircle2 className="w-3 h-3 text-green-400 shrink-0" /> Content preview (first 5,000 chars per post)</li>
                    <li className="flex items-center gap-2"><CheckCircle2 className="w-3 h-3 text-green-400 shrink-0" /> Completes in under 30 seconds</li>
                  </ul>
                  <Button
                    onClick={() => sheetsExport.mutate()}
                    disabled={isExporting}
                    className="w-full bg-green-600 text-white font-bold"
                    data-testid="button-export-sheets"
                  >
                    {sheetsExport.isPending ? (
                      <><Loader2 className="w-4 h-4 mr-2 animate-spin" /> Exporting...</>
                    ) : (
                      <><FileSpreadsheet className="w-4 h-4 mr-2" /> Export All to Sheets</>
                    )}
                  </Button>
                </CardContent>
              </Card>

              <Card className="bg-white/[0.04] border-white/[0.06]">
                <CardHeader>
                  <CardTitle className="text-white flex items-center gap-2 text-lg">
                    <FolderOpen className="w-5 h-5 text-blue-400" />
                    Export to Google Drive
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-sm text-white/50 mb-4">
                    Creates a folder in your Google Drive with {summary.totalPosts} posts as individual Google Docs, organized by category. Full content included.
                  </p>
                  <ul className="space-y-1.5 mb-6 text-xs text-white/40">
                    <li className="flex items-center gap-2"><CheckCircle2 className="w-3 h-3 text-blue-400 shrink-0" /> Each post becomes a Google Doc</li>
                    <li className="flex items-center gap-2"><CheckCircle2 className="w-3 h-3 text-blue-400 shrink-0" /> Organized in category folders</li>
                    <li className="flex items-center gap-2"><CheckCircle2 className="w-3 h-3 text-blue-400 shrink-0" /> Full HTML content preserved</li>
                    <li className="flex items-center gap-2"><CheckCircle2 className="w-3 h-3 text-blue-400 shrink-0" /> Runs in background with live progress</li>
                  </ul>
                  <Button
                    onClick={() => driveExport.mutate()}
                    disabled={isExporting}
                    className="w-full bg-blue-600 text-white font-bold"
                    data-testid="button-export-drive"
                  >
                    {driveExport.isPending || progress?.status === "running" ? (
                      <><Loader2 className="w-4 h-4 mr-2 animate-spin" /> Exporting...</>
                    ) : (
                      <><FolderOpen className="w-4 h-4 mr-2" /> Export All to Drive</>
                    )}
                  </Button>
                </CardContent>
              </Card>
            </div>

            <Card className="bg-white/[0.04] border-white/[0.06] mt-6">
              <CardContent className="p-4">
                <p className="text-xs text-white/30 leading-relaxed">
                  Exports use the Google account connected to this platform. Blog content includes titles, full HTML content, metadata, SEO tags, categories, and publication dates. Google Sheets export includes a content preview (first 5,000 characters). Google Drive export includes the complete content as formatted Google Docs.
                </p>
              </CardContent>
            </Card>
          </>
        ) : (
          <Card className="bg-white/[0.04] border-white/[0.06]">
            <CardContent className="p-8 text-center">
              <AlertTriangle className="w-8 h-8 text-yellow-400 mx-auto mb-3" />
              <p className="text-white/60">Could not load content summary. Make sure you're logged in as an admin.</p>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
}
