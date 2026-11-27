import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "@/components/ui/dialog";
import { 
  List, HelpCircle, GitCompare, Newspaper, Lightbulb, 
  BookOpen, BarChart3, FileText, Copy, Check
} from "lucide-react";

interface BlogTemplate {
  id: string;
  name: string;
  category: string;
  icon: any;
  description: string;
  structure: string[];
  seoTitleTemplate: string;
  seoDescriptionTemplate: string;
  suggestedWordCount: number;
  sample: string;
}

const BLOG_TEMPLATES: BlogTemplate[] = [
  {
    id: "listicle",
    name: "Listicle",
    category: "engagement",
    icon: List,
    description: "Numbered list format that's highly shareable and easy to scan",
    structure: [
      "Compelling intro with list preview",
      "Numbered items (5-15 typically)",
      "Brief explanation for each item",
      "Bonus tip or honorable mentions",
      "Summary and call-to-action"
    ],
    seoTitleTemplate: "[Number] [Topic] That [Benefit] — WashBizHub",
    seoDescriptionTemplate: "Discover the top [number] [topic] for laundromat owners. From [item1] to [itemN], boost your [benefit] today.",
    suggestedWordCount: 1500,
    sample: `# 7 Laundromat Revenue Boosters That Actually Work

Running a laundromat isn't just about washers and dryers anymore. Here are 7 proven ways to increase your revenue...

## 1. Optimize Your Wash-Dry-Fold Pricing
Studies show that WDF services can account for 40% of total revenue...

## 2. Add Vending Machines
Strategic placement of vending machines can add $200-500/month...

[Continue with remaining items]

## Conclusion
Implementing even 2-3 of these strategies can significantly boost your bottom line.`
  },
  {
    id: "how-to",
    name: "How-To Guide",
    category: "educational",
    icon: HelpCircle,
    description: "Step-by-step instructions that solve specific problems",
    structure: [
      "Problem statement and reader benefit",
      "What you'll need (prerequisites/tools)",
      "Numbered step-by-step instructions",
      "Pro tips and common mistakes",
      "Expected outcome and next steps"
    ],
    seoTitleTemplate: "How to [Action] [Topic] in [Timeframe] — WashBizHub",
    seoDescriptionTemplate: "Learn how to [action] your laundromat [topic] with our step-by-step guide. Expert tips for [benefit].",
    suggestedWordCount: 2000,
    sample: `# How to Price Your Laundromat for Maximum Profit

Pricing your laundromat services correctly is the difference between thriving and just surviving...

## What You'll Need
- Current utility costs breakdown
- Competitor analysis (we'll show you how)
- Customer demographic data

## Step 1: Calculate Your True Operating Costs
Before setting prices, you need to know exactly what each load costs you...

## Step 2: Research Local Competition
Visit or call 3-5 nearby laundromats and record their prices...

[Continue with remaining steps]

## Pro Tips
- Avoid pricing in round numbers ($3.00 vs $2.75)
- Consider time-of-day pricing for busy periods`
  },
  {
    id: "comparison",
    name: "Comparison",
    category: "decision",
    icon: GitCompare,
    description: "Side-by-side analysis helping readers make informed decisions",
    structure: [
      "Introduction with comparison criteria",
      "Brief overview of each option",
      "Feature-by-feature comparison table",
      "Pros and cons for each option",
      "Final verdict with use-case recommendations"
    ],
    seoTitleTemplate: "[Option A] vs [Option B]: Which Is Better for [Use Case]?",
    seoDescriptionTemplate: "Compare [Option A] and [Option B] for your laundromat. Detailed analysis of features, costs, and ROI to help you decide.",
    suggestedWordCount: 2500,
    sample: `# Speed Queen vs Dexter: Which Commercial Washer Is Right for Your Laundromat?

Choosing between Speed Queen and Dexter is one of the biggest decisions you'll make...

## Quick Comparison Table
| Feature | Speed Queen | Dexter |
|---------|-------------|--------|
| Build Quality | 9/10 | 8/10 |
| Cycle Speed | 8/10 | 9/10 |
| Energy Efficiency | 7/10 | 9/10 |

## Speed Queen: In-Depth Analysis
Known for bulletproof reliability...

## Dexter: In-Depth Analysis
Industry leader in efficiency...

## The Verdict
**Choose Speed Queen if:** You prioritize durability and have limited technical support nearby.
**Choose Dexter if:** Energy costs are high and you want cutting-edge technology.`
  },
  {
    id: "news",
    name: "News/Update",
    category: "timely",
    icon: Newspaper,
    description: "Breaking news, industry updates, and trend analysis",
    structure: [
      "News hook with key facts",
      "Background context",
      "Expert quotes or data",
      "Impact analysis for readers",
      "What to do next / action items"
    ],
    seoTitleTemplate: "[Breaking/New]: [Topic] [Impact Statement] — WashBizHub",
    seoDescriptionTemplate: "[Topic] update: What laundromat owners need to know about [subject] and how it affects your business.",
    suggestedWordCount: 800,
    sample: `# New Water Regulations Could Cost Laundromat Owners 15% More in 2024

California's Water Resources Control Board announced new efficiency requirements that will affect commercial laundries starting January 2024...

## What's Changing
The new regulations require...

## Why This Matters
For an average laundromat, this could mean...

## What You Should Do Now
1. Audit your current water usage
2. Request quotes for high-efficiency equipment
3. Apply for available rebates before December 31`
  },
  {
    id: "case-study",
    name: "Case Study",
    category: "proof",
    icon: BarChart3,
    description: "Real-world success stories with measurable results",
    structure: [
      "Client overview and challenge",
      "Solution implemented",
      "Process and timeline",
      "Measurable results with data",
      "Key takeaways and lessons learned"
    ],
    seoTitleTemplate: "Case Study: How [Business] [Achieved Result] — WashBizHub",
    seoDescriptionTemplate: "Learn how [business] achieved [specific result] using [method/tool]. Real numbers and actionable insights inside.",
    suggestedWordCount: 1800,
    sample: `# Case Study: How Sunny's Laundry Increased Revenue 43% in 6 Months

When Mike Thompson bought Sunny's Laundry in Phoenix, the 20-machine store was barely breaking even...

## The Challenge
- Monthly revenue: $12,000
- Outdated equipment (15+ years old)
- No marketing presence
- High utility costs

## The Solution
Working with WashBizHub consultants, Mike implemented...

## The Results
After 6 months:
- Monthly revenue: $17,160 (+43%)
- Utility costs: Down 22%
- Google reviews: 4 to 67

## Key Takeaways
1. Equipment investment pays back within 18 months
2. Simple marketing works in local markets
3. Customer experience drives repeat business`
  },
  {
    id: "ultimate-guide",
    name: "Ultimate Guide",
    category: "comprehensive",
    icon: BookOpen,
    description: "Comprehensive, authoritative resource on a topic",
    structure: [
      "Executive summary with jump links",
      "Foundation/basics section",
      "Deep-dive chapters (5-10)",
      "Advanced strategies",
      "FAQ section",
      "Resources and next steps"
    ],
    seoTitleTemplate: "The Ultimate Guide to [Topic] for Laundromat Owners (2024)",
    seoDescriptionTemplate: "Everything you need to know about [topic] for your laundromat. Comprehensive guide covering [subtopics] with expert insights.",
    suggestedWordCount: 5000,
    sample: `# The Ultimate Guide to Buying a Laundromat in 2024

This comprehensive guide covers everything from finding deals to closing the purchase...

## Table of Contents
1. [Is Laundromat Ownership Right for You?](#chapter-1)
2. [Finding Laundromats for Sale](#chapter-2)
3. [Due Diligence Checklist](#chapter-3)
...

## Chapter 1: Is Laundromat Ownership Right for You?
Before diving into the search, let's ensure this business model matches your goals...

[Continue with comprehensive content]`
  },
];

interface BlogTemplatesProps {
  onSelectTemplate: (template: BlogTemplate) => void;
}

export function BlogTemplates({ onSelectTemplate }: BlogTemplatesProps) {
  const [selectedTemplate, setSelectedTemplate] = useState<BlogTemplate | null>(null);
  const [previewOpen, setPreviewOpen] = useState(false);
  const [copied, setCopied] = useState(false);

  const handleCopy = () => {
    if (selectedTemplate) {
      navigator.clipboard.writeText(selectedTemplate.sample);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const handleUseTemplate = () => {
    if (selectedTemplate) {
      onSelectTemplate(selectedTemplate);
      setPreviewOpen(false);
    }
  };

  return (
    <>
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <FileText className="w-5 h-5" />
            Content Templates
          </CardTitle>
          <CardDescription>Start with a proven structure for better engagement</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {BLOG_TEMPLATES.map(template => {
              const Icon = template.icon;
              return (
                <button
                  key={template.id}
                  onClick={() => {
                    setSelectedTemplate(template);
                    setPreviewOpen(true);
                  }}
                  className="flex flex-col items-start gap-2 p-4 rounded-md border bg-card hover:bg-accent/30 transition-colors text-left"
                  data-testid={`template-${template.id}`}
                >
                  <div className="flex items-center gap-2">
                    <div className="p-2 rounded-md bg-primary/10">
                      <Icon className="w-4 h-4 text-primary" />
                    </div>
                    <div>
                      <h3 className="font-medium">{template.name}</h3>
                      <Badge variant="outline" className="text-xs mt-1">
                        {template.suggestedWordCount.toLocaleString()} words
                      </Badge>
                    </div>
                  </div>
                  <p className="text-sm text-muted-foreground">{template.description}</p>
                </button>
              );
            })}
          </div>
        </CardContent>
      </Card>

      <Dialog open={previewOpen} onOpenChange={setPreviewOpen}>
        <DialogContent className="max-w-2xl max-h-[80vh]">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              {selectedTemplate && (
                <>
                  <selectedTemplate.icon className="w-5 h-5 text-primary" />
                  {selectedTemplate.name} Template
                </>
              )}
            </DialogTitle>
            <DialogDescription>
              {selectedTemplate?.description}
            </DialogDescription>
          </DialogHeader>

          {selectedTemplate && (
            <div className="space-y-4">
              <div>
                <h4 className="font-medium mb-2">Structure</h4>
                <ol className="list-decimal list-inside space-y-1 text-sm text-muted-foreground">
                  {selectedTemplate.structure.map((item, i) => (
                    <li key={i}>{item}</li>
                  ))}
                </ol>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <h4 className="font-medium mb-1 text-sm">SEO Title Template</h4>
                  <code className="text-xs bg-muted p-2 rounded block">
                    {selectedTemplate.seoTitleTemplate}
                  </code>
                </div>
                <div>
                  <h4 className="font-medium mb-1 text-sm">Suggested Word Count</h4>
                  <p className="text-lg font-bold text-primary">
                    {selectedTemplate.suggestedWordCount.toLocaleString()} words
                  </p>
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between mb-2">
                  <h4 className="font-medium">Sample Content</h4>
                  <Button variant="ghost" size="sm" onClick={handleCopy}>
                    {copied ? <Check className="w-4 h-4 mr-1" /> : <Copy className="w-4 h-4 mr-1" />}
                    {copied ? 'Copied!' : 'Copy'}
                  </Button>
                </div>
                <ScrollArea className="h-[200px] border rounded-md p-3 bg-muted/30">
                  <pre className="text-xs whitespace-pre-wrap font-mono">
                    {selectedTemplate.sample}
                  </pre>
                </ScrollArea>
              </div>
            </div>
          )}

          <DialogFooter>
            <Button variant="outline" onClick={() => setPreviewOpen(false)}>
              Cancel
            </Button>
            <Button onClick={handleUseTemplate} data-testid="button-use-template">
              Use This Template
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}

export { BLOG_TEMPLATES };
export type { BlogTemplate };
