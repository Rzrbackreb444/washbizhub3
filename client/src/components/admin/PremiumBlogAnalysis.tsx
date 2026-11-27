import { useState, useMemo } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Separator } from "@/components/ui/separator";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import {
  Shield, Award, Users, FileCheck, Link2, Target, Zap, Brain,
  TrendingUp, Clock, RefreshCw, AlertTriangle, Check, X, Info,
  Lightbulb, MessageSquare, List, Hash, BarChart3, Network,
  Sparkles, BookOpen, Eye, Globe, Search, FileText, ArrowRight,
  ChevronRight, CircleCheck, CircleMinus, CircleX, ExternalLink,
  Calendar, Timer, Loader2, Copy, Play
} from "lucide-react";

interface PremiumBlogAnalysisProps {
  formData: {
    title: string;
    content: string;
    excerpt: string;
    focusKeyphrase: string;
    secondaryKeyphrases: string;
    authorName: string;
    slug: string;
    metaTitle: string;
    metaDescription: string;
    tags: string;
    category: string;
  };
  setFormData: (data: any) => void;
  isEditing?: boolean;
  postId?: string;
}

interface EEATScore {
  experience: number;
  expertise: number;
  authority: number;
  trust: number;
  overall: number;
  issues: string[];
  improvements: string[];
  strengths: string[];
}

interface KeywordAnalysis {
  primaryDensity: number;
  secondaryDensities: { keyword: string; density: number }[];
  lsiKeywords: string[];
  semanticScore: number;
  recommendations: string[];
}

interface ContentStructure {
  h2Count: number;
  h3Count: number;
  paragraphCount: number;
  averageParagraphLength: number;
  wordCount: number;
  hasIntro: boolean;
  hasConclusion: boolean;
  hasCTA: boolean;
  hasFAQ: boolean;
  hasQuote: boolean;
  hasList: boolean;
  hasTable: boolean;
  hasImage: boolean;
  structureScore: number;
}

interface SnippetOptimization {
  featuredSnippetReady: boolean;
  paaReady: boolean;
  definitionPresent: boolean;
  listFormatted: boolean;
  tableFormatted: boolean;
  howToStructured: boolean;
  score: number;
  suggestions: string[];
}

interface AEOAnalysis {
  questionAnswerFormat: number;
  conciseAnswers: number;
  citationWorthy: number;
  factualContent: number;
  overallScore: number;
  recommendations: string[];
}

export function PremiumBlogAnalysis({ formData, setFormData, isEditing, postId }: PremiumBlogAnalysisProps) {
  const { toast } = useToast();
  const [activeAnalysisTab, setActiveAnalysisTab] = useState("eeat");
  const [isGeneratingOutline, setIsGeneratingOutline] = useState(false);
  const [suggestedOutline, setSuggestedOutline] = useState<string[]>([]);
  const [internalLinkSuggestions, setInternalLinkSuggestions] = useState<any[]>([]);

  const eatAnalysis = useMemo((): EEATScore => {
    const issues: string[] = [];
    const improvements: string[] = [];
    const strengths: string[] = [];
    
    let experience = 0;
    let expertise = 0;
    let authority = 0;
    let trust = 0;

    const content = formData.content.toLowerCase();
    const hasAuthor = formData.authorName && formData.authorName.length > 3;
    const hasLarrysTake = content.includes("larry's take") || content.includes("larrys take") || content.includes("expert insight");
    const hasPersonalExperience = content.includes("in my experience") || content.includes("i've seen") || content.includes("we recommend") || content.includes("our team");
    const hasCaseStudy = content.includes("case study") || content.includes("real example") || content.includes("client story");
    const hasStatistics = /\d+%|\$[\d,]+|\d+ years?/.test(content);
    const hasSources = content.includes("according to") || content.includes("research shows") || content.includes("study found") || content.includes("source:");
    const hasExternalLinks = /<a[^>]+href="https?:\/\/(?!washbizhub)/.test(formData.content);
    const hasInternalLinks = /<a[^>]+href="\//.test(formData.content) || /<a[^>]+href="https?:\/\/washbizhub/.test(formData.content);
    const hasCredentials = content.includes("certified") || content.includes("licensed") || content.includes("years of experience") || content.includes("industry expert");
    const hasMethodology = content.includes("how we") || content.includes("our methodology") || content.includes("our approach");
    const hasDisclaimer = content.includes("disclaimer") || content.includes("not financial advice") || content.includes("consult a professional");
    const hasLastUpdated = content.includes("updated") || content.includes("last reviewed");
    const wordCount = formData.content.split(/\s+/).filter(w => w.length > 0).length;

    if (hasPersonalExperience || hasLarrysTake) {
      experience += 30;
      strengths.push("First-hand experience signals detected (Larry's Take or personal insights)");
    } else {
      issues.push("Add personal experience or expert insights (e.g., 'Larry's Take' sections)");
    }
    
    if (hasCaseStudy) {
      experience += 20;
      strengths.push("Real-world case study or example included");
    } else {
      improvements.push("Consider adding a real-world case study or client example");
    }

    if (hasCredentials) {
      expertise += 25;
      strengths.push("Author credentials or qualifications mentioned");
    } else {
      improvements.push("Mention author credentials or industry experience");
    }
    
    if (hasStatistics) {
      expertise += 25;
      strengths.push("Data and statistics support claims");
    } else {
      issues.push("Add specific data, statistics, or numbers to support claims");
    }
    
    if (wordCount >= 1500) {
      expertise += 15;
      strengths.push("Comprehensive content length (1500+ words)");
    } else if (wordCount >= 1000) {
      expertise += 10;
      improvements.push("Consider expanding to 1500+ words for topical authority");
    } else {
      issues.push("Content too short for demonstrating expertise (aim for 1500+ words)");
    }

    if (hasSources) {
      authority += 25;
      strengths.push("External sources or research cited");
    } else {
      issues.push("Cite authoritative sources to build trust (research, studies, industry data)");
    }
    
    if (hasExternalLinks) {
      authority += 15;
      strengths.push("Links to authoritative external sources");
    } else {
      improvements.push("Add links to authoritative external sources");
    }
    
    if (hasInternalLinks) {
      authority += 15;
      strengths.push("Internal linking establishes topical authority");
    } else {
      issues.push("Add internal links to related content on WashBizHub");
    }
    
    if (hasAuthor) {
      authority += 10;
      strengths.push("Named author builds credibility");
    } else {
      issues.push("Add a named author for accountability");
    }

    if (hasDisclaimer) {
      trust += 20;
      strengths.push("Appropriate disclaimers present");
    } else if (formData.category === "finance" || formData.category === "growth") {
      improvements.push("Consider adding appropriate disclaimers for financial content");
    }
    
    if (hasMethodology) {
      trust += 15;
      strengths.push("Methodology or approach explained");
    }
    
    if (hasLastUpdated) {
      trust += 15;
      strengths.push("Content freshness indicator present");
    } else {
      improvements.push("Add 'Last Updated' date to show content freshness");
    }

    trust += 20;

    experience = Math.min(experience, 100);
    expertise = Math.min(expertise, 100);
    authority = Math.min(authority, 100);
    trust = Math.min(trust, 100);
    
    const overall = Math.round((experience * 0.25 + expertise * 0.30 + authority * 0.25 + trust * 0.20));

    return { experience, expertise, authority, trust, overall, issues, improvements, strengths };
  }, [formData]);

  const keywordAnalysis = useMemo((): KeywordAnalysis => {
    const recommendations: string[] = [];
    const content = formData.content.toLowerCase().replace(/<[^>]*>/g, ' ');
    const words = content.split(/\s+/).filter(w => w.length > 2);
    const wordCount = words.length;

    let primaryDensity = 0;
    if (formData.focusKeyphrase && wordCount > 0) {
      const keyphraseWords = formData.focusKeyphrase.toLowerCase().split(/\s+/);
      let occurrences = 0;
      for (let i = 0; i <= words.length - keyphraseWords.length; i++) {
        if (keyphraseWords.every((kw, j) => words[i + j]?.includes(kw))) {
          occurrences++;
        }
      }
      primaryDensity = (occurrences / wordCount) * 100;
    }

    if (primaryDensity < 0.5) {
      recommendations.push(`Focus keyphrase density is low (${primaryDensity.toFixed(2)}%). Aim for 1-2%.`);
    } else if (primaryDensity > 3) {
      recommendations.push(`Focus keyphrase density is high (${primaryDensity.toFixed(2)}%). Reduce to avoid over-optimization.`);
    }

    const secondaryKeyphrases = formData.secondaryKeyphrases.split(',').map(k => k.trim()).filter(Boolean);
    const secondaryDensities = secondaryKeyphrases.map(keyword => {
      const kw = keyword.toLowerCase();
      const regex = new RegExp(kw.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'gi');
      const matches = content.match(regex) || [];
      return { keyword, density: wordCount > 0 ? (matches.length / wordCount) * 100 : 0 };
    });

    // Generate dynamic LSI keywords based on focus keyphrase
    const kp = (formData.focusKeyphrase || "").toLowerCase();
    let lsiPool: string[] = [];
    
    if (kp.includes("equipment") || kp.includes("washer") || kp.includes("dryer")) {
      lsiPool = ["commercial washer", "industrial dryer", "coin-op machines", "stackable units", "energy efficient", "maintenance costs", "machine lifespan", "parts replacement", "Speed Queen", "Dexter", "Huebsch"];
    } else if (kp.includes("buy") || kp.includes("invest") || kp.includes("purchase")) {
      lsiPool = ["due diligence", "ROI calculator", "cash flow", "SBA loan", "down payment", "asking price", "cap rate", "seller financing", "valuation multiples", "profit margins"];
    } else if (kp.includes("start") || kp.includes("open") || kp.includes("build")) {
      lsiPool = ["startup costs", "location scouting", "permits licenses", "build-out timeline", "utility costs", "demographics", "parking requirements", "lease terms", "construction phases"];
    } else if (kp.includes("profit") || kp.includes("revenue") || kp.includes("income")) {
      lsiPool = ["gross revenue", "operating expenses", "profit margins", "break-even point", "cash flow", "utility costs", "labor costs", "rent ratio", "ancillary income", "vending revenue"];
    } else {
      lsiPool = ["coin laundry", "wash and fold", "self-service", "commercial laundry", "laundromat business", "dry cleaning", "revenue", "ROI", "SBA loan", "location analysis"];
    }
    
    // Filter to show keywords NOT yet in content (suggestions to add)
    const lsiKeywords = lsiPool.filter(kw => !content.toLowerCase().includes(kw.toLowerCase()));
    
    // Count how many LSI keywords ARE in content
    const lsiInContent = lsiPool.filter(kw => content.toLowerCase().includes(kw.toLowerCase())).length;

    const semanticScore = Math.min(100, Math.round(
      (primaryDensity >= 0.5 && primaryDensity <= 2.5 ? 40 : 20) +
      (secondaryDensities.filter(d => d.density >= 0.3).length * 10) +
      (lsiInContent >= 4 ? 30 : lsiInContent >= 2 ? 20 : 10)
    ));

    if (lsiKeywords.length > 6) {
      recommendations.push(`Add ${Math.min(4, lsiKeywords.length)} more related terms for topical depth`);
    }

    return { primaryDensity, secondaryDensities, lsiKeywords: lsiKeywords.slice(0, 8), semanticScore, recommendations };
  }, [formData]);

  const contentStructure = useMemo((): ContentStructure => {
    const content = formData.content;
    
    const h2Matches = content.match(/<h2[^>]*>/gi) || [];
    const h3Matches = content.match(/<h3[^>]*>/gi) || [];
    const paragraphs = content.split(/<\/p>/gi).filter(p => p.trim().length > 0);
    const plainText = content.replace(/<[^>]*>/g, ' ');
    const avgParagraphLength = paragraphs.length > 0 
      ? Math.round(plainText.split(/\s+/).length / paragraphs.length) 
      : 0;

    const hasIntro = paragraphs.length > 0 && paragraphs[0].length > 100;
    const hasConclusion = /conclusion|summary|final thoughts|in summary|wrapping up/i.test(content);
    const hasCTA = /call to action|contact us|get started|learn more|sign up|schedule|book/i.test(content) ||
                   /<a[^>]*>.*?(learn more|get started|contact|schedule)/i.test(content);
    const hasFAQ = /frequently asked|faq|common questions|q:|q\./i.test(content);
    const hasQuote = /<blockquote|"[^"]{50,}"/i.test(content);
    const hasList = /<ul|<ol/i.test(content);
    const hasTable = /<table/i.test(content);
    const hasImage = /<img/i.test(content);

    let structureScore = 0;
    if (h2Matches.length >= 3) structureScore += 15;
    if (h3Matches.length >= 2) structureScore += 10;
    if (hasIntro) structureScore += 10;
    if (hasConclusion) structureScore += 10;
    if (hasCTA) structureScore += 15;
    if (hasFAQ) structureScore += 15;
    if (hasList) structureScore += 10;
    if (hasTable) structureScore += 5;
    if (hasImage) structureScore += 5;
    if (hasQuote) structureScore += 5;

    const wordCount = plainText.split(/\s+/).filter(w => w.length > 0).length;

    return {
      h2Count: h2Matches.length,
      h3Count: h3Matches.length,
      paragraphCount: paragraphs.length,
      averageParagraphLength: avgParagraphLength,
      wordCount,
      hasIntro,
      hasConclusion,
      hasCTA,
      hasFAQ,
      hasQuote,
      hasList,
      hasTable,
      hasImage,
      structureScore: Math.min(100, structureScore)
    };
  }, [formData.content]);

  const snippetOptimization = useMemo((): SnippetOptimization => {
    const content = formData.content;
    const suggestions: string[] = [];

    const definitionPattern = /is a |are |refers to |means |defined as /i;
    const definitionPresent = definitionPattern.test(content);
    
    const listFormatted = /<ol[^>]*>[\s\S]*?<\/ol>|<ul[^>]*>[\s\S]*?<\/ul>/i.test(content);
    const tableFormatted = /<table[^>]*>[\s\S]*?<\/table>/i.test(content);
    const howToStructured = /step \d|how to|guide to|instructions/i.test(content) && listFormatted;
    const paaReady = /\?[\s]*<\/h[23]>/i.test(content);

    let score = 0;
    if (definitionPresent) {
      score += 20;
    } else {
      suggestions.push("Add a clear definition paragraph for featured snippet eligibility");
    }
    
    if (listFormatted) {
      score += 20;
    } else {
      suggestions.push("Use numbered or bulleted lists for list-based featured snippets");
    }
    
    if (tableFormatted) {
      score += 15;
    } else {
      suggestions.push("Add comparison tables for table-based featured snippets");
    }
    
    if (howToStructured) {
      score += 20;
    } else if (/how to/i.test(formData.title)) {
      suggestions.push("Structure content with numbered steps for how-to snippets");
    }
    
    if (paaReady) {
      score += 25;
    } else {
      suggestions.push("Include H2/H3 headings as questions to target 'People Also Ask'");
    }

    const featuredSnippetReady = score >= 60;

    return {
      featuredSnippetReady,
      paaReady,
      definitionPresent,
      listFormatted,
      tableFormatted,
      howToStructured,
      score: Math.min(100, score),
      suggestions
    };
  }, [formData]);

  const aeoAnalysis = useMemo((): AEOAnalysis => {
    const content = formData.content.replace(/<[^>]*>/g, ' ');
    const recommendations: string[] = [];

    const questions = (content.match(/\?/g) || []).length;
    const sentences = content.split(/[.!?]+/).filter(s => s.trim().length > 10);
    const questionAnswerFormat = Math.min(100, questions * 15);

    const shortAnswers = sentences.filter(s => s.split(/\s+/).length <= 40).length;
    const conciseAnswers = sentences.length > 0 ? Math.round((shortAnswers / sentences.length) * 100) : 0;

    const hasCitations = /according to|research|study|source|data from/i.test(content);
    const hasNumbers = /\d+%|\$[\d,]+|\d+ (years?|months?|weeks?)/i.test(content);
    const citationWorthy = (hasCitations ? 50 : 0) + (hasNumbers ? 50 : 0);

    const hasDefinitions = /is a |are |refers to |means /i.test(content);
    const hasLists = /<ul|<ol/i.test(formData.content);
    const factualContent = (hasDefinitions ? 40 : 0) + (hasLists ? 30 : 0) + (hasNumbers ? 30 : 0);

    const overallScore = Math.round((questionAnswerFormat + conciseAnswers + citationWorthy + factualContent) / 4);

    if (questionAnswerFormat < 30) {
      recommendations.push("Include more question-and-answer format content for AI search visibility");
    }
    if (conciseAnswers < 50) {
      recommendations.push("Keep answers concise (under 40 words) for AI extraction");
    }
    if (!hasCitations) {
      recommendations.push("Add citations and sources to increase citation-worthiness");
    }
    if (!hasDefinitions) {
      recommendations.push("Include clear definitions that AI can quote directly");
    }

    return { questionAnswerFormat, conciseAnswers, citationWorthy, factualContent, overallScore, recommendations };
  }, [formData]);

  const generateOutlineMutation = useMutation({
    mutationFn: async () => {
      const response = await apiRequest("POST", "/api/blog/generate-outline", {
        topic: formData.title || formData.focusKeyphrase,
        keyphrase: formData.focusKeyphrase,
        category: formData.category
      });
      return response.json();
    },
    onSuccess: (data) => {
      if (data.outline) {
        setSuggestedOutline(data.outline);
      }
      toast({ title: "Outline Generated", description: "Review and apply the suggested structure" });
    },
    onError: (error: Error) => {
      toast({ title: "Error", description: error.message, variant: "destructive" });
    }
  });

  const fetchInternalLinksMutation = useMutation({
    mutationFn: async () => {
      const response = await apiRequest("POST", "/api/blog/suggest-internal-links", {
        content: formData.content,
        title: formData.title,
        keyphrase: formData.focusKeyphrase,
        category: formData.category,
        currentSlug: formData.slug
      });
      return response.json();
    },
    onSuccess: (data) => {
      if (data.suggestions) {
        setInternalLinkSuggestions(data.suggestions);
      }
      toast({ title: "Links Found", description: `${data.suggestions?.length || 0} internal linking opportunities` });
    },
    onError: (error: Error) => {
      toast({ title: "Error", description: error.message, variant: "destructive" });
    }
  });

  const applyOutline = () => {
    if (suggestedOutline.length === 0) return;
    
    const outlineHtml = suggestedOutline.map(heading => 
      `<h2>${heading}</h2>\n<p>[Write content for this section]</p>\n`
    ).join('\n');
    
    setFormData((prev: any) => ({
      ...prev,
      content: prev.content + '\n\n' + outlineHtml
    }));
    
    toast({ title: "Outline Applied", description: "H2 headings added to your content" });
  };

  const getScoreColor = (score: number) => {
    if (score >= 70) return "text-green-500";
    if (score >= 40) return "text-[#C8A661]";
    return "text-red-500";
  };

  const getScoreBg = (score: number) => {
    if (score >= 70) return "bg-green-500";
    if (score >= 40) return "bg-[#C8A661]";
    return "bg-red-500";
  };

  return (
    <div className="space-y-6">
      <Card className="border-[#C8A661]/30 bg-gradient-to-br from-[#C8A661]/5 to-transparent">
        <CardHeader className="pb-2 px-3">
          <div className="space-y-2">
            <CardTitle className="flex items-center gap-1.5 text-sm">
              <Sparkles className="h-4 w-4 text-[#C8A661]" />
              Premium Content Analysis
            </CardTitle>
            <CardDescription className="text-xs">
              Enterprise-grade analysis for top 5 rankings
            </CardDescription>
            <div className="flex flex-wrap gap-1">
              <Badge variant="outline" className={`${getScoreColor(eatAnalysis.overall)} border-current text-[9px] px-1.5 py-0`}>
                E-E-A-T: {eatAnalysis.overall}%
              </Badge>
              <Badge variant="outline" className={`${getScoreColor(contentStructure.structureScore)} border-current text-[9px] px-1.5 py-0`}>
                Structure: {contentStructure.structureScore}%
              </Badge>
              <Badge variant="outline" className={`${getScoreColor(snippetOptimization.score)} border-current text-[9px] px-1.5 py-0`}>
                Snipp: {snippetOptimization.score}%
              </Badge>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <Tabs value={activeAnalysisTab} onValueChange={setActiveAnalysisTab}>
            <TabsList className="grid w-full grid-cols-8 mb-6">
              <TabsTrigger value="eeat" className="text-xs gap-0.5 px-1" data-testid="tab-eeat">
                <Shield className="h-3 w-3" />
                E-E-A-T
              </TabsTrigger>
              <TabsTrigger value="keywords" className="text-xs gap-0.5 px-1" data-testid="tab-keywords">
                <Hash className="h-3 w-3" />
                Keys
              </TabsTrigger>
              <TabsTrigger value="structure" className="text-xs gap-0.5 px-1" data-testid="tab-structure">
                <List className="h-3 w-3" />
                Build
              </TabsTrigger>
              <TabsTrigger value="snippets" className="text-xs gap-0.5 px-1" data-testid="tab-snippets">
                <Target className="h-3 w-3" />
                Snip
              </TabsTrigger>
              <TabsTrigger value="aeo" className="text-xs gap-0.5 px-1" data-testid="tab-aeo">
                <Brain className="h-3 w-3" />
                AEO
              </TabsTrigger>
              <TabsTrigger value="links" className="text-xs gap-0.5 px-1" data-testid="tab-links">
                <Link2 className="h-3 w-3" />
                Links
              </TabsTrigger>
              <TabsTrigger value="health" className="text-xs gap-0.5 px-1" data-testid="tab-health">
                <RefreshCw className="h-3 w-3" />
                Fresh
              </TabsTrigger>
              <TabsTrigger value="serp" className="text-xs gap-0.5 px-1" data-testid="tab-serp">
                <TrendingUp className="h-3 w-3" />
                SERP
              </TabsTrigger>
            </TabsList>

            <TabsContent value="eeat" className="space-y-4">
              <div className="grid grid-cols-2 gap-2">
                {[
                  { label: "Experience", value: eatAnalysis.experience, icon: Eye, desc: "First-hand" },
                  { label: "Expertise", value: eatAnalysis.expertise, icon: Award, desc: "Mastery" },
                  { label: "Authority", value: eatAnalysis.authority, icon: Globe, desc: "Recognition" },
                  { label: "Trust", value: eatAnalysis.trust, icon: Shield, desc: "Credibility" }
                ].map(({ label, value, icon: Icon, desc }) => (
                  <Card key={label} className="text-center p-2">
                    <div className="flex items-center justify-center gap-2">
                      <Icon className={`h-4 w-4 ${getScoreColor(value)}`} />
                      <div className={`text-lg font-bold ${getScoreColor(value)}`}>{value}%</div>
                    </div>
                    <div className="text-xs font-medium truncate">{label}</div>
                  </Card>
                ))}
              </div>

              <div className="space-y-3 mt-4">
                <Card className="border-red-500/30">
                  <CardHeader className="py-2 px-3">
                    <CardTitle className="text-xs flex items-center gap-1">
                      <CircleX className="h-3 w-3 text-red-500" />
                      Issues ({eatAnalysis.issues.length})
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="pt-0 px-3 pb-2">
                    <ScrollArea className="h-24">
                      <div className="space-y-1">
                        {eatAnalysis.issues.length > 0 ? eatAnalysis.issues.map((issue, i) => (
                          <div key={i} className="text-xs flex items-start gap-1">
                            <X className="h-2.5 w-2.5 text-red-500 mt-0.5 flex-shrink-0" />
                            <span className="break-words leading-tight">{issue}</span>
                          </div>
                        )) : (
                          <p className="text-xs text-green-500">No critical issues!</p>
                        )}
                      </div>
                    </ScrollArea>
                  </CardContent>
                </Card>

                <Card className="border-[#C8A661]/30">
                  <CardHeader className="py-2 px-3">
                    <CardTitle className="text-xs flex items-center gap-1">
                      <CircleMinus className="h-3 w-3 text-[#C8A661]" />
                      Improve ({eatAnalysis.improvements.length})
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="pt-0 px-3 pb-2">
                    <ScrollArea className="h-24">
                      <div className="space-y-1">
                        {eatAnalysis.improvements.map((item, i) => (
                          <div key={i} className="text-xs flex items-start gap-1">
                            <AlertTriangle className="h-2.5 w-2.5 text-[#C8A661] mt-0.5 flex-shrink-0" />
                            <span className="break-words leading-tight">{item}</span>
                          </div>
                        ))}
                      </div>
                    </ScrollArea>
                  </CardContent>
                </Card>

                <Card className="border-green-500/30">
                  <CardHeader className="py-2 px-3">
                    <CardTitle className="text-xs flex items-center gap-1">
                      <CircleCheck className="h-3 w-3 text-green-500" />
                      Strengths ({eatAnalysis.strengths.length})
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="pt-0 px-3 pb-2">
                    <ScrollArea className="h-24">
                      <div className="space-y-1">
                        {eatAnalysis.strengths.map((item, i) => (
                          <div key={i} className="text-xs flex items-start gap-1">
                            <Check className="h-2.5 w-2.5 text-green-500 mt-0.5 flex-shrink-0" />
                            <span className="break-words leading-tight">{item}</span>
                          </div>
                        ))}
                      </div>
                    </ScrollArea>
                  </CardContent>
                </Card>
              </div>
            </TabsContent>

            <TabsContent value="keywords" className="space-y-4">
              <div className="space-y-4">
                <Card>
                  <CardHeader className="py-2 px-3">
                    <CardTitle className="text-xs">Keyword Density</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-3 px-3 pb-3">
                    <div>
                      <div className="flex justify-between text-xs mb-1 gap-1">
                        <span className="font-medium truncate">"{formData.focusKeyphrase || 'Not set'}"</span>
                        <span className={`${getScoreColor(keywordAnalysis.primaryDensity >= 0.5 && keywordAnalysis.primaryDensity <= 2.5 ? 70 : 30)} flex-shrink-0`}>
                          {keywordAnalysis.primaryDensity.toFixed(2)}%
                        </span>
                      </div>
                      <Progress 
                        value={Math.min(keywordAnalysis.primaryDensity * 40, 100)} 
                        className="h-1.5"
                      />
                      <p className="text-xs text-muted-foreground mt-0.5">Optimal: 1-2%</p>
                    </div>

                    {keywordAnalysis.secondaryDensities.length > 0 && (
                      <ScrollArea className="h-20">
                        <div className="space-y-1">
                          <p className="text-xs font-medium">Secondary</p>
                          {keywordAnalysis.secondaryDensities.map((kd, i) => (
                            <div key={i} className="flex justify-between text-xs gap-1">
                              <span className="truncate">"{kd.keyword}"</span>
                              <span className={`${getScoreColor(kd.density >= 0.3 ? 70 : 30)} flex-shrink-0`}>
                                {kd.density.toFixed(2)}%
                              </span>
                            </div>
                          ))}
                        </div>
                      </ScrollArea>
                    )}

                    <div className="pt-1">
                      <div className="flex justify-between text-xs mb-1">
                        <span>Semantic Score</span>
                        <span className={getScoreColor(keywordAnalysis.semanticScore)}>{keywordAnalysis.semanticScore}%</span>
                      </div>
                      <Progress value={keywordAnalysis.semanticScore} className="h-1.5" />
                    </div>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader className="py-2 px-3">
                    <CardTitle className="text-xs">LSI Keywords</CardTitle>
                    <CardDescription className="text-xs">Click to copy</CardDescription>
                  </CardHeader>
                  <CardContent className="px-3 pb-3">
                    <ScrollArea className="h-20">
                      <div className="flex flex-wrap gap-1">
                        {keywordAnalysis.lsiKeywords.map((kw, i) => (
                          <Badge 
                            key={i} 
                            variant="outline" 
                            className="cursor-pointer hover:bg-primary/10 text-xs"
                            onClick={() => navigator.clipboard.writeText(kw)}
                            data-testid={`badge-lsi-${i}`}
                          >
                            {kw}
                          </Badge>
                        ))}
                      </div>
                    </ScrollArea>
                    {keywordAnalysis.recommendations.length > 0 && (
                      <div className="mt-2 pt-2 border-t space-y-1">
                        {keywordAnalysis.recommendations.map((rec, i) => (
                          <p key={i} className="text-xs text-[#C8A661] flex items-start gap-1">
                            <AlertTriangle className="h-2.5 w-2.5 mt-0.5 flex-shrink-0" />
                            <span className="break-words leading-tight">{rec}</span>
                          </p>
                        ))}
                      </div>
                    )}
                  </CardContent>
                </Card>
              </div>
            </TabsContent>

            <TabsContent value="structure" className="space-y-4">
              <div className="space-y-4">
                <Card>
                  <CardHeader className="py-2 px-3">
                    <CardTitle className="text-xs">Content Structure</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-2 px-3 pb-3">
                    <div className="flex justify-between items-center">
                      <span className="text-xs">H2 Headings</span>
                      <Badge variant={contentStructure.h2Count >= 3 ? "default" : "secondary"} className="text-xs">
                        {contentStructure.h2Count}
                      </Badge>
                    </div>
                    <div className="flex justify-between items-center">
                      <span className="text-xs">H3 Subheadings</span>
                      <Badge variant={contentStructure.h3Count >= 2 ? "default" : "secondary"} className="text-xs">
                        {contentStructure.h3Count}
                      </Badge>
                    </div>
                    <div className="flex justify-between items-center">
                      <span className="text-xs">Paragraphs</span>
                      <Badge variant="outline" className="text-xs">{contentStructure.paragraphCount}</Badge>
                    </div>
                    <div className="flex justify-between items-center">
                      <span className="text-xs">Avg. Paragraph</span>
                      <Badge variant={contentStructure.averageParagraphLength <= 100 ? "default" : "secondary"} className="text-xs">
                        {contentStructure.averageParagraphLength}w
                      </Badge>
                    </div>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader className="py-2 px-3">
                    <CardTitle className="text-xs">Content Elements</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-1 px-3 pb-3">
                    <div className="grid grid-cols-2 gap-1">
                      {[
                        { label: "Intro", value: contentStructure.hasIntro },
                        { label: "Conclusion", value: contentStructure.hasConclusion },
                        { label: "CTA", value: contentStructure.hasCTA },
                        { label: "FAQ", value: contentStructure.hasFAQ },
                        { label: "Lists", value: contentStructure.hasList },
                        { label: "Tables", value: contentStructure.hasTable },
                        { label: "Images", value: contentStructure.hasImage },
                        { label: "Quotes", value: contentStructure.hasQuote }
                      ].map(({ label, value }) => (
                        <div key={label} className="flex justify-between items-center text-xs gap-1">
                          <span className="truncate">{label}</span>
                          {value ? (
                            <Check className="h-3 w-3 text-green-500 flex-shrink-0" />
                          ) : (
                            <X className="h-3 w-3 text-muted-foreground flex-shrink-0" />
                          )}
                        </div>
                      ))}
                    </div>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader className="py-2 px-3">
                    <CardTitle className="text-xs flex items-center gap-1">
                      <Sparkles className="h-3 w-3 text-[#C8A661]" />
                      AI Outline Generator
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-2 px-3 pb-3">
                    <Button 
                      onClick={() => generateOutlineMutation.mutate()}
                      disabled={generateOutlineMutation.isPending || !formData.focusKeyphrase}
                      className="w-full"
                      size="sm"
                      data-testid="button-generate-outline"
                    >
                      {generateOutlineMutation.isPending ? (
                        <Loader2 className="h-3 w-3 mr-1 animate-spin" />
                      ) : (
                        <Sparkles className="h-3 w-3 mr-1" />
                      )}
                      Generate Outline
                    </Button>
                    
                    {suggestedOutline.length > 0 && (
                      <ScrollArea className="h-40">
                        <div className="space-y-1">
                          <p className="text-xs font-medium">Suggested:</p>
                          {suggestedOutline.map((heading, i) => (
                            <div key={i} className="text-xs p-1.5 bg-muted rounded break-words">
                              <span className="text-muted-foreground">H2:</span> {heading}
                            </div>
                          ))}
                          <Button 
                            size="sm" 
                            variant="outline" 
                            className="w-full mt-2"
                            onClick={applyOutline}
                            data-testid="button-apply-outline"
                          >
                            <Play className="h-3 w-3 mr-1" />
                            Apply
                          </Button>
                        </div>
                      </ScrollArea>
                    )}
                  </CardContent>
                </Card>
              </div>

              <Card className="border-[#C8A661]/30">
                <CardHeader className="py-3">
                  <CardTitle className="text-sm">Premium Blog Structure Template</CardTitle>
                  <CardDescription className="text-xs">
                    Perfect structure for rankings
                  </CardDescription>
                </CardHeader>
                <CardContent className="px-3 pb-3">
                  <div className="grid grid-cols-3 gap-1 text-xs">
                    {[
                      { num: "1", label: "H1 Title" },
                      { num: "2", label: "Hook" },
                      { num: "3", label: "Image" },
                      { num: "4", label: "Promise" },
                      { num: "5", label: "Content" },
                      { num: "6", label: "Quote" },
                      { num: "7", label: "CTA #1" },
                      { num: "8", label: "How-To" },
                      { num: "9", label: "Final CTA" }
                    ].map(({ num, label }) => (
                      <div key={num} className="text-center p-1.5 bg-muted rounded">
                        <div className="font-bold text-[#C8A661] text-xs">{num}</div>
                        <div className="font-medium text-xs truncate">{label}</div>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            </TabsContent>

            <TabsContent value="snippets" className="space-y-4">
              <Card>
                <CardHeader className="py-2 px-3">
                  <div className="flex items-center justify-between">
                    <CardTitle className="text-xs flex items-center gap-1">
                      <Target className="h-3 w-3 text-[#C8A661]" />
                      Snippet Score
                    </CardTitle>
                    <div className={`text-lg font-bold ${getScoreColor(snippetOptimization.score)}`}>
                      {snippetOptimization.score}%
                    </div>
                  </div>
                </CardHeader>
                <CardContent className="space-y-2 px-3 pb-3">
                  <div className="grid grid-cols-2 gap-1">
                    {[
                      { label: "Definition", value: snippetOptimization.definitionPresent },
                      { label: "Lists", value: snippetOptimization.listFormatted },
                      { label: "Tables", value: snippetOptimization.tableFormatted },
                      { label: "How-to", value: snippetOptimization.howToStructured },
                      { label: "PAA Ready", value: snippetOptimization.paaReady }
                    ].map(({ label, value }) => (
                      <div key={label} className="flex justify-between items-center text-xs">
                        <span className="truncate">{label}</span>
                        {value ? (
                          <Check className="h-3 w-3 text-green-500 flex-shrink-0" />
                        ) : (
                          <X className="h-3 w-3 text-muted-foreground flex-shrink-0" />
                        )}
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardHeader className="py-2 px-3">
                  <CardTitle className="text-xs">Tips</CardTitle>
                </CardHeader>
                <CardContent className="px-3 pb-3">
                  <ScrollArea className="h-32">
                    <div className="space-y-2">
                      {snippetOptimization.suggestions.map((suggestion, i) => (
                        <div key={i} className="flex items-start gap-1 text-xs">
                          <Lightbulb className="h-3 w-3 text-[#C8A661] mt-0.5 flex-shrink-0" />
                          <span className="break-words leading-tight">{suggestion}</span>
                        </div>
                      ))}
                    </div>
                  </ScrollArea>
                </CardContent>
              </Card>
            </TabsContent>

            <TabsContent value="aeo" className="space-y-4">
              <Card>
                <CardHeader className="py-2 px-3">
                  <CardTitle className="text-xs flex items-center gap-1">
                    <Brain className="h-3 w-3 text-purple-500" />
                    AEO Score
                  </CardTitle>
                  <CardDescription className="text-xs">
                    AI search optimization
                  </CardDescription>
                </CardHeader>
                <CardContent className="px-3 pb-3">
                  <div className="grid grid-cols-2 gap-2 mb-3">
                    {[
                      { label: "Q&A", value: aeoAnalysis.questionAnswerFormat },
                      { label: "Concise", value: aeoAnalysis.conciseAnswers },
                      { label: "Citable", value: aeoAnalysis.citationWorthy },
                      { label: "Factual", value: aeoAnalysis.factualContent }
                    ].map(({ label, value }) => (
                      <div key={label} className="flex items-center justify-between text-xs">
                        <span className="truncate">{label}</span>
                        <span className={`font-bold ${getScoreColor(value)}`}>{value}%</span>
                      </div>
                    ))}
                  </div>
                  <div className="text-center p-2 bg-muted rounded">
                    <div className={`text-lg font-bold ${getScoreColor(aeoAnalysis.overallScore)}`}>
                      {aeoAnalysis.overallScore}%
                    </div>
                    <div className="text-xs text-muted-foreground">Overall AEO</div>
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardHeader className="py-2 px-3">
                  <CardTitle className="text-xs">Tips</CardTitle>
                </CardHeader>
                <CardContent className="px-3 pb-3">
                  <ScrollArea className="h-28">
                    <div className="space-y-1">
                      {aeoAnalysis.recommendations.map((rec, i) => (
                        <div key={i} className="flex items-start gap-1 text-xs">
                          <AlertTriangle className="h-2.5 w-2.5 text-[#C8A661] mt-0.5 flex-shrink-0" />
                          <span className="break-words leading-tight">{rec}</span>
                        </div>
                      ))}
                    </div>
                  </ScrollArea>
                </CardContent>
              </Card>
            </TabsContent>

            <TabsContent value="links" className="space-y-4">
              <Card>
                <CardHeader className="py-2 px-3">
                  <CardTitle className="text-xs flex items-center gap-1">
                    <Link2 className="h-3 w-3 text-blue-500" />
                    Internal Links
                  </CardTitle>
                  <CardDescription className="text-xs">
                    Related content from 833+ articles
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-2 px-3 pb-3">
                  <Button 
                    onClick={() => fetchInternalLinksMutation.mutate()}
                    disabled={fetchInternalLinksMutation.isPending || !formData.content}
                    className="w-full"
                    size="sm"
                    data-testid="button-find-internal-links"
                  >
                    {fetchInternalLinksMutation.isPending ? (
                      <Loader2 className="h-3 w-3 mr-1 animate-spin" />
                    ) : (
                      <Search className="h-3 w-3 mr-1" />
                    )}
                    Find Links
                  </Button>

                  {internalLinkSuggestions.length > 0 ? (
                    <ScrollArea className="h-48">
                      <div className="space-y-2">
                        {internalLinkSuggestions.map((link, i) => (
                          <div key={i} className="p-2 bg-muted rounded text-xs">
                            <div className="font-medium truncate">{link.title}</div>
                            <div className="text-muted-foreground text-xs truncate">"{link.anchorText}"</div>
                            <div className="flex items-center gap-1 mt-1">
                              <Badge variant="outline" className="text-xs">{link.category}</Badge>
                              <Button 
                                size="sm" 
                                variant="ghost" 
                                className="h-5 px-1"
                                onClick={() => navigator.clipboard.writeText(`<a href="/blog/${link.slug}">${link.anchorText}</a>`)}
                                >
                                  <Copy className="h-3 w-3" />
                                </Button>
                              </div>
                            </div>
                          ))}
                        </div>
                      </ScrollArea>
                    ) : (
                      <p className="text-xs text-muted-foreground text-center py-4">
                        Click above to discover internal linking opportunities
                      </p>
                    )}
                  </CardContent>
                </Card>

              <Card>
                <CardHeader className="py-2 px-3">
                  <CardTitle className="text-xs">Quick Links</CardTitle>
                </CardHeader>
                <CardContent className="px-3 pb-3">
                  <div className="p-2 bg-[#C8A661]/10 rounded">
                    <p className="text-xs font-medium text-[#C8A661] mb-1">Click to copy:</p>
                    <div className="flex flex-wrap gap-1">
                      {[
                        { label: "Market", url: "/marketplace" },
                        { label: "List", url: "/list-your-laundromat" },
                        { label: "Calc", url: "/calculators" },
                        { label: "CLEANBI", url: "/cleanbi" },
                        { label: "Fund", url: "/funding" }
                      ].map(link => (
                        <Badge 
                          key={link.url}
                          variant="outline" 
                          className="cursor-pointer hover:bg-primary/10 text-xs"
                          onClick={() => navigator.clipboard.writeText(`<a href="${link.url}">${link.label}</a>`)}
                        >
                          {link.label}
                        </Badge>
                      ))}
                    </div>
                  </div>
                </CardContent>
              </Card>
            </TabsContent>

            <TabsContent value="health" className="space-y-4">
              {(() => {
                const hasCurrentStats = formData.content.includes("2024") || formData.content.includes("2025") || formData.content.includes("2026");
                const hasVerifiedLinks = contentStructure.wordCount > 500 && (formData.content.includes("<a") || formData.content.includes("href"));
                const hasOptimizedImages = formData.content.includes("<img") || formData.content.includes("![");
                const hasRefreshedMeta = formData.metaDescription.length >= 120;
                const freshnessChecks = [hasCurrentStats, hasVerifiedLinks, hasOptimizedImages, hasRefreshedMeta];
                const freshnessScore = freshnessChecks.filter(Boolean).length;
                const isFresh = freshnessScore >= 3;
                const needsReview = freshnessScore === 2;
                const isStale = freshnessScore < 2;

                return (
                  <>
                    <Card>
                      <CardHeader className="py-2 px-3">
                        <div className="flex items-center justify-between">
                          <CardTitle className="text-xs flex items-center gap-1">
                            <RefreshCw className="h-3 w-3 text-[#C8A661]" />
                            Content Freshness
                          </CardTitle>
                          <Badge 
                            variant={isFresh ? "default" : needsReview ? "secondary" : "destructive"} 
                            className="text-xs"
                          >
                            {isFresh ? "Fresh" : needsReview ? "Review" : "Stale"}
                          </Badge>
                        </div>
                      </CardHeader>
                      <CardContent className="px-3 pb-3 space-y-3">
                        <div className="grid grid-cols-2 gap-2">
                          <div className="text-center p-2 bg-muted rounded">
                            <Calendar className="h-4 w-4 mx-auto text-muted-foreground" />
                            <div className="text-xs font-medium mt-1">{isEditing ? "Editing" : "New"}</div>
                            <div className="text-xs text-muted-foreground">
                              {isEditing ? "Update mode" : "Creating"}
                            </div>
                          </div>
                          <div className="text-center p-2 bg-muted rounded">
                            <Timer className={`h-4 w-4 mx-auto ${isFresh ? 'text-green-500' : isStale ? 'text-red-500' : 'text-[#C8A661]'}`} />
                            <div className="text-xs font-medium mt-1">Score</div>
                            <div className={`text-xs ${isFresh ? 'text-green-500' : isStale ? 'text-red-500' : 'text-[#C8A661]'}`}>
                              {freshnessScore}/4
                            </div>
                          </div>
                        </div>

                        {isStale && (
                          <div className="p-2 bg-red-500/10 rounded border border-red-500/30">
                            <p className="text-xs text-red-600 flex items-center gap-1">
                              <AlertTriangle className="h-3 w-3" />
                              Content needs updating - check items below
                            </p>
                          </div>
                        )}
                        {needsReview && (
                          <div className="p-2 bg-[#C8A661]/10 rounded border border-[#C8A661]/30">
                            <p className="text-xs text-[#C8A661] flex items-center gap-1">
                              <AlertTriangle className="h-3 w-3" />
                              Some freshness issues - review recommended
                            </p>
                          </div>
                        )}
                        {isFresh && (
                          <div className="p-2 bg-green-500/10 rounded border border-green-500/30">
                            <p className="text-xs text-green-600 flex items-center gap-1">
                              <Check className="h-3 w-3" />
                              Content is current - no staleness alerts
                            </p>
                          </div>
                        )}
                      </CardContent>
                    </Card>

                    <Card>
                      <CardHeader className="py-2 px-3">
                        <CardTitle className="text-xs">Freshness Checklist</CardTitle>
                      </CardHeader>
                      <CardContent className="px-3 pb-3">
                        <div className="space-y-2">
                          {[
                            { label: "Current year stats (2024-2026)", value: hasCurrentStats },
                            { label: "Links verified", value: hasVerifiedLinks },
                            { label: "Images present", value: hasOptimizedImages },
                            { label: "Meta description (120+ chars)", value: hasRefreshedMeta }
                          ].map(({ label, value }) => (
                            <div key={label} className="flex justify-between items-center text-xs">
                              <span className="truncate">{label}</span>
                              {value ? (
                                <Check className="h-3 w-3 text-green-500 flex-shrink-0" />
                              ) : (
                                <X className="h-3 w-3 text-red-400 flex-shrink-0" />
                              )}
                            </div>
                          ))}
                        </div>
                      </CardContent>
                    </Card>
                  </>
                );
              })()}

              <Card className="border-[#C8A661]/30">
                <CardHeader className="py-2 px-3">
                  <CardTitle className="text-xs flex items-center gap-1">
                    <BarChart3 className="h-3 w-3 text-[#C8A661]" />
                    Blog Health Score
                  </CardTitle>
                </CardHeader>
                <CardContent className="px-3 pb-3">
                  <div className="text-center p-3 bg-gradient-to-br from-[#C8A661]/10 to-transparent rounded">
                    <div className={`text-2xl font-bold ${getScoreColor(
                      Math.round((eatAnalysis.overall + contentStructure.structureScore + snippetOptimization.score + aeoAnalysis.overallScore) / 4)
                    )}`}>
                      {Math.round((eatAnalysis.overall + contentStructure.structureScore + snippetOptimization.score + aeoAnalysis.overallScore) / 4)}%
                    </div>
                    <div className="text-xs text-muted-foreground">Overall Health</div>
                  </div>
                  <div className="grid grid-cols-2 gap-1 mt-2">
                    {[
                      { label: "E-E-A-T", value: eatAnalysis.overall },
                      { label: "Structure", value: contentStructure.structureScore },
                      { label: "Snippets", value: snippetOptimization.score },
                      { label: "AEO", value: aeoAnalysis.overallScore }
                    ].map(({ label, value }) => (
                      <div key={label} className="flex justify-between items-center text-xs p-1 bg-muted/50 rounded">
                        <span className="truncate">{label}</span>
                        <span className={`font-bold ${getScoreColor(value)}`}>{value}%</span>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            </TabsContent>

            <TabsContent value="serp" className="space-y-4">
              <Card>
                <CardHeader className="py-2 px-3">
                  <CardTitle className="text-xs flex items-center gap-1">
                    <TrendingUp className="h-3 w-3 text-[#C8A661]" />
                    Content Benchmarks
                  </CardTitle>
                  <CardDescription className="text-xs">
                    How your content compares to ranking standards
                  </CardDescription>
                </CardHeader>
                <CardContent className="px-3 pb-3">
                  {(() => {
                    const wordCount = contentStructure.wordCount || 0;
                    const h2Count = contentStructure.h2Count || 0;
                    const hasImages = contentStructure.hasImage;
                    const hasFAQ = contentStructure.hasFAQ;
                    const hasList = contentStructure.hasList;
                    
                    const benchmarks = [
                      { 
                        label: "Word Count", 
                        yours: wordCount, 
                        target: 2500, 
                        unit: "words",
                        met: wordCount >= 2000 
                      },
                      { 
                        label: "Headings (H2)", 
                        yours: h2Count, 
                        target: 6, 
                        unit: "sections",
                        met: h2Count >= 4 
                      },
                      { 
                        label: "Images", 
                        yours: hasImages ? "Yes" : "No", 
                        target: "Yes", 
                        unit: "",
                        met: hasImages 
                      },
                      { 
                        label: "FAQ Section", 
                        yours: hasFAQ ? "Yes" : "No", 
                        target: "Yes", 
                        unit: "",
                        met: hasFAQ 
                      },
                      { 
                        label: "Lists/Tables", 
                        yours: hasList ? "Yes" : "No", 
                        target: "Yes", 
                        unit: "",
                        met: hasList 
                      }
                    ];
                    
                    const metCount = benchmarks.filter(b => b.met).length;
                    const rankPotential = metCount >= 5 ? "High" : metCount >= 3 ? "Medium" : "Low";
                    const rankColor = metCount >= 5 ? "text-green-500" : metCount >= 3 ? "text-[#C8A661]" : "text-red-500";
                    
                    return (
                      <div className="space-y-3">
                        <div className="text-center p-2 bg-muted rounded">
                          <div className="text-xs text-muted-foreground">Ranking Potential</div>
                          <div className={`text-sm font-bold ${rankColor}`}>{rankPotential}</div>
                          <div className="text-[9px] text-muted-foreground">{metCount}/5 benchmarks met</div>
                        </div>
                        <div className="space-y-1.5">
                          {benchmarks.map((b) => (
                            <div key={b.label} className="flex items-center justify-between text-xs">
                              <span className="text-muted-foreground">{b.label}</span>
                              <div className="flex items-center gap-1">
                                <span className={b.met ? "text-green-500" : "text-red-400"}>
                                  {b.yours}{b.unit && ` ${b.unit}`}
                                </span>
                                <span className="text-muted-foreground">/ {b.target}{b.unit && ` ${b.unit}`}</span>
                                {b.met ? (
                                  <Check className="h-3 w-3 text-green-500" />
                                ) : (
                                  <X className="h-3 w-3 text-red-400" />
                                )}
                              </div>
                            </div>
                          ))}
                        </div>
                        <p className="text-[9px] text-muted-foreground text-center border-t pt-2">
                          Based on analysis of top-ranking content patterns
                        </p>
                      </div>
                    );
                  })()}
                </CardContent>
              </Card>

              <Card>
                <CardHeader className="py-2 px-3">
                  <CardTitle className="text-xs flex items-center gap-1">
                    <Network className="h-3 w-3 text-purple-500" />
                    Content Gap Analysis
                  </CardTitle>
                  <CardDescription className="text-xs">
                    Missing elements to improve rankings
                  </CardDescription>
                </CardHeader>
                <CardContent className="px-3 pb-3">
                  {(() => {
                    const gaps: string[] = [];
                    if (!contentStructure.hasFAQ) gaps.push("Add FAQ section with schema");
                    if (!contentStructure.hasTable) gaps.push("Include comparison table");
                    if (contentStructure.wordCount < 2000) gaps.push("Expand to 2000+ words");
                    if (contentStructure.h2Count < 4) gaps.push("Add more H2 sections");
                    if (!contentStructure.hasImage) gaps.push("Add relevant images");
                    if (!contentStructure.hasList) gaps.push("Include bullet lists");
                    if (!contentStructure.hasCTA) gaps.push("Add call-to-action");
                    if (formData.metaDescription.length < 120) gaps.push("Expand meta description");
                    
                    return gaps.length > 0 ? (
                      <div className="space-y-1.5">
                        {gaps.slice(0, 6).map((gap, i) => (
                          <div key={i} className="flex items-center gap-1.5 text-xs">
                            <AlertTriangle className="h-3 w-3 text-[#C8A661] flex-shrink-0" />
                            <span className="text-muted-foreground">{gap}</span>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <div className="text-center p-2">
                        <Check className="h-5 w-5 mx-auto text-green-500" />
                        <p className="text-xs text-green-500 mt-1">All content elements present!</p>
                      </div>
                    );
                  })()}
                </CardContent>
              </Card>
            </TabsContent>
          </Tabs>
        </CardContent>
      </Card>
    </div>
  );
}
