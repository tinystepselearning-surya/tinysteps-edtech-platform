# Search Intelligence — owner-local direct API ingestion
The Search Console API collector is a staged read-only alternative to the blocked Windsor.ai connector. It is independent of Firebase deployment, does not use production service credentials, and will not run in CI. It requires an owner-approved OAuth client/token with the scope `https://www.googleapis.com/auth/webmasters.readonly` and access to the domain property `sc-domain:tinystepslearning.com`. API enablement, identity provisioning, scheduling and live collection are NOT activated by this change.

## Run after explicit owner credential setup
Use an approved local token provider configured for the read-only scope. Pipe its short-lived access token to:
```sh
node scripts/collect-search-intelligence.mjs 2026-11-01 2026-11-25
```
The command requires non-interactive token input on stdin; the example omits the provider deliberately. Never paste a token into a shell argument, source file, GitHub secret, chat, or terminal history. Do not assume a generic gcloud login token has the necessary scope. No service-account key is required by this design. Use approved local identity provisioning; no credentials or roles are created here.

Each host is queried separately with exact HTTPS page prefix, final web data, page aggregation and no dimensions. Counts are page-aggregated, not comparable to unfiltered property-level impressions; average position is the API's own aggregate and CTR is recomputed in the portal. A four-day reporting lag is conservative, not proof all days are available. No row means unavailable, not zero. Partial HTTP or validation failures produce no replacement snapshot. The resulting v1 file is written atomically outside the repository under `~/.config/tinysteps-edx/search-intelligence/`, directory 0700 and file 0600; import manually into the owner workspace. Do not commit it or publish it to Hosting. A future approved local scheduler may call the collector with fresh credentials; no recurring task exists yet.

Sources: https://developers.google.com/webmaster-tools/v1/searchanalytics/query ; https://developers.google.com/webmaster-tools/v1/how-tos/authorizing ; https://developers.google.com/webmaster-tools/v1/how-tos/all-your-data.

## Repeatable external visibility baseline
A versioned observation plan includes 28 fixed prompts across local, statewide, secondary AP and online acquisition, seven platform surfaces and six unverified campus listing records. Use manual observations or a separately approved API, not automated scraping or fabricated ranks. Record the actual result surface, date, market, device, session mode and inspected depth; for AI capture brand mention and first official subdomain citation separately. The validator distinguishes unavailable, not run, observed absence and observed presence. The plan contains no live results; competitor candidates are a watchlist rather than verified current positions. Maps profile IDs and owner access must be verified before any change. No private observation files are committed; this milestone does not add storage, network calls, or external listing mutations.
