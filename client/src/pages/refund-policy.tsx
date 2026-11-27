import { ShieldCheck, Mail } from "lucide-react";
import { Link } from "wouter";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { SEO } from "@/components/SEO";

export default function RefundPolicy() {
  return (
    <div className="min-h-screen bg-background">
      <SEO
        title="Refund Policy — 30-Day No-Questions-Asked Guarantee | WashBizHub"
        description="WashBizHub backs every report and Pro subscription with a 30-day no-questions-asked refund guarantee. If the report doesn't help you make a smarter decision, we refund it. Period."
      />

      <div className="max-w-3xl mx-auto px-4 py-12 sm:py-16">
        <div className="flex items-center gap-3 mb-6">
          <div className="rounded-md bg-emerald-100 dark:bg-emerald-950/50 p-2.5">
            <ShieldCheck className="h-6 w-6 text-emerald-700 dark:text-emerald-400" />
          </div>
          <div>
            <h1 className="text-3xl sm:text-4xl font-bold tracking-tight" data-testid="text-refund-title">
              Refund Policy
            </h1>
            <p className="text-muted-foreground text-sm mt-1">Last updated: May 2026</p>
          </div>
        </div>

        <Card className="mb-8 border-emerald-200 dark:border-emerald-900 bg-emerald-50/50 dark:bg-emerald-950/20">
          <CardContent className="pt-6">
            <h2 className="text-xl font-bold mb-2 text-emerald-900 dark:text-emerald-100">
              The promise, in plain English
            </h2>
            <p className="text-emerald-900/90 dark:text-emerald-100/90 leading-relaxed">
              If the report, memo, pack, or subscription you bought from WashBizHub
              doesn't help you make a smarter decision, we refund it. No interrogation, no
              "we'll get back to you in 3-5 business days," no make-you-jump-through-hoops form.
              Email us. We refund. Same hour.
            </p>
          </CardContent>
        </Card>

        <section className="space-y-8 text-foreground/90 leading-relaxed">
          <div>
            <h2 className="text-xl font-semibold mb-3" data-testid="text-section-how">How to request a refund</h2>
            <ol className="list-decimal pl-5 space-y-2">
              <li>
                <Link href="/refund" className="text-primary underline font-bold" data-testid="link-self-service">
                  Refund yourself in 60 seconds →
                </Link>{" "}
                Enter your email, paste the 6-digit code we send, done. No human in the loop.
              </li>
              <li>
                Or email{" "}
                <a href="mailto:support@washbizhub.com?subject=Refund%20request" className="text-primary underline" data-testid="link-email-support">
                  support@washbizhub.com
                </a>{" "}
                from the buying address — we refund within the hour either way.
              </li>
              <li>
                Funds typically land on your card in 5–10 business days (Stripe's timeline, not ours).
              </li>
            </ol>
          </div>

          <div>
            <h2 className="text-xl font-semibold mb-3" data-testid="text-section-windows">Refund windows by product</h2>
            <div className="overflow-x-auto">
              <table className="w-full text-sm border-collapse">
                <thead>
                  <tr className="border-b">
                    <th className="text-left font-semibold py-2 pr-4">Product</th>
                    <th className="text-left font-semibold py-2 pr-4">Window</th>
                    <th className="text-left font-semibold py-2">Notes</th>
                  </tr>
                </thead>
                <tbody className="text-foreground/80">
                  <tr className="border-b"><td className="py-2 pr-4 font-medium">CLEANBI Report ($49)</td><td className="py-2 pr-4">30 days</td><td className="py-2">No questions asked.</td></tr>
                  <tr className="border-b"><td className="py-2 pr-4 font-medium">Acquisition Memo ($129)</td><td className="py-2 pr-4">30 days</td><td className="py-2">No questions asked.</td></tr>
                  <tr className="border-b"><td className="py-2 pr-4 font-medium">SBA Lender Pack ($179)</td><td className="py-2 pr-4">30 days</td><td className="py-2">No questions asked.</td></tr>
                  <tr className="border-b"><td className="py-2 pr-4 font-medium">Buyer Bundle ($249)</td><td className="py-2 pr-4">30 days</td><td className="py-2">No questions asked.</td></tr>
                  <tr className="border-b"><td className="py-2 pr-4 font-medium">Doctrine Academy ($499)</td><td className="py-2 pr-4">14 days</td><td className="py-2">Includes 1 yr of Pro — refund forfeits Pro access.</td></tr>
                  <tr><td className="py-2 pr-4 font-medium">Pro / Broker subscription</td><td className="py-2 pr-4">30 days</td><td className="py-2">Prorated for unused time. Cancel anytime keeps access through period end.</td></tr>
                </tbody>
              </table>
            </div>
          </div>

          <div>
            <h2 className="text-xl font-semibold mb-3" data-testid="text-section-honest">The honest small print</h2>
            <ul className="list-disc pl-5 space-y-2 text-foreground/80">
              <li>
                <span className="font-medium text-foreground">"No questions asked" means no questions asked.</span> We're not going to argue
                with you about whether you got value. That's your call.
              </li>
              <li>
                <span className="font-medium text-foreground">We can't refund Stripe processing fees</span> ($0.30 + 2.9%).
                We absorb those — you're refunded the full purchase price.
              </li>
              <li>
                <span className="font-medium text-foreground">Repeat refund abuse</span>: If a single email or card requests refunds
                on 3+ purchases within 90 days, we may decline future purchases from that
                account. We almost never use this — it's there for the obvious cases.
              </li>
              <li>
                <span className="font-medium text-foreground">Doctrine Academy</span> includes a 12-month Pro subscription. A refund
                cancels both the Academy access and the bundled Pro time.
              </li>
              <li>
                <span className="font-medium text-foreground">Pro subscriptions</span> can be canceled anytime in your{" "}
                <Link href="/account" className="text-primary underline" data-testid="link-account">
                  account
                </Link>
                . You keep access through the end of the billing period. Within the first
                30 days of a new subscription, email us for a prorated refund of unused time.
              </li>
            </ul>
          </div>

          <div>
            <h2 className="text-xl font-semibold mb-3" data-testid="text-section-why">Why we offer this</h2>
            <p>
              We charge $49 for what consultants charge $2,500 for. We can do that
              because we built the engine, not because we cut corners. The guarantee
              exists because we'd rather lose a few refunds than have a single buyer
              hesitate at checkout wondering "what if it's not worth it?"
            </p>
            <p className="mt-3">
              If the data tells you a location is a bad deal, that's the product working
              — that's not a refund situation. But if the report itself is broken, missing,
              wrong for your address, or just doesn't help you decide — refund, no
              hesitation.
            </p>
          </div>
        </section>

        <div className="mt-12 flex flex-col sm:flex-row gap-3">
          <Button asChild size="lg" data-testid="button-self-service-refund">
            <Link href="/refund">
              Refund yourself — 60 seconds →
            </Link>
          </Button>
          <Button asChild size="lg" variant="outline" data-testid="button-email-refund">
            <a href="mailto:support@washbizhub.com?subject=Refund%20request">
              <Mail className="h-4 w-4 mr-2" />
              Or email support
            </a>
          </Button>
        </div>
      </div>
    </div>
  );
}
