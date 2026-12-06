# Deploying TEZG

This guide puts TEZG online on free plans only (decision log Impl-2 #55, #59):

- **Vercel** hosts both repositories, each as its own project;
- **Neon** is the PostgreSQL;
- **Backblaze B2** holds the files (#71);
- **Resend** sends the email from a domain the team already owns, until TEZG has its own; **Brevo** stays wired as the fallback that needs no domain (#70, #71);
- **GitHub Actions** runs the scheduled jobs;
- **TCGdex** and **datos.gov.co** provide the catalog, the prices and the TRM.

Uploads are checked inside the backend: images are re-encoded and PDFs with active content are refused (#58), so no virus-scanning server is needed. Since December 2026 the backend runs at https://tezg-backend.vercel.app and the frontend at https://tezg-frontend.vercel.app, each deployed by its repository's `deploy.yml` once a push to `main` passes the quality gate (#72). Each section lists the accounts and keys it needs.

```
browser ──► https://<frontend> (Vercel, tezg-frontend) ──┬── /*      the built app
                                                         └── /api/*  rewritten to https://<backend>.vercel.app/api/*
browser ──► https://s3.<region>.backblazeb2.com   uploads and downloads, through presigned URLs only

<backend> (Vercel, this repository's backend/) ──► Neon PostgreSQL
                                               ──► B2 · Resend · TCGdex · datos.gov.co · ECB
GitHub Actions jobs-tick ──► POST /api/jobs/<job>  (JOBS_SECRET bearer)
```

## Monthly cost: zero, within these limits

These are the free plans as of December 2026; check them before signing up. None of them asks for a card, and none is given one: a service with no card on file has nothing to charge, so going past a limit stops it instead of billing (#71).

| Service | Free plan | What runs out first |
|---|---|---|
| Vercel Hobby (two projects) | Functions up to 300 s, a monthly allowance of CPU time and invocations | **Non-commercial use only.** Once TEZG charges commissions it needs Vercel Pro (20 USD a month) or another host (#55) |
| Neon Free | 1 GB of storage per project; the compute sleeps after a few idle minutes | The price history: stored only when a price changes and thinned by age, it takes about 320 MB in the first year and about 85 MB a year after (#68). Once 1 GB is full, writes fail |
| Backblaze B2 | 10 GB stored; downloads free up to three times the stored amount a month | The 10 GB. Without a card, B2 stops writes at the limit instead of billing; the *Caps & Alerts* page caps it at 0 USD as well |
| Resend | 3,000 emails a month, 100 a day, up to 3 domains | The daily cap, on a busy sign-up day: sending pauses until the next day. Brevo, the fallback: 300 a day |
| GitHub Actions | Unlimited minutes on a public repository; 2,000 a month on a private one | About 1,000 minutes a month on a private repository: an hourly tick plus the daily catalog load |
| TCGdex, datos.gov.co, ECB | Public, no key | Nothing |

## 1. Backblaze B2: files

Backblaze B2 opens with no card and keeps the first 10 GB free (#71). It speaks the S3 API, so the app's S3 adapter serves it unchanged.

1. Create a Backblaze account and pick the region nearest the backend: **US East**, next to Vercel's `iad1` and Neon. The region cannot be changed later.
2. Under *Caps & Alerts*, check that every daily cap (storage, download, Class B and Class C transactions) reads 0 USD. A new account starts that way, with no card on file; leave them there, so nothing is charged even if a card is ever added.
3. Under *Buckets*, create **one private bucket**, for example `tezg-prod`, with *Default Encryption* on. The app stores each logical bucket (`upload-quarantine/`, `ver-documents/`, `topup-proofs/`…) as a key prefix inside it.
4. In the bucket's *Lifecycle Settings*, choose **Keep only the last version of the file**. B2 keeps every version by default, and the app's overwrites and deletes would otherwise fill the 10 GB.
5. Under *Application Keys*, add a key with *Read and Write* access to that bucket only. Keep the *keyID* (`S3_ACCESS_KEY_ID`) and the *applicationKey* (`S3_SECRET_ACCESS_KEY`); B2 shows the second one once.
6. The S3 endpoint is shown on the bucket's page, for example `https://s3.us-east-005.backblazeb2.com`. The app reads the signing region from it, so `S3_REGION` stays unset.
7. **CORS.** The browser PUTs each upload straight to a presigned URL, so the bucket must allow `s3_put` from the frontend's origin. The console's *CORS Rules* dialog offers only whole-bucket sharing presets, so set the rule through the B2 native API: `b2_authorize_account` with the key from step 5 (its *Read and Write* access includes `writeBuckets`), then `b2_update_bucket` with the bucket's ID and:

   ```json
   "corsRules": [
     {
       "corsRuleName": "browserUpload",
       "allowedOrigins": ["https://<frontend origin>"],
       "allowedOperations": ["s3_put"],
       "allowedHeaders": ["content-type"],
       "exposeHeaders": [],
       "maxAgeSeconds": 3600
     }
   ]
   ```

   The console then reports that custom rules are in place. Downloads need no CORS rule: they are plain navigations to signed URLs.
8. **nosniff.** Every signed read answers `Content-Disposition: attachment`, so the browser saves the file instead of rendering it; this is the control the app relies on. S3 has no way to request `X-Content-Type-Options: nosniff` through a presigned URL, and B2 sets no custom response headers on a private bucket (decision log Impl-2 #52, #71).

Variables: `TEZG_STORAGE=s3`, `S3_ENDPOINT`, `S3_BUCKET`, `S3_ACCESS_KEY_ID`, `S3_SECRET_ACCESS_KEY`. `S3_REGION` is read from a B2 endpoint and defaults to `auto` for Cloudflare R2, which also works if a card is ever acceptable.

## 2. Email: Resend on a domain we own, Brevo as the fallback

Signing up sends one verification email. Set **one** of the two senders; the app refuses to start with both keys (#70).

**Resend (the current choice, #71).** Resend sends from a domain whose DNS we control. Until TEZG buys its own, it sends from `martingomezcaicedo.dev`, a domain the team already owns and had verified in Resend for another project, so no DNS record changes. That project shares the account's free quota.

1. Use the Resend account where the domain is verified. If Resend ever asks for a card, stop: the free plan needs none.
2. Under *Domains*, check that `martingomezcaicedo.dev` shows as verified. A new domain needs the records Resend shows added at its DNS provider: the DKIM `TXT`, and the `MX` and SPF `TXT` of its bounce subdomain.
3. Under *API Keys*, create a key with *Sending access* to that domain only.

Variables: `RESEND_API_KEY`, and `EMAIL_FROM`, a sender on the verified domain: `TEZG <no-responder@martingomezcaicedo.dev>`. When TEZG has its own domain, verify it the same way and change `EMAIL_FROM`.

**Brevo (the fallback that needs no domain, #70).** Brevo sends from a single verified address.

1. Create a Brevo account on the *Free* plan.
2. Under *Senders, domains and dedicated IPs → Senders*, add the address the mail comes from and confirm it from the email Brevo sends to it.
3. Under *SMTP & API → API keys*, create an API key.

Variables: `BREVO_API_KEY` and `EMAIL_FROM`, the verified sender. Remove `RESEND_API_KEY` in the same change. Mail from a free-mail address is more likely to land in spam.

## 3. TCGdex and datos.gov.co: catalog, prices and TRM

TCGdex (https://tcgdex.dev) is free and needs no account. A catalog load reads every Scarlet & Violet and Mega Evolution set, and stores each card in English, Spanish and Japanese as a separate catalog entry. Card images are linked from TCGdex's CDN and are not copied. A Japanese card without its own image shows its English twin's, labelled (#56).

Prices come with the cards:

- TCGplayer's market price, in USD;
- Cardmarket's trend price, in euros, converted through the European Central Bank's EUR/USD rate.

Both are then converted to COP at the TRM of the day (#54). Read TCGdex's terms before launch.

Variables:

- `TEZG_CATALOG_SOURCE=tcgdex`.
- These narrow the load: `TEZG_TCGDEX_SERIES` (default `sv,me`), `TEZG_TCGDEX_SERIES_JA` (default `SV,M`) and `TEZG_TCGDEX_LANGUAGES` (default `en,es,ja`).
- `TEZG_CATALOG_SETS`, when set, keeps only those TCGdex set ids.
- `TEZG_FX_SOURCE=datos-gov` takes the TRM from datos.gov.co and needs no key.

## 4. Neon: the database

1. Create a Neon project on the Free plan, in **AWS US East (N. Virginia)**, next to Vercel's `iad1` region where the backend runs (`vercel.json`). Its default database works; the migration creates the tables.
2. Neon shows two connection strings: the **pooled** one (its host has `-pooler`) and the **direct** one. The app uses the pooled one as `DATABASE_URL`. Production builds migrate through the direct one, `DATABASE_URL_UNPOOLED`, because the pooler drops the lock the migration holds.

   Connecting Neon from the Vercel Marketplace (*Storage → Neon*) creates the project and sets both variables on the backend project for you.

## 5. Vercel: the backend

1. Create the Vercel project `tezg-backend` and link `backend/` to it (`vercel link --project tezg-backend` there). Vercel reads `backend/vercel.json`:
   - it installs with `npm ci`;
   - it builds with `scripts/vercel-migrate.mjs`, then `prisma generate`, then `next build`;
   - it runs the functions in `iad1`.
2. Set the environment variables for *Production*:

   | Variable | Value |
   |---|---|
   | `DATABASE_URL`, `DATABASE_URL_UNPOOLED` | Neon's pooled and direct strings (step 4), unless the Marketplace set them |
   | `BETTER_AUTH_URL` | The frontend's public origin (step 6), for example `https://tezg.vercel.app`. **Not the backend's own address**, or Better Auth refuses every sign-in with "Invalid origin" |
   | `BETTER_AUTH_SECRET`, `IP_HMAC_KEY`, `JOBS_SECRET` | Three different random strings of 32 characters or more, for example from `openssl rand -base64 48` |
   | `TEZG_PG_POOL_MAX` | `5`: each function instance keeps its own pool, and Neon's pooler serves them all |
   | `TEZG_CATALOG_SOURCE`, `TEZG_FX_SOURCE` | `tcgdex`, `datos-gov` (step 3) |
   | `TEZG_STORAGE` and the `S3_*` variables | step 1 |
   | `TEZG_SCANNER` | `sanitize` (#58) |
   | `RESEND_API_KEY` (or `BREVO_API_KEY`), `EMAIL_FROM` | step 2 |

3. Deploy. GitHub deploys it, not Vercel's Git link: the Vercel account is its own Hobby account, and the GitHub account that owns the repositories is linked to another Vercel account; one GitHub account links to one Vercel account (#69). `.github/workflows/deploy.yml` runs once the Impl-2 quality gate passes on a push to `main`, or by hand. It uploads `backend/` with the Vercel CLI, and Vercel builds it. Set, in the repository's settings, the secret `VERCEL_TOKEN` (a token of the Vercel account) and the variables `VERCEL_ORG_ID` and `VERCEL_PROJECT_ID` (from `backend/.vercel/project.json`). A production build applies the pending migrations before it builds. If a migration fails, the build fails, and the previous deployment keeps serving. Preview builds skip the migration, so they never touch the production database. Give previews a Neon branch of their own if you want them to work.
4. Note the production URL, for example `https://tezg-backend.vercel.app`. Vercel assigns another name if that one is taken.

Every variable is described in `backend/.env.example`, and `src/shared-kernel/config.ts` refuses to start when one is malformed.

## 6. Vercel: the frontend

1. Create the Vercel project `tezg-frontend` on the same account. The tezg-frontend repository deploys it the same way, from its own `.github/workflows/deploy.yml` after its quality gate, with the same secret and variables (its project's id). Its `vercel.json` sets:
   - the Vite build;
   - the SPA fallback;
   - the headers;
   - the `/api/*` rewrite to the backend.
2. If the backend's URL from step 5 is not `https://tezg-backend.vercel.app`, change the rewrite's destination in `vercel.json`.
3. No environment variables are needed: the app calls `/api/*` on its own origin.
4. Put the resulting origin, or the custom domain you add, into:
   - the backend's `BETTER_AUTH_URL`, then redeploy the backend;
   - the B2 CORS rule.

## 7. Scheduled jobs

`.github/workflows/jobs-tick.yml` calls the job routes.

1. Set the repository secrets `TEZG_URL` and `JOBS_SECRET`. `TEZG_URL` can be the frontend origin, since it proxies `/api/*`. `JOBS_SECRET` is the same value as the backend's variable.
2. Uncomment its `schedule:` block.

What the jobs do:

- `trm-fetch` runs before `catalog-refresh`, so the day's prices convert at the day's TRM.
- `catalog-refresh` loads the catalog and its prices once per Bogotá day:
  - before it starts a load, it stores the ECB's EUR/USD rates;
  - each call works for up to 4 minutes, inside the 300 s a Vercel function may run (`maxDuration` on the job route);
  - the workflow calls it up to 4 times in a row, and the next hourly tick resumes an unfinished load;
  - a failed load is retried on a later tick, up to 3 loads a day. After a completed load, the job does nothing until the next day;
  - while an admin is driving a load from `/admin/catalogo`, the job answers `busy` and leaves it alone.
- The workflow's timeout is 25 minutes, to cover those calls.

## 8. First data

1. Create the first admin account:
   1. sign up on the site;
   2. promote that account from Neon's *SQL Editor*: `UPDATE "User" SET "isAdmin" = true WHERE email = '<your email>';`
2. Run the morning jobs once by hand: in GitHub, go to *Actions → jobs-tick → Run workflow* with the trigger `daily-morning`.
   - `trm-fetch` stores the TRM.
   - `catalog-refresh` then starts the first catalog load.

   A price waits for a TRM covering the day it was observed (AD-CAT-2). The first day's load can therefore defer its prices, and the next day's load stores them (#57).
3. To follow the load, or to start one by hand, open `/admin/catalogo` as the admin.

## Checking a deploy

- `GET https://<frontend>/api/health/ready` answers 200.
- Signing up sends an email that comes from `EMAIL_FROM`.
- Uploading a verification document reaches the admin's review queue. A PDF with JavaScript in it is refused with the scanner's message.
- The catalog shows prices in COP, and each price shows its source and the day it was observed.

## Self-hosting instead

`backend/Dockerfile` still builds a standalone image that migrates the database and then serves on port 3000, for any host that runs containers. Set the same variables. For a clamd daemon instead of the in-process check, set `TEZG_SCANNER=clamav` and `CLAMAV_HOST` (#52).
