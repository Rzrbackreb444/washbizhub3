import { useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { markLeadCaptured, getClientId } from "@/lib/analytics";
import { useToast } from "@/hooks/use-toast";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Card, CardContent } from "@/components/ui/card";
import { Loader2, CheckCircle2, Sparkles, ArrowRight, DollarSign, Cog, MapPin, Building2, Users, Handshake, Bot, Calculator, MessageSquare } from "lucide-react";
import logoPath from "@assets/wbh-wordmark-transparent.png";

const MAIN_NEEDS = [
  { value: "funding", label: "Funding / Financing", icon: DollarSign },
  { value: "equipment", label: "Equipment Purchase / Upgrade", icon: Cog },
  { value: "location", label: "Location / Site Analysis", icon: MapPin },
  { value: "buying-selling", label: "Buying or Selling a Laundromat", icon: Building2 },
  { value: "consulting", label: "Consulting / Expert Advice", icon: Users },
  { value: "vendor", label: "Vendor / Partner Connections", icon: Handshake },
  { value: "ai-tools", label: "AI Tools / Diagnostics", icon: Bot },
  { value: "calculators", label: "Calculators / Projections", icon: Calculator },
  { value: "other", label: "Other", icon: MessageSquare },
];

interface BlogLeadCaptureProps {
  blogSlug?: string;
  variant?: "compact" | "full";
  className?: string;
}

export function BlogLeadCapture({ blogSlug, variant = "compact", className = "" }: BlogLeadCaptureProps) {
  const { toast } = useToast();
  const [submitted, setSubmitted] = useState(false);
  const [mainNeed, setMainNeed] = useState("");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [consent, setConsent] = useState(false);

  const submitMutation = useMutation({
    mutationFn: async (data: any) => {
      const response = await apiRequest("POST", "/api/lead-qualifier/submit", { ...data, clientId: getClientId() });
      return response.json();
    },
    onSuccess: (data) => {
      setSubmitted(true);
      if (email) markLeadCaptured(email);
      if (data.redirect) {
        setTimeout(() => {
          window.location.href = data.redirect;
        }, 2000);
      }
      toast({
        title: "Thank you!",
        description: data.message || "We'll be in touch soon.",
      });
    },
    onError: (error: Error) => {
      toast({
        title: "Submission Failed",
        description: error.message || "Please try again.",
        variant: "destructive",
      });
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name || !email || !mainNeed || !consent) {
      toast({
        title: "Required Fields Missing",
        description: "Please fill in all required fields.",
        variant: "destructive",
      });
      return;
    }
    submitMutation.mutate({
      mainNeed,
      name,
      email,
      phone,
      consent,
      source: "blog_embed",
      blogSlug,
    });
  };

  if (submitted) {
    return (
      <Card className={`bg-gradient-to-br from-[#0a1628] to-[#1a2744] border-[#c8a661]/40 ${className}`}>
        <CardContent className="py-8 text-center">
          <CheckCircle2 className="w-12 h-12 text-green-500 mx-auto mb-3" />
          <h3 className="text-xl font-bold text-white mb-2">Thank You!</h3>
          <p className="text-gray-300 text-sm">
            Our Laundromat Consultation Council will review your request and reach out within 24-48 hours.
          </p>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className={`bg-gradient-to-br from-[#0a1628] to-[#1a2744] border-[#c8a661]/40 overflow-hidden ${className}`}>
      <CardContent className="p-0">
        <div className="bg-[#c8a661]/10 px-5 py-4 border-b border-[#c8a661]/30">
          <div className="flex items-center justify-center gap-3 mb-2">
            <img src={logoPath} alt="WashBizHub" className="h-8" />
          </div>
          <div className="flex items-center justify-center gap-2">
            <Sparkles className="w-4 h-4 text-[#c8a661]" />
            <h3 className="text-lg font-bold text-white text-center">
              How Can We Help Your Laundromat Venture?
            </h3>
          </div>
          <p className="text-gray-400 text-xs text-center mt-1">
            Get connected to funding, equipment, expert advice & more
          </p>
        </div>
        
        <form onSubmit={handleSubmit} className="p-5 space-y-4">
          <div>
            <Label className="text-gray-300 text-sm">What do you need help with? *</Label>
            <Select value={mainNeed} onValueChange={setMainNeed}>
              <SelectTrigger className="bg-[#0a1628] border-[#c8a661]/30 text-white mt-1" data-testid="blog-select-need">
                <SelectValue placeholder="Select your main need..." />
              </SelectTrigger>
              <SelectContent className="bg-[#1a2744] border-[#c8a661]/30">
                {MAIN_NEEDS.map(need => (
                  <SelectItem key={need.value} value={need.value} className="text-white hover:bg-[#c8a661]/20">
                    <span className="flex items-center gap-2">
                      <need.icon className="w-4 h-4 text-[#c8a661]" />
                      {need.label}
                    </span>
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <Label className="text-gray-300 text-sm">Your Name *</Label>
              <Input
                value={name}
                onChange={e => setName(e.target.value)}
                placeholder="John Smith"
                className="bg-[#0a1628] border-[#c8a661]/30 text-white mt-1"
                data-testid="blog-input-name"
              />
            </div>
            <div>
              <Label className="text-gray-300 text-sm">Email *</Label>
              <Input
                type="email"
                value={email}
                onChange={e => setEmail(e.target.value)}
                placeholder="john@example.com"
                className="bg-[#0a1628] border-[#c8a661]/30 text-white mt-1"
                data-testid="blog-input-email"
              />
            </div>
          </div>
          
          <div>
            <Label className="text-gray-300 text-sm">Phone (optional)</Label>
            <Input
              type="tel"
              value={phone}
              onChange={e => setPhone(e.target.value)}
              placeholder="(555) 123-4567"
              className="bg-[#0a1628] border-[#c8a661]/30 text-white mt-1"
              data-testid="blog-input-phone"
            />
          </div>
          
          <div className="flex items-start gap-2">
            <Checkbox
              id="blog-consent"
              checked={consent}
              onCheckedChange={(checked) => setConsent(!!checked)}
              className="border-[#c8a661]/50 mt-0.5"
              data-testid="blog-checkbox-consent"
            />
            <label htmlFor="blog-consent" className="text-xs text-gray-400 leading-relaxed cursor-pointer">
              I consent to WashBizHub contacting me regarding my inquiry.
            </label>
          </div>
          
          <Button
            type="submit"
            disabled={submitMutation.isPending || !consent || !mainNeed || !name || !email}
            className="w-full bg-[#c8a661] hover:bg-[#b8965a] text-[#0a1628] font-semibold gap-2"
            data-testid="blog-button-submit"
          >
            {submitMutation.isPending ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                Submitting...
              </>
            ) : (
              <>
                Get Connected
                <ArrowRight className="w-4 h-4" />
              </>
            )}
          </Button>
          
          <p className="text-center text-gray-500 text-xs">
            Built for the WashBizHub Facebook group: WashBizHub — Laundromat Owners, Techs, Investors & Pros
          </p>
        </form>
      </CardContent>
    </Card>
  );
}

export default BlogLeadCapture;
