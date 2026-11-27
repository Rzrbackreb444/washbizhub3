import { useEffect, useRef, useState } from "react";
import { useLocation } from "wouter";
import { Helmet } from "react-helmet-async";
import { queryClient } from "@/lib/queryClient";
import { Loader2, CheckCircle2, AlertCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { SiGoogle } from "react-icons/si";

const REDIRECT_KEY = "washbizhub_auth_redirect";
const MAX_ATTEMPTS = 14;  // 14 × 500 ms = 7 seconds max
const POLL_MS = 500;

export default function AuthCallback() {
  const [, setLocation] = useLocation();
  const [status, setStatus] = useState<"polling" | "success" | "error">("polling");
  const [userName, setUserName] = useState("");
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const doneRef = useRef(false);
  const attemptsRef = useRef(0);

  const finish = (dest: string) => {
    sessionStorage.removeItem(REDIRECT_KEY);
    setLocation(dest === "/sign-in" ? "/" : dest);
  };

  const tryFetch = async () => {
    try {
      const res = await fetch("/api/auth/user", { credentials: "include" });
      if (res.ok) {
        const user = await res.json();
        if (user && (user.id || user.email)) {
          doneRef.current = true;
          if (timerRef.current) clearInterval(timerRef.current);
          queryClient.setQueryData(["/api/auth/user"], user);
          const name = user.firstName || user.username || user.email?.split("@")[0] || "";
          setUserName(name);
          setStatus("success");
          // Mirror login.tsx — CLEANBI map is the default high-value landing.
        const dest = sessionStorage.getItem(REDIRECT_KEY) || "/cleanbi-map";
          setTimeout(() => finish(dest), 1300);
          return true;
        }
      }
    } catch {
      // network blip — keep polling
    }
    return false;
  };

  useEffect(() => {
    // Immediate check on mount
    tryFetch().then((ok) => {
      if (ok || doneRef.current) return;

      timerRef.current = setInterval(async () => {
        if (doneRef.current) return;
        attemptsRef.current += 1;

        if (attemptsRef.current >= MAX_ATTEMPTS) {
          clearInterval(timerRef.current!);
          setStatus("error");
          return;
        }

        await tryFetch();
      }, POLL_MS);
    });

    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, []);

  if (status === "error") {
    return (
      <>
        <Helmet><title>Sign-In Issue — WashBizHub</title></Helmet>
        <div className="min-h-screen bg-[#09152B] flex items-center justify-center px-4">
          <div className="w-full max-w-sm text-center space-y-6">
            <div className="w-16 h-16 bg-red-900/25 border border-red-700/30 rounded-full flex items-center justify-center mx-auto">
              <AlertCircle className="w-8 h-8 text-red-400" />
            </div>
            <div>
              <h1 className="text-white text-xl font-bold">Sign-in didn't complete</h1>
              <p className="text-white/45 text-sm mt-2 leading-relaxed">
                We couldn't verify your session. This sometimes happens with browser cookies or a slow connection — try again below.
              </p>
            </div>
            <div className="space-y-3">
              <Button
                onClick={() => { window.location.href = "/sign-in"; }}
                className="w-full h-11 bg-white text-gray-800 font-semibold gap-2.5"
                data-testid="button-retry-google"
              >
                <SiGoogle className="w-4 h-4 text-[#4285F4]" />
                Try Google Again
              </Button>
              <Button
                variant="outline"
                onClick={() => { window.location.href = "/sign-in"; }}
                className="w-full h-11 border-white/15 text-white/80 bg-transparent"
                data-testid="button-retry-email"
              >
                Use Email Instead
              </Button>
            </div>
            <p className="text-white/20 text-xs">
              If this keeps happening, try clearing your browser cookies.
            </p>
          </div>
        </div>
      </>
    );
  }

  if (status === "success") {
    return (
      <>
        <Helmet><title>Welcome! — WashBizHub</title></Helmet>
        <div className="min-h-screen bg-[#09152B] flex items-center justify-center px-4">
          <div className="text-center space-y-5">
            <div className="w-20 h-20 bg-green-900/30 border border-green-700/35 rounded-full flex items-center justify-center mx-auto">
              <CheckCircle2 className="w-10 h-10 text-green-400" />
            </div>
            <div>
              <h1 className="text-white text-2xl font-bold">
                {userName ? `Welcome, ${userName}!` : "You're in!"}
              </h1>
              <p className="text-white/45 text-sm mt-1">Taking you to your dashboard…</p>
            </div>
            <div className="flex items-center justify-center gap-2 text-[#C8A661] text-sm">
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
              <span>Redirecting…</span>
            </div>
          </div>
        </div>
      </>
    );
  }

  // Polling / loading
  return (
    <>
      <Helmet><title>Signing In… — WashBizHub</title></Helmet>
      <div className="min-h-screen bg-[#09152B] flex items-center justify-center px-4" data-testid="auth-callback-loading">
        <div className="text-center space-y-4">
          <Loader2 className="w-12 h-12 text-[#C8A661] animate-spin mx-auto" data-testid="spinner-loading" />
          <div>
            <p className="text-white font-semibold text-lg" data-testid="text-signing-in">Signing you in…</p>
            <p className="text-white/35 text-sm mt-1">Hold tight, just a moment</p>
          </div>
        </div>
      </div>
    </>
  );
}
