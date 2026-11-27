---
name: Homepage probe short-circuit hides content from */* crawlers
description: The GET / deploy-probe short-circuit can blank the homepage for social/search bots that send Accept:*/*
---

The root `GET /` handler in `server/index.ts` short-circuits to a 2-byte `"ok"`
to keep Replit Autoscale / Cloud Run cold-start health probes off the DB-bound
SSR homepage path (prevents publish/promote stalls).

**The trap:** it classified "probe" as `PROBE_UA_RE match OR !accept.includes('text/html')`.
Most social link-preview bots (facebookexternalhit, Twitterbot, LinkedInBot,
Slackbot, Discordbot, WhatsApp) and several non-Chromium search fetchers send
`Accept: */*`, so they got the 2-byte `"ok"` — blanking every social share
preview of the root domain and risking homepage invisibility to those crawlers.
Evergreen Googlebot sends `Accept: text/html` so the *main* indexing crawler and
real browsers were unaffected — which is why it stayed invisible to the operator.

**Why:** the Accept-based heuristic was added because the actual Autoscale probe
UA wasn't in `PROBE_UA_RE`; the heuristic over-caught content bots.

**How to apply:** keep a `CONTENT_BOT_UA_RE` allowlist checked BEFORE the probe
short-circuit — known search + social UAs always `next()` to real SSR. Deploy
probes are never those UAs, so this doesn't reintroduce the stall. When
debugging "homepage looks empty to curl/bots," remember curl's default
`Accept: */*` triggers the short-circuit — test with `-H "Accept: text/html"`
or a content-bot UA to see the real page. Normalize `accept` to lowercase
before `includes('text/html')`.
