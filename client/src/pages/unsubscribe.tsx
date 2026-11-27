import { useLocation } from "wouter";
import { SEO } from "@/components/SEO";
import { Button } from "@/components/ui/button";
import { CheckCircle, XCircle, Mail } from "lucide-react";
import { Link } from "wouter";

export default function Unsubscribe() {
  const [location] = useLocation();
  const params = new URLSearchParams(window.location.search);
  const success = params.get("success") === "true";
  const error = params.get("error") === "true";
  const email = params.get("email") || "";

  return (
    <div className="min-h-screen bg-[#09152B] text-white flex items-center justify-center px-4">
      <SEO
        title="Manage Email Preferences — WashBizHub"
        description="Update your WashBizHub email preferences. Choose which notifications you receive or unsubscribe from marketing emails."
      />

      <div className="max-w-md w-full text-center">
        <Link href="/">
          <div className="text-[#C8A661] text-xl font-extrabold tracking-widest uppercase mb-10 cursor-pointer">
            WashBizHub
          </div>
        </Link>

        {success ? (
          <>
            <div className="w-16 h-16 bg-green-500/10 border border-green-500/30 rounded-full flex items-center justify-center mx-auto mb-6">
              <CheckCircle className="w-8 h-8 text-green-400" />
            </div>
            <h1 className="text-2xl font-bold mb-3">You've Been Unsubscribed</h1>
            <p className="text-white/50 mb-2 text-sm">
              {email ? (
                <><span className="text-white/70">{email}</span> has been removed from our weekly digest.</>
              ) : (
                "Your email has been removed from our weekly digest."
              )}
            </p>
            <p className="text-white/40 text-sm mb-8">
              You won't receive any more emails from WashBizHub. If this was a mistake, you can resubscribe below.
            </p>
            <Link href="/#newsletter">
              <Button variant="outline" className="border-[#C8A661]/40 text-[#C8A661]">
                <Mail className="w-4 h-4 mr-2" /> Resubscribe
              </Button>
            </Link>
          </>
        ) : error ? (
          <>
            <div className="w-16 h-16 bg-red-500/10 border border-red-500/30 rounded-full flex items-center justify-center mx-auto mb-6">
              <XCircle className="w-8 h-8 text-red-400" />
            </div>
            <h1 className="text-2xl font-bold mb-3">Something Went Wrong</h1>
            <p className="text-white/50 mb-8 text-sm">
              We couldn't process your unsubscribe request. Please email us directly at{" "}
              <a href="mailto:info@washbizhub.com" className="text-[#C8A661]">info@washbizhub.com</a>{" "}
              and we'll remove you immediately.
            </p>
            <Link href="/">
              <Button variant="outline" className="border-white/20 text-white/60">
                Back to Home
              </Button>
            </Link>
          </>
        ) : (
          <>
            <div className="w-16 h-16 bg-[#C8A661]/10 border border-[#C8A661]/30 rounded-full flex items-center justify-center mx-auto mb-6">
              <Mail className="w-8 h-8 text-[#C8A661]" />
            </div>
            <h1 className="text-2xl font-bold mb-3">Manage Email Preferences</h1>
            <p className="text-white/50 mb-8 text-sm">
              To unsubscribe from WashBizHub emails, click the unsubscribe link in any email you receive from us, or contact us at{" "}
              <a href="mailto:info@washbizhub.com" className="text-[#C8A661]">info@washbizhub.com</a>.
            </p>
            <Link href="/">
              <Button className="bg-[#C8A661] text-[#09152B] font-bold">
                Back to Home
              </Button>
            </Link>
          </>
        )}
      </div>
    </div>
  );
}
