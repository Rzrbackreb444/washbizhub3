import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "@/components/ui/dialog";
import { useToast } from "@/hooks/use-toast";
import { 
  Clock, History, RefreshCcw, Eye, Check, ChevronRight, 
  FileText, User, Calendar, Undo2
} from "lucide-react";
import { formatDistanceToNow, format } from "date-fns";

interface Version {
  id: string;
  title: string;
  content: string;
  createdAt: Date;
  author: string;
  wordCount: number;
  changeType: "create" | "edit" | "auto-save" | "restore";
  changeDescription?: string;
}

interface VersionHistoryProps {
  blogId?: string;
  versions?: Version[];
  onRestore?: (version: Version) => void;
}

const DEMO_VERSIONS: Version[] = [
  {
    id: "v5",
    title: "How to Buy a Laundromat: Complete Guide 2025",
    content: "Full article content here...",
    createdAt: new Date(Date.now() - 1000 * 60 * 30),
    author: "AI Assistant",
    wordCount: 2450,
    changeType: "edit",
    changeDescription: "Added FAQ section and improved SEO",
  },
  {
    id: "v4",
    title: "How to Buy a Laundromat: Complete Guide 2025",
    content: "Previous version content...",
    createdAt: new Date(Date.now() - 1000 * 60 * 60 * 2),
    author: "AI Assistant",
    wordCount: 2100,
    changeType: "auto-save",
    changeDescription: "Auto-saved while editing",
  },
  {
    id: "v3",
    title: "How to Buy a Laundromat: Complete Guide",
    content: "Earlier version content...",
    createdAt: new Date(Date.now() - 1000 * 60 * 60 * 24),
    author: "AI Assistant",
    wordCount: 1850,
    changeType: "edit",
    changeDescription: "Updated title for 2025",
  },
  {
    id: "v2",
    title: "Buying a Laundromat Guide",
    content: "Initial content...",
    createdAt: new Date(Date.now() - 1000 * 60 * 60 * 48),
    author: "AI Assistant",
    wordCount: 1500,
    changeType: "edit",
    changeDescription: "Major content expansion",
  },
  {
    id: "v1",
    title: "Buying a Laundromat Guide",
    content: "First draft content...",
    createdAt: new Date(Date.now() - 1000 * 60 * 60 * 72),
    author: "AI Assistant",
    wordCount: 800,
    changeType: "create",
    changeDescription: "Initial creation",
  },
];

export function VersionHistory({ blogId, versions = DEMO_VERSIONS, onRestore }: VersionHistoryProps) {
  const { toast } = useToast();
  const [selectedVersion, setSelectedVersion] = useState<Version | null>(null);
  const [previewOpen, setPreviewOpen] = useState(false);
  const [restoreConfirmOpen, setRestoreConfirmOpen] = useState(false);

  const handleRestore = () => {
    if (selectedVersion && onRestore) {
      onRestore(selectedVersion);
      toast({
        title: "Version Restored",
        description: `Restored to version from ${formatDistanceToNow(selectedVersion.createdAt, { addSuffix: true })}`,
      });
    }
    setRestoreConfirmOpen(false);
    setSelectedVersion(null);
  };

  const getChangeTypeBadge = (type: Version["changeType"]) => {
    switch (type) {
      case "create":
        return <Badge className="bg-green-500/10 text-green-600 border-green-200">Created</Badge>;
      case "edit":
        return <Badge className="bg-blue-500/10 text-blue-600 border-blue-200">Edited</Badge>;
      case "auto-save":
        return <Badge variant="outline">Auto-saved</Badge>;
      case "restore":
        return <Badge className="bg-purple-500/10 text-purple-600 border-purple-200">Restored</Badge>;
    }
  };

  return (
    <>
      <Card className="border shadow-sm overflow-hidden">
        <div className="h-1 bg-[#C8A661]" />
        <CardHeader>
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 rounded-lg bg-[#0A1628] flex items-center justify-center">
              <History className="h-5 w-5 text-[#C8A661]" />
            </div>
            <div>
              <CardTitle>Version History</CardTitle>
              <CardDescription>Track changes and restore previous versions</CardDescription>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          {versions.length === 0 ? (
            <div className="text-center py-12 text-muted-foreground">
              <History className="h-12 w-12 mx-auto mb-4 opacity-20" />
              <p>No version history yet</p>
              <p className="text-sm">Versions will be saved as you edit</p>
            </div>
          ) : (
            <ScrollArea className="h-[400px] pr-4">
              <div className="space-y-4">
                {versions.map((version, index) => (
                  <div
                    key={version.id}
                    className={`relative flex items-start gap-4 p-4 rounded-lg border transition-colors hover:bg-muted/50 ${
                      index === 0 ? 'border-[#C8A661]/50 bg-[#C8A661]/5' : ''
                    }`}
                  >
                    <div className="flex flex-col items-center">
                      <div className={`w-10 h-10 rounded-full flex items-center justify-center ${
                        index === 0 ? 'bg-[#C8A661]/20' : 'bg-muted'
                      }`}>
                        <FileText className={`w-4 h-4 ${index === 0 ? 'text-[#C8A661]' : 'text-muted-foreground'}`} />
                      </div>
                      {index < versions.length - 1 && (
                        <div className="w-0.5 flex-1 bg-border mt-2" />
                      )}
                    </div>

                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-1 flex-wrap">
                        {index === 0 && (
                          <Badge className="bg-[#C8A661]">Current</Badge>
                        )}
                        {getChangeTypeBadge(version.changeType)}
                        <span className="text-xs text-muted-foreground">
                          {formatDistanceToNow(version.createdAt, { addSuffix: true })}
                        </span>
                      </div>
                      
                      <h4 className="font-medium text-sm truncate">{version.title}</h4>
                      
                      {version.changeDescription && (
                        <p className="text-xs text-muted-foreground mt-1">{version.changeDescription}</p>
                      )}

                      <div className="flex items-center gap-4 mt-2 text-xs text-muted-foreground">
                        <span className="flex items-center gap-1">
                          <User className="w-3 h-3" />
                          {version.author}
                        </span>
                        <span className="flex items-center gap-1">
                          <FileText className="w-3 h-3" />
                          {version.wordCount.toLocaleString()} words
                        </span>
                        <span className="flex items-center gap-1">
                          <Calendar className="w-3 h-3" />
                          {format(version.createdAt, "MMM d, h:mm a")}
                        </span>
                      </div>
                    </div>

                    <div className="flex gap-2">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => {
                          setSelectedVersion(version);
                          setPreviewOpen(true);
                        }}
                        data-testid={`button-preview-${version.id}`}
                      >
                        <Eye className="w-3 h-3 mr-1" />
                        Preview
                      </Button>
                      {index > 0 && (
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => {
                            setSelectedVersion(version);
                            setRestoreConfirmOpen(true);
                          }}
                          data-testid={`button-restore-${version.id}`}
                        >
                          <Undo2 className="w-3 h-3 mr-1" />
                          Restore
                        </Button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </ScrollArea>
          )}
        </CardContent>
      </Card>

      <Dialog open={previewOpen} onOpenChange={setPreviewOpen}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>{selectedVersion?.title}</DialogTitle>
            <DialogDescription>
              Version from {selectedVersion && formatDistanceToNow(selectedVersion.createdAt, { addSuffix: true })}
            </DialogDescription>
          </DialogHeader>
          <ScrollArea className="h-[400px] border rounded-lg p-4">
            <div className="prose prose-sm max-w-none">
              <p className="text-muted-foreground">
                {selectedVersion?.content || "Content preview would appear here..."}
              </p>
            </div>
          </ScrollArea>
          <DialogFooter>
            <Button variant="outline" onClick={() => setPreviewOpen(false)}>
              Close
            </Button>
            {selectedVersion && versions.indexOf(selectedVersion) > 0 && (
              <Button 
                onClick={() => {
                  setPreviewOpen(false);
                  setRestoreConfirmOpen(true);
                }}
                className="bg-[#C8A661] hover:bg-[#B8964D]"
              >
                <Undo2 className="w-4 h-4 mr-2" />
                Restore This Version
              </Button>
            )}
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={restoreConfirmOpen} onOpenChange={setRestoreConfirmOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Restore Version?</DialogTitle>
            <DialogDescription>
              This will restore the content from {selectedVersion && formatDistanceToNow(selectedVersion.createdAt, { addSuffix: true })}.
              Your current version will be saved in the history.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setRestoreConfirmOpen(false)}>
              Cancel
            </Button>
            <Button onClick={handleRestore} className="bg-[#C8A661] hover:bg-[#B8964D]">
              <Check className="w-4 h-4 mr-2" />
              Confirm Restore
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
