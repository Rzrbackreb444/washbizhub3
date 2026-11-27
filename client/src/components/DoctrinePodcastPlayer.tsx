import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Loader2, Headphones, Sparkles, Download, AlertTriangle } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/hooks/useAuth";

interface PodcastInfo {
  ok: boolean;
  status: "ready" | "generating" | "missing" | "error";
  audioUrl?: string;
  durationSec?: number;
  voice?: string;
  generatedAt?: string;
  error?: string;
}

interface Props {
  chapterId: string;
  chapterTitle: string;
  chapterSubtitle: string;
  content: string;
  keyTakeaways: string[];
}

export function DoctrinePodcastPlayer({ chapterId, chapterTitle, chapterSubtitle, content, keyTakeaways }: Props) {
  const [info, setInfo] = useState<PodcastInfo | null>(null);
  const [generating, setGenerating] = useState(false);
  const { toast } = useToast();
  const { user } = useAuth();
  const isAdmin = (user as any)?.isAdmin === true;

  const refresh = async () => {
    try {
      const res = await fetch(`/api/doctrine/podcast/${encodeURIComponent(chapterId)}`);
      const data: PodcastInfo = await res.json();
      setInfo(data);
    } catch (e: any) {
      setInfo({ ok: false, status: "error", error: e?.message || "Network error" });
    }
  };

  useEffect(() => { refresh(); }, [chapterId]);

  const generate = async () => {
    setGenerating(true);
    try {
      const res = await fetch(`/api/doctrine/podcast/${encodeURIComponent(chapterId)}/generate`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ chapterTitle, chapterSubtitle, content, keyTakeaways }),
      });
      const data: PodcastInfo = await res.json();
      if (!res.ok || !data.ok) throw new Error(data?.error || "Generation failed");
      setInfo(data);
      toast({ title: "Episode ready", description: "Audio generated and saved." });
    } catch (e: any) {
      toast({ title: "Could not generate", description: e?.message || "Try again.", variant: "destructive" });
    } finally {
      setGenerating(false);
    }
  };

  if (!info) {
    return (
      <Card className="bg-card/50 border-border/50">
        <CardContent className="p-4 flex items-center gap-2 text-sm text-muted-foreground">
          <Loader2 className="h-4 w-4 animate-spin" /> Checking for podcast episode…
        </CardContent>
      </Card>
    );
  }

  if (info.status === "ready" && info.audioUrl) {
    return (
      <Card className="bg-card/50 border-border/50" data-testid="card-podcast-player">
        <CardContent className="p-4">
          <div className="flex items-center justify-between gap-3 mb-3">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-md bg-primary/15 text-primary flex items-center justify-center">
                <Headphones className="h-4 w-4" />
              </div>
              <div>
                <div className="text-sm font-bold">Listen to this chapter</div>
                <div className="text-xs text-muted-foreground">
                  Doctrine Audio — {info.durationSec ? `${Math.round(info.durationSec / 60)} min` : "audio episode"}
                </div>
              </div>
            </div>
            <a href={info.audioUrl} download={`doctrine-${chapterId}.mp3`}>
              <Button size="sm" variant="ghost" data-testid="button-download-podcast">
                <Download className="h-4 w-4" />
              </Button>
            </a>
          </div>
          <audio controls className="w-full" data-testid="audio-podcast" preload="none">
            <source src={info.audioUrl} type="audio/mpeg" />
            Your browser does not support audio playback.
          </audio>
        </CardContent>
      </Card>
    );
  }

  if (info.status === "generating") {
    return (
      <Card className="bg-card/50 border-border/50" data-testid="card-podcast-generating">
        <CardContent className="p-4 flex items-center gap-2 text-sm text-muted-foreground">
          <Loader2 className="h-4 w-4 animate-spin" /> Episode is generating in the background — check back in ~1 minute.
        </CardContent>
      </Card>
    );
  }

  // status === "missing" or "error"
  return (
    <Card className="bg-card/50 border-dashed border-border" data-testid="card-podcast-missing">
      <CardContent className="p-4">
        <div className="flex items-start gap-3">
          <div className="w-8 h-8 rounded-md bg-muted text-muted-foreground flex items-center justify-center shrink-0">
            <Headphones className="h-4 w-4" />
          </div>
          <div className="flex-1 min-w-0">
            <div className="text-sm font-semibold">Audio episode coming soon</div>
            <p className="text-xs text-muted-foreground mt-0.5">
              Listen to <span className="font-medium">{chapterTitle}</span> while you drive.
            </p>
            {info.status === "error" && info.error && (
              <p className="text-xs text-amber-500 mt-1 flex items-center gap-1">
                <AlertTriangle className="h-3 w-3" /> {info.error}
              </p>
            )}
            {isAdmin && (
              <Button
                size="sm"
                className="mt-3"
                onClick={generate}
                disabled={generating}
                data-testid="button-generate-podcast"
              >
                {generating ? <Loader2 className="h-3.5 w-3.5 mr-1.5 animate-spin" /> : <Sparkles className="h-3.5 w-3.5 mr-1.5" />}
                {generating ? "Generating…" : "Generate episode (admin)"}
              </Button>
            )}
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
