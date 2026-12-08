# VCS interview receiver (Cloudflare KV + Resend)

A private receiver for the existing GitHub Pages interview forms. VCS hosting and BusinessIdentity DNS/MX are **not** moved or modified. The server code is `worker.js`.

## Verified resources

- Cloudflare account: Krystal.content.co@gmail.com's Account.
- Worker: `vcs-interview-receiver`, deployed at `https://vcs-interview-receiver.krystal-content-co.workers.dev/`.
- Private Workers KV namespace: `vcs-private-interview-archive`, bound as `PRIVATE_ARCHIVE`.
- R2 is not used; it was unavailable in this Cloudflare account.
- The live `/health` route reports `archiveReady`, `mailConfigured`, `invitationsConfigured`, and `ready`; it never exposes secrets.

## Outstanding mail-provider setup

VCS currently uses DNS/MX hosted at BusinessIdentity. Cloudflare Email Service requires Cloudflare DNS, so instead use Resend (HTTPS API). Resend does not require changing nameservers or existing incoming MX; a verified **sending subdomain** can use additional DNS verification records.

1. Create/authorize a Resend account dedicated to VCS.
2. Add a domain such as `send.vicecitysinner.com` in Resend. Copy the exact TXT/CNAME records Resend displays into the existing authoritative BusinessIdentity DNS manager; do **not** change root NS or existing MX records. Follow Resend's specific guidance if it requests a bounce MX for that subdomain, not the root domain.
3. Confirm Resend marks the sending subdomain **verified**. Set Cloudflare Worker `SENDER_ADDRESS` to `interviews@send.vicecitysinner.com` (or another verified sender on that subdomain).
4. Set Cloudflare Worker secret `RESEND_API_KEY` to a send-only API key from the same verified Resend account, through the Cloudflare dashboard or secrets API. Never commit secrets.
5. Set Worker secret `INVITE_TOKENS_JSON` as a JSON object of guest slugs to cryptographically random secrets (minimum 24 characters), for example `{"mr-satan":"<generated-private-token>"}`. Never put tokens in source control.
6. Confirm `GET /health` shows `ready:true`. This proves configuration, **not** inbox delivery.
7. From a VCS-origin browser, use `/interviews/test-email/` to send a harmless `.txt` with a valid guest invite token to `https://vcs-interview-receiver.krystal-content-co.workers.dev/submit`.
8. Verify the response receipt and stored KV file; also verify **actual receipt with matching attachment** in `satanica.lux@vicecitysinner.com` (inbox or spam). Check sender verification and Resend email activity logs.
9. Only after live inbox evidence is confirmed, change `const ENDPOINT = ""` in `interviews/interview-delivery.js` to the live Worker `/submit` URL, bump cache versions in active guest pages, and re-test.
10. Share a private guest URL with fragment token, e.g. `https://vicecitysinner.com/interviews/mr-satan/#invite=<guest-token>`. The browser stores the token only in sessionStorage and removes it from the displayed URL.

## Security and recovery

- Invite tokens are checked in the Worker, not the website JavaScript; all interview URLs remain noindex and unlisted.
- Only VCS browser origins are allowed for submissions. This is *not* sufficient access control on its own; secret guest invite tokens are required too.
- Maximum file 12 MiB; accepts TXT or ZIP, validates ZIP header, and archives exact uploaded bytes to private KV.
- The public Worker never lists or downloads private archives.
- A failed email API request produces an explicit error, retains the private archive and the user's browser draft, and does not claim delivery.
- Mail API acceptance is **not** proof of arrival in the editor inbox.
- A stable `request_id` is used as Resend's Idempotency-Key. Resend deduplicates matching requests within 24 hours; KV itself is eventually consistent across locations.
- Workers KV Free has 1 GiB total storage and a 25 MiB per-value limit. Monitor usage. Consider R2 later if archive volume or consistency needs increase.
- Store interview drafts only in the original guest's browser until sent. Clear or export archives only with a documented retention decision.
- Loretta remains retired. No existing guest responses are published or migrated.

## Tests

The backend requires mocked tests of allowed/denied origins, valid/invalid tokens, text/ZIP accept/reject, private archive success/failure, repeated receipts, Resend API success/failure, and public /health not disclosing secrets. Final real inbox attachment and physical device microphone tests are still required; do not report 100% completion before those pass.
