import { useState, useEffect } from "react";
import { useAuth } from "@/hooks/useAuth";
import { useLocation, Link, useSearch } from "wouter";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { motion, AnimatePresence } from "framer-motion";
import {
  KeyRound, Mail, Loader2, ArrowLeft,
  CheckCircle2, Lock, Eye, EyeOff, Shield, AlertTriangle
} from "lucide-react";
import { SEO } from "@/components/SEO";

const fadeUp = {
  hidden: { opacity: 0, y: 12 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.3, ease: "easeOut" } },
  exit: { opacity: 0, y: -8, transition: { duration: 0.2 } },
};

type FPStep = "request" | "sent" | "reset" | "done";

export default function ForgotPassword() {
  const { isAuthenticated, isLoading } = useAuth();
  const [, setLocation] = useLocation();
  const searchString = useSearch();

  const params = new URLSearchParams(searchString);
  const resetToken = params.get("token");
  const resetEmail = params.get("email");

  const [step, setStep] = useState<FPStep>(resetToken && resetEmail ? "reset" : "request");
  const [email, setEmail] = useState(resetEmail || "");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [isWorking, setIsWorking] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (isAuthenticated && !isLoading) setLocation("/");
  }, [isAuthenticated, isLoading]);

  const passwordStrength = (): { label: string; color: string; width: string } | null => {
    if (!newPassword) return null;
    if (newPassword.length < 8) return { label: "Too short", color: "bg-red-500", width: "w-1/4" };
    if (newPassword.length < 12) return { label: "Fair", color: "bg-[#C8A661]", width: "w-2/4" };
    if (!/[A-Z]/.test(newPassword) || !/[0-9]/.test(newPassword))
      return { label: "Good", color: "bg-blue-400", width: "w-3/4" };
    return { label: "Strong", color: "bg-green-500", width: "w-full" };
  };

  const strength = passwordStrength();

  const handleRequestReset = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    const trimmed = email.trim().toLowerCase();
    if (!trimmed || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed)) {
      setError("Enter a valid email address.");
      return;
    }
    setIsWorking(true);
    try {
      const res = await fetch("/api/auth/forgot-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: trimmed }),
      });
      if (!res.ok) {
        const data = await res.json();
        setError(data.error || "Failed to send reset email. Please try again.");
        return;
      }
      setStep("sent");
    } catch {
      setError("Network error. Check your connection and try again.");
    } finally {
      setIsWorking(false);
    }
  };

  const handleResetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    if (newPassword.length < 8) { setError("Password must be at least 8 characters."); return; }
    if (newPassword !== confirmPassword) { setError("Passwords do not match."); return; }
    setIsWorking(true);
    try {
      const res = await fetch("/api/auth/reset-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token: resetToken, email: resetEmail, newPassword }),
      });
      if (!res.ok) {
        const data = await res.json();
        setError(data.error || "Failed to reset password. The link may have expired.");
        return;
      }
      setStep("done");
    } catch {
      setError("Network error. Check your connection and try again.");
    } finally {
      setIsWorking(false);
    }
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-[#09152B] flex items-center justify-center">
        <Loader2 className="w-8 h-8 text-[#C8A661] animate-spin" />
      </div>
    );
  }

  return (
    <>
      <SEO
        title="Reset Your Password — WashBizHub Account Recovery"
        description="Reset your WashBizHub account password. Enter your email to receive a secure password reset link."
        canonicalUrl="/forgot-password"
      />
      <div className="min-h-screen bg-[#09152B] flex flex-col items-center justify-center px-4 py-12">

        {/* Card */}
        <div className="w-full max-w-sm">

          {/* Logo */}
          <div className="text-center mb-8">
            <div className="text-[#C8A661] font-black text-xl tracking-[0.2em] uppercase mb-1">
              WashBizHub
            </div>
            <p className="text-white/30 text-xs">Account Security</p>
          </div>

          {/* Form panel */}
          <div className="bg-[#0d1f3c] rounded-2xl border border-white/[0.07] px-8 py-10">

            <AnimatePresence mode="wait">

              {/* ── Request step ─────────────────────────────────────────── */}
              {step === "request" && (
                <motion.div key="request" variants={fadeUp} initial="hidden" animate="visible" exit="exit">
                  <div className="mb-6">
                    <div className="w-12 h-12 bg-[#C8A661]/10 border border-[#C8A661]/20 rounded-xl flex items-center justify-center mb-5">
                      <KeyRound className="w-5 h-5 text-[#C8A661]" />
                    </div>
                    <h1 className="text-white text-2xl font-bold leading-tight">Forgot password?</h1>
                    <p className="text-white/40 text-sm mt-1.5">
                      No worries — we&apos;ll send you a reset link.
                    </p>
                  </div>

                  {error && (
                    <div className="flex items-start gap-2.5 bg-red-900/25 border border-red-700/35 text-red-300 rounded-xl px-4 py-3 text-sm mb-5">
                      <AlertTriangle className="w-4 h-4 flex-shrink-0 mt-0.5" />
                      <span>{error}</span>
                    </div>
                  )}

                  <form onSubmit={handleRequestReset} className="space-y-4">
                    <div className="relative">
                      <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-white/25 pointer-events-none" />
                      <Input
                        type="email"
                        placeholder="you@example.com"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        autoComplete="email"
                        autoFocus
                        className="pl-10 h-12 bg-white/[0.05] border-white/10 text-white placeholder:text-white/20 focus-visible:ring-[#C8A661]/40 focus-visible:border-[#C8A661]"
                        data-testid="input-email"
                      />
                    </div>
                    <Button
                      type="submit"
                      disabled={isWorking}
                      className="w-full h-12 bg-[#C8A661] hover:bg-[#b8963d] text-[#09152B] font-bold text-base"
                      data-testid="button-send-reset"
                    >
                      {isWorking ? (
                        <><Loader2 className="w-4 h-4 mr-2 animate-spin" /> Sending…</>
                      ) : (
                        "Send Reset Link"
                      )}
                    </Button>
                  </form>
                </motion.div>
              )}

              {/* ── Sent step ────────────────────────────────────────────── */}
              {step === "sent" && (
                <motion.div key="sent" variants={fadeUp} initial="hidden" animate="visible" exit="exit" className="text-center space-y-5">
                  <motion.div
                    initial={{ scale: 0.5, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    transition={{ type: "spring", stiffness: 200, damping: 15 }}
                    className="w-16 h-16 bg-green-900/30 rounded-full flex items-center justify-center mx-auto border border-green-700/35"
                  >
                    <Mail className="w-8 h-8 text-green-400" />
                  </motion.div>
                  <div>
                    <h2 className="text-white text-xl font-bold">Check your email</h2>
                    <p className="text-white/40 text-sm mt-1.5">
                      We sent a reset link to{" "}
                      <span className="text-white/70 font-medium">{email}</span>
                    </p>
                  </div>
                  <p className="text-white/30 text-xs leading-relaxed">
                    Click the link in the email to reset your password. The link expires in 1 hour.
                  </p>
                  <button
                    onClick={() => setStep("request")}
                    className="text-xs text-[#C8A661]/70 hover:text-[#C8A661] transition-colors"
                    data-testid="button-resend-reset"
                  >
                    Send another link
                  </button>
                </motion.div>
              )}

              {/* ── Reset step ───────────────────────────────────────────── */}
              {step === "reset" && (
                <motion.div key="reset" variants={fadeUp} initial="hidden" animate="visible" exit="exit">
                  <div className="mb-6">
                    <div className="w-12 h-12 bg-[#C8A661]/10 border border-[#C8A661]/20 rounded-xl flex items-center justify-center mb-5">
                      <Lock className="w-5 h-5 text-[#C8A661]" />
                    </div>
                    <h1 className="text-white text-2xl font-bold">Create new password</h1>
                    <p className="text-white/40 text-sm mt-1.5">
                      For <span className="text-white/60">{resetEmail}</span>
                    </p>
                  </div>

                  {error && (
                    <div className="flex items-start gap-2.5 bg-red-900/25 border border-red-700/35 text-red-300 rounded-xl px-4 py-3 text-sm mb-5">
                      <AlertTriangle className="w-4 h-4 flex-shrink-0 mt-0.5" />
                      <span>{error}</span>
                    </div>
                  )}

                  <form onSubmit={handleResetPassword} className="space-y-4">
                    <div className="space-y-1.5">
                      <div className="relative">
                        <Input
                          type={showPassword ? "text" : "password"}
                          placeholder="New password (8+ characters)"
                          value={newPassword}
                          onChange={(e) => setNewPassword(e.target.value)}
                          autoFocus
                          className="h-12 pr-11 bg-white/[0.05] border-white/10 text-white placeholder:text-white/20 focus-visible:ring-[#C8A661]/40 focus-visible:border-[#C8A661]"
                          data-testid="input-new-password"
                        />
                        <button
                          type="button"
                          onClick={() => setShowPassword((p) => !p)}
                          className="absolute right-3 top-1/2 -translate-y-1/2 text-white/30 hover:text-white/65 transition-colors"
                        >
                          {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                        </button>
                      </div>
                      {/* Strength bar */}
                      {strength && (
                        <div className="space-y-1">
                          <div className="h-1 bg-white/8 rounded-full overflow-hidden">
                            <div className={`h-full rounded-full transition-all duration-500 ${strength.color} ${strength.width}`} />
                          </div>
                          <p className="text-xs text-white/35">{strength.label}</p>
                        </div>
                      )}
                    </div>

                    <div className="relative">
                      <Input
                        type={showPassword ? "text" : "password"}
                        placeholder="Confirm new password"
                        value={confirmPassword}
                        onChange={(e) => setConfirmPassword(e.target.value)}
                        className="h-12 pr-11 bg-white/[0.05] border-white/10 text-white placeholder:text-white/20 focus-visible:ring-[#C8A661]/40 focus-visible:border-[#C8A661]"
                        data-testid="input-confirm-password"
                      />
                      {confirmPassword && confirmPassword === newPassword && (
                        <CheckCircle2 className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-green-400" />
                      )}
                    </div>

                    <Button
                      type="submit"
                      disabled={isWorking}
                      className="w-full h-12 bg-[#C8A661] hover:bg-[#b8963d] text-[#09152B] font-bold text-base"
                      data-testid="button-reset-password"
                    >
                      {isWorking ? (
                        <><Loader2 className="w-4 h-4 mr-2 animate-spin" /> Resetting…</>
                      ) : (
                        "Reset Password"
                      )}
                    </Button>
                  </form>
                </motion.div>
              )}

              {/* ── Done step ────────────────────────────────────────────── */}
              {step === "done" && (
                <motion.div key="done" variants={fadeUp} initial="hidden" animate="visible" className="text-center space-y-5">
                  <motion.div
                    initial={{ scale: 0.5, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    transition={{ type: "spring", stiffness: 200, damping: 15 }}
                    className="w-16 h-16 bg-green-900/30 rounded-full flex items-center justify-center mx-auto border border-green-700/35"
                  >
                    <CheckCircle2 className="w-8 h-8 text-green-400" />
                  </motion.div>
                  <div>
                    <h2 className="text-white text-xl font-bold">Password updated!</h2>
                    <p className="text-white/40 text-sm mt-1.5">
                      Your password has been reset. You can now sign in.
                    </p>
                  </div>
                  <Button
                    onClick={() => setLocation("/sign-in")}
                    className="w-full h-12 bg-[#C8A661] hover:bg-[#b8963d] text-[#09152B] font-bold"
                    data-testid="button-go-login"
                  >
                    Sign In
                  </Button>
                </motion.div>
              )}

            </AnimatePresence>

            {/* Trust footer */}
            {step !== "done" && step !== "sent" && (
              <div className="mt-8 pt-6 border-t border-white/[0.07] flex items-center justify-center gap-2 text-xs text-white/20">
                <Shield className="w-3 h-3 text-green-600" />
                <span>Encrypted · Secure · Expires in 1 hour</span>
              </div>
            )}
          </div>

          {/* Back to login */}
          <div className="text-center mt-6">
            <Link
              href="/sign-in"
              className="inline-flex items-center gap-1.5 text-sm text-white/30 hover:text-white/65 transition-colors"
              data-testid="link-back-login"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              Back to Sign In
            </Link>
          </div>
        </div>
      </div>
    </>
  );
}
