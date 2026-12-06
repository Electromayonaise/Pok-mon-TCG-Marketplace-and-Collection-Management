# Deploying TEZG

This guide puts TEZG online on free plans only (decision log Impl-2 #55, #59):

- **Vercel** hosts both repositories, each as its own project;
- **Neon** is the PostgreSQL;
- **Cloudflare R2** holds the files;
- **Brevo** sends the email, until TEZG has its own domain and moves to **Resend** (#70);
- **GitHub Actions** runs the scheduled jobs;
- **TCGdex** and **datos.gov.co** provide the catalog, the prices and the TRM.

Uploads are checked inside the backend: images are re-encoded and PDFs with active content are refused (#58), so no virus-scanning server is needed. Nothing here has been deployed yet. Each section lists the accounts and keys it needs.

```
browser ──► https://<frontend> (Vercel, tezg-frontend) ──┬── /*      the built app
                                                         └── /api/*  rewritten to https://<backend>.vercel.app/api/*
browser ──► https://<account>.r2.cloudflarestorage.com   uploads and downloads, through presigned URLs only

<backend> (Vercel, this repository's backend/) ──► Neon PostgreSQL
                                               ──► R2 · Brevo · TCGdex · datos.gov.co · ECB
GitHub Actions jobs-tick ──► POST /api/jobs/<job>  (JOBS_SECRET bearer)
```

## Monthly cost: zero, within these limits

These are the free plans as of December 2026; check them before signing up. None of them asks for a card except where noted.

| Service | Free plan | What runs out first |
|---|---|---|
| Vercel Hobby (two projects) | Functions up to 300 s, a monthly allowance of CPU time and invocations | **Non-commercial use only.** Once TEZG charges commissions it needs Vercel Pro (20 USD a month) or another host (#55) |
| Neon Free | 1 GB of storage per project; the compute sleeps after a few idle minutes | The price history: stored only when a price changes and thinned by age, it takes about 320 MB in the first year and about 85 MB a year after (#68). Once 1 GB is full, writes fail |
| Cloudflare R2 | 10 GB stored, 1 M writes and 10 M reads a month, no egress fees | Asks for a payment method to enable R2, but charges nothing inside the allowance |
| Brevo | 300 emails a day | The daily cap, on a busy sign-up day. Resend, once there is a domain: 3,000 a month, 100 a day |
| GitHub Actions | Unlimited minutes on a public repository; 2,000 a month on a private one | About 1,000 minutes a month on a private repository: an hourly tick plus the daily catalog load |
| TCGdex, datos.gov.co, ECB | Public, no key | Nothing |

## 1. Cloudflare R2: files

1. In the Cloudflare dashboard, open R2 and create **one private bucket**, for example `tezg-prod`. The app stores each logical bucket (`upload-quarantine/`, `ver-documents/`, `topup-proofs/`…) as a key prefix inside it.
2. Under **Manage R2 API tokens**, create a token with *Object Read & Write* on that bucket only. Keep the Access Key ID and the Secret Access Key.
3. The S3 endpoint is `https://<account-id>.r2.cloudflarestorage.com`; it is shown on the bucket's page.
4. **CORS.** The browser PUTs each upload straight to a presigned URL, so the bucket must allow it. Under the bucket's *Settings → CORS policy*:

   ```json
   [
     {
       "AllowedOrigins": ["https://<frontend origin>"],
       "AllowedMethods": ["PUT"],
       "AllowedHeaders": ["content-type"],
       "MaxAgeSeconds": 3600
     }
   ]
   ```

   Downloads need no CORS rule: they are plain navigations to signed URLs.
5. **nosniff.** Every signed read answers `Content-Disposition: attachment`, so the browser saves the file instead of rendering it; this is the control the app relies on. S3 has no way to request `X-Content-Type-Options: nosniff` through a presigned URL, and R2's `r2.cloudflarestorage.com` endpoint cannot take response-header rules. To add it as well, serve the bucket from a custom domain and add a Cloudflare *Transform Rule* that sets the header. The app would then need to sign against that domain, which it does not do yet (decision log Impl-2 #52).

Variables: `TEZG_STORAGE=s3`, `S3_ENDPOINT`, `S3_BUCKET`, `S3_ACCESS_KEY_ID`, `S3_SECRET_ACCESS_KEY` (`S3_REGION` defaults to `auto`).

## 2. Email: Brevo now, Resend once there is a domain

Signing up sends one verification email. Set **one** of the two senders; the app refuses to start with both keys (#70).

**Brevo (the current choice).** Brevo sends from a single verified address, so TEZG needs no domain of its own yet.

1. Create a free Brevo account.
2. Under *Senders, domains and dedicated IPs → Senders*, add the address the mail comes from, for example a project Gmail address, and confirm it from the email Brevo sends to it.
3. Under *SMTP & API → API keys*, create an API key.

Variables: `BREVO_API_KEY`, and `EMAIL_FROM`, the verified sender, for example `TEZG <tezg.app@gmail.com>`. Mail from a free-mail address without a domain of its own is more likely to land in spam; that is the trade-off until the domain exists.

**Resend (once TEZG has a domain).**

1. Create a Resend account and add the domain the mail comes from, for example `tezg.co`. Add the DNS records it shows (SPF, DKIM) at your DNS provider, and wait until the domain shows as verified.
2. Create an API key with *Sending access* only.

Variables: `RESEND_API_KEY`, and `EMAIL_FROM`, a sender on the verified domain, for example `TEZG <no-responder@tezg.co>`. Remove `BREVO_API_KEY` in the same change.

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
   | `BREVO_API_KEY` (or `RESEND_API_KEY`), `EMAIL_FROM` | step 2 |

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
   - the R2 CORS rule.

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
