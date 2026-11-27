/**
 * SMS Preferences card — phone + transactional SMS opt-in toggle.
 * Wired to GET/PATCH /api/me/sms-prefs. Used inside settings.tsx Notifications tab.
 *
 * TCPA copy is intentionally explicit so consent is unambiguous and the
 * server-side audit log on /api/me/sms-prefs has matching record.
 */
import { useEffect, useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Button } from "@/components/ui/button";
import { Loader2, Bell } from "lucide-react";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";

type Prefs = { phone: string | null; smsOptIn: boolean };

export default function SmsPreferencesCard() {
  const { toast } = useToast();
  const { data, isLoading } = useQuery<Prefs>({ queryKey: ["/api/me/sms-prefs"] });

  const [phone, setPhone] = useState("");
  const [optIn, setOptIn] = useState(false);

  useEffect(() => {
    if (data) {
      setPhone(data.phone || "");
      setOptIn(!!data.smsOptIn);
    }
  }, [data]);

  const save = useMutation({
    mutationFn: async () => {
      return await apiRequest("PATCH", "/api/me/sms-prefs", { phone: phone || null, smsOptIn: optIn });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/me/sms-prefs"] });
      toast({ title: "Saved", description: "Your notification preferences have been updated." });
    },
    onError: (e: any) => {
      toast({
        title: "Could not save",
        description: e?.message?.includes("phone_required_for_opt_in")
          ? "Add a valid phone number (10+ digits) before opting in to SMS."
          : "Please try again.",
        variant: "destructive",
      });
    },
  });

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Bell className="w-5 h-5" />
          Notification Preferences
        </CardTitle>
        <CardDescription>
          Control how WashBizHub reaches you for Deal Alerts, memo-ready notices, and SBA Pack updates.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-6">
        <div className="space-y-2">
          <Label htmlFor="sms-phone">Mobile phone</Label>
          <Input
            id="sms-phone"
            type="tel"
            placeholder="+1 (555) 555-1234"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            disabled={isLoading}
            data-testid="input-sms-phone"
          />
          <p className="text-xs text-muted-foreground">
            Used only for transactional alerts you opt into below. Never sold or shared.
          </p>
        </div>

        <div className="flex items-start justify-between gap-4 rounded-md border p-4">
          <div className="space-y-1">
            <Label htmlFor="sms-opt-in" className="text-sm font-medium">
              SMS Deal Alerts &amp; report-ready notices
            </Label>
            <p className="text-xs text-muted-foreground">
              By opting in you agree to receive recurring automated text messages from WashBizHub at the
              number above. Message &amp; data rates may apply. Reply <strong>STOP</strong> to cancel,
              <strong> HELP</strong> for help.
            </p>
          </div>
          <Switch
            id="sms-opt-in"
            checked={optIn}
            onCheckedChange={setOptIn}
            disabled={isLoading}
            data-testid="switch-sms-opt-in"
          />
        </div>

        <Button
          onClick={() => save.mutate()}
          disabled={save.isPending || isLoading}
          data-testid="button-save-sms-prefs"
        >
          {save.isPending && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
          Save preferences
        </Button>
      </CardContent>
    </Card>
  );
}
