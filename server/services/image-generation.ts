/**
 * Multi-Provider Image Generation Service
 * Supports DALL-E 3 (OpenAI), Vertex AI Imagen (Google), and Gemini Image
 */

import OpenAI from "openai";
import { GoogleGenerativeAI } from "@google/generative-ai";
import { Storage } from "@google-cloud/storage";

// Types
export type ImageProvider = "dalle" | "vertex" | "gemini";
export type ImageType = "cover" | "header" | "banner" | "custom";

export interface ImageGenerationInput {
  prompt: string;
  provider?: ImageProvider;
  type?: ImageType;
  style?: string;
  dimensions?: { width: number; height: number };
}

export interface ImageGenerationResult {
  url: string;
  base64?: string;
  filename: string;
  contentType: string;
  processingTimeMs: number;
  model: string;
  provider: ImageProvider;
}

// Provider configurations
const DIMENSION_PRESETS: Record<ImageType, { width: number; height: number }> = {
  cover: { width: 1600, height: 2560 },
  header: { width: 1792, height: 1024 },
  banner: { width: 1200, height: 628 },
  custom: { width: 1024, height: 1024 },
};

// Initialize clients
const openai = process.env.OPENAI_API_KEY ? new OpenAI({ apiKey: process.env.OPENAI_API_KEY }) : null;
const genAI = process.env.GEMINI_API_KEY ? new GoogleGenerativeAI(process.env.GEMINI_API_KEY) : null;

// Object Storage for uploads
let objectStorageClient: Storage | null = null;
try {
  objectStorageClient = new Storage();
} catch (error) {
  console.log("Object storage not configured for image uploads");
}

/**
 * Upload generated image to object storage
 */
async function uploadImageToStorage(imageBuffer: Buffer, filename: string, contentType: string): Promise<string> {
  if (!objectStorageClient) {
    throw new Error("Object storage not configured");
  }
  
  const paths = (process.env.PUBLIC_OBJECT_SEARCH_PATHS || "").split(";").filter(p => p.length > 0);
  if (paths.length === 0) {
    throw new Error("PUBLIC_OBJECT_SEARCH_PATHS not configured");
  }

  const basePath = paths[0];
  const pathParts = basePath.split("/").filter(p => p.length > 0);
  const bucketName = pathParts[0];
  const objectDir = pathParts.slice(1).join("/");
  const objectName = objectDir ? `${objectDir}/ai-generated/${filename}` : `ai-generated/${filename}`;
  
  const bucket = objectStorageClient.bucket(bucketName);
  const file = bucket.file(objectName);
  
  await file.save(imageBuffer, {
    contentType,
    metadata: { cacheControl: "public, max-age=31536000" },
  });

  return `https://storage.googleapis.com/${bucketName}/${objectName}`;
}

/**
 * Generate image using OpenAI DALL-E 3
 */
async function generateImageDalle(input: ImageGenerationInput): Promise<ImageGenerationResult> {
  if (!openai) {
    throw new Error("OpenAI API key not configured");
  }
  
  const startTime = Date.now();
  const dimensions = input.dimensions || DIMENSION_PRESETS[input.type || "custom"];
  
  // Map dimensions to DALL-E supported sizes
  const aspectRatio = dimensions.width / dimensions.height;
  let size: "1024x1024" | "1792x1024" | "1024x1792" = "1024x1024";
  if (aspectRatio > 1.2) {
    size = "1792x1024"; // Landscape
  } else if (aspectRatio < 0.8) {
    size = "1024x1792"; // Portrait
  }
  
  const enhancedPrompt = input.style 
    ? `${input.prompt}. Style: ${input.style}. High quality, professional image.`
    : `${input.prompt}. High quality, professional image.`;
  
  const response = await openai.images.generate({
    model: "dall-e-3",
    prompt: enhancedPrompt,
    n: 1,
    size,
    quality: "standard",
    response_format: "b64_json",
  });
  
  const imageData = response.data[0];
  if (!imageData.b64_json) {
    throw new Error("No image data returned from DALL-E");
  }
  
  const imageBuffer = Buffer.from(imageData.b64_json, "base64");
  const timestamp = Date.now();
  const safePrompt = input.prompt.slice(0, 30).replace(/[^a-zA-Z0-9]/g, "_").toLowerCase();
  const filename = `dalle_${safePrompt}_${timestamp}.png`;
  
  let url: string;
  try {
    url = await uploadImageToStorage(imageBuffer, filename, "image/png");
  } catch {
    // Fallback to base64 URL if storage fails
    url = `data:image/png;base64,${imageData.b64_json}`;
  }
  
  return {
    url,
    base64: `data:image/png;base64,${imageData.b64_json}`,
    filename,
    contentType: "image/png",
    processingTimeMs: Date.now() - startTime,
    model: "dall-e-3",
    provider: "dalle",
  };
}

/**
 * Generate image using Gemini Image Model
 */
async function generateImageGemini(input: ImageGenerationInput): Promise<ImageGenerationResult> {
  if (!genAI) {
    throw new Error("Gemini API key not configured");
  }
  
  const startTime = Date.now();
  const dimensions = input.dimensions || DIMENSION_PRESETS[input.type || "custom"];
  
  const model = genAI.getGenerativeModel({
    model: "gemini-2.5-flash",
    generationConfig: {
      responseModalities: ["Text", "Image"],
    } as any,
  });

  const aspectRatio = dimensions.width / dimensions.height;
  let sizeHint = "square image";
  if (aspectRatio > 1.2) {
    sizeHint = "wide landscape image";
  } else if (aspectRatio < 0.8) {
    sizeHint = "tall portrait image";
  }

  const enhancedPrompt = input.style
    ? `${input.prompt}. Style: ${input.style}. Generate a high-quality, professional ${sizeHint} at ${dimensions.width}x${dimensions.height} resolution.`
    : `${input.prompt}. Generate a high-quality, professional ${sizeHint} at ${dimensions.width}x${dimensions.height} resolution.`;

  const result = await model.generateContent(enhancedPrompt);
  const response = result.response;
  
  let imageBase64 = "";
  let contentType = "image/png";
  
  for (const part of response.candidates?.[0]?.content?.parts || []) {
    if ((part as any).inlineData) {
      imageBase64 = (part as any).inlineData.data;
      contentType = (part as any).inlineData.mimeType || "image/png";
      break;
    }
  }

  if (!imageBase64) {
    throw new Error("No image generated in Gemini response");
  }

  const imageBuffer = Buffer.from(imageBase64, "base64");
  const timestamp = Date.now();
  const safePrompt = input.prompt.slice(0, 30).replace(/[^a-zA-Z0-9]/g, "_").toLowerCase();
  const extension = contentType.split("/")[1] || "png";
  const filename = `gemini_${safePrompt}_${timestamp}.${extension}`;
  
  let url: string;
  try {
    url = await uploadImageToStorage(imageBuffer, filename, contentType);
  } catch {
    url = `data:${contentType};base64,${imageBase64}`;
  }

  return {
    url,
    base64: `data:${contentType};base64,${imageBase64}`,
    filename,
    contentType,
    processingTimeMs: Date.now() - startTime,
    model: "gemini-2.5-flash",
    provider: "gemini",
  };
}

/**
 * Generate image using Vertex AI Imagen (Google Cloud)
 * Falls back to Gemini if Vertex credentials not available
 */
async function generateImageVertex(input: ImageGenerationInput): Promise<ImageGenerationResult> {
  // Vertex AI Imagen requires service account credentials
  // For now, use Gemini as the Google image provider fallback
  console.log("Vertex AI requested, using Gemini as fallback");
  return generateImageGemini(input);
}

/**
 * Main dispatcher - routes to appropriate provider
 */
export async function generateImage(input: ImageGenerationInput): Promise<ImageGenerationResult> {
  const provider = input.provider || "gemini";
  
  switch (provider) {
    case "dalle":
      return generateImageDalle(input);
    case "vertex":
      return generateImageVertex(input);
    case "gemini":
    default:
      return generateImageGemini(input);
  }
}

/**
 * Check which providers are available
 */
export function getAvailableProviders(): ImageProvider[] {
  const providers: ImageProvider[] = [];
  
  if (openai) {
    providers.push("dalle");
  }
  if (genAI) {
    providers.push("gemini");
    providers.push("vertex"); // Vertex falls back to Gemini
  }
  
  return providers;
}
