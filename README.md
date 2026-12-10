# Soundi website

The public site, Windows download, Soundi Pro checkout, activation API, and support administration live in this Next.js app. PostgreSQL is the deployment database. Local development uses SQLite by default.

## Publish to GitHub and Vercel

1. Open [x07b/Soundi](https://github.com/x07b/Soundi) and choose **Add file → Upload files**. Drag the prepared source files and folders onto the upload page and commit them to `main`. Place `package.json`, `app/` and `public/` at the repository root. [GitHub upload instructions](https://docs.github.com/en/repositories/working-with-files/managing-files/adding-a-file-to-a-repository)
2. Create a public release for the tag `v7.0` and attach `website/public/downloads/SoundiSetup-7.0.exe` with that filename. The installer is about 114.3 MiB. GitHub accepts that size as a release asset. [Create a GitHub release](https://docs.github.com/en/repositories/releasing-projects-on-github/managing-releases-in-a-repository#creating-a-release) · [Release asset limits](https://docs.github.com/en/repositories/releasing-projects-on-github/about-releases#storage-and-bandwidth-quotas)
3. In Vercel, import `x07b/Soundi`, use the Next.js preset and leave the Root Directory at the repository root. Enable access to Vercel system environment variables. The first deployment uses the generated HTTPS domain and `/download` redirects to the `v7.0` release asset. [Vercel GitHub deployment](https://vercel.com/docs/git/vercel-for-github) · [System environment variables](https://vercel.com/docs/environment-variables/system-environment-variables)
4. Before enabling purchases, set the final public `SITE_URL`, configure PostgreSQL and the checkout environment variables below, and run `npm run db:deploy` against the production database. Set the desktop app's URLs and rebuild the installer as described below. Use a Vercel plan that permits commercial use for the Pro store. [Vercel commercial usage guidelines](https://vercel.com/docs/limits/fair-use-guidelines#commercial-usage)

Keep the installer in the local `website/public/downloads/` folder so it is ready to attach to a release and works in local preview. Git ignores the file. The GitHub release must be published and accessible to visitors for the online Download button to work. Set `SOUNDI_DOWNLOAD_URL` in Vercel to switch to a different release or storage provider.

## Local setup

Install Node.js 22. Run these commands from the website source directory.

```sh
npm ci
npm run db:setup
npm run dev
```

Open [http://localhost:3000](http://localhost:3000). In the desktop workspace, `npm run installer:prepare` copies `../dist/SoundiSetup-7.0.exe` into `public/downloads/`. From a website-only checkout, supply an installer file with `npm run installer:prepare -- <path>` or set `SOUNDI_DOWNLOAD_URL` to an HTTPS installer URL.

To configure external services, copy `.env.example` to `.env` and fill in the relevant variables. Restart the server after changes. Marketing pages work with the default configuration, and checkout becomes available once a price and the required services are configured.

```sh
npm run lint
npm test
npm run build
npm audit
```

The tests cover signing, activation, first-PC assignment, and Konnect payment matching. For the desktop compatibility tests, install Python 3 and run from the desktop workspace or set `SOUNDI_DESKTOP_PATH` to the directory containing `tools/soundi_keygen.py` and `vmixer/`. A website-only checkout skips these tests until the desktop source is available. Set `PYTHON` if the interpreter uses a different executable name. With the release seed in the test process environment, the suite also runs the unmodified desktop CLI with the app’s bundled public key.

## Environment

| Variable | Purpose |
| --- | --- |
| `SITE_URL` | Public HTTPS origin with no path. Defaults to Vercel’s production or preview domain on Vercel and `http://localhost:3000` locally. Set the exact origin used for checkout and contact forms before launch. |
| `DATABASE_URL` | PostgreSQL runtime connection URL. Local default is `file:./soundi.dev.db` under `prisma/`. Use a pooled URL for Vercel when your database provides one. |
| `DATABASE_DIRECT_URL` | Optional direct PostgreSQL connection used by `npm run db:deploy`. |
| `TRUST_PROXY` | Set to `1` on a VPS when a trusted TLS proxy overwrites `X-Forwarded-Proto` and `X-Real-IP`. Vercel is detected automatically. |
| `SOUNDI_PRICE_TND` | Integer price in millimes. For example, `35000` is 35 TND. |
| `SOUNDI_PRICE_EUR` | Integer price in cents. For example, `1200` is €12. |
| `SOUNDI_DOWNLOAD_URL` | Override for the public HTTPS installer URL. Vercel defaults to the `v7.0` release asset in `x07b/Soundi`. Local and VPS deployments default to `public/downloads/`. |
| `SOUNDI_SIGNING_KEY` | Existing Soundi Ed25519 seed as 64 hexadecimal characters. The owner provisions it from `private_keys/soundi_signing_key.txt` through the host’s secret manager. The site checks its public key at startup. |
| `KONNECT_MODE` | `sandbox` for testing or `production` for real payments. Defaults to sandbox. |
| `KONNECT_API_KEY`, `KONNECT_WALLET_ID` | Credentials from the selected Konnect environment. |
| `TURNSTILE_SITE_KEY`, `TURNSTILE_SECRET_KEY` | Public widget key and private verification key from Cloudflare Turnstile. Register the hostname for each environment. |
| `RESEND_API_KEY`, `MAIL_FROM` | Resend API key and sender on a domain verified by Resend. |
| `ADMIN_USERNAME`, `ADMIN_PASSWORD` | Credentials for HTTP Basic authentication on `/admin`. Use a long, randomly generated password. |

Cloudflare supplies test credentials for local form verification. Set the local origin to the actual port when starting the server on a port other than 3000. [Cloudflare Turnstile testing](https://developers.cloudflare.com/turnstile/troubleshooting/testing/)

## Konnect and checkout

1. Create a Konnect sandbox account, get the test receiving wallet ID and generate a test API key. Configure the sandbox environment with a public HTTPS origin so Konnect can reach the webhook. [Konnect environments](https://docs.konnect.network/docs/en/overview/environments) · [Konnect credentials](https://docs.konnect.network/docs/en/overview/credentials)
2. Configure both prices and a verified Resend sender. Complete a sandbox purchase with a test email you control and keep the private order tab open while visiting Konnect. On return, the order page checks the provider and can refresh manually. Check that the same key appears on the private order page and in email. [Konnect integration guide](https://docs.konnect.network/docs/en/api-integration/endpoints/initiate-payment)
3. Verify the sandbox key in the real Windows app once the HTTPS activation URL is set. Reopen the app offline and verify Pro remains enabled. Repeat activation with the same PC, then use another test PC to confirm the conflict response. Test an admin reset and revocation with the sandbox key.
4. Complete merchant verification and configure the payout bank account or RIB in Konnect’s dashboard. Use production credentials with a production database and set `KONNECT_MODE=production` for launch. Confirm the hosted gateway offers the payment methods enabled on the merchant account. [Konnect payment gateway](https://konnect.network/en/services/payment-gateway/)

Konnect sends an unsigned GET notification. Soundi checks a separate random callback credential and makes an authenticated Payment Details request. It checks the reference, order ID, amount, currency, and completed payment before creating the license in the same transaction as the paid order. Resend uses the order ID for email idempotency. The private order page can retry delivery. [Konnect webhook](https://docs.konnect.network/docs/en/api-integration/endpoints/webhook) · [Payment Details API](https://docs.konnect.network/docs/en/api-integration/endpoints/get-payment-details) · [Resend idempotency](https://resend.com/docs/dashboard/emails/idempotency-keys)

## Deploy

Use separate PostgreSQL databases and credentials for staging and production. Configure environment variables before generating the Prisma client for that deployment.

### Vercel

The import uses Node.js 22 and the commands in `vercel.json`. For each environment with a database, add its `DATABASE_URL` to Vercel before building. Run `npm ci` and `npm run db:deploy` from a release job or terminal with that database's connection variables before routing checkout traffic to the deployment.

### VPS

1. Provision PostgreSQL and a TLS reverse proxy. Give the application a dedicated service user and create a secret environment file readable by that user.
2. In `website`, run `npm ci`, `npm run db:deploy` and `npm run build` with the deployment variables. Use `npm run installer:prepare` before launch for a local binary or set the storage URL.
3. Run `npm start -- --hostname 127.0.0.1 --port 3000` under your process supervisor. Redirect plain HTTP at the proxy and forward HTTPS traffic to the loopback port. Set `TRUST_PROXY=1`.

Example location inside an Nginx HTTPS virtual host. Use access log redaction at the edge for private URLs.

```nginx
location / {
    proxy_pass http://127.0.0.1:3000;
    proxy_http_version 1.1;
    proxy_set_header Host $host;
    proxy_set_header X-Forwarded-Proto $scheme;
    proxy_set_header X-Real-IP $remote_addr;
    access_log off;
}
```

Order and webhook URLs are bearer credentials. Keep them out of access logs, analytics, and support screenshots. Protect database backups, which contain buyer information and issued licenses. Replace the draft policy pages after legal review. Contact submissions are available in the Messages tab of `/admin`.

## Desktop release

After the HTTPS staging or production site is reachable, set `BUY_URL` to `https://<domain>/buy` and `ACTIVATION_URL` to `https://<domain>/api/activate` in `vmixer/features/license.py` in the desktop workspace. Run `build.bat` from that repository root, then `build_installer.bat`, which uses Inno Setup and `installer/installer.iss`. Publish the rebuilt installer as the release asset and verify that `/download` serves it. Use a staging build for the sandbox purchase before publishing the production installer.

The admin revoke and reset actions control future activation requests. A signed activation already stored by the desktop app continues to work offline on its original PC. For a transfer, have the buyer retire the old installation and reset the PC in the Licenses tab.

## Secret rotation

- Generate a replacement Konnect or Resend API key, deploy it, and check payment verification or delivery before retiring the previous key. Keep the same Konnect wallet and environment while orders are pending.
- Rotate Turnstile credentials through Cloudflare, update the deployment, and verify both forms. Change the admin password through the environment and redeploy. Rotate database credentials with an overlap window, then remove the old credentials once the deployment is using the new ones.
- Treat Ed25519 seed replacement as a coordinated desktop release. Existing desktop versions trust the public key compiled into the app. Prepare a migration for existing keys and offline tokens before replacing the seed and embedded public key.
