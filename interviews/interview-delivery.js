/* VCS private interview delivery adapter.
 * Production gateway is the private Cloudflare Worker and KV archive.
 * Configure ENDPOINT after Worker deployment + actual inbox confirmation.
 * Invite tokens belong in private guest URLs and Worker secrets, never source code.
 */
(function () {
  "use strict";
  const ENDPOINT = "";
  const DESTINATION = "satanica.lux@vicecitysinner.com";
  const MAX_BYTES = 12 * 1024 * 1024;
  const TOKEN = /^[a-zA-Z0-9_-]{24,160}$/;

  function validEndpoint(value) {
    if (typeof value !== "string" || !value) return false;
    try {
      const u = new URL(value);
      const hostOK = u.hostname === "vcs-interview-receiver.krystal-content-co.workers.dev" ||
        u.hostname === "interviews.vicecitysinner.com";
      return u.protocol === "https:" && hostOK && u.pathname === "/submit" &&
        !u.hash && !u.search && !u.username && !u.password;
    } catch (_) { return false; }
  }
  function tokenFor(slug) {
    if (!slug) return "";
    // Prefer URL fragments (#invite=TOKEN), which browsers never send to GitHub Pages.
    // Query-string invites are accepted for backwards compatibility.
    const fragmentToken = new URLSearchParams(location.hash.slice(1)).get("invite") || "";
    const queryToken = new URLSearchParams(location.search).get("invite") || "";
    const candidate = fragmentToken || queryToken;
    const key = "vcs-interview-invite:" + slug;
    if (TOKEN.test(candidate)) {
      try { sessionStorage.setItem(key, candidate); } catch (_) {}
      // Remove the token from the visible URL after capturing it for this session.
      if (location.hash.includes("invite=") || queryToken) {
        try {
          const clean = new URL(location.href);
          clean.hash = "";
          clean.searchParams.delete("invite");
          history.replaceState(null, "", clean.pathname + clean.search + clean.hash);
        } catch (_) {}
      }
      return candidate;
    }
    try {
      const stored = sessionStorage.getItem(key) || "";
      return TOKEN.test(stored) ? stored : "";
    } catch (_) { return ""; }
  }
  function endpointFor(cfg) { return cfg && cfg.deliveryEndpoint || ENDPOINT; }
  function configured() { return validEndpoint(endpointFor(window.VCS_INTERVIEW)); }
  function ready() {
    const cfg = window.VCS_INTERVIEW;
    return configured() && !!cfg && TOKEN.test(tokenFor(cfg.slug));
  }
  function download(file) {
    const url = URL.createObjectURL(file);
    const link = document.createElement("a");
    link.href = url;
    link.download = file.name;
    document.body.appendChild(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 30000);
  }
  async function submit(file, subject, description, options) {
    const opts = options || {};
    if (!(file instanceof File)) throw new Error("Interview file could not be prepared.");
    const cfg = window.VCS_INTERVIEW || {};
    const endpoint = opts.endpoint || endpointFor(cfg);
    const slug = opts.slug || cfg.slug || "";
    const invite = opts.inviteToken || tokenFor(slug);
    const backup = opts.backup !== false;
    if (!validEndpoint(endpoint)) {
      if (backup) download(file);
      return { accepted: false, reason: "backend-not-configured", backup };
    }
    if (!TOKEN.test(invite) || !/^[a-z0-9][a-z0-9-]{1,49}$/.test(slug)) {
      throw new Error("Your private interview invitation link is missing or invalid. Request a fresh link from the editor.");
    }
    if (!file.size || file.size > MAX_BYTES) {
      if (backup) download(file);
      throw new Error("File exceeds the 12 MB submission limit. Download and send it manually to " + DESTINATION + ".");
    }
    const fields = new FormData();
    fields.append("slug", slug);
    fields.append("guest", cfg.name || opts.guest || slug);
    fields.append("invite_token", invite);
    fields.append("request_id", opts.requestId || crypto.randomUUID());
    fields.append("subject", subject);
    fields.append("message", description || "Completed VCS interview.");
    fields.append("attachment", file, file.name);

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 90000);
    try {
      const result = await fetch(endpoint, {
        method: "POST",
        body: fields,
        headers: { Accept: "application/json" },
        signal: controller.signal,
        cache: "no-store"
      });
      const data = await result.json().catch(() => null);
      if (!result.ok || !data || data.accepted !== true || data.emailAccepted !== true) {
        const note = data && data.error ? data.error : "The receiving service could not confirm acceptance.";
        throw new Error(note);
      }
      return {
        accepted: true,
        archived: data.archived === true,
        emailAccepted: true,
        receiptId: data.receiptId || "",
        emailMessageId: data.emailMessageId || ""
      };
    } catch (error) {
      if (backup) download(file);
      throw new Error(
        "Submission could not be confirmed. Your browser draft is still saved. " +
        (backup ? "A backup was downloaded. " : "") +
        (error.name === "AbortError" ? "The request timed out." : error.message)
      );
    } finally {
      clearTimeout(timer);
    }
  }
  // Capture a private invite immediately, even while mail delivery is not enabled.
  if (window.VCS_INTERVIEW && window.VCS_INTERVIEW.slug) tokenFor(window.VCS_INTERVIEW.slug);
  window.VCSInterviewDelivery = {
    submit, download, ready, configured, validEndpoint,
    destination: DESTINATION, maxFileBytes: MAX_BYTES
  };
})();
