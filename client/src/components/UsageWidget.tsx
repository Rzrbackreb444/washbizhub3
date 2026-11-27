import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";
import { useSubscription } from "@/hooks/useSubscription";
import { useQuery } from "@tanstack/react-query";
import { BarChart3, Crown, Infinity } from "lucide-react";
import { PLATFORM_TIERS } from "@/lib/tier-config";

interface UsageData {
  cleanbiAnalyses: number;
  period: string;
  resetDate: string;
}

export function UsageWidget() {
  const { tier, isLoading: tierLoading } = useSubscription();
  
  const { data: usage } = useQuery<UsageData>({
    queryKey: ["/api/user/usage"],
    enabled: tier !== 'free' && !tierLoading,
  });
  
  if (tierLoading || tier === 'free') {
    return null;
  }
  
  const tierConfig = PLATFORM_TIERS[tier];
  const limits = tierConfig?.limits;
  
  if (!limits) return null;
  
  const cleanbiLimit = limits.cleanbiAnalyses;
  const isUnlimited = cleanbiLimit === 'unlimited';
  const cleanbiUsed = usage?.cleanbiAnalyses || 0;
  
  return (
    <Card className="border-[#C8A661]/20">
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between gap-2">
          <CardTitle className="text-sm font-medium flex items-center gap-2">
            <Crown className="w-4 h-4 text-[#C8A661]" />
            Your Usage
          </CardTitle>
          <Badge className="bg-[#C8A661] text-white text-xs">
            {tierConfig.name}
          </Badge>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="space-y-1.5">
          <div className="flex items-center justify-between text-xs">
            <div className="flex items-center gap-1.5">
              <BarChart3 className="w-3.5 h-3.5 text-blue-500" />
              <span className="text-muted-foreground">CLEANBI Analyses</span>
            </div>
            <span className="font-medium">
              {isUnlimited ? (
                <span className="flex items-center gap-1">
                  {cleanbiUsed}
                  <Infinity className="w-3 h-3 text-[#C8A661]" />
                </span>
              ) : (
                `${cleanbiUsed} / ${cleanbiLimit}`
              )}
            </span>
          </div>
          {!isUnlimited && (
            <Progress 
              value={Math.min(100, (cleanbiUsed / (cleanbiLimit as number)) * 100)} 
              className="h-1.5"
            />
          )}
        </div>
        
        <p className="text-xs text-muted-foreground text-center pt-2 border-t">
          Usage resets monthly
          {usage?.resetDate && (
            <span className="block">
              Next reset: {new Date(usage.resetDate).toLocaleDateString()}
            </span>
          )}
        </p>
      </CardContent>
    </Card>
  );
}

export function UsageBar() {
  const { tier, isLoading } = useSubscription();
  
  if (isLoading || tier === 'free') {
    return null;
  }
  
  const tierConfig = PLATFORM_TIERS[tier];
  
  if (!tierConfig) return null;
  
  return (
    <Badge variant="outline" className="gap-1 border-[#C8A661]/30">
      <Crown className="w-3 h-3 text-[#C8A661]" />
      {tierConfig.name}
    </Badge>
  );
}
