# Trading Brain private cloud library

## Current status

The branch implements email-code authentication, private file uploads/downloads, per-account favorites, and an explicit browser-library import. The existing public indicator catalog and research pages remain public. Guest uploads remain local and are not automatically transmitted.

Cloud provisioning was **not completed**: the Vercel connector denied project listing (permission/team scope), and the Supabase database inspection timed out. No migrations, auth changes, environment-variable changes, or production deployments were made through the connectors. A connected Arena app is not an application runtime credential.

## Activation checklist

1. Resolve Supabase database connectivity. Confirm that the intended project is `ptiwrvdkxwjonhkblfqh` (the sole project discovered during this session). Review its plan, storage quotas, email-delivery limits, and backup requirements in the dashboard. No plan was upgraded or purchased.
2. Review and apply `supabase/migrations/202611280001_private_library.sql` once through Supabase migrations/SQL Editor. It is transactional and additive, creates namespaced `tb_*` tables/policies and a private bucket, and does not modify other application tables. An existing name collision should fail, not silently adopt an unrelated table or bucket. Do not run it repeatedly without checking migration history.
3. In Supabase Auth, enable the Email provider and choose whether new signups are permitted. Configure the Magic Link email template to send an **email code** using `{{ .Token }}` in its body rather than requiring a redirect link. This app verifies codes with `verifyOtp`; it intentionally does not consume tokens from URLs. Set up production SMTP and suitable auth rate limits/CAPTCHA before broad public registration. Provider-default email delivery is limited; avoid treating it as a production email service.
4. Set these **public** application environment variables locally and in the correct Vercel project:

   ```dotenv
   NEXT_PUBLIC_SUPABASE_URL=https://YOUR_PROJECT_REF.supabase.co
   NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=YOUR_SUPABASE_PUBLISHABLE_KEY
   ```

   Use the project's publishable key (a legacy anon key also works), **never** its service-role key, database password, JWT signing secret, or secret API key. The public key is deliberately exposed in the client bundle; RLS provides authorization. Put local settings in ignored `.env.local`. Never send passwords, OTP codes, or privileged keys in chat.
5. Review Vercel connector token permissions and team scope. Configure the variables for the intended preview/production environments and rebuild; `NEXT_PUBLIC_*` values are embedded at build time. Existing deployments will not pick up new values without a build. No automatic merge or production promotion is performed by this feature.
6. Create your account from `/account`, verify the code from your email, and return home. If the schema is missing/unreachable, the library must display an error and disable mutations instead of claiming to sync.
7. Select **Import browser library** explicitly to copy local source uploads and merge favorites. This does not delete local originals. Completed imports are skipped on retry. Files save before metadata; failed metadata saves trigger cleanup, and cleanup failures are disclosed. Rare failures/reloads between file upload and metadata insertion can leave orphaned private objects; review them as part of maintenance.

## Security model

- Supabase Auth manages sessions and refresh tokens. This client-rendered app uses SDK browser session persistence; shared computers require signing out, and future rich-text features must avoid HTML injection.
- There is no service-role credential in the application and no custom database proxy.
- Postgres RLS restricts metadata and favorites to `auth.uid() = owner_id`.
- Storage is private and restricted to the signed-in user's UUID folder. No public/signed source URLs are saved in metadata or local storage.
- Download is an authenticated blob operation with a local object URL revoked after use. Source files are never executed or rendered as HTML.
- File size is capped at 2 MB by the application and bucket. Allowed text-source extensions are checked in the application. The bucket accepts `text/plain`; it is not an antivirus or a script-verification system.
- Source creation is append-only through this UI. The migration does not grant update privileges. Per-user deletion policies exist for future account-management tooling.
- Switching accounts clears rendered account data before loading the next account. Cloud data is not persisted into the guest library. Guest imports require explicit action.
- An inaccessible cloud database never silently falls back to saving account changes locally.
- Existing public downloads in `public/ea` are still public; signing in does not retroactively privatize those published files.

## Verify before production

Run `npm run build`, `npm test`, and `npm run test:e2e` with Chromium installed. The SQL migration and cross-account RLS checks are executed in an in-memory Postgres instance using PGlite with minimal Supabase-compatible scaffolding. Browser tests cover guest behavior and setup screens. These passed locally, but deployed Auth/Storage/RLS verification still requires a configured project and real accounts; existing project policies/grants are not simulated by the local scaffold.

With two real test accounts and the publishable client (not an admin/service-role connection):

1. Account A uploads an indicator and favorites it. Reload and use a second device: it should appear.
2. Account B must receive no rows for A's metadata/favorites. Attempt inserts using A's owner ID: they must fail.
3. Account B must not read/download/delete A's storage path, nor upload into A's UUID folder. Anonymous clients must not read either user's rows or source objects.
4. Uploading above 2 MB directly to the bucket must fail. Uploading to a nonconforming path must fail.
5. Guest files must remain local until explicit import. Sign out and confirm no cloud file names/favorites leak into the guest view. Sign in with another account and repeat.
6. Simulate a lost network connection and expired session: failures must show errors rather than success notices.
7. Check email delivery, code expiry, rate limiting and sign-out on the actual deployed host.

## Deliberate scope

This is the cloud-library foundation, **not** a signal ingestion endpoint, historical strategy engine, market-data subscription, price-monitoring worker, or performance tracker. Those require separately defined signal/strategy rules and market-data decisions. Your Windows Oracle installation is not used.
