// Gemini AI integration for WashBizHub
// Reference: javascript_gemini blueprint

import { GoogleGenerativeAI } from "@google/generative-ai";

if (!process.env.GEMINI_API_KEY) {
  throw new Error("Missing required GEMINI_API_KEY");
}

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);

export async function generateBlogContent(topic: string, category: string): Promise<string> {
  const prompt = `Write a professional, informative blog post about "${topic}" for laundromat operators. 
Category: ${category}
Length: 500-800 words
Tone: Expert, practical, data-driven
Include: Specific actionable advice, industry insights, and real-world examples.`;

  const model = genAI.getGenerativeModel({ model: "gemini-2.5-flash" });
  const result = await model.generateContent(prompt);
  const response = result.response;
  
  return response.text() || "Unable to generate content";
}

export async function generateCleanbiInsights(scores: {
  customer: number;
  location: number;
  equipment: number;
  adaptability: number;
  numbers: number;
  intelligence: number;
  brand: number;
}): Promise<string> {
  const totalScore = Object.values(scores).reduce((sum, score) => sum + score, 0);
  const avgScore = totalScore / 7;

  const prompt = `As a laundromat business consultant, analyze this CLEANBI™ assessment:
  
Customer Experience: ${scores.customer}/100
Location Quality: ${scores.location}/100
Equipment Grade: ${scores.equipment}/100
Adaptability: ${scores.adaptability}/100
Financial Numbers: ${scores.numbers}/100
Business Intelligence: ${scores.intelligence}/100
Brand Strength: ${scores.brand}/100

Total Score: ${totalScore}/700 (Avg: ${avgScore.toFixed(1)}/100)

Provide:
1. Top 3 strengths to leverage
2. Top 3 areas needing immediate improvement
3. 5 specific, actionable recommendations with expected ROI
4. Growth strategy roadmap

Keep response under 400 words, highly actionable.`;

  const model = genAI.getGenerativeModel({ model: "gemini-2.5-flash" });
  const result = await model.generateContent(prompt);
  const response = result.response;
  
  return response.text() || "Unable to generate insights";
}

export async function optimizeLayout(equipment: any[], dimensions: any): Promise<{
  score: number;
  recommendations: string;
}> {
  const equipmentSummary = equipment.map((e) => ({
    name: e.equipment.name,
    type: e.equipment.type,
    capacity: e.equipment.capacity,
  }));

  const prompt = `As a laundromat layout optimization expert, analyze this design:

Room Dimensions: ${dimensions.width}" × ${dimensions.depth}"
Equipment: ${JSON.stringify(equipmentSummary, null, 2)}

Evaluate:
1. Traffic flow and customer movement patterns
2. Equipment accessibility and ADA compliance
3. Space utilization efficiency
4. Revenue optimization potential

Provide:
- Overall layout score (0-100)
- 3-5 specific improvement recommendations
- Expected revenue impact

Keep under 200 words.`;

  const model = genAI.getGenerativeModel({ model: "gemini-2.5-flash" });
  const result = await model.generateContent(prompt);
  const response = result.response;
  const text = response.text() || "";
  
  // Extract score from response (simple heuristic)
  const scoreMatch = text.match(/score[:\s]+(\d+)/i);
  const score = scoreMatch ? parseInt(scoreMatch[1]) : 75;

  return {
    score,
    recommendations: text,
  };
}

/**
 * Generate optimized SEO metadata using AI (Yoast-style)
 */
export async function generateSEOMetadata(input: {
  pageTitle: string;
  pageContent: string;
  industry: string;
  targetKeywords?: string[];
}): Promise<{
  metaTitle: string;
  metaDescription: string;
  slug: string;
  ogTitle: string;
  ogDescription: string;
  twitterTitle: string;
  twitterDescription: string;
  keywords: string[];
}> {
  const prompt = `As an SEO expert, generate optimal metadata for this webpage:

Page Title: ${input.pageTitle}
Industry: ${input.industry}
Target Keywords: ${input.targetKeywords?.join(", ") || "auto-detect from content"}
Content Preview: ${input.pageContent.substring(0, 500)}...

Generate:
1. Meta Title (50-60 characters, include primary keyword, engaging)
2. Meta Description (150-160 characters, include CTA, compelling)
3. URL Slug (SEO-friendly, lowercase, hyphens, no stop words)
4. Open Graph Title (engaging for social shares)
5. Open Graph Description (concise, benefit-driven)
6. Twitter Card Title (punchy, attention-grabbing)
7. Twitter Card Description (conversational, value-focused)
8. Target Keywords (5-7 relevant keywords)

Return ONLY valid JSON in this exact format:
{
  "metaTitle": "Example Title Here",
  "metaDescription": "Example description here...",
  "slug": "example-slug-here",
  "ogTitle": "Example OG Title",
  "ogDescription": "Example OG description",
  "twitterTitle": "Example Twitter Title",
  "twitterDescription": "Example Twitter description",
  "keywords": ["keyword1", "keyword2", "keyword3"]
}`;

  const model = genAI.getGenerativeModel({ model: "gemini-2.5-flash" });
  const result = await model.generateContent(prompt);
  const response = result.response;
  const text = response.text() || "";
  
  try {
    // Extract JSON from markdown code blocks if present
    const jsonMatch = text.match(/```json\n([\s\S]*?)\n```/) || text.match(/```\n([\s\S]*?)\n```/) || [null, text];
    const jsonText = jsonMatch[1] || text;
    const parsed = JSON.parse(jsonText.trim());
    
    return {
      metaTitle: parsed.metaTitle || input.pageTitle,
      metaDescription: parsed.metaDescription || "",
      slug: parsed.slug || input.pageTitle.toLowerCase().replace(/\s+/g, "-"),
      ogTitle: parsed.ogTitle || parsed.metaTitle || input.pageTitle,
      ogDescription: parsed.ogDescription || parsed.metaDescription || "",
      twitterTitle: parsed.twitterTitle || parsed.metaTitle || input.pageTitle,
      twitterDescription: parsed.twitterDescription || parsed.metaDescription || "",
      keywords: parsed.keywords || [],
    };
  } catch (error) {
    console.error("Failed to parse Gemini SEO response:", error);
    // Fallback to basic generation
    return {
      metaTitle: input.pageTitle,
      metaDescription: input.pageContent.substring(0, 160),
      slug: input.pageTitle.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, ""),
      ogTitle: input.pageTitle,
      ogDescription: input.pageContent.substring(0, 160),
      twitterTitle: input.pageTitle,
      twitterDescription: input.pageContent.substring(0, 160),
      keywords: input.targetKeywords || [],
    };
  }
}

/**
 * Extract error codes from machine display image using Gemini Vision
 */
export async function scanErrorCodeFromImage(imageBase64: string, mimeType: string = "image/jpeg"): Promise<{
  extractedText: string;
  errorCodes: string[];
  detectedBrand: string | null;
  detectedModel: string | null;
  machineType: "washer" | "dryer" | "payment" | "unknown";
  confidence: number;
}> {
  const prompt = `You are an expert at reading commercial laundry equipment displays. Analyze this image of a machine display panel.

Extract the following information:
1. Any error codes shown (formats like: E01, E-01, E:01, F21, dE, dL, nF, tS, Er1, Err1, etc.)
2. Equipment brand name if visible (Speed Queen, Dexter, Huebsch, Continental, Maytag, Wascomat, LG, etc.)
3. Model number if visible
4. Machine type (washer, dryer, or payment system)

Return ONLY valid JSON in this exact format:
{
  "extractedText": "All text visible on the display",
  "errorCodes": ["E01", "F21"],
  "detectedBrand": "Speed Queen" or null,
  "detectedModel": "SC40NC" or null,
  "machineType": "washer" or "dryer" or "payment" or "unknown",
  "confidence": 0.95
}

If you cannot read the display or find no error codes, return empty arrays/null values but still valid JSON.`;

  try {
    const model = genAI.getGenerativeModel({ model: "gemini-2.5-flash" });
    
    const result = await model.generateContent([
      prompt,
      {
        inlineData: {
          mimeType: mimeType,
          data: imageBase64
        }
      }
    ]);
    
    const response = result.response;
    const text = response.text() || "";
    
    try {
      const jsonMatch = text.match(/```json\n([\s\S]*?)\n```/) || text.match(/```\n([\s\S]*?)\n```/) || [null, text];
      const jsonText = jsonMatch[1] || text;
      const parsed = JSON.parse(jsonText.trim());
      
      return {
        extractedText: parsed.extractedText || "",
        errorCodes: Array.isArray(parsed.errorCodes) ? parsed.errorCodes : [],
        detectedBrand: parsed.detectedBrand || null,
        detectedModel: parsed.detectedModel || null,
        machineType: parsed.machineType || "unknown",
        confidence: typeof parsed.confidence === "number" ? parsed.confidence : 0.5
      };
    } catch (parseError) {
      console.error("Failed to parse Gemini Vision response:", parseError);
      
      const codeMatches = text.match(/[A-Z]?[:\-]?[0-9]{1,3}|d[ELU]|nF|tS|oH|Er[r]?[0-9]+/gi) || [];
      
      return {
        extractedText: text,
        errorCodes: codeMatches,
        detectedBrand: null,
        detectedModel: null,
        machineType: "unknown",
        confidence: 0.3
      };
    }
  } catch (error) {
    console.error("Gemini Vision API error:", error);
    throw new Error("Failed to process image with Vision AI");
  }
}

/**
 * Comprehensive photo diagnosis for Service Guy AI
 * Analyzes equipment images for error codes, parts, wear patterns, and damage
 */
export async function analyzeEquipmentImage(
  imageBase64: string, 
  mimeType: string = "image/jpeg",
  context?: {
    manufacturer?: string;
    machineType?: "washer" | "dryer" | "payment" | "unknown";
  }
): Promise<{
  success: boolean;
  diagnosis: {
    extractedText: string;
    errorCodes: Array<{
      code: string;
      description: string;
      confidence: number;
    }>;
    detectedBrand: string | null;
    detectedModel: string | null;
    machineType: "washer" | "dryer" | "payment" | "unknown";
    visibleParts: Array<{
      name: string;
      condition: "good" | "worn" | "damaged" | "unknown";
      notes: string;
    }>;
    wearPatterns: Array<{
      area: string;
      severity: "minor" | "moderate" | "severe";
      description: string;
    }>;
    damageAssessment: Array<{
      type: string;
      location: string;
      severity: "minor" | "moderate" | "severe";
      repairRecommendation: string;
    }>;
    overallCondition: "excellent" | "good" | "fair" | "poor" | "critical";
    recommendations: string[];
    estimatedUrgency: "immediate" | "soon" | "routine" | "monitor";
  };
  confidence: number;
}> {
  const contextInfo = context ? `
Context provided:
- Manufacturer: ${context.manufacturer || "Unknown"}
- Machine Type: ${context.machineType || "Unknown"}
` : "";

  const prompt = `You are an expert commercial laundry equipment technician and diagnostician. Analyze this image of laundry equipment thoroughly.

${contextInfo}

Examine the image and provide a comprehensive diagnosis including:

1. **Display/Error Codes**: Look for any error codes, fault indicators, or warning lights on displays
2. **Equipment Identification**: Identify the brand, model, and machine type if visible
3. **Visible Parts**: Identify any visible parts/components and assess their condition
4. **Wear Patterns**: Look for signs of wear, corrosion, rust, or aging
5. **Damage Assessment**: Identify any visible damage, cracks, dents, leaks, or broken components
6. **Overall Condition**: Rate the overall equipment condition
7. **Recommendations**: Provide actionable repair/maintenance recommendations
8. **Urgency**: Assess how urgently any issues need to be addressed

Return ONLY valid JSON in this exact format:
{
  "extractedText": "All text visible on the equipment or display",
  "errorCodes": [
    {"code": "E01", "description": "Description of what this error means", "confidence": 0.95}
  ],
  "detectedBrand": "Speed Queen" or null,
  "detectedModel": "SC40NC" or null,
  "machineType": "washer" or "dryer" or "payment" or "unknown",
  "visibleParts": [
    {"name": "Door seal", "condition": "worn", "notes": "Visible cracking on rubber gasket"}
  ],
  "wearPatterns": [
    {"area": "Drum interior", "severity": "minor", "description": "Light surface wear consistent with normal use"}
  ],
  "damageAssessment": [
    {"type": "Rust", "location": "Bottom panel", "severity": "moderate", "repairRecommendation": "Sand and repaint or replace panel"}
  ],
  "overallCondition": "good",
  "recommendations": ["Replace door seal within 30 days", "Clean lint trap area"],
  "estimatedUrgency": "soon",
  "confidence": 0.85
}

If you cannot clearly see certain aspects, use "unknown" or empty arrays. Always return valid JSON.`;

  try {
    const model = genAI.getGenerativeModel({ model: "gemini-2.5-flash" });
    
    const result = await model.generateContent([
      prompt,
      {
        inlineData: {
          mimeType: mimeType,
          data: imageBase64
        }
      }
    ]);
    
    const response = result.response;
    const text = response.text() || "";
    
    try {
      const jsonMatch = text.match(/```json\n([\s\S]*?)\n```/) || text.match(/```\n([\s\S]*?)\n```/) || [null, text];
      const jsonText = jsonMatch[1] || text;
      const parsed = JSON.parse(jsonText.trim());
      
      return {
        success: true,
        diagnosis: {
          extractedText: parsed.extractedText || "",
          errorCodes: Array.isArray(parsed.errorCodes) ? parsed.errorCodes : [],
          detectedBrand: parsed.detectedBrand || context?.manufacturer || null,
          detectedModel: parsed.detectedModel || null,
          machineType: parsed.machineType || context?.machineType || "unknown",
          visibleParts: Array.isArray(parsed.visibleParts) ? parsed.visibleParts : [],
          wearPatterns: Array.isArray(parsed.wearPatterns) ? parsed.wearPatterns : [],
          damageAssessment: Array.isArray(parsed.damageAssessment) ? parsed.damageAssessment : [],
          overallCondition: parsed.overallCondition || "unknown",
          recommendations: Array.isArray(parsed.recommendations) ? parsed.recommendations : [],
          estimatedUrgency: parsed.estimatedUrgency || "routine"
        },
        confidence: typeof parsed.confidence === "number" ? parsed.confidence : 0.5
      };
    } catch (parseError) {
      console.error("Failed to parse Gemini photo diagnosis response:", parseError);
      
      return {
        success: true,
        diagnosis: {
          extractedText: text.substring(0, 500),
          errorCodes: [],
          detectedBrand: context?.manufacturer || null,
          detectedModel: null,
          machineType: context?.machineType || "unknown",
          visibleParts: [],
          wearPatterns: [],
          damageAssessment: [],
          overallCondition: "unknown",
          recommendations: ["Unable to parse detailed analysis. Please try with a clearer image."],
          estimatedUrgency: "routine"
        },
        confidence: 0.3
      };
    }
  } catch (error) {
    console.error("Gemini photo diagnosis error:", error);
    return {
      success: false,
      diagnosis: {
        extractedText: "",
        errorCodes: [],
        detectedBrand: null,
        detectedModel: null,
        machineType: "unknown",
        visibleParts: [],
        wearPatterns: [],
        damageAssessment: [],
        overallCondition: "unknown",
        recommendations: [],
        estimatedUrgency: "routine"
      },
      confidence: 0
    };
  }
}

/**
 * Generate valuation narrative for CLEANBI Valuator
 * Provides professional analysis and insights based on equipment, financials, and location data
 */
export async function generateValuationNarrative(input: {
  totalAssetValue: number;
  equipmentFMV: number;
  propertyValue: number;
  businessValue: number;
  cleanbiGrade: 'A' | 'B' | 'C' | 'Needs Work';
  cleanbiScore: number;
  ebitdaMultiple: number;
  ebitda: number;
  equipmentDetails: {
    totalMachines: number;
    weightedAge: number;
    dominantBrand: string;
  };
  locationFactors?: {
    walkScore?: number;
    transitScore?: number;
    competitorCount?: number;
    populationDensity?: number;
  };
}): Promise<{
  executiveSummary: string;
  strengthsAnalysis: string;
  risksAnalysis: string;
  recommendations: string[];
  confidenceStatement: string;
}> {
  const prompt = `As a senior M&A advisor specializing in laundromat acquisitions, provide a professional valuation narrative.

VALUATION DATA:
- Total Asset Value: $${input.totalAssetValue.toLocaleString()}
- Equipment Fair Market Value: $${input.equipmentFMV.toLocaleString()}
- Property Value: $${input.propertyValue.toLocaleString()}
- Business Value: $${input.businessValue.toLocaleString()}
- CLEANBI Grade: ${input.cleanbiGrade} (Score: ${input.cleanbiScore}/100)
- EBITDA Multiple Applied: ${input.ebitdaMultiple}x
- Annual EBITDA: $${input.ebitda.toLocaleString()}

EQUIPMENT PROFILE:
- Total Machines: ${input.equipmentDetails.totalMachines}
- Weighted Average Age: ${input.equipmentDetails.weightedAge.toFixed(1)} years
- Dominant Brand: ${input.equipmentDetails.dominantBrand}

${input.locationFactors ? `LOCATION FACTORS:
- Walk Score: ${input.locationFactors.walkScore || 'N/A'}
- Transit Score: ${input.locationFactors.transitScore || 'N/A'}
- Nearby Competitors: ${input.locationFactors.competitorCount || 'N/A'}
- Population Density: ${input.locationFactors.populationDensity ? input.locationFactors.populationDensity.toLocaleString() + '/sq mi' : 'N/A'}` : ''}

Generate a professional valuation narrative with:
1. Executive Summary (2-3 sentences covering the opportunity quality)
2. Key Strengths Analysis (what drives value)
3. Risk Factors (areas of concern)
4. 3-4 Specific Recommendations for the buyer
5. Confidence Statement about the valuation accuracy

Return ONLY valid JSON in this exact format:
{
  "executiveSummary": "This Grade ${input.cleanbiGrade} laundromat...",
  "strengthsAnalysis": "The key value drivers include...",
  "risksAnalysis": "Notable risks include...",
  "recommendations": ["Recommendation 1", "Recommendation 2", "Recommendation 3"],
  "confidenceStatement": "This valuation has..."
}

Keep each section concise (2-3 sentences max). Be specific and data-driven.`;

  try {
    const model = genAI.getGenerativeModel({ model: "gemini-2.5-flash" });
    const result = await model.generateContent(prompt);
    const response = result.response;
    const text = response.text() || "";

    try {
      const jsonMatch = text.match(/```json\n([\s\S]*?)\n```/) || text.match(/```\n([\s\S]*?)\n```/) || [null, text];
      const jsonText = jsonMatch[1] || text;
      const parsed = JSON.parse(jsonText.trim());

      return {
        executiveSummary: parsed.executiveSummary || `This Grade ${input.cleanbiGrade} laundromat represents a ${input.cleanbiGrade === 'A' || input.cleanbiGrade === 'B' ? 'solid' : 'developing'} investment opportunity with a total asset value of $${input.totalAssetValue.toLocaleString()}.`,
        strengthsAnalysis: parsed.strengthsAnalysis || "The equipment profile and financial metrics indicate operational stability.",
        risksAnalysis: parsed.risksAnalysis || "Standard due diligence is recommended to verify all financial claims.",
        recommendations: Array.isArray(parsed.recommendations) ? parsed.recommendations : [
          "Verify P&L statements against bank deposits",
          "Inspect equipment condition and maintenance records",
          "Analyze competitor pricing in the market"
        ],
        confidenceStatement: parsed.confidenceStatement || `This valuation is based on the ${input.ebitdaMultiple}x EBITDA multiple typical for Grade ${input.cleanbiGrade} locations.`
      };
    } catch (parseError) {
      console.error("Failed to parse Gemini valuation response:", parseError);
      return {
        executiveSummary: `This Grade ${input.cleanbiGrade} laundromat with ${input.equipmentDetails.totalMachines} machines represents a ${input.cleanbiGrade === 'A' ? 'premium' : input.cleanbiGrade === 'B' ? 'solid' : 'developing'} opportunity at $${input.totalAssetValue.toLocaleString()}.`,
        strengthsAnalysis: `Key value drivers include the ${input.equipmentDetails.dominantBrand} equipment fleet and ${input.ebitdaMultiple}x EBITDA valuation.`,
        risksAnalysis: `Equipment age of ${input.equipmentDetails.weightedAge.toFixed(1)} years should be factored into capital planning.`,
        recommendations: [
          "Verify financial statements with 3+ years of tax returns",
          "Conduct thorough equipment inspection",
          "Analyze local competition and market trends"
        ],
        confidenceStatement: `Valuation confidence is ${input.cleanbiGrade === 'A' || input.cleanbiGrade === 'B' ? 'high' : 'moderate'} based on provided data.`
      };
    }
  } catch (error) {
    console.error("Gemini valuation narrative error:", error);
    return {
      executiveSummary: `This Grade ${input.cleanbiGrade} location is valued at $${input.totalAssetValue.toLocaleString()} based on equipment, property, and business fundamentals.`,
      strengthsAnalysis: "Equipment and financial metrics drive the valuation.",
      risksAnalysis: "Standard due diligence recommended.",
      recommendations: [
        "Verify all financial claims",
        "Inspect equipment condition",
        "Analyze market competition"
      ],
      confidenceStatement: "Valuation based on provided data and industry multiples."
    };
  }
}

// ============================================================================
// THE WASHBIZHUB CONSULTATION — single authoritative advisor (Gemini-only)
// Replaces the legacy multi-model 5-persona "council" fan-out with ONE grounded
// pass that returns a full-spectrum verdict with sections. One confident voice.
// ============================================================================

export interface ConsultationSection {
  analysis: string;
  keyFindings: string[];
}

export interface ConsultationVerdictResult {
  verdict: "STRONG BUY" | "BUY" | "HOLD" | "CAUTION" | "AVOID";
  confidence: number;
  executiveSummary: string;
  sections: {
    market: ConsultationSection;
    financial: ConsultationSection;
    operations: ConsultationSection;
    risk: ConsultationSection;
    strategy: ConsultationSection;
  };
  keyStrengths: string[];
  keyRisks: string[];
  actionItems: string[];
  negotiationPlaybook: string[];
  dueDiligence: string[];
}

export async function generateConsultationVerdict(params: {
  address: string;
  intelligenceBriefing: string;
  industryContext: string;
  kind?: string;
  kindLabel?: string;
  kindFocus?: string;
  verdictGuidance?: string;
}): Promise<ConsultationVerdictResult> {
  const { address, intelligenceBriefing, industryContext, kindLabel, kindFocus, verdictGuidance } = params;

  const kindBlock = kindLabel
    ? `
CONSULTATION TYPE: ${kindLabel}
WHAT TO EMPHASIZE FOR THIS TYPE: ${kindFocus}
HOW TO INTERPRET THE VERDICT FOR THIS TYPE: ${verdictGuidance}
`
    : '';

  const prompt = `You are the WashBizHub Consultation — a single, authoritative laundromat advisor built by a 3rd-generation operator. You advise across the ENTIRE laundromat lifecycle — buying, building, retooling, leasing, operating, and selling — and you deliver the grounded, professional analysis that brokers and consultants charge thousands of dollars for. Speak with ONE confident, expert voice — never a panel of named experts, never personas.

${industryContext}
${kindBlock}
FULL INTELLIGENCE BRIEFING:
${intelligenceBriefing}

Analyze this opportunity at "${address}" across FIVE lenses: market, financial, operations, risk, and strategy — framed for the CONSULTATION TYPE above. For every claim, cite SPECIFIC numbers from the briefing (Census demographics, competitor data, Walk Score, utility rates, CLEANBI subscores, valuation/ROI/DSCR). Never give generic advice.

Return ONLY valid JSON in EXACTLY this shape (no prose outside the JSON):
{
  "verdict": "STRONG BUY" | "BUY" | "HOLD" | "CAUTION" | "AVOID",
  "confidence": <0-100 number>,
  "executiveSummary": "2-3 paragraph synthesis citing specific data points",
  "sections": {
    "market": { "analysis": "2-3 paragraphs with specific numbers", "keyFindings": ["finding with metric", "..."] },
    "financial": { "analysis": "2-3 paragraphs with dollar amounts and ratios", "keyFindings": ["..."] },
    "operations": { "analysis": "2-3 paragraphs on equipment/turns/utilities", "keyFindings": ["..."] },
    "risk": { "analysis": "2-3 paragraphs identifying specific threats", "keyFindings": ["..."] },
    "strategy": { "analysis": "2-3 paragraphs on the path forward", "keyFindings": ["..."] }
  },
  "keyStrengths": ["strength with a specific number", "..."],
  "keyRisks": ["risk with a specific metric", "..."],
  "actionItems": ["most important next step", "..."],
  "negotiationPlaybook": ["specific leverage point for THIS deal", "..."],
  "dueDiligence": ["item the buyer MUST verify", "..."]
}

Each "analysis" must be 2-3 substantive paragraphs. Each array must have 3-5 items. Be direct and practical — this is a real investment decision.`;

  const model = genAI.getGenerativeModel({ model: "gemini-2.5-flash" });

  const safeStrArray = (v: any, max: number): string[] =>
    Array.isArray(v) ? v.filter((x: any) => typeof x === "string" && x.trim()).slice(0, max) : [];

  const safeSection = (s: any): ConsultationSection => ({
    analysis: typeof s?.analysis === "string" ? s.analysis : "",
    keyFindings: safeStrArray(s?.keyFindings, 5),
  });

  try {
    const result = await model.generateContent(prompt);
    const text = result.response.text() || "";
    const jsonMatch =
      text.match(/```json\n([\s\S]*?)\n```/) ||
      text.match(/```\n([\s\S]*?)\n```/) ||
      [null, text];
    const jsonText = (jsonMatch[1] || text).trim();
    const parsed = JSON.parse(jsonText);

    const validVerdicts = ["STRONG BUY", "BUY", "HOLD", "CAUTION", "AVOID"];
    const verdict = validVerdicts.includes(parsed.verdict) ? parsed.verdict : "HOLD";
    const confidence =
      typeof parsed.confidence === "number"
        ? Math.min(100, Math.max(0, Math.round(parsed.confidence)))
        : 75;

    return {
      verdict,
      confidence,
      executiveSummary:
        typeof parsed.executiveSummary === "string" && parsed.executiveSummary.trim()
          ? parsed.executiveSummary
          : "See detailed analysis below.",
      sections: {
        market: safeSection(parsed.sections?.market),
        financial: safeSection(parsed.sections?.financial),
        operations: safeSection(parsed.sections?.operations),
        risk: safeSection(parsed.sections?.risk),
        strategy: safeSection(parsed.sections?.strategy),
      },
      keyStrengths: safeStrArray(parsed.keyStrengths, 5),
      keyRisks: safeStrArray(parsed.keyRisks, 5),
      actionItems: safeStrArray(parsed.actionItems, 5),
      negotiationPlaybook: safeStrArray(parsed.negotiationPlaybook, 6),
      dueDiligence: safeStrArray(parsed.dueDiligence, 6),
    };
  } catch (error) {
    console.error("Gemini consultation verdict error:", error);
    const empty: ConsultationSection = { analysis: "", keyFindings: [] };
    return {
      verdict: "HOLD",
      confidence: 60,
      executiveSummary:
        "The consultation could not be fully generated from the available data. Please retry, or provide additional financial and location details for a complete verdict.",
      sections: { market: empty, financial: empty, operations: empty, risk: empty, strategy: empty },
      keyStrengths: [],
      keyRisks: [],
      actionItems: [],
      negotiationPlaybook: [],
      dueDiligence: [],
    };
  }
}

/**
 * Generic single-pass advisor text (Gemini). Used for the operator/Larry voice
 * review and supplemental market research in the tiered consultation.
 */
export async function generateAdvisorText(prompt: string): Promise<string> {
  try {
    const model = genAI.getGenerativeModel({ model: "gemini-2.5-flash" });
    const result = await model.generateContent(prompt);
    return result.response.text() || "";
  } catch (error) {
    console.error("Gemini advisor text error:", error);
    return "";
  }
}
