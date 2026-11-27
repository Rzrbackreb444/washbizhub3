/**
 * Footer testimonial rotation logic.
 *
 * Rotates through all testimonials on a weekly cadence — no cookies or backend
 * required. Divides a Unix timestamp (ms) by one week, then takes modulo over
 * the testimonial count so each operator gets roughly equal exposure.
 *
 * Exported as a pure function so unit tests can supply any timestamp without
 * needing to monkey-patch `Date.now()`.
 */

export const WEEK_MS = 7 * 24 * 60 * 60 * 1000;

/**
 * Returns the index of the testimonial to show for the given timestamp.
 *
 * @param nowMs  - Current time in milliseconds (e.g. `Date.now()`).
 * @param count  - Number of testimonials available.
 */
export function selectTestimonialIndex(nowMs: number, count: number): number {
  return Math.floor(nowMs / WEEK_MS) % count;
}
