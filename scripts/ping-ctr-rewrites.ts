import { pingGoogleIndexing } from "../server/lib/gsc-service-account";

const URLS = [
  "https://washbizhub.com/blog/laundromat-valuation-guide-2026",
  "https://washbizhub.com/blog/laundromat-financing-loans-guide-2026",
  "https://washbizhub.com/blog/laundromat-17-location-factors-site-selection-2026",
  "https://washbizhub.com/blog/laundromat-due-diligence-checklist-2026",
  "https://washbizhub.com/blog/laundromat-due-diligence-guide-2026",
  "https://washbizhub.com/blog/wash-and-fold-laundry-business-guide-2026",
  "https://washbizhub.com/blog/laundromat-insurance-complete-guide-2026",
  "https://washbizhub.com/blog/laundromat-lease-negotiation-guide-2026",
  "https://washbizhub.com/blog/laundromat-location-selection-guide-2026",
  "https://washbizhub.com/blog/laundromat-first-year-operations-guide-2026",
  "https://washbizhub.com/blog/laundromat-water-utility-costs-reduce-2026",
  "https://washbizhub.com/blog/laundromat-startup-costs-complete-guide-2026",
];

(async () => {
  let ok = 0;
  let fail = 0;
  for (const u of URLS) {
    const r = await pingGoogleIndexing(u, "URL_UPDATED");
    console.log(`${r ? "✓" : "✗"}  ${u}`);
    r ? ok++ : fail++;
  }
  console.log(`\nIndexing API pings: ${ok} ok / ${fail} failed`);
  process.exit(0);
})();
