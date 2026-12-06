# VCS interview receiving service

Source: `interviews/backend-cloudflare/worker.js`. This is a **separate Cloudflare Worker**. The publication itself stays on GitHub Pages. Do not route the website through this Worker or change website DNS.

## One-time deployment requirements

1. Connect the editor's Cloudflare account. Confirm the appropriate account and that the sender domain `vicecitysinner.com` can be onboarded to Cloudflare Email Service. Email sender: `interviews@vicecitysinner.com`. Destination: `satanica.lux@vicecitysinner.com`.
2. Verify the destination address with Cloudflare Email Service. On Workers Free, outgoing mail is limited to verified destination addresses. Sender domain must be onboarded.
3. Create **private** R2 bucket `vcs-private-interviews`. Do not enable a public bucket URL or custom public domain.
4. Deploy Worker `vcs-interview-receiver`, using `worker.js` and `wrangler.jsonc` (or equivalent tool bindings). Add R2 binding `PRIVATE_ARCHIVE`, send_email binding `EMAIL` restricted to recipient, and sender text variable `SENDER_ADDRESS`.
5. Create cryptographically random guest tokens, minimum 24 characters, and set `INVITE_TOKENS_JSON` **as a Worker secret**, e.g. JSON dictionary mapping `mr-satan` to a token. Never commit token to GitHub. Add future guest slugs the same way, rotate or revoke retired guests.
6. Verify `GET https://<worker>.workers.dev/health` shows `ready: true`; not proof of email delivery.
7. Set `ENDPOINT` in `interviews/interview-delivery.js` to the exact Worker URL ending `/submit`, and bump the script cache query parameter on interview pages.
8. Share each guest's personalized, unlisted URL `https://vicecitysinner.com/interviews/<slug>/?invite=<private-token>`. Guests with bare URLs may still download answers but cannot submit, by design.
9. Test on a real browser with a harmless TXT and ZIP submission. Confirm an object appears in private R2 storage, the Worker returns a receipt and Email Service returns a messageId, AND the recipient sees the actual message **with attachment** in their inbox. Only after the inbox check mark delivery verified.

## Protections
- Restricts browsers to `https://vicecitysinner.com` and `https://www.vicecitysinner.com`.
- Validates unique per-guest invite token against Worker secret.
- Accepts `.txt` and `.zip` attachments up to 12 MiB, with a ZIP signature check.
- Writes the exact file to private R2 before attempting to email it as an attachment.
- Server-generated email recipient is fixed to `satanica.lux@vicecitysinner.com`; guest input cannot change recipients.
- An accepted Email Service messageId is **not** equivalent to proof that the inbox received mail. Cloudflare activity events and actual inbox test close that gap.
- A failed email send returns 502 with `archived: true` and leaves the browser's saved copy available. Do not claim success.
- The public Worker has no guest download, admin listing, or public file retrieval endpoint.

## Current release gate
Until Cloudflare authorization, private R2, sender-domain verification and a test receipt are completed, leave the client `ENDPOINT` blank and the public Submit button disabled. The existing ZIP/TXT download is the safe fallback.

## QA
Do not reuse real participant responses for backend testing. Use `interviews/test-email/` with a dummy file, a temporary guest token, and confirm actual inbox delivery. Run a real-device microphone test separately on `interviews/qa-voice/`. Do not mark the interview process 100% complete until microphone, recovery, ZIP audio and real email receipt all pass.
