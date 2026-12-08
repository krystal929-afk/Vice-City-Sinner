# The Vice City Sinner / Interview Desk

December 2026 reusable system for future Sinner of the Month guests.

## Files
- portal.css: December approved newspaper styling for interview paths only.
- portal.js: shared interview engine, autosave, review, optional voice, exports.
- interview-delivery.js: form-backend adapter, not direct server-side email.
- mr-satan/index.html: active, 14 original questions, all visible, written response only.
- goddess-loretta/index.html: retired. Original-browser draft backup only.
- index.html: unlisted invitation landing; deliberately no guest directory.

## Publish a future guest
1. Copy interviews/mr-satan/index.html to interviews/GUEST-SLUG/index.html.
2. Update guest display text and the window.VCS_INTERVIEW JSON config:
   * slug: unique stable lowercase slug.
   * name, subtitle: editorial labels.
   * questions: guest's customized interview questions.
   * mode: "all" or "step".
   * voice: true or false. MediaRecorder + IndexedDB used if true.
   * storageKey: unique guest-specific localStorage key. Never reuse another guest's.
   * exportBase: safe export filename.
3. Leave ../portal.css, ../portal.js and ../interview-delivery.js linked.
4. Use only approved masthead image at ../../assets/november/illustrated-masthead.jpg and the approved newspaper CSS. No new imagery or neon assets.
5. Keep the link unlisted, noindex,nofollow,noarchive, and off public navigation/sitemap.
6. Test desktop and mobile, text save/reload, step navigation, voice and recovery, final review, downloads, and error handling.
7. Share only the individual guest URL with that guest.

## Data and privacy
Unlisted/noindex is NOT password protection. Anyone with the link can read the questions. Answers are stored only in that browser until a configured backend accepts a submission. Never put participant answers in GitHub, URLs, source files or public page JSON. Local data can be lost on device/browser clearing. Encourage private backup exports.

## Automatic delivery
Intended recipient: satanica.lux@vicecitysinner.com.
GitHub Pages cannot send email itself. A valid owner-created Cloudflare / Resend form endpoint and verified notification recipient are required in interview-delivery.js. No verified endpoint is currently configured; automatic email is intentionally disabled.

Confirm a harmless test is accepted in the Cloudflare / Resend submission dashboard AND that the notification email arrived in the intended inbox before calling email delivery verified. A successful fetch response alone does NOT prove inbox delivery. Cloudflare / Resend attachment links may be accessible to anyone holding a link unless restricted by account settings.

## Loretta retirement
Loretta's URL is now an archive notice; it is not accepting new responses. The original interview source and approved photos remain in repository history; no response records were ever uploaded to GitHub. Existing answers/voice recordings may still exist in localStorage/IndexedDB on the original device. The archive page offers a private ZIP export without contacting any backend. Data on a different device or in cleared browser storage cannot be recovered by this site.
