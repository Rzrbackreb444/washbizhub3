import { useState } from "react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Card } from "@/components/ui/card";
import { GamifiedLearningDashboard } from "@/components/GamifiedLearningDashboard";
import { InteractiveGuides } from "@/components/InteractiveGuides";
import { SEO } from "@/components/SEO";

const learningFaqs = [
  {
    question: "What courses are available for laundromat owners?",
    answer: "WashBizHub offers comprehensive courses covering laundromat operations, equipment maintenance, business management, marketing strategies, financial planning, and customer service. Courses range from beginner guides for new owners to advanced strategies for multi-location operators."
  },
  {
    question: "How do I track my learning progress?",
    answer: "The Learning Hub dashboard tracks your course completions, quiz scores, and skill development over time. You earn achievements and badges as you complete modules, and can see your overall progress toward mastering laundromat business fundamentals."
  },
  {
    question: "Are the laundromat courses free or paid?",
    answer: "WashBizHub offers both free foundational content and premium courses. Free members can access introductory guides and basic training. Premium subscribers unlock advanced courses, interactive simulations, and expert-led workshops."
  },
  {
    question: "Can I get certified through WashBizHub courses?",
    answer: "Yes! Completing certain course tracks earns you WashBizHub certifications that demonstrate your expertise. These certificates can be displayed on your business profiles and shared with lenders, partners, or customers."
  },
  {
    question: "What makes WashBizHub's training different from other resources?",
    answer: "Our courses are created by experienced laundromat owners and industry professionals with real-world operational experience. Content is regularly updated to reflect current industry trends, equipment innovations, and proven business strategies."
  }
];

export default function LearningPage() {
  const [activeTab, setActiveTab] = useState("dashboard");

  return (
    <>
      <SEO
        title="Laundromat Training & Courses - Learning Hub"
        description="Master laundromat operations with expert courses, guides, and certifications. Track progress, earn achievements, and grow your laundry business."
        canonicalUrl="/learning"
        ogType="course"
        keywords={[
          "laundromat training courses",
          "laundry business education",
          "coin laundry courses",
          "laundromat owner training",
          "laundry management courses",
          "laundromat operations guide",
          "laundry business certification",
          "laundromat learning hub",
          "coin laundry education",
          "laundromat business skills",
          "laundry industry training",
          "laundromat beginner course",
          "laundry business mastery"
        ]}
        breadcrumbs={[
          { name: "Home", url: "/" },
          { name: "Education", url: "/courses" },
          { name: "Learning Hub", url: "/learning" }
        ]}
        faqs={learningFaqs}
      />
    <div className="min-h-screen bg-background py-8" data-testid="page-learning">
      <div className="max-w-7xl mx-auto px-4 space-y-6">
        {/* Header */}
        <div className="text-center space-y-2 mb-8">
          <h1 className="text-4xl font-bold text-foreground" data-testid="text-learning-title">
            Your Learning Journey
          </h1>
          <p className="text-muted-foreground text-lg" data-testid="text-learning-subtitle">
            Track progress, unlock achievements, and master the laundromat business
          </p>
        </div>

        {/* Navigation Tabs */}
        <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
          <TabsList className="grid w-full grid-cols-3" data-testid="tabs-learning-nav">
            <TabsTrigger value="dashboard" data-testid="tab-dashboard">
              Dashboard
            </TabsTrigger>
            <TabsTrigger value="guides" data-testid="tab-guides">
              Guides
            </TabsTrigger>
            <TabsTrigger value="progress" data-testid="tab-progress">
              Progress
            </TabsTrigger>
          </TabsList>

          {/* Dashboard Tab */}
          <TabsContent value="dashboard" className="space-y-6 mt-6" data-testid="tabcontent-dashboard">
            <GamifiedLearningDashboard />
          </TabsContent>

          {/* Guides Tab */}
          <TabsContent value="guides" className="space-y-6 mt-6" data-testid="tabcontent-guides">
            <InteractiveGuides />
          </TabsContent>

          {/* Progress Tab */}
          <TabsContent value="progress" className="space-y-6 mt-6" data-testid="tabcontent-progress">
            <div className="grid md:grid-cols-3 gap-6">
              <Card className="p-6 text-center">
                <p className="text-3xl font-bold text-primary mb-1">3</p>
                <p className="text-sm font-semibold mb-1">Learning Tracks</p>
                <p className="text-xs text-muted-foreground">Operations, Finance, Marketing</p>
              </Card>
              <Card className="p-6 text-center">
                <p className="text-3xl font-bold text-primary mb-1">10</p>
                <p className="text-sm font-semibold mb-1">Pillar Guides</p>
                <p className="text-xs text-muted-foreground">In-depth industry references</p>
              </Card>
              <Card className="p-6 text-center">
                <p className="text-3xl font-bold text-primary mb-1">Pro</p>
                <p className="text-sm font-semibold mb-1">Unlock All Courses</p>
                <p className="text-xs text-muted-foreground">$149/mo — everything included</p>
              </Card>
            </div>
            <Card className="p-6">
              <h3 className="font-semibold text-foreground mb-4">Your Learning Milestones</h3>
              <div className="space-y-3">
                {[
                  { label: "Equipment & Technology", desc: "Commercial washers, dryers, IoT monitoring, POS systems" },
                  { label: "Business Finance", desc: "SBA loans, equipment financing, valuation methods, ROI analysis" },
                  { label: "Operations Mastery", desc: "Staffing, scheduling, pricing, wash-dry-fold services" },
                  { label: "Acquisition & Due Diligence", desc: "Finding deals, inspections, lease negotiation, legal review" },
                  { label: "Marketing & Growth", desc: "Local SEO, loyalty programs, digital advertising, referrals" },
                ].map((item, i) => (
                  <div key={i} className="flex items-start gap-3 p-3 rounded-md bg-muted/40">
                    <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center flex-shrink-0 mt-0.5">
                      <span className="text-sm font-bold text-primary">{i + 1}</span>
                    </div>
                    <div>
                      <p className="font-medium text-sm">{item.label}</p>
                      <p className="text-xs text-muted-foreground">{item.desc}</p>
                    </div>
                  </div>
                ))}
              </div>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </div>
    </>
  );
}
