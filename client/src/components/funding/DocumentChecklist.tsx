import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import { Progress } from "@/components/ui/progress";
import { Separator } from "@/components/ui/separator";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { 
  FileText, Download, CheckCircle2, Circle, Building2, 
  Briefcase, PiggyBank, Zap, ArrowRight, Printer, Clock,
  Info, AlertCircle, FolderOpen, Shield, Star, ExternalLink
} from "lucide-react";

interface DocumentItem {
  id: string;
  name: string;
  description: string;
  required: boolean;
  category: string;
  estimatedTime: string;
  tips?: string;
}

const LOAN_TYPES = [
  { 
    id: "sba", 
    name: "SBA 7(a) Loan", 
    icon: Building2, 
    description: "Best rates, 10-25 year terms",
    timeline: "30-45 days",
    docCount: 10
  },
  { 
    id: "acquisition", 
    name: "Business Acquisition", 
    icon: Briefcase, 
    description: "Buying existing laundromat",
    timeline: "21-30 days",
    docCount: 8
  },
  { 
    id: "startup", 
    name: "Startup Funding", 
    icon: PiggyBank, 
    description: "New business, no operating history",
    timeline: "14-21 days",
    docCount: 7
  },
  { 
    id: "fast", 
    name: "Fast/Alternative", 
    icon: Zap, 
    description: "Quick approval, minimal docs",
    timeline: "3-5 days",
    docCount: 4
  },
];

const DOCUMENT_REQUIREMENTS: Record<string, DocumentItem[]> = {
  sba: [
    { id: "tax-personal-3yr", name: "Personal Tax Returns (3 years)", description: "Complete returns with all schedules (1040, K-1s)", required: true, category: "Tax Documents", estimatedTime: "Already available", tips: "Include all pages, signatures, and W-2s" },
    { id: "tax-business-3yr", name: "Business Tax Returns (3 years)", description: "If applicable for existing business ownership", required: true, category: "Tax Documents", estimatedTime: "Already available", tips: "Include all schedules and K-1 distributions" },
    { id: "bank-6mo", name: "Bank Statements (6 months)", description: "All business and personal accounts", required: true, category: "Financial Statements", estimatedTime: "1-2 days", tips: "Download from online banking, ensure all pages included" },
    { id: "pnl", name: "Profit & Loss Statement", description: "Year-to-date and prior full year", required: true, category: "Financial Statements", estimatedTime: "1-3 days", tips: "Have CPA prepare or export from QuickBooks" },
    { id: "balance-sheet", name: "Balance Sheet", description: "Current balance sheet as of month-end", required: true, category: "Financial Statements", estimatedTime: "1-3 days", tips: "Should match bank statement balances" },
    { id: "business-plan", name: "Business Plan", description: "Executive summary, projections, use of funds", required: true, category: "Business Documents", estimatedTime: "3-7 days", tips: "WashBizHub AI Business Plan Generator can help" },
    { id: "purchase-agreement", name: "Purchase Agreement/LOI", description: "Signed agreement or letter of intent", required: false, category: "Business Documents", estimatedTime: "1-2 days", tips: "Include asset allocation and earnest money terms" },
    { id: "id", name: "Government-Issued ID", description: "Valid driver's license or passport", required: true, category: "Personal Documents", estimatedTime: "Already available" },
    { id: "resume", name: "Owner Resume/Bio", description: "Professional experience and qualifications", required: true, category: "Personal Documents", estimatedTime: "1-2 days", tips: "Highlight any management or industry experience" },
    { id: "sba-forms", name: "SBA Forms (1919, 912, 413)", description: "Provided by lender during application", required: true, category: "SBA Specific", estimatedTime: "1-2 hours", tips: "Lender will provide forms and instructions" },
  ],
  acquisition: [
    { id: "tax-personal-2yr", name: "Personal Tax Returns (2 years)", description: "Complete returns with all schedules", required: true, category: "Tax Documents", estimatedTime: "Already available" },
    { id: "bank-3mo", name: "Bank Statements (3 months)", description: "Personal accounts showing liquid assets", required: true, category: "Financial Statements", estimatedTime: "1-2 days" },
    { id: "seller-tax-3yr", name: "Seller's Tax Returns (3 years)", description: "Business returns for target acquisition", required: true, category: "Acquisition Documents", estimatedTime: "Request from seller", tips: "Critical for due diligence - verify accuracy" },
    { id: "seller-pnl", name: "Seller's P&L (3 years)", description: "Detailed profit and loss statements", required: true, category: "Acquisition Documents", estimatedTime: "Request from seller" },
    { id: "purchase-agreement-acq", name: "Asset Purchase Agreement", description: "Fully executed with all exhibits", required: true, category: "Acquisition Documents", estimatedTime: "1-2 weeks", tips: "Have attorney review before signing" },
    { id: "equipment-list", name: "Equipment List & Appraisal", description: "Itemized list with ages, conditions, values", required: true, category: "Acquisition Documents", estimatedTime: "3-5 days", tips: "Include serial numbers and recent photos" },
    { id: "lease-copy", name: "Current Lease Agreement", description: "With remaining terms and renewal options", required: true, category: "Acquisition Documents", estimatedTime: "Request from seller", tips: "Verify landlord will consent to assignment" },
    { id: "id-acq", name: "Government-Issued ID", description: "Valid driver's license or passport", required: true, category: "Personal Documents", estimatedTime: "Already available" },
  ],
  startup: [
    { id: "tax-personal-2yr-startup", name: "Personal Tax Returns (2 years)", description: "Complete returns demonstrating income history", required: true, category: "Tax Documents", estimatedTime: "Already available" },
    { id: "bank-3mo-startup", name: "Bank Statements (3 months)", description: "Showing available capital for injection", required: true, category: "Financial Statements", estimatedTime: "1-2 days" },
    { id: "business-plan-startup", name: "Comprehensive Business Plan", description: "Market analysis, 3-year projections, competitive analysis", required: true, category: "Business Documents", estimatedTime: "5-10 days", tips: "Include site selection criteria and break-even analysis" },
    { id: "credit-report", name: "Personal Credit Report", description: "From all 3 bureaus - will be pulled by lender", required: true, category: "Personal Documents", estimatedTime: "Pulled by lender" },
    { id: "id-startup", name: "Government-Issued ID", description: "Valid driver's license or passport", required: true, category: "Personal Documents", estimatedTime: "Already available" },
    { id: "proof-address", name: "Proof of Address", description: "Utility bill or bank statement (last 60 days)", required: true, category: "Personal Documents", estimatedTime: "Already available" },
    { id: "location-info", name: "Proposed Location Details", description: "Demographics, traffic counts, competition analysis", required: false, category: "Business Documents", estimatedTime: "3-5 days", tips: "Use CLEANBI Explorer for location scoring" },
  ],
  fast: [
    { id: "bank-3mo-fast", name: "Bank Statements (3 months)", description: "Primary business or personal account", required: true, category: "Financial Statements", estimatedTime: "1 day", tips: "Minimum $10K average daily balance preferred" },
    { id: "id-fast", name: "Government-Issued ID", description: "Valid driver's license or passport", required: true, category: "Personal Documents", estimatedTime: "Already available" },
    { id: "voided-check", name: "Voided Business Check", description: "For ACH deposit of funds", required: true, category: "Financial Documents", estimatedTime: "Already available" },
    { id: "business-license", name: "Business License/Registration", description: "Proof of legal entity", required: false, category: "Business Documents", estimatedTime: "Already available" },
  ],
};

export function DocumentChecklist() {
  const [selectedType, setSelectedType] = useState<string | null>(null);
  const [checkedDocs, setCheckedDocs] = useState<Set<string>>(new Set());

  const documents = selectedType ? DOCUMENT_REQUIREMENTS[selectedType] : [];
  const requiredDocs = documents.filter(d => d.required);
  const optionalDocs = documents.filter(d => !d.required);
  const checkedRequired = requiredDocs.filter(d => checkedDocs.has(d.id)).length;
  const progress = requiredDocs.length > 0 ? (checkedRequired / requiredDocs.length) * 100 : 0;
  const allComplete = progress === 100;

  const toggleDoc = (id: string) => {
    setCheckedDocs(prev => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      return next;
    });
  };

  const handlePrint = () => {
    window.print();
  };

  const handleExport = () => {
    const loanType = LOAN_TYPES.find(t => t.id === selectedType);
    const data = {
      generatedAt: new Date().toISOString(),
      loanType: loanType?.name,
      timeline: loanType?.timeline,
      progress: `${checkedRequired}/${requiredDocs.length} required documents ready`,
      documents: documents.map(d => ({
        name: d.name,
        description: d.description,
        category: d.category,
        required: d.required,
        status: checkedDocs.has(d.id) ? "Ready" : "Pending",
        estimatedTime: d.estimatedTime,
      }))
    };
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `document-checklist-${selectedType}.json`;
    a.click();
  };

  const groupedDocs = documents.reduce((acc, doc) => {
    if (!acc[doc.category]) acc[doc.category] = [];
    acc[doc.category].push(doc);
    return acc;
  }, {} as Record<string, DocumentItem[]>);

  return (
    <Card className="print:shadow-none print:border-0">
      <CardHeader className="border-b bg-muted/30">
        <div className="flex items-start justify-between gap-4">
          <div>
            <CardTitle className="flex items-center gap-2 text-xl">
              <FolderOpen className="w-5 h-5 text-primary" />
              Document Checklist Generator
            </CardTitle>
            <CardDescription className="mt-1">
              Get a personalized, lender-ready document checklist for your loan type
            </CardDescription>
          </div>
          {selectedType && (
            <div className="flex gap-2 print:hidden">
              <Button variant="outline" size="icon" onClick={handlePrint} aria-label="Print checklist" data-testid="button-print-checklist">
                <Printer className="w-4 h-4" />
              </Button>
              <Button variant="outline" size="icon" onClick={handleExport} aria-label="Export checklist" data-testid="button-export-checklist">
                <Download className="w-4 h-4" />
              </Button>
            </div>
          )}
        </div>
      </CardHeader>
      
      <CardContent className="space-y-6 pt-6">
        {!selectedType ? (
          <div className="space-y-4">
            <Label className="text-base font-semibold">Select your financing type:</Label>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {LOAN_TYPES.map(type => (
                <div
                  key={type.id}
                  className="cursor-pointer hover-elevate transition-all p-4 rounded-lg border bg-card"
                  onClick={() => setSelectedType(type.id)}
                  data-testid={`button-select-${type.id}`}
                >
                  <div className="flex items-start gap-4">
                    <div className="p-3 rounded-xl bg-primary/10">
                      <type.icon className="w-6 h-6 text-primary" />
                    </div>
                    <div className="flex-1">
                      <p className="font-semibold text-lg">{type.name}</p>
                      <p className="text-sm text-muted-foreground mb-3">{type.description}</p>
                      <div className="flex gap-2">
                        <Badge variant="outline" className="gap-1">
                          <Clock className="w-3 h-3" />
                          {type.timeline}
                        </Badge>
                        <Badge variant="outline" className="gap-1">
                          <FileText className="w-3 h-3" />
                          {type.docCount} docs
                        </Badge>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        ) : (
          <>
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <Button 
                  variant="ghost" 
                  size="sm" 
                  onClick={() => {
                    setSelectedType(null);
                    setCheckedDocs(new Set());
                  }}
                  className="gap-1"
                  data-testid="button-change-type"
                >
                  ← Back
                </Button>
                <Separator orientation="vertical" className="h-6" />
                <Badge className="bg-primary/10 text-primary gap-1">
                  {LOAN_TYPES.find(t => t.id === selectedType)?.icon && (
                    <Building2 className="w-3 h-3" />
                  )}
                  {LOAN_TYPES.find(t => t.id === selectedType)?.name}
                </Badge>
              </div>
              
              {allComplete && (
                <Badge className="bg-green-500 gap-1">
                  <CheckCircle2 className="w-3 h-3" />
                  Ready to Apply
                </Badge>
              )}
            </div>

            <div className={`p-4 rounded-lg border ${allComplete ? 'bg-green-500/5 border-green-500/20' : 'bg-muted/50'}`} data-testid="progress-section">
                <div className="flex items-center justify-between mb-3">
                  <div className="flex items-center gap-2">
                    <Shield className="w-5 h-5 text-primary" />
                    <span className="font-semibold">Required Documents Progress</span>
                  </div>
                  <span className={`font-bold ${allComplete ? 'text-green-600' : ''}`} data-testid="text-progress-count">
                    {checkedRequired} of {requiredDocs.length} complete
                  </span>
                </div>
                <Progress value={progress} className="h-3" data-testid="progress-bar" />
                {!allComplete && (
                  <p className="text-sm text-muted-foreground mt-2">
                    {requiredDocs.length - checkedRequired} document{requiredDocs.length - checkedRequired !== 1 ? 's' : ''} remaining before you can apply
                  </p>
                )}
            </div>

            <div className="space-y-6">
              {Object.entries(groupedDocs).map(([category, docs]) => (
                <div key={category}>
                  <h4 className="font-semibold text-sm text-muted-foreground mb-3 uppercase tracking-wide flex items-center gap-2">
                    <FolderOpen className="w-4 h-4" />
                    {category}
                  </h4>
                  <div className="space-y-2">
                    {docs.map(doc => (
                      <div
                        key={doc.id}
                        className={`p-4 rounded-lg border transition-all ${
                          checkedDocs.has(doc.id) 
                            ? 'bg-green-500/10 border-green-500/30' 
                            : ''
                        }`}
                        data-testid={`doc-item-${doc.id}`}
                      >
                          <div className="flex items-start gap-4">
                            <Checkbox
                              id={doc.id}
                              checked={checkedDocs.has(doc.id)}
                              onCheckedChange={() => toggleDoc(doc.id)}
                              className="mt-1"
                              data-testid={`checkbox-${doc.id}`}
                            />
                            <div className="flex-1 min-w-0">
                              <div className="flex flex-wrap items-center gap-2 mb-1">
                                <Label htmlFor={doc.id} className="cursor-pointer font-medium text-base">
                                  {doc.name}
                                </Label>
                                {doc.required ? (
                                  <Badge variant="outline" className="text-xs border-[#C8A661] text-[#C8A661]">
                                    Required
                                  </Badge>
                                ) : (
                                  <Badge variant="outline" className="text-xs">
                                    Optional
                                  </Badge>
                                )}
                                <Badge variant="outline" className="text-xs gap-1">
                                  <Clock className="w-3 h-3" />
                                  {doc.estimatedTime}
                                </Badge>
                              </div>
                              <p className="text-sm text-muted-foreground">{doc.description}</p>
                              {doc.tips && (
                                <p className="text-xs text-blue-600 dark:text-blue-400 mt-2 flex items-start gap-1">
                                  <Star className="w-3 h-3 mt-0.5 flex-shrink-0" />
                                  <span>Pro tip: {doc.tips}</span>
                                </p>
                              )}
                            </div>
                            {checkedDocs.has(doc.id) && (
                              <CheckCircle2 className="w-6 h-6 text-green-500 flex-shrink-0" />
                            )}
                          </div>
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>

            <Separator />

            <div className="flex flex-wrap gap-3 print:hidden">
              <Button variant="outline" onClick={handlePrint} className="gap-2" data-testid="button-print-full">
                <Printer className="w-4 h-4" />
                Print Checklist
              </Button>
              <Button variant="outline" onClick={handleExport} className="gap-2" data-testid="button-download-full">
                <Download className="w-4 h-4" />
                Download
              </Button>
              <div className="flex-1" />
              <Button 
                asChild 
                className="bg-[#C8A661] gap-2"
                disabled={!allComplete}
              >
                <a href="/funding-wizard" data-testid="link-start-application">
                  {allComplete ? 'Start Application' : `${requiredDocs.length - checkedRequired} Docs Remaining`}
                  <ArrowRight className="w-4 h-4" />
                </a>
              </Button>
            </div>
          </>
        )}
      </CardContent>

      {selectedType && (
        <CardFooter className="border-t bg-muted/30 py-3">
          <p className="text-xs text-muted-foreground leading-relaxed">
            <strong>Note:</strong> Document requirements vary by lender. This checklist reflects typical requirements for{' '}
            {LOAN_TYPES.find(t => t.id === selectedType)?.name} applications. 
            Some lenders may request additional documentation during underwriting. 
            All documents should be current (within 90 days unless otherwise specified).
          </p>
        </CardFooter>
      )}
    </Card>
  );
}
