# VCS Interview Desk

Unlisted, mobile-friendly private interview forms. The website is hosted on GitHub Pages; the separate submission Worker is hosted on Cloudflare. Only paths under `/interviews/` are in scope.

## Current guest routes

- `/interviews/mr-satan/`: active, 14 original written questions; original browser draft key preserved.
- `/interviews/goddess-loretta/`: retired; exports private on-device drafts without publishing.
- `/interviews/qa-voice/`: test fixture for optional recorded voice answers.
- `/interviews/test-email/`: editor-only sending test; never put real guest answers in it.
- `/interviews/`: unlisted landing with no guest directory.

## Editorial style

Official December 2026 VCS identity only: `/interviews/assets/VCS_Original_Masthead_Crop.png`, `/interviews/assets/VCS_Favicon.ico`, and `/interviews/portal.css`. No replacement logos or legacy neon.

## Reusable guest setup

1. Copy `/interviews/mr-satan/index.html` into `/interviews/<unique-slug>/index.html`.
2. In `window.VCS_INTERVIEW`, set guest name, subtitle, all customized questions, `slug`, unique `storageKey`, `mode: "all" | "step"`, `voice: true | false`, and `exportBase`.
3. Keep the approved interview CSS/JS and masthead relative paths. Match cache version strings when scripts are updated.
4. Leave guest pages `noindex,nofollow,noarchive`, off the homepage, public site navigation and sitemap.
5. Add a cryptographically random, guest-specific invite token to the Cloudflare Worker secret `INVITE_TOKENS_JSON`. Don't commit tokens or participant answers.
6. After backend delivery is verified, send the guest `https://vicecitysinner.com/interviews/<slug>/#invite=<token>`. The browser stores the token in sessionStorage and strips it from the displayed URL after capture.
7. Test on desktop and mobile, autosave/reload, review, edit, TXT/ZIP export, recording/playback where offered, and real email receipt.

## Private backend

- Endpoint: `https://vcs-interview-receiver.krystal-content-co.workers.dev/submit`
- Source/configuration: `/interviews/backend-cloudflare/`
- Private archive: Cloudflare Workers KV namespace `vcs-private-interview-archive` (binding `PRIVATE_ARCHIVE`).
- Intended recipient: `satanica.lux@vicecitysinner.com`.
- Email provider: Resend, via the Worker's `RESEND_API_KEY` secret and verified `SENDER_ADDRESS`.
- `/health` reports whether storage, mail and guest invites are configured. **A configured status is not proof that an email reached the inbox.**
- The static frontend `interview-delivery.js` intentionally has a blank `ENDPOINT` until the email sender and receiving inbox pass the end-to-end test. Users must download private local backups until then.
- Guest answers/recordings are archived privately in KV, not a public directory. No public endpoint lists or retrieves stored interviews. Worker browser-origin checks are additional protection, not a replacement for per-guest tokens.
- Cloudflare KV is eventually consistent; Resend API requests include an idempotency key.
- Official sender needs a verified sending subdomain in Resend. Add only Resend's exact DNS verification records in the existing BusinessIdentity DNS manager. Never replace VCS nameservers, existing MX records, or GitHub Pages hosting.

## Privacy / retention

Unlisted/noindex is not password protection. Guest responses remain in localStorage/IndexedDB on the same device until submitted or exported. Browser data clearing can lose drafts. Never commit interview data, access tokens or recordings to the repository. Do not introduce public object URLs for private archives. Set a documented retention policy before scaling archive storage.

## Final release gate

Automatic mail is **not working** until a harmless submission is accepted, its private archive is verified, and the exact attachment is observed in the intended receiving inbox. Real-device voice recording and ZIP audio recovery must also pass. See `backend-cloudflare/README.md` for setup.
