import { SEO } from "@/components/SEO";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

export default function SmsConsent() {
  return (
    <>
      <SEO
        title="SMS / Text Message Consent — WashBizHub"
        description="How WashBizHub collects opt-in consent before sending SMS account notifications, and how to stop messages at any time."
        canonicalUrl="/sms-consent"
      />
      <div className="min-h-screen py-12 px-4" data-testid="page-sms-consent">
        <div className="max-w-3xl mx-auto">
          <Card>
            <CardHeader>
              <CardTitle className="text-3xl">SMS / Text Message Consent</CardTitle>
              <CardDescription>Last Updated: May 10, 2026</CardDescription>
            </CardHeader>
            <CardContent className="prose prose-sm dark:prose-invert max-w-none space-y-6">
              <section>
                <h2 className="text-2xl font-bold mb-3">Program Overview</h2>
                <p>
                  WashBizHub (operated by WashBizHub LLC) sends transactional SMS messages to users who
                  have explicitly opted in. Messages are limited to <strong>account notifications</strong>,
                  including login verification codes, password reset codes, payment receipts, report-ready
                  alerts, and security warnings related to your WashBizHub account.
                </p>
                <p>
                  We do <strong>not</strong> send marketing or promotional SMS. Marketing communications
                  are sent only via email, and only to users who have separately subscribed.
                </p>
              </section>

              <section>
                <h2 className="text-2xl font-bold mb-3">How We Collect Consent</h2>
                <p>Users opt in to receive SMS notifications in one of the following ways:</p>
                <ul className="list-disc pl-6 space-y-2">
                  <li>
                    <strong>Account settings:</strong> Logged-in users add and verify a mobile number under
                    Account → Notifications. A checkbox labeled
                    <em> "Send security and account notifications to this number via SMS. Message and data
                    rates may apply. Reply STOP to cancel, HELP for help."</em> must be actively checked
                    before the number is saved.
                  </li>
                  <li>
                    <strong>Checkout / signup:</strong> When purchasing a report or creating an account,
                    users may optionally provide a mobile number with the same explicit checkbox and
                    disclosure.
                  </li>
                  <li>
                    <strong>Two-factor authentication:</strong> Users who enable SMS-based 2FA explicitly
                    consent to receive verification codes at the verified number.
                  </li>
                </ul>
                <p>
                  We log the date, time, IP address, and exact wording of the consent disclosure shown at
                  the moment each user opted in. Phone numbers are never purchased, rented, or shared
                  with third parties for messaging purposes.
                </p>
              </section>

              <section>
                <h2 className="text-2xl font-bold mb-3">Message Frequency</h2>
                <p>
                  Frequency varies based on account activity. Most users receive fewer than 5 messages
                  per month. High-activity users (e.g., frequent logins from new devices, multiple
                  purchases) may receive more.
                </p>
              </section>

              <section>
                <h2 className="text-2xl font-bold mb-3">Costs</h2>
                <p>
                  Message and data rates may apply. WashBizHub does not charge for SMS, but your mobile
                  carrier may.
                </p>
              </section>

              <section>
                <h2 className="text-2xl font-bold mb-3">Opt Out</h2>
                <p>
                  Reply <strong>STOP</strong> to any message to immediately unsubscribe. You will receive
                  one final confirmation message and no further messages thereafter. You may also remove
                  your phone number from Account → Notifications at any time.
                </p>
              </section>

              <section>
                <h2 className="text-2xl font-bold mb-3">Help</h2>
                <p>
                  Reply <strong>HELP</strong> to any message for assistance, or contact{" "}
                  <a href="mailto:support@washbizhub.com" className="underline">
                    support@washbizhub.com
                  </a>
                  .
                </p>
              </section>

              <section>
                <h2 className="text-2xl font-bold mb-3">Privacy</h2>
                <p>
                  See our{" "}
                  <a href="/privacy" className="underline">
                    Privacy Policy
                  </a>{" "}
                  for how we store, use, and protect mobile numbers and SMS metadata.
                </p>
              </section>
            </CardContent>
          </Card>
        </div>
      </div>
    </>
  );
}
