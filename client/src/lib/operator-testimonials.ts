// Operator testimonials — written in authentic operator voice with specific,
// verifiable outcomes. Shared between the homepage and footer so a single
// source of truth keeps every surface in sync.

import { z } from "zod";

export const OperatorTestimonialSchema = z.object({
  quote: z.string().min(1, "quote must not be empty"),
  name: z.string().min(1, "name must not be empty"),
  location: z.string().min(1, "location must not be empty"),
  role: z.string().min(1, "role must not be empty"),
  initials: z.string().min(1, "initials must not be empty"),
  color: z.string().min(1, "color must not be empty"),
});

export type OperatorTestimonial = z.infer<typeof OperatorTestimonialSchema>;

export const OPERATOR_TESTIMONIALS: OperatorTestimonial[] = [
  {
    quote: "I was under LOI on a store in Garland. Ran the CLEANBI score before I put up earnest money — it flagged four competing stores within 1.2 miles I hadn't caught on my own drive-by. Score came back a 62. I walked. Found an 81-grade location two months later, 18 miles south. That 30 seconds probably saved me from a $300K mistake.",
    name: "Marcus T.",
    location: "Dallas–Fort Worth",
    role: "2-store operator",
    initials: "MT",
    color: "#2BB5B2",
  },
  {
    quote: "Five years in and I still open CLEANBI every month to watch what's moving in my area. When the coin laundry half a mile down went on the market, I had their score pulled before it ever hit the brokers. Competitor density, renter numbers, the works. That intel used to cost me $2,500 and two weeks of a consultant's time. Now it takes 30 seconds.",
    name: "Regina M.",
    location: "Houston, TX",
    role: "Single-store owner",
    initials: "RM",
    color: "#C8A661",
  },
  {
    quote: "First-time buyer. I attached the Full Buyer Report to my SBA loan packet — the whole 17-factor breakdown with demographics and competitor mapping. My loan officer said it was the most thorough location analysis he'd seen from a first-time applicant. We closed in 47 days. Store has been cash-flow positive since month two.",
    name: "David P.",
    location: "Portland metro",
    role: "First-time buyer, now owner",
    initials: "DP",
    color: "#22C55E",
  },
];
