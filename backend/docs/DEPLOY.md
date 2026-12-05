# Deploying TEZG

This guide puts TEZG online with the providers chosen in decision log Impl-2 #52: **Render** for the backend, its PostgreSQL and the virus scanner, **Vercel** for the frontend, **Cloudflare R2** for files, **Resend** for email and **TCGdex** for the catalog and card prices (decision log Impl-2 #53). Nothing here has been deployed yet. Each section lists the accounts and keys it needs.

```
browser ──► https://<frontend> (Vercel) ──┬── /*      the built app
                                          └── /api/*  rewritten to https://tezg-backend.onrender.com
browser ──► https://<account>.r2.cloudflarestorage.com   uploads and downloads, through presigned URLs only

tezg-backend (Render, Docker) ──► tezg-db (Render PostgreSQL 16)
                              ──► tezg-clamav (Render private service, clamd on 3310)
                              ──► R2 · Resend · TCGdex · datos.gov.co
GitHub Actions jobs-tick ──► POST /api/jobs/<job>  (JOBS_SECRET bearer)
```

## Monthly cost at launch

These are list prices from December 2026; check them before signing up.

| Item | Plan | USD / month |
|---|---|---|
| Render web service `tezg-backend` | Starter, 512 MB | 7 |
| Render PostgreSQL `tezg-db` | Basic 256 MB | 6 |
| Render private service `tezg-clamav` | Standard, 2 GB (clamd loads its signatures into memory) | 25 |
| TCGdex | Free, no key | 0 |
| Vercel | Hobby for a trial; Pro (20) once the site is commercial | 0–20 |
| Cloudflare R2 | 10 GB and 1 M writes free, no egress fees | 0 |
| Resend | 3,000 emails free | 0 |
| **Total** | | **38–58** |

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

## 2. Resend: verification email

1. Create a Resend account and add the domain the mail comes from, for example `tezg.co`. Add the DNS records it shows (SPF, DKIM) at your DNS provider, and wait until the domain shows as verified.
2. Create an API key with *Sending access* only.

Variables: `RESEND_API_KEY`, and `EMAIL_FROM`, a sender on the verified domain, for example `TEZG <no-responder@tezg.co>`.

## 3. TCGdex: catalog and prices

TCGdex (https://tcgdex.dev) is free and needs no account. A catalog load reads every Scarlet & Violet and Mega Evolution set, and stores each card in English, Spanish and Japanese as a separate catalog entry. Card images are linked from TCGdex's CDN and are not copied. English cards carry TCGplayer's market price in USD, converted to COP with the TRM of the day. Spanish and Japanese cards have no price from this source yet.

The first load covers about 12,000 printings and takes several *continue* steps. Later loads only rewrite what changed. For now the admin starts each load from `/admin/catalogo`; a daily catalog job is planned. Read TCGdex's terms before launch.

Variables: `TEZG_CATALOG_SOURCE=tcgdex`. `TEZG_TCGDEX_SERIES` (default `sv,me`), `TEZG_TCGDEX_SERIES_JA` (default `SV,M`) and `TEZG_TCGDEX_LANGUAGES` (default `en,es,ja`) narrow the load. `TEZG_CATALOG_SETS`, when set, keeps only those TCGdex set ids. Scrydex (`TEZG_CATALOG_SOURCE=scrydex`, paid) still works as an alternative. The TRM comes from datos.gov.co (`TEZG_FX_SOURCE=datos-gov`) and needs no key.

## 4. Render: backend, database, scanner

`render.yaml` at the repository root is a Blueprint that describes all three services.

1. In Render, choose **New → Blueprint** and select this repository. Render reads `render.yaml`.
2. It then asks for each `sync: false` variable:
   - `BETTER_AUTH_URL`: the frontend's public origin (step 5), for example `https://tezg.vercel.app`. **It must not be the backend's own address**, or Better Auth refuses every sign-in with "Invalid origin".
   - the R2 and Resend values from steps 1–2. TCGdex needs none.
3. Render generates `BETTER_AUTH_SECRET`, `IP_HMAC_KEY` and `JOBS_SECRET`, links `DATABASE_URL` to `tezg-db` and links `CLAMAV_HOST` to `tezg-clamav`.
4. On every deploy, the image migrates the database (`scripts/db-migrate.mjs`) and then starts the server. Render waits for `/api/health/ready` before it routes traffic.
5. On its first start, `tezg-clamav` downloads its signature database, which takes a few minutes. Until clamd answers, a promotion out of quarantine fails and the upload can be retried; nothing reaches a readable bucket unscanned.

The service URL is `https://tezg-backend.onrender.com` if that name is free. If Render gives it another name, change it in the frontend's `vercel.json`.

## 5. Vercel: frontend

1. In Vercel, import the **tezg-frontend** repository. Its `vercel.json` sets the Vite build, the SPA fallback, the headers, and the `/api/*` rewrite to the backend.
2. No environment variables are needed: the app calls `/api/*` on its own origin.
3. Put the resulting origin (or the custom domain you add) into the backend's `BETTER_AUTH_URL` and into the R2 CORS rule.

## 6. Scheduled jobs

`.github/workflows/jobs-tick.yml` calls the job routes. Set the repository secrets `TEZG_URL` (the frontend origin works, since it proxies `/api/*`) and `JOBS_SECRET` (copy it from the Render service). Then uncomment its `schedule:` block.

- `trm-fetch` runs before `catalog-refresh`, so the day's prices convert at the day's TRM.
- `catalog-refresh` loads the catalog and its prices once per Bogotá day:
  - before it starts a load, it stores the European Central Bank's EUR/USD rates. Cardmarket's euro prices convert at those rates, then at the TRM. The ECB file is public and needs no key, so nothing configures it;
  - each call works for up to 4 minutes. The workflow calls it up to 4 times in a row, and the next hourly tick resumes an unfinished load;
  - a failed load is retried on a later tick, up to 3 loads a day. After a completed load, the job does nothing until the next day;
  - while an admin is driving a load from `/admin/catalogo`, the job answers `busy` and leaves it alone.
- The workflow's timeout is 25 minutes, to cover those calls.

## 7. First data

1. Create the first admin account. Sign up on the site, then promote that account from Render's database shell (*tezg-db → Connect → PSQL*): `UPDATE "User" SET "isAdmin" = true WHERE email = '<your email>';`
2. Run the morning jobs once by hand: in GitHub, go to *Actions → jobs-tick → Run workflow* with the trigger `daily-morning`. `trm-fetch` stores the TRM. `catalog-refresh` then starts the first catalog load: every Scarlet & Violet and Mega Evolution set from TCGdex, in English, Spanish and Japanese. Hourly ticks finish the load if one run of the workflow does not.
3. To follow the load, or to start one by hand, open `/admin/catalogo` as the admin.

## Checking a deploy

- `GET https://<frontend>/api/health/ready` answers 200.
- Signing up sends an email that comes from `EMAIL_FROM`.
- Uploading a verification document reaches the admin's review queue. An EICAR test file is refused with the scanner's message.
- The catalog shows prices in COP, and each price shows the day it was observed.
