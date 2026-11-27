import { useEffect, useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { useAuth } from "@/hooks/useAuth";
import { useLocation, Link } from "wouter";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { ArrowLeft, Settings as SettingsIcon, Save, CheckCircle, Loader2 } from "lucide-react";

interface SettingRow {
  key: string;
  value: any;
  category: string;
  dataType: "string" | "number" | "boolean" | "json";
  label: string;
  description?: string | null;
  isPublic?: boolean;
}

interface SettingsResponse {
  settings: SettingRow[];
  grouped: Record<string, Record<string, any>>;
}

const DEFAULTS: Record<string, { value: any; category: string; dataType: SettingRow["dataType"]; label: string; description?: string }> = {
  "general.siteName": { value: "WashBizHub", category: "general", dataType: "string", label: "Site Name" },
  "general.siteDescription": { value: "The #1 Laundromat Resource Hub", category: "general", dataType: "string", label: "Site Description" },
  "general.contactEmail": { value: "info@washbizhub.com", category: "general", dataType: "string", label: "Contact Email" },
  "email.fromEmail": { value: "info@washbizhub.com", category: "email", dataType: "string", label: "From Email" },
  "api.amazonTag": { value: "nicholaskreme-20", category: "api", dataType: "string", label: "Amazon Affiliate Tag" },
  "api.googleAnalytics": { value: "", category: "api", dataType: "string", label: "Google Analytics ID", description: "G-XXXXXXXXXX" },
};

function readSetting(grouped: SettingsResponse["grouped"] | undefined, key: string): string {
  if (!grouped) return DEFAULTS[key]?.value ?? "";
  const [cat, k] = key.split(".");
  const v = grouped[cat]?.[k];
  if (v === undefined || v === null) return DEFAULTS[key]?.value ?? "";
  return typeof v === "string" ? v : String(v);
}

export default function AdminSettings() {
  const { user, isAuthenticated, isLoading: authLoading } = useAuth();
  const [, setLocation] = useLocation();
  const { toast } = useToast();

  const { data, isLoading } = useQuery<SettingsResponse>({
    queryKey: ["/api/admin/platform-settings"],
    enabled: isAuthenticated && user?.isAdmin,
  });

  const [form, setForm] = useState<Record<string, string>>({});
  useEffect(() => {
    if (!data?.grouped) return;
    setForm({
      "general.siteName": readSetting(data.grouped, "general.siteName"),
      "general.siteDescription": readSetting(data.grouped, "general.siteDescription"),
      "general.contactEmail": readSetting(data.grouped, "general.contactEmail"),
      "email.fromEmail": readSetting(data.grouped, "email.fromEmail"),
      "api.amazonTag": readSetting(data.grouped, "api.amazonTag"),
      "api.googleAnalytics": readSetting(data.grouped, "api.googleAnalytics"),
    });
  }, [data?.grouped]);

  const saveMutation = useMutation({
    mutationFn: async (keys: string[]) => {
      const settings = keys.map((k) => {
        const def = DEFAULTS[k];
        const [, key] = k.split(".");
        return {
          key,
          value: form[k] ?? def.value,
          category: def.category,
          dataType: def.dataType,
          label: def.label,
          description: def.description ?? null,
        };
      });
      const res = await apiRequest("PUT", "/api/admin/platform-settings", { settings });
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/platform-settings"] });
      toast({ title: "Settings saved", description: "Persisted to platform_settings table." });
    },
    onError: (e: any) => {
      toast({ title: "Save failed", description: e?.message || "Try again", variant: "destructive" });
    },
  });

  const handleSet = (k: string, v: string) => setForm((s) => ({ ...s, [k]: v }));

  if (authLoading || isLoading) {
    return (
      <div className="flex items-center justify-center h-screen">
        <Loader2 className="w-6 h-6 animate-spin" />
      </div>
    );
  }

  if (!isAuthenticated || !user?.isAdmin) {
    setLocation("/");
    return null;
  }

  return (
    <div className="container mx-auto px-4 py-8 max-w-4xl">
      <Link href="/admin">
        <Button variant="ghost" size="sm" className="mb-4" data-testid="link-back-admin">
          <ArrowLeft className="w-4 h-4 mr-2" />
          Back to Admin
        </Button>
      </Link>

      <div className="mb-8">
        <h1 className="text-3xl font-bold mb-2 flex items-center gap-3">
          <SettingsIcon className="w-8 h-8 text-[#C8A661]" />
          Platform Settings
        </h1>
        <p className="text-muted-foreground">Configure global platform settings — persisted to database</p>
      </div>

      <div className="space-y-6">
        <Card>
          <CardHeader>
            <CardTitle>General</CardTitle>
            <CardDescription>Site identity and contact</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="siteName">Site Name</Label>
              <Input
                id="siteName"
                value={form["general.siteName"] || ""}
                onChange={(e) => handleSet("general.siteName", e.target.value)}
                data-testid="input-site-name"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="siteDescription">Site Description</Label>
              <Input
                id="siteDescription"
                value={form["general.siteDescription"] || ""}
                onChange={(e) => handleSet("general.siteDescription", e.target.value)}
                data-testid="input-site-description"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="contactEmail">Contact Email</Label>
              <Input
                id="contactEmail"
                type="email"
                value={form["general.contactEmail"] || ""}
                onChange={(e) => handleSet("general.contactEmail", e.target.value)}
                data-testid="input-contact-email"
              />
            </div>
            <Button
              onClick={() => saveMutation.mutate(["general.siteName", "general.siteDescription", "general.contactEmail"])}
              disabled={saveMutation.isPending}
              data-testid="button-save-general"
            >
              {saveMutation.isPending ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <Save className="w-4 h-4 mr-2" />}
              Save General
            </Button>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Email</CardTitle>
            <CardDescription>Resend / SendGrid sender configuration</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="p-3 bg-green-50 dark:bg-green-950 rounded-md border border-green-200 dark:border-green-800">
              <div className="flex items-center gap-2 text-sm">
                <CheckCircle className="w-4 h-4 text-green-600" />
                <span className="text-green-900 dark:text-green-100">Resend configured via secrets</span>
              </div>
            </div>
            <div className="space-y-2">
              <Label htmlFor="fromEmail">From Email</Label>
              <Input
                id="fromEmail"
                type="email"
                value={form["email.fromEmail"] || ""}
                onChange={(e) => handleSet("email.fromEmail", e.target.value)}
                data-testid="input-from-email"
              />
            </div>
            <Button
              onClick={() => saveMutation.mutate(["email.fromEmail"])}
              disabled={saveMutation.isPending}
              data-testid="button-save-email"
            >
              {saveMutation.isPending ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <Save className="w-4 h-4 mr-2" />}
              Save Email
            </Button>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Subscription Pricing</CardTitle>
            <CardDescription>Authoritative source: <code className="text-xs bg-muted px-1.5 py-0.5 rounded">shared/subscription-tiers.ts</code></CardDescription>
          </CardHeader>
          <CardContent>
            <div className="p-4 rounded-md border bg-muted/30">
              <div className="flex items-start gap-3">
                <Badge variant="secondary" className="mt-0.5">Code-managed</Badge>
                <div className="text-sm text-muted-foreground">
                  Tier prices, free-trial duration, and Stripe price IDs live in <code className="text-xs">shared/subscription-tiers.ts</code> + env Secrets — not in the database. This prevents an admin from accidentally desyncing platform UI from Stripe. Change prices via the 2026 pricing pivot script in /scripts.
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>API & Integrations</CardTitle>
            <CardDescription>Third-party identifiers</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="p-3 bg-blue-50 dark:bg-blue-950 rounded-md border border-blue-200 dark:border-blue-800">
              <div className="flex items-center gap-2 text-sm">
                <CheckCircle className="w-4 h-4 text-blue-600" />
                <span className="text-blue-900 dark:text-blue-100">Stripe + AI providers configured via secrets</span>
              </div>
            </div>
            <div className="space-y-2">
              <Label htmlFor="amazonTag">Amazon Affiliate Tag</Label>
              <Input
                id="amazonTag"
                value={form["api.amazonTag"] || ""}
                onChange={(e) => handleSet("api.amazonTag", e.target.value)}
                data-testid="input-amazon-tag"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="googleAnalytics">Google Analytics ID</Label>
              <Input
                id="googleAnalytics"
                placeholder="G-XXXXXXXXXX"
                value={form["api.googleAnalytics"] || ""}
                onChange={(e) => handleSet("api.googleAnalytics", e.target.value)}
                data-testid="input-google-analytics"
              />
            </div>
            <Button
              onClick={() => saveMutation.mutate(["api.amazonTag", "api.googleAnalytics"])}
              disabled={saveMutation.isPending}
              data-testid="button-save-api"
            >
              {saveMutation.isPending ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <Save className="w-4 h-4 mr-2" />}
              Save API
            </Button>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
