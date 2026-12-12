# Mega Arena global balance statistics — Workers Free only

The website remains on GitHub Pages. The API and private developer dashboard run on a separate Cloudflare Worker and D1 database. Sharing is off by default and disabled unless the build is configured. Only future opted-in player battles are reported; spectators, automated playtests and technical errors are excluded. No past saves are uploaded. The selected Mega is counted even if it never evolves. Actual activation metrics are attributed to the observed selected form; temporary or alternate form changes may not be captured. No-Mega battles provide the usage denominator. Results are self-reported and can be fabricated; CORS and rate limits are not authentication.

The random browser identifier is hashed before storage. Distinct installations are estimates, not accounts or verified individuals. No names, IP addresses, teams, saves or logs are stored by this code. Cloudflare may process connection metadata. Turning sharing off stops future reporting; previously submitted records remain until cleanup. Cleanup targets 180 days, up to 5,000 old rows per day; quotas or unusually high traffic can delay deletion. Export important historical summaries before cleanup.

## One-time free account setup

1. Create or sign in to a Cloudflare account at https://dash.cloudflare.com/. Remain on **Workers Free**, not Workers Paid. No paid domain, additional storage product or subscription is needed. The code cannot verify your billing plan; do not upgrade. Cloudflare enforces its free quotas and collection fails safely when exhausted.
2. On a trusted computer with Node.js installed, clone this repository and check out the integration branch. From the repository root run `cd telemetry`.
3. Run `npx wrangler@4 login`, authorize Cloudflare in the browser, then run `npx wrangler@4 d1 create mega-arena-stats`.
4. Copy `wrangler.jsonc.example` to `wrangler.jsonc` locally. Replace the placeholder with your new D1 database ID. Check ALLOWED_ORIGIN against the actual GitHub Pages origin, without a path. The local configuration is gitignored.
5. Run `npx wrangler@4 d1 execute mega-arena-stats --remote --file schema.sql --config wrangler.jsonc`, then `npx wrangler@4 deploy --config wrangler.jsonc`.
6. Generate a high-entropy developer access token of at least 32 characters with your password manager. Run `npx wrangler@4 secret put ADMIN_TOKEN --config wrangler.jsonc` and paste it into the terminal prompt. Store it in the password manager. Never commit or disclose it in chat, and never set it as a VITE variable. The Worker will refuse collection until this secret is set.
7. Open the printed Worker URL ending in .workers.dev. Enter your token to view the private dashboard. It should show no records; `/api/stats` without the token must respond 401.
8. In GitHub → repository Settings → Secrets and variables → Actions → Variables, create a repository variable `MEGA_GLOBAL_STATS_URL` containing the exact Worker HTTPS origin (no path). This URL is public; it is not a secret. Merge the integration after tests pass and run Build and deploy on main. Verify one opt-in battle appears on the dashboard. Remove the repository variable and redeploy to disable client submissions, or disable the Worker to stop them immediately.

## Dashboard and cost controls

Filter by exact game build revision, mode, format, difficulty, facility and date window (7–90 days). Search Mega IDs, compare custom and official forms, sort columns, filter by sample size and export CSV. Revision groups are not combined. Browser counts are per group and not additive across Megas. Win rate includes forfeits as non-wins, excludes draws. The token remains in memory until the page is locked or reloaded. The API accepts at most 120 reports per random installation per UTC day and deduplicates event IDs. The Workers Free plan is the account-wide hard ceiling; no automatic paid upgrade, fallback hosting, auto-polling, or background retry is configured. Usage and storage are finite; indexes also consume writes. See https://developers.cloudflare.com/workers/platform/pricing/ and https://developers.cloudflare.com/d1/platform/pricing/.

## Verification

`node --test src/global-stats.test.js` under Node 22+ exercises client consent, validation, real SQLite queries, deduplication, quota handling and authenticated dashboard API. A real Cloudflare smoke test is still required once the owner creates and configures the free resources.
