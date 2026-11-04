# Empowering the African Woman

A regional, database-managed charity website built with Next.js App Router, TypeScript,
Tailwind CSS, Prisma, PostgreSQL, and NextAuth.

## Requirements

- Node.js supported by the installed Next.js version
- pnpm 10
- PostgreSQL
- A configured Supabase or Google Drive media provider for uploads

## Local setup

1. Install dependencies with `pnpm install`.
2. Configure the environment variables listed below.
3. Apply the Prisma migrations with `pnpm exec prisma migrate deploy`.
4. Generate the Prisma client with `pnpm db:generate`.
5. Start the development server with `pnpm dev`.

The public site reads its editable copy, media references, programmes, locations, and
consented stories from the database. Use the authenticated `/admin` area to manage
website content and media. Global content is the fallback; a region-specific value
overrides it.

## Environment

Required for database-backed pages:

- `DATABASE_URL` — PostgreSQL connection string
- `AUTH_SECRET` — NextAuth secret
- `ADMIN_EMAIL` and `ADMIN_PASSWORD` — seed administrator credentials

Configure `ALLOWED_ADMIN_EMAILS` for any additional administrators. Google sign-in
requires `AUTH_GOOGLE_ID` and `AUTH_GOOGLE_SECRET`.

For Supabase media storage, configure `NEXT_PUBLIC_SUPABASE_URL`,
`NEXT_PUBLIC_SUPABASE_BUCKET`, and a server-side `SUPABASE_SERVICE_ROLE_KEY`.
Alternatively, configure `GOOGLE_SERVICE_ACCOUNT_EMAIL`,
`GOOGLE_SERVICE_ACCOUNT_PRIVATE_KEY`, and `GOOGLE_DRIVE_FOLDER_ID`.

### Donations

Set `SITE_URL` to the canonical site origin used for payment callbacks. `AUTH_URL` is
used as a fallback when `SITE_URL` is not set. Add provider credentials only to the
server environment:

- Flutterwave: `FLUTTERWAVE_SECRET_KEY` and `FLUTTERWAVE_WEBHOOK_SECRET`. Configure the
  webhook URL as `https://<site-origin>/api/donations/flutterwave/webhook`.
- PayPal: `PAYPAL_CLIENT_ID`, `PAYPAL_CLIENT_SECRET`, `PAYPAL_WEBHOOK_ID`, and
  `PAYPAL_ENVIRONMENT` (`sandbox` by default, or `live`). Register
  `https://<site-origin>/api/donations/paypal/webhook` in the PayPal app and use its
  webhook ID.

The checkout sends the region's configured currency to Flutterwave. PayPal checkout is
offered for CAD and USD. Confirm your payment accounts support the currencies and
settlement setup you enable. Donation records remain pending until provider verification
confirms the exact transaction, amount, and currency. Monthly donations are not enabled;
only one-time checkout is supported.

Do not commit credentials, private donor data, or service-role keys.

## Content and publishing

- Create and publish website content, programmes, locations, and stories through admin.
- Regional content is selected by hostname for `empoweringafricanwomen.ca` (Canada) and
  `empoweringafricanwomen.org` (Africa/Nigeria); other domains use the saved region or
  Global by default. Keep hostname mappings in `config/regions.ts`.
- Publish participant stories only after confirming consent for both the copy and selected
  media.
- Use only approved, licensed imagery and verified impact information. Unverified metrics
  should be omitted or clearly identified as targets.
- The database migration preserves existing records but unpublishes legacy boutique-era
  programme, location, and review rows. Review and approve records before republishing.
- Run `pnpm exec prisma migrate deploy` after updating to install the donation record
  migration before enabling provider credentials.

## Quality checks

```text
pnpm exec prisma validate
pnpm exec tsc --noEmit
pnpm build
```

The application requires a reachable database for admin and dynamic content at runtime.
