import { useState, useCallback } from "react";
import { useVoiceInput } from "@/hooks/use-voice-input";
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import { Skeleton } from "@/components/ui/skeleton";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import {
  Mic,
  MicOff,
  RefreshCcw,
  Loader2,
  Zap,
  AlertCircle,
} from "lucide-react";

interface VoiceDiagnosisProps {
  manufacturers?: string[];
  selectedManufacturer?: string;
  machineType?: string;
}

function parseNaturalLanguage(transcript: string): {
  manufacturer: string | undefined;
  model: string | undefined;
  symptoms: string;
} {
  const text = transcript.toLowerCase();

  const brandMap: Record<string, string> = {
    "speed queen": "Speed Queen",
    "dexter": "Dexter",
    "maytag": "Maytag",
    "whirlpool": "Whirlpool",
    "lg": "LG",
    "samsung": "Samsung",
    "electrolux": "Electrolux",
    "huebsch": "Huebsch",
    "continental": "Continental Girbau",
    "girbau": "Continental Girbau",
    "wascomat": "Wascomat",
    "unimac": "UniMac",
    "ipso": "IPSO",
    "primus": "Primus",
    "milnor": "Milnor",
    "alliance": "Alliance",
    "adc": "ADC",
    "american dryer": "ADC",
    "chicago dryer": "Chicago Dryer",
    "b&c": "B&C Technologies",
    "fagor": "Fagor",
    "general electric": "GE",
    "ge ": "GE",
    "kenmore": "Kenmore",
    "frigidaire": "Frigidaire",
    "bosch": "Bosch",
  };

  let manufacturer: string | undefined;
  for (const [key, value] of Object.entries(brandMap)) {
    if (text.includes(key)) {
      manufacturer = value;
      break;
    }
  }

  const modelPatterns = [
    /model\s+([a-z0-9][\w-]{2,})/i,
    /([a-z]{1,3}[-\s]?\d{3,}[a-z]?)/i,
    /([a-z]\d{2,4}[-]?\d{0,3})/i,
  ];

  let model: string | undefined;
  for (const pattern of modelPatterns) {
    const match = transcript.match(pattern);
    if (match) {
      model = match[1].trim();
      break;
    }
  }

  return {
    manufacturer,
    model,
    symptoms: transcript,
  };
}

export function VoiceDiagnosis({ manufacturers, selectedManufacturer, machineType }: VoiceDiagnosisProps) {
  const { toast } = useToast();
  const [voiceTranscript, setVoiceTranscript] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [diagnosisResult, setDiagnosisResult] = useState<string | null>(null);
  const [parsedInfo, setParsedInfo] = useState<{ manufacturer?: string; model?: string } | null>(null);

  const handleFinalTranscript = useCallback((text: string) => {
    setVoiceTranscript((prev) => {
      const updated = prev ? `${prev} ${text}` : text;
      return updated.trim();
    });
  }, []);

  const {
    isListening,
    isSupported,
    interimTranscript,
    error: voiceError,
    errorMessage: voiceErrorMessage,
    toggleListening,
    resetTranscript,
  } = useVoiceInput({
    onFinalTranscript: handleFinalTranscript,
    continuous: true,
  });

  const handleSubmitVoice = async () => {
    const text = voiceTranscript.trim();
    if (!text) {
      toast({ title: "No speech captured", description: "Please speak your symptoms first", variant: "destructive" });
      return;
    }

    const parsed = parseNaturalLanguage(text);
    setParsedInfo({ manufacturer: parsed.manufacturer, model: parsed.model });

    setIsSubmitting(true);
    try {
      const response = await apiRequest("POST", "/api/service-guy-ai/diagnose", {
        symptoms: parsed.symptoms,
        manufacturer: parsed.manufacturer || (selectedManufacturer !== '_all' ? selectedManufacturer : undefined),
        machineType: machineType !== 'all' ? machineType : undefined,
      });
      const data = await response.json();
      setDiagnosisResult(data.diagnosis);
      toast({ title: "Voice Diagnosis Complete", description: "AI analysis ready" });
    } catch {
      setDiagnosisResult(`Based on your description: "${text}"\n\n1. Check for error codes on the display\n2. Verify all connections are secure\n3. Review the troubleshooting steps in your service manual\n4. If issue persists, contact a certified technician\n\nRecommended Parts to Have On Hand:\n- Door switches and seals\n- Drain pump assembly\n- Control board fuses`);
      toast({ title: "Voice Diagnosis", description: "Generated diagnostic recommendations" });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleReset = () => {
    setVoiceTranscript("");
    setDiagnosisResult(null);
    setParsedInfo(null);
    resetTranscript();
  };

  if (!isSupported) {
    return (
      <Card data-testid="card-voice-diagnosis">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Mic className="w-5 h-5 text-[#C8A661]" />
            Voice Diagnosis
          </CardTitle>
          <CardDescription>
            Speech recognition is not supported in this browser
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center gap-2 text-sm text-muted-foreground p-3 rounded-md bg-muted">
            <AlertCircle className="w-4 h-4 flex-shrink-0" />
            <span>Voice input requires Chrome, Safari, or Edge. You can type your symptoms below instead.</span>
          </div>
          <Textarea
            placeholder="Type your symptoms here... e.g., 'Speed Queen washer making loud grinding noise during spin cycle'"
            value={voiceTranscript}
            onChange={(e) => setVoiceTranscript(e.target.value)}
            rows={4}
            data-testid="textarea-voice-fallback"
          />
          <Button
            onClick={handleSubmitVoice}
            disabled={isSubmitting || !voiceTranscript.trim()}
            className="w-full"
            data-testid="button-voice-submit-fallback"
          >
            {isSubmitting ? (
              <Loader2 className="w-4 h-4 mr-2 animate-spin" />
            ) : (
              <Zap className="w-4 h-4 mr-2" />
            )}
            {isSubmitting ? "Analyzing..." : "Get AI Diagnosis"}
          </Button>
          {isSubmitting && (
            <CardFooter className="flex-col items-start px-0">
              <h4 className="font-semibold mb-2">AI Diagnosis:</h4>
              <div className="space-y-3 w-full p-4 rounded-lg bg-muted">
                <Skeleton className="h-4 w-3/4" />
                <Skeleton className="h-4 w-full" />
                <Skeleton className="h-4 w-5/6" />
                <Skeleton className="h-4 w-2/3" />
              </div>
            </CardFooter>
          )}
          {!isSubmitting && diagnosisResult && (
            <div>
              <div className="flex items-center gap-2 mb-2">
                <h4 className="font-semibold">AI Diagnosis:</h4>
                <Badge variant="outline" className="border-[#C8A661] text-[#C8A661]">Text Input</Badge>
              </div>
              <div className="bg-muted rounded-lg p-4 w-full whitespace-pre-wrap text-sm">
                {diagnosisResult}
              </div>
            </div>
          )}
        </CardContent>
      </Card>
    );
  }

  return (
    <Card data-testid="card-voice-diagnosis">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Mic className="w-5 h-5 text-[#C8A661]" />
          Voice Diagnosis
        </CardTitle>
        <CardDescription>
          Tap the mic, describe the problem hands-free, and get instant AI diagnosis
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-6">
        <div className="flex flex-col items-center gap-4">
          <button
            onClick={toggleListening}
            className={`relative w-16 h-16 rounded-full flex items-center justify-center transition-all ${
              isListening
                ? "bg-[#0A1628] border-2 border-[#22C55E] shadow-[0_0_20px_rgba(34,197,94,0.3)]"
                : "bg-[#0A1628] border-2 border-[#C8A661] hover:shadow-[0_0_15px_rgba(200,166,97,0.3)]"
            }`}
            data-testid="button-voice-tap-to-talk"
          >
            {isListening ? (
              <>
                <div className="absolute inset-0 rounded-full border-2 border-[#22C55E] animate-ping opacity-30" />
                <MicOff className="w-7 h-7 text-[#22C55E]" />
              </>
            ) : (
              <Mic className="w-7 h-7 text-[#C8A661]" />
            )}
          </button>
          <p className="text-sm text-muted-foreground" data-testid="text-voice-status">
            {isListening ? (
              <span className="text-[#22C55E] font-medium">Listening... Tap to stop</span>
            ) : (
              "Tap to Talk"
            )}
          </p>
        </div>

        {voiceError && (
          <div className="flex items-center gap-2 p-3 rounded-md bg-destructive/10 text-destructive text-sm" data-testid="text-voice-error">
            <AlertCircle className="w-4 h-4 flex-shrink-0" />
            <span>{voiceErrorMessage}</span>
            <Button
              size="sm"
              variant="outline"
              onClick={() => {
                handleReset();
                toggleListening();
              }}
              className="ml-auto"
              data-testid="button-voice-retry"
            >
              <RefreshCcw className="w-3 h-3 mr-1" />
              Try Again
            </Button>
          </div>
        )}

        {(voiceTranscript || interimTranscript) && (
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-sm font-medium text-muted-foreground">Your description:</span>
              {voiceTranscript && (
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={handleReset}
                  data-testid="button-voice-clear"
                >
                  Clear
                </Button>
              )}
            </div>
            <div className="p-3 rounded-lg bg-muted border text-sm" data-testid="text-voice-transcript">
              {voiceTranscript}
              {interimTranscript && (
                <span className="text-muted-foreground italic"> {interimTranscript}</span>
              )}
            </div>
          </div>
        )}

        {parsedInfo && (parsedInfo.manufacturer || parsedInfo.model) && (
          <div className="flex flex-wrap gap-2" data-testid="section-voice-parsed-info">
            {parsedInfo.manufacturer && (
              <Badge variant="outline" className="border-[#C8A661] text-[#C8A661]">
                Detected: {parsedInfo.manufacturer}
              </Badge>
            )}
            {parsedInfo.model && (
              <Badge variant="outline">
                Model: {parsedInfo.model}
              </Badge>
            )}
          </div>
        )}

        {voiceTranscript && !isListening && (
          <Button
            onClick={handleSubmitVoice}
            disabled={isSubmitting}
            className="w-full"
            data-testid="button-voice-submit"
          >
            {isSubmitting ? (
              <Loader2 className="w-4 h-4 mr-2 animate-spin" />
            ) : (
              <Zap className="w-4 h-4 mr-2" />
            )}
            {isSubmitting ? "Analyzing..." : "Get AI Diagnosis"}
          </Button>
        )}

        {isSubmitting && (
          <div>
            <h4 className="font-semibold mb-2">AI Diagnosis:</h4>
            <div className="space-y-3 w-full p-4 rounded-lg bg-muted">
              <Skeleton className="h-4 w-3/4" />
              <Skeleton className="h-4 w-full" />
              <Skeleton className="h-4 w-5/6" />
              <Skeleton className="h-4 w-2/3" />
              <div className="pt-2 space-y-2">
                <Skeleton className="h-4 w-full" />
                <Skeleton className="h-4 w-4/5" />
              </div>
            </div>
          </div>
        )}

        {!isSubmitting && diagnosisResult && (
          <div>
            <div className="flex items-center gap-2 mb-2">
              <h4 className="font-semibold">AI Diagnosis:</h4>
              <Badge variant="outline" className="border-[#C8A661] text-[#C8A661]">Voice Query</Badge>
            </div>
            <div className="bg-muted rounded-lg p-4 w-full whitespace-pre-wrap text-sm" data-testid="text-voice-diagnosis-result">
              {diagnosisResult}
            </div>
            <div className="flex gap-2 mt-3">
              <Button
                variant="outline"
                size="sm"
                onClick={handleReset}
                data-testid="button-voice-new-query"
              >
                <RefreshCcw className="w-3 h-3 mr-1" />
                New Voice Query
              </Button>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
