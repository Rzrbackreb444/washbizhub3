---
name: Google Maps REQUEST_DENIED = billing, not the key
description: When Google geocoding/maps returns REQUEST_DENIED platform-wide, suspect GCP billing before suspecting a rotated/restricted key.
---

When every call to `maps.googleapis.com` returns `status: REQUEST_DENIED` with `error_message: "You must enable Billing on the Google Cloud Project"`, the API key is fine — the GCP project's billing account is detached, lapsed, or auto-pay failed.

**Why:** Symptom looks identical to a rotated/restricted key (same status code), so the instinct is to ask the user to re-issue or unrestrict the secret. That wastes a round-trip. The `error_message` field in the JSON response disambiguates immediately — always log/read it, not just `status`.

**How to apply:**
- Diagnosis script: `node -e 'fetch("https://maps.googleapis.com/maps/api/geocode/json?address=test&key="+process.env.GOOGLE_MAPS_API_KEY).then(r=>r.json()).then(j=>console.log(j.status, j.error_message))'`. The dev workspace has the same secret as prod, so running it from the workspace shell is a valid prod-key health check.
- Downstream effect when this fires: CLEANBI analyze returns 400 ("Could not find this address"), and `cleanbi_usage` / `cleanbi_analysis_cache` / `cleanbi_reports` / `cleanbi_scores` all stop receiving writes. Same key powers Places, aerial view, street view, heatmap, hood report — they all die in lockstep.
- Fix is out-of-band: user re-enables billing at `https://console.cloud.google.com/project/_/billing/enable`. No deploy needed; next request succeeds.
- Polish backlog: the "Could not find this address" 400 is misleading when the real cause is billing. If the geocoder ever distinguishes `ZERO_RESULTS` from `REQUEST_DENIED`, surface the latter as a 503 with an ops alert, not a 400 to the user.
