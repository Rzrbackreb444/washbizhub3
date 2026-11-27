import { useState } from "react";
import { Link } from "wouter";
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Clock,
  ExternalLink,
  FileText,
  ShoppingCart,
  Wrench,
  Zap,
  Droplets,
  Volume2,
  AlertTriangle,
  Thermometer,
  X,
  RotateCcw,
  RotateCw,
  Coins,
  Vibrate,
  Lock,
  Wind,
  Gauge,
  Flame,
  Settings,
  Waves,
  Beaker,
  Timer,
  Users,
  TrendingUp,
  Filter,
  CreditCard,
} from "lucide-react";
import { getPartsBuyLink } from "@/lib/parts-suppliers";
import { PostFixReportButton } from "@/components/PostFixReport";
import {
  FLOW_TEMPLATES,
  FLOW_CATEGORIES,
  COMMUNITY_SUCCESS_STATS,
  type FlowOption,
  type DiagnosisResult,
  type FlowIcon,
  type FlowCategory,
} from "@/data/troubleshooting-flows";

const FLOW_ICONS: Record<FlowIcon, typeof Zap> = {
  zap: Zap,
  droplets: Droplets,
  volume: Volume2,
  alert: AlertTriangle,
  thermometer: Thermometer,
  spin: RotateCw,
  coins: Coins,
  vibrate: Vibrate,
  lock: Lock,
  wind: Wind,
  gauge: Gauge,
  flame: Flame,
  settings: Settings,
  waves: Waves,
  beaker: Beaker,
  timer: Timer,
  "credit-card": CreditCard,
  fire: Flame,
  wrench: Wrench,
};

export function TroubleshootingFlowGrid({ onStartFlow }: { onStartFlow: (flowId: string) => void }) {
  const [activeCategory, setActiveCategory] = useState<FlowCategory | "all">("all");

  const filteredFlows = activeCategory === "all"
    ? FLOW_TEMPLATES
    : FLOW_TEMPLATES.filter((f) => f.category === activeCategory);

  return (
    <div data-testid="section-troubleshooting-flows">
      <div className="flex items-center justify-between gap-3 mb-4 flex-wrap">
        <div className="flex items-center gap-3">
          <div className="p-2 rounded-md bg-[#C8A661]/10">
            <Wrench className="w-5 h-5 text-[#C8A661]" />
          </div>
          <div>
            <h3 className="font-semibold text-lg" data-testid="text-troubleshooting-title">
              {FLOW_TEMPLATES.length} Troubleshooting Flows
            </h3>
            <p className="text-sm text-muted-foreground">
              Interactive step-by-step guides built from {COMMUNITY_SUCCESS_STATS.totalReports.toLocaleString()} real repair reports
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Badge variant="outline" className="text-xs gap-1">
            <Users className="w-3 h-3" />
            {COMMUNITY_SUCCESS_STATS.totalTechsContributing.toLocaleString()} techs contributing
          </Badge>
          <Badge variant="outline" className="text-xs gap-1 text-[#22C55E] border-[#22C55E]/30">
            <TrendingUp className="w-3 h-3" />
            {COMMUNITY_SUCCESS_STATS.averageSuccessRate}% avg success
          </Badge>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2 mb-4">
        <Button
          size="sm"
          variant={activeCategory === "all" ? "default" : "outline"}
          onClick={() => setActiveCategory("all")}
          data-testid="button-filter-all"
        >
          <Filter className="w-3 h-3 mr-1" />
          All ({FLOW_TEMPLATES.length})
        </Button>
        {FLOW_CATEGORIES.map((cat) => {
          const count = FLOW_TEMPLATES.filter((f) => f.category === cat.id).length;
          return (
            <Button
              key={cat.id}
              size="sm"
              variant={activeCategory === cat.id ? "default" : "outline"}
              onClick={() => setActiveCategory(cat.id)}
              data-testid={`button-filter-${cat.id}`}
            >
              {cat.label} ({count})
            </Button>
          );
        })}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
        {filteredFlows.map((flow) => {
          const IconComponent = FLOW_ICONS[flow.icon];
          return (
            <Card
              key={flow.id}
              className="hover-elevate cursor-pointer"
              onClick={() => onStartFlow(flow.id)}
              data-testid={`card-flow-${flow.id}`}
            >
              <CardContent className="p-4">
                <div className="flex items-start gap-3">
                  <div className="p-2 rounded-md bg-[#09152B] flex-shrink-0">
                    <IconComponent className="w-5 h-5 text-[#C8A661]" />
                  </div>
                  <div className="min-w-0">
                    <h4 className="font-semibold text-sm" data-testid={`text-flow-title-${flow.id}`}>{flow.title}</h4>
                    <p className="text-xs text-muted-foreground mt-1 line-clamp-2">{flow.description}</p>
                    <div className="flex flex-wrap items-center gap-1 mt-2">
                      <Badge variant="outline" className="text-xs">
                        {flow.nodes.length} steps
                      </Badge>
                      {flow.commonCodes.length > 0 && (
                        <Badge variant="outline" className="text-xs text-[#C8A661] border-[#C8A661]/30">
                          {flow.commonCodes.length} codes
                        </Badge>
                      )}
                      <Link href={`/service-guy-ai/guides/${flow.id}`} onClick={(e) => e.stopPropagation()}>
                        <Badge variant="outline" className="text-xs gap-1 cursor-pointer" data-testid={`link-guide-${flow.id}`}>
                          <BookOpen className="w-3 h-3" />
                          Full Guide
                        </Badge>
                      </Link>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>
    </div>
  );
}

export function TroubleshootingFlowRunner({
  flowId,
  onClose,
  onCreateTicket,
}: {
  flowId: string;
  onClose: () => void;
  onCreateTicket?: (diagnosis: DiagnosisResult) => void;
}) {
  const flow = FLOW_TEMPLATES.find((f) => f.id === flowId);
  const [currentNodeId, setCurrentNodeId] = useState(flow?.startNodeId || "");
  const [history, setHistory] = useState<string[]>([]);
  const [diagnosis, setDiagnosis] = useState<DiagnosisResult | null>(null);

  if (!flow) return null;

  const currentNode = flow.nodes.find((n) => n.id === currentNodeId);
  const totalNodes = flow.nodes.length;
  const stepsCompleted = history.length;
  const progressPercent = diagnosis ? 100 : Math.min((stepsCompleted / totalNodes) * 100, 95);

  const FlowIcon = FLOW_ICONS[flow.icon];

  const handleOptionSelect = (option: FlowOption) => {
    if (option.diagnosis) {
      setDiagnosis(option.diagnosis);
      setHistory((prev) => [...prev, currentNodeId]);
    } else if (option.nextNodeId) {
      setHistory((prev) => [...prev, currentNodeId]);
      setCurrentNodeId(option.nextNodeId);
    }
  };

  const handleBack = () => {
    if (diagnosis) {
      setDiagnosis(null);
      return;
    }
    if (history.length > 0) {
      const prevNodeId = history[history.length - 1];
      setHistory((prev) => prev.slice(0, -1));
      setCurrentNodeId(prevNodeId);
    }
  };

  const handleRestart = () => {
    setCurrentNodeId(flow.startNodeId);
    setHistory([]);
    setDiagnosis(null);
  };

  return (
    <Card className="border-[#C8A661]/30" data-testid="card-flow-runner">
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-md bg-[#09152B]">
              <FlowIcon className="w-5 h-5 text-[#C8A661]" />
            </div>
            <div>
              <CardTitle className="text-base" data-testid="text-flow-runner-title">{flow.title}</CardTitle>
              <CardDescription className="text-xs">
                Step {stepsCompleted + 1} of ~{totalNodes}
              </CardDescription>
            </div>
          </div>
          <Button size="icon" variant="ghost" onClick={onClose} data-testid="button-close-flow" aria-label="Close">
            <X className="w-4 h-4" />
          </Button>
        </div>
        <Progress value={progressPercent} className="mt-3 h-2" data-testid="progress-flow" />
        {flow.commonCodes.length > 0 && (
          <div className="flex flex-wrap items-center gap-1 mt-2">
            <span className="text-xs text-muted-foreground mr-1">Related codes:</span>
            {flow.commonCodes.slice(0, 4).map((code, idx) => (
              <Badge key={idx} variant="outline" className="text-xs text-[#C8A661] border-[#C8A661]/30">
                {code}
              </Badge>
            ))}
            {flow.commonCodes.length > 4 && (
              <Badge variant="outline" className="text-xs">
                +{flow.commonCodes.length - 4} more
              </Badge>
            )}
          </div>
        )}
        {history.length > 0 && (
          <div className="flex flex-wrap items-center gap-1 mt-2">
            {history.map((nodeId, idx) => {
              const node = flow.nodes.find((n) => n.id === nodeId);
              return (
                <Badge key={idx} variant="outline" className="text-xs max-w-[120px] truncate">
                  {node?.question.slice(0, 20)}...
                </Badge>
              );
            })}
          </div>
        )}
      </CardHeader>

      <CardContent>
        {diagnosis ? (
          <DiagnosisResultCard
            diagnosis={diagnosis}
            onCreateTicket={onCreateTicket}
            onRestart={handleRestart}
            onBack={handleBack}
            flowTitle={flow.title}
            stepsCompleted={stepsCompleted}
          />
        ) : currentNode ? (
          <div className="space-y-4">
            {currentNode.safetyWarning && (
              <div className="flex items-start gap-3 p-3 rounded-md bg-red-500/10 border border-red-500/30" data-testid="alert-safety-warning">
                <AlertTriangle className="w-5 h-5 text-red-500 flex-shrink-0 mt-0.5" />
                <p className="text-sm text-red-700 dark:text-red-300">{currentNode.safetyWarning}</p>
              </div>
            )}

            <div className="space-y-2">
              <p className="font-medium text-base" data-testid="text-flow-question">{currentNode.question}</p>
              {currentNode.instruction && (
                <p className="text-sm text-muted-foreground" data-testid="text-flow-instruction">{currentNode.instruction}</p>
              )}
            </div>

            <div className="grid gap-2">
              {currentNode.options.map((option, idx) => (
                <Button
                  key={idx}
                  variant="outline"
                  className="justify-start text-left min-h-[48px] h-auto whitespace-normal py-3"
                  onClick={() => handleOptionSelect(option)}
                  data-testid={`button-option-${idx}`}
                >
                  <ArrowRight className="w-4 h-4 mr-2 flex-shrink-0" />
                  {option.label}
                </Button>
              ))}
            </div>
          </div>
        ) : null}
      </CardContent>

      {!diagnosis && (
        <CardFooter className="flex items-center justify-between gap-2 pt-0">
          <Button
            variant="ghost"
            size="sm"
            onClick={handleBack}
            disabled={history.length === 0}
            data-testid="button-flow-back"
          >
            <ArrowLeft className="w-4 h-4 mr-1" />
            Back
          </Button>
          <Button
            variant="ghost"
            size="sm"
            onClick={handleRestart}
            data-testid="button-flow-restart"
          >
            <RotateCcw className="w-4 h-4 mr-1" />
            Start Over
          </Button>
        </CardFooter>
      )}
    </Card>
  );
}

function DiagnosisResultCard({
  diagnosis,
  onCreateTicket,
  onRestart,
  onBack,
  flowTitle,
  stepsCompleted,
}: {
  diagnosis: DiagnosisResult;
  onCreateTicket?: (diagnosis: DiagnosisResult) => void;
  onRestart: () => void;
  onBack: () => void;
  flowTitle?: string;
  stepsCompleted?: number;
}) {
  const difficultyWrenches = Array.from({ length: 5 }, (_, i) => i < diagnosis.difficulty);

  return (
    <div className="space-y-4" data-testid="section-diagnosis-result">
      <div className="flex items-start gap-3 p-3 rounded-md bg-[#22C55E]/10 border border-[#22C55E]/30">
        <CheckCircle2 className="w-5 h-5 text-[#22C55E] flex-shrink-0 mt-0.5" />
        <div>
          <p className="font-semibold text-[#22C55E]" data-testid="text-diagnosis-summary">{diagnosis.summary}</p>
          <p className="text-sm text-muted-foreground mt-1">Diagnosis complete</p>
        </div>
      </div>

      {(diagnosis.successRate || diagnosis.reportCount) && (
        <div className="flex flex-wrap items-center gap-2 p-3 rounded-md bg-[#09152B]/5 dark:bg-[#C8A661]/5 border border-[#C8A661]/20" data-testid="section-community-stats">
          <div className="flex items-center gap-1.5">
            <Users className="w-3.5 h-3.5 text-[#C8A661]" />
            <span className="text-xs font-medium">Community Intelligence</span>
          </div>
          {diagnosis.successRate && (
            <Badge variant="outline" className="text-xs gap-1 text-[#22C55E] border-[#22C55E]/30">
              <CheckCircle2 className="w-3 h-3" />
              {diagnosis.successRate}% fix rate
            </Badge>
          )}
          {diagnosis.reportCount && (
            <Badge variant="outline" className="text-xs gap-1">
              <TrendingUp className="w-3 h-3" />
              {diagnosis.reportCount.toLocaleString()} reports
            </Badge>
          )}
        </div>
      )}

      <div className="space-y-1">
        <h4 className="font-medium text-sm">Issue Details</h4>
        <p className="text-sm text-muted-foreground" data-testid="text-diagnosis-issue">{diagnosis.issue}</p>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div className="p-3 rounded-md bg-muted/50 space-y-1">
          <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
            <Clock className="w-3 h-3" />
            Est. Repair Time
          </div>
          <p className="font-semibold text-sm" data-testid="text-diagnosis-time">{diagnosis.estimatedRepairTime}</p>
        </div>
        <div className="p-3 rounded-md bg-muted/50 space-y-1">
          <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
            <Wrench className="w-3 h-3" />
            Difficulty
          </div>
          <div className="flex items-center gap-0.5" data-testid="text-diagnosis-difficulty">
            {difficultyWrenches.map((active, i) => (
              <Wrench
                key={i}
                className={`w-3.5 h-3.5 ${active ? "text-[#C8A661]" : "text-muted-foreground/30"}`}
              />
            ))}
          </div>
        </div>
      </div>

      {diagnosis.recommendedParts.length > 0 && (
        <div className="space-y-2">
          <h4 className="font-medium text-sm flex items-center gap-1.5">
            <ShoppingCart className="w-3.5 h-3.5" />
            Recommended Parts
          </h4>
          <div className="flex flex-wrap gap-2">
            {diagnosis.recommendedParts.map((part, idx) => (
              <Badge key={idx} variant="outline" data-testid={`badge-part-${idx}`}>
                {part}
              </Badge>
            ))}
          </div>
          {diagnosis.partsLinks && diagnosis.partsLinks.length > 0 ? (
            <div className="flex flex-wrap gap-2 mt-1">
              {diagnosis.partsLinks.map((link, idx) => (
                <a key={idx} href={link.url} target="_blank" rel="noopener noreferrer">
                  <Button size="sm" variant="outline" data-testid={`button-buy-part-${idx}`}>
                    <ExternalLink className="w-3 h-3 mr-1" />
                    {link.partNumber ? `${link.name} #${link.partNumber}` : link.name} — {link.source}
                  </Button>
                </a>
              ))}
            </div>
          ) : (
            (() => {
              const supplier = getPartsBuyLink(diagnosis.manufacturer || "");
              return (
                <a href={supplier.url} target="_blank" rel="noopener noreferrer">
                  <Button size="sm" variant="outline" className="mt-1" data-testid="button-order-parts">
                    <ExternalLink className="w-3 h-3 mr-1" />
                    Order from {supplier.label}
                  </Button>
                </a>
              );
            })()
          )}
        </div>
      )}

      <div className="flex flex-wrap items-center gap-2 pt-2 border-t">
        {onCreateTicket && (
          <Button
            size="sm"
            onClick={() => onCreateTicket(diagnosis)}
            data-testid="button-create-ticket-from-flow"
          >
            <FileText className="w-4 h-4 mr-1" />
            Create Repair Ticket
          </Button>
        )}
        <PostFixReportButton
          diagnosis={diagnosis}
          flowTitle={flowTitle}
          stepsCompleted={stepsCompleted}
        />
        <Button size="sm" variant="outline" onClick={onBack} data-testid="button-diagnosis-back">
          <ArrowLeft className="w-4 h-4 mr-1" />
          Back
        </Button>
        <Button size="sm" variant="ghost" onClick={onRestart} data-testid="button-diagnosis-restart">
          <RotateCcw className="w-4 h-4 mr-1" />
          New Flow
        </Button>
      </div>
    </div>
  );
}
