// Doctrine Academy podcast generator — ElevenLabs TTS + Object Storage.
// Single-voice narration of chapter content. Cached per chapter.

import { createHash } from "crypto";
import { db } from "./db";
import { doctrinePodcastEpisodes } from "@shared/schema";
import { eq } from "drizzle-orm";
import { objectStorageClient } from "./objectStorage";

const ELEVENLABS_API_BASE = "https://api.elevenlabs.io/v1";
// Adam — calm, clear male narrator (well-known stable ElevenLabs voice id)
const DEFAULT_VOICE_ID = "pNInz6obpgDQGcFmaJgB";
const DEFAULT_VOICE_NAME = "Adam (ElevenLabs)";
const DEFAULT_MODEL = "eleven_turbo_v2_5";

const inFlight = new Set<string>();

function buildScript(chapterTitle: string, chapterSubtitle: string, content: string, keyTakeaways: string[], maxChars = 4500): string {
  // Strip markdown noise — TTS reads best from clean prose.
  const cleaned = (content || "")
    .replace(/```[\s\S]*?```/g, " ") // code blocks
    .replace(/!\[[^\]]*\]\([^)]+\)/g, " ") // images
    .replace(/\[([^\]]+)\]\([^)]+\)/g, "$1") // links → text
    .replace(/^#{1,6}\s+/gm, "") // header markers
    .replace(/[*_`>]/g, "")
    .replace(/^\s*\|.*\|.*$/gm, "") // markdown tables
    .replace(/^\s*[-=:]{3,}\s*$/gm, "") // table separators
    .replace(/\n{2,}/g, "\n\n")
    .trim();

  const intro = `Welcome to the Laundromat Doctrine Academy. This is the audio companion to ${chapterTitle}. ${chapterSubtitle}`;
  const outro = keyTakeaways.length
    ? `Before we wrap, the key takeaways from this chapter. ${keyTakeaways.map((k, i) => `${i + 1}. ${k}`).join(". ")}. That's it for this chapter. Get back to the written lesson, run the action items, and put this into practice. This was the Laundromat Doctrine.`
    : `That's it for this chapter. This was the Laundromat Doctrine.`;

  const room = Math.max(400, maxChars - intro.length - outro.length - 40);
  const body = cleaned.length > room ? cleaned.slice(0, room) + "…" : cleaned;
  return `${intro}\n\n${body}\n\n${outro}`;
}

function hashScript(s: string): string {
  return createHash("sha256").update(s).digest("hex").slice(0, 32);
}

function parseStoragePath(p: string): { bucketName: string; objectName: string } {
  // Path like "/bucket-id/podcasts/ch-1.mp3" or "bucket-id/podcasts/ch-1.mp3"
  const trimmed = p.replace(/^\/+/, "");
  const slash = trimmed.indexOf("/");
  return { bucketName: trimmed.slice(0, slash), objectName: trimmed.slice(slash + 1) };
}

function getPrivateDir(): string {
  return (process.env.PRIVATE_OBJECT_DIR || "").replace(/\/+$/, "");
}

export interface PodcastInput {
  chapterId: string;
  chapterTitle: string;
  chapterSubtitle: string;
  content: string;
  keyTakeaways?: string[];
}

export interface PodcastEpisode {
  status: "ready" | "generating" | "missing" | "error";
  storagePath?: string;
  durationSec?: number | null;
  voice?: string | null;
  generatedAt?: Date;
  error?: string;
}

export async function getPodcastEpisode(chapterId: string): Promise<PodcastEpisode> {
  const [row] = await db.select().from(doctrinePodcastEpisodes).where(eq(doctrinePodcastEpisodes.chapterId, chapterId)).limit(1);
  if (!row) return { status: "missing" };
  if (inFlight.has(chapterId)) return { status: "generating" };
  return {
    status: row.status === "ready" ? "ready" : (row.status as any),
    storagePath: row.storagePath,
    durationSec: row.durationSec,
    voice: row.voice,
    generatedAt: row.generatedAt,
  };
}

export async function generatePodcastEpisode(input: PodcastInput): Promise<PodcastEpisode> {
  const { chapterId } = input;
  const apiKey = process.env.ELEVENLABS_API_KEY;
  if (!apiKey) {
    return { status: "error", error: "ELEVENLABS_API_KEY not configured" };
  }
  if (inFlight.has(chapterId)) {
    return { status: "generating" };
  }
  inFlight.add(chapterId);

  try {
    const script = buildScript(input.chapterTitle, input.chapterSubtitle, input.content, input.keyTakeaways || []);
    const scriptHash = hashScript(script);

    // Skip regeneration if same hash already exists.
    const [existing] = await db.select().from(doctrinePodcastEpisodes).where(eq(doctrinePodcastEpisodes.chapterId, chapterId)).limit(1);
    if (existing && existing.scriptHash === scriptHash && existing.status === "ready") {
      return {
        status: "ready",
        storagePath: existing.storagePath,
        durationSec: existing.durationSec,
        voice: existing.voice,
        generatedAt: existing.generatedAt,
      };
    }

    // 1) Synthesize audio via ElevenLabs.
    const ttsRes = await fetch(`${ELEVENLABS_API_BASE}/text-to-speech/${DEFAULT_VOICE_ID}`, {
      method: "POST",
      headers: {
        "xi-api-key": apiKey,
        "Content-Type": "application/json",
        Accept: "audio/mpeg",
      },
      body: JSON.stringify({
        text: script,
        model_id: DEFAULT_MODEL,
        voice_settings: { stability: 0.45, similarity_boost: 0.75, style: 0.15, use_speaker_boost: true },
      }),
    });

    if (!ttsRes.ok) {
      const errBody = await ttsRes.text().catch(() => "");
      throw new Error(`ElevenLabs ${ttsRes.status}: ${errBody.slice(0, 200)}`);
    }

    const arrayBuf = await ttsRes.arrayBuffer();
    const audioBuf = Buffer.from(arrayBuf);

    // 2) Upload to private object storage.
    const privateDir = getPrivateDir();
    if (!privateDir) throw new Error("PRIVATE_OBJECT_DIR not set");
    const fullPath = `${privateDir}/podcasts/${chapterId}.mp3`;
    const { bucketName, objectName } = parseStoragePath(fullPath);
    const file = objectStorageClient.bucket(bucketName).file(objectName);
    await file.save(audioBuf, {
      contentType: "audio/mpeg",
      resumable: false,
      metadata: { cacheControl: "public, max-age=31536000, immutable" },
    });

    // 3) Estimate duration: average 24 KB/sec for 32 kbps mono MP3 from ElevenLabs.
    const durationSec = Math.round(audioBuf.length / 24000);

    // 4) Upsert DB row.
    if (existing) {
      await db.update(doctrinePodcastEpisodes).set({
        storagePath: fullPath,
        durationSec,
        voice: DEFAULT_VOICE_NAME,
        status: "ready",
        scriptHash,
        generatedAt: new Date(),
      }).where(eq(doctrinePodcastEpisodes.chapterId, chapterId));
    } else {
      await db.insert(doctrinePodcastEpisodes).values({
        chapterId,
        storagePath: fullPath,
        durationSec,
        voice: DEFAULT_VOICE_NAME,
        status: "ready",
        scriptHash,
      });
    }

    return { status: "ready", storagePath: fullPath, durationSec, voice: DEFAULT_VOICE_NAME, generatedAt: new Date() };
  } catch (err: any) {
    console.error("[doctrine-podcast] generation failed:", err?.message || err);
    return { status: "error", error: err?.message || "Unknown generation error" };
  } finally {
    inFlight.delete(chapterId);
  }
}

export async function streamPodcastAudio(chapterId: string, res: any) {
  const [row] = await db.select().from(doctrinePodcastEpisodes).where(eq(doctrinePodcastEpisodes.chapterId, chapterId)).limit(1);
  if (!row || row.status !== "ready") {
    res.status(404).json({ ok: false, error: "Episode not found" });
    return;
  }
  try {
    const { bucketName, objectName } = parseStoragePath(row.storagePath);
    const file = objectStorageClient.bucket(bucketName).file(objectName);
    const [exists] = await file.exists();
    if (!exists) {
      res.status(404).json({ ok: false, error: "Audio missing in storage" });
      return;
    }
    const [meta] = await file.getMetadata();
    res.set({
      "Content-Type": "audio/mpeg",
      "Content-Length": meta.size,
      "Cache-Control": "public, max-age=86400",
      "Accept-Ranges": "none",
    });
    file.createReadStream().on("error", (e: Error) => {
      console.error("[doctrine-podcast] stream error:", e.message);
      if (!res.headersSent) res.status(500).end();
    }).pipe(res);
  } catch (e: any) {
    console.error("[doctrine-podcast] stream failed:", e?.message || e);
    if (!res.headersSent) res.status(500).json({ ok: false, error: "Stream failed" });
  }
}
