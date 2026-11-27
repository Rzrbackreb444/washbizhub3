/**
 * @deprecated This module has been replaced by `google-walkability-service.ts`.
 *
 * The original Walk Score API ($200/mo) has been replaced with a free
 * Google Places-based walkability proxy that uses the existing
 * GOOGLE_MAPS_API_KEY. No new HTTP calls are made to api.walkscore.com.
 *
 * This file remains as a thin re-export shim so existing imports continue
 * to work. NEW CODE: import from './google-walkability-service' instead.
 */

export {
  getWalkabilityScores as getWalkScore,
  getWalkScoreColor,
  calculateWalkabilityBonus,
  type WalkScoreResult,
} from './google-walkability-service';
