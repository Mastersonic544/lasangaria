# La Sangria

French-first website and private booking workspace for a mobile alcohol-free cocktail bar. Next.js App Router and Firebase Realtime Database. The project deliberately does not book availability or take payments automatically.

## Local setup

1. Install Node 22 and Java 21+ and run npm ci.
2. Choose a disposable local value for DEMO_ADMIN_CODE in your shell, then run node scripts/local-env.mjs once. This creates the ignored .env.local with hashes and random local keys. Never reuse the local code in staging or production.
3. Run npx firebase emulators:start --only database --project demo-lasangria and npm run dev in separate terminals on the same computer. Open http://127.0.0.1:3000 and http://127.0.0.1:3000/admin/login. Keep the emulator bound to loopback.
4. Run npm run lint, npm run typecheck and npm test. For the browser suite, run npx playwright install chromium and, with the app and emulator running, npm run e2e using the same local DEMO_ADMIN_CODE. Set PLAYWRIGHT_CHROMIUM_EXECUTABLE if using an existing browser, and SCREENSHOT_DIR for rendered captures. Use a fresh emulator for repeatable fixtures.

All test names, phone numbers and events are synthetic. The emulator is disposable. No scripts put test data into production. For a production build run npm run build then npm run start.

## Content and media

Keep unapproved originals out of Git. Run python scripts/prepare_media.py --input /path/to/assets --output /path/to/processed with Pillow, FFmpeg and ffprobe installed. Review each derivative for consent, music rights, image quality, alt text, and French copy. Add approved derivatives to public/media and curate content/media.json. Each entry has id, type, approved, role (hero, stand, or gallery), title, description, alt and variants (path, width, height, bytes). Videos have a poster with the same variant fields. Use same-origin absolute paths such as /media/images/… and photo variant sizes in ascending order. Optional focal is a CSS object-position. The app omits empty photo and film sections; it never substitutes unrelated event imagery.

## Production gates

- Review actual approved media, capacity and coverage. The source snapshot contains the supplied logo and selected product photography. Event footage remains excluded until identifiable guests and soundtrack rights are cleared. Do not claim sample visuals are client imagery.
- Establish the correct locked Firebase project/region and fully separate preview database. Deploy database.rules.json only to the explicitly verified target project. Provision server-only minimum access credentials; never collect real customer data in a preview or share secrets in chat.
- Use an existing authorized commercial Vercel team. Configure separate Firebase/Admin/Turnstile environment values from .env.example. Set APP_ORIGIN to the exact origin (HTTPS, without trailing slash), and use the verified final PUBLIC_SITE_URL. Use a protected preview first and restrict Turnstile hostnames accordingly. Production sessions use an eight-hour server-side token with HttpOnly, Secure and SameSite cookies. Set a bootstrap scrypt hash in ADMIN_CODE_HASH. The first successful sign-in initializes the private adminCredentials record in RTDB; later sign-ins use its hash. Once signed in, change the code under Admin → Paramètres: it requires the current code, stores only the salted hash in the locked database, and invalidates other sessions. For emergency recovery, deploy a fresh ADMIN_CODE_HASH together with a never-used ADMIN_CREDENTIAL_VERSION and disable older deployments.
- The current privacy page is a draft. Verify controller/contact, legal obligations, retention, processors, transfers, and owner handling of access/export/deletion, then replace the draft notice in app/confidentialite/page.tsx. Set PRIVACY_APPROVED only after the owner approves the notice. Admin sign-in can be verified once its server credentials are present. Public and staff booking creation remain disabled until the privacy notice is approved. Media approval is editorial and does not switch bookings off.
- Audit lifecycle: only owner-admin server endpoints write bookings; audit rows are immutable from the UI, contain no contact values, and are created with each mutation. Periodically remove expired sessions and rate buckets in the authorized Firebase console or via an approved cleanup job. Use a synthetic production smoke test only with explicit owner consent; archive it after testing and exclude it from customer reporting.
- The RTDB parent transaction serializes schedule mutations for this small-business workload; review scaling and contention before increasing throughput. Pending requests hold their slot until declined, cancelled, or archived. Confirmed bookings retain their slot even if archived. Public submissions, manual entries, and schedule edits reject overlaps in the same transaction, with no admin override. If setup/teardown buffers are configured, they also count toward availability.
