# Digital Archaeology

Point it at a public GitHub repo and see its commit history rendered as sediment
strata — newest commits at the surface, old untouched files fossilizing at the
bottom, dead branches marked extinct/dormant/active.

No native `git` binary, no filesystem writes, no server-only Node APIs — it's
pure `fetch()` calls to the GitHub REST API on an Edge runtime route
(`app/api/analyze/route.ts`). That's what makes it portable across Vercel,
Railway, and Cloudflare without any code changes.

## Run locally

```bash
npm install
npm run dev
# open http://localhost:3000
```

Unauthenticated GitHub API calls are capped at 60/hr per IP. Paste a
[personal access token](https://github.com/settings/tokens) (no scopes
needed for public repos) into the token field in the UI to raise that to
5000/hr. The token is only sent with that one request — never stored.

## Deploy

### Vercel
```bash
npm i -g vercel
vercel
```
Zero config needed — Vercel auto-detects Next.js and the edge route.

### Railway
```bash
npm i -g @railway/cli
railway init
railway up
```
Railway's Nixpacks builder detects `next build` / `next start` from
`package.json` automatically.

### Cloudflare Pages
```bash
npm install --save-dev @cloudflare/next-on-pages
npx @cloudflare/next-on-pages
npx wrangler pages deploy .vercel/output/static
```
The `runtime = "edge"` export on the API route makes it compatible with
Cloudflare's Workers runtime out of the box.

## How the analysis works

- `lib/github.ts` fetches the commit list, then commit *details* (files
  changed, additions/deletions) for a capped sample — defaults to the most
  recent 80 commits to stay within rate limits.
- **Fossils** — for every file touched in that sample, track its last-touched
  date. Sort by days-idle descending.
- **Ghost branches** — every non-default branch is compared against the
  default branch via the GitHub compare API. `ahead_by === 0` → merged
  (safe to delete), no activity in 90+ days → stale, otherwise → active.
- **Strata** — commits are grouped by month and rendered as horizontal SVG
  bands, oldest at the bottom (like real sediment), each commit a dot
  colored by author.

## Known limits (by design, to stay fast + portable)

- Analyzes a capped, recent slice of history (not the full repo) to avoid
  hundreds of API calls per request.
- Ghost-branch comparison caps at 15 branches per repo for the same reason.
- Works on public repos, or private repos if you supply a token with access.

## Ideas for next passes

- Cache analysis results (KV on Cloudflare / Redis elsewhere) so repeat
  visits don't re-hit the GitHub API.
- Let the user pick the commit sample size in the UI.
- Click a fossil file to see its blame/history inline.
