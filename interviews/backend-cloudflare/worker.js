/**
 * The Vice City Sinner / private interview receiving service
 * Cloudflare Worker + private Workers KV + Resend email HTTPS API.
 * Never place INVITE_TOKENS_JSON in a static webpage or public repository.
 * This is ONLY a backend; GitHub Pages remains the website host.
 */
const MAX_FILE_BYTES = 12 * 1024 * 1024;
const ALLOWED_ORIGINS = new Set([
  "https://vicecitysinner.com",
  "https://www.vicecitysinner.com"
]);
const EDITOR = "satanica.lux@vicecitysinner.com";
const ID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const SLUG_PATTERN = /^[a-z0-9][a-z0-9-]{1,49}$/;

function response(data, status = 200, origin = "") {
  const headers = {
    "Content-Type": "application/json; charset=utf-8",
    "Cache-Control": "no-store",
    "X-Content-Type-Options": "nosniff"
  };
  if (ALLOWED_ORIGINS.has(origin)) {
    headers["Access-Control-Allow-Origin"] = origin;
    headers["Vary"] = "Origin";
    headers["Access-Control-Allow-Methods"] = "POST, OPTIONS, GET";
    headers["Access-Control-Allow-Headers"] = "Content-Type";
    headers["Access-Control-Max-Age"] = "600";
  }
  return new Response(JSON.stringify(data), { status, headers });
}
function safeFilename(filename, ext) {
  const clean = String(filename || "").replace(/[^a-zA-Z0-9._-]+/g, "-").slice(0, 110);
  return clean && clean.toLowerCase().endsWith("." + ext) ? clean : "VCS-interview." + ext;
}
function equalToken(left, right) {
  if (typeof left !== "string" || typeof right !== "string") return false;
  if (left.length < 24 || right.length < 24 || left.length !== right.length) return false;
  let diff = 0;
  for (let i = 0; i < left.length; i++) diff |= left.charCodeAt(i) ^ right.charCodeAt(i);
  return diff === 0;
}
function loadInviteTokens(env) {
  try {
    const value = JSON.parse(env.INVITE_TOKENS_JSON || "{}");
    return value && typeof value === "object" && !Array.isArray(value) ? value : {};
  } catch (_) { return {}; }
}
function configurationReady(env) {
  return !!(env.PRIVATE_ARCHIVE && env.RESEND_API_KEY && env.SENDER_ADDRESS && env.INVITE_TOKENS_JSON);
}
function base64Encode(bytes) {
  const parts = [];
  for (let i = 0; i < bytes.byteLength; i += 24576) {
    parts.push(String.fromCharCode(...bytes.subarray(i, i + 24576)));
  }
  return btoa(parts.join(""));
}
async function handleSubmission(request, env, origin) {
  if (!ALLOWED_ORIGINS.has(origin)) {
    return response({ accepted: false, error: "Origin not authorized." }, 403, origin);
  }
  if (!configurationReady(env)) {
    return response({ accepted: false, error: "Interview delivery is not configured." }, 503, origin);
  }
  const claimedSize = Number(request.headers.get("Content-Length") || 0);
  if (claimedSize > MAX_FILE_BYTES + 1024 * 80) {
    return response({ accepted: false, error: "Interview exceeds the 12 MB upload limit." }, 413, origin);
  }
  if (!(request.headers.get("Content-Type") || "").toLowerCase().startsWith("multipart/form-data")) {
    return response({ accepted: false, error: "Expected a multipart interview file." }, 415, origin);
  }
  let form;
  try { form = await request.formData(); }
  catch (_) { return response({ accepted: false, error: "Could not read uploaded interview." }, 400, origin); }
  const slug = String(form.get("slug") || "");
  const name = String(form.get("guest") || "").replace(/[\r\n\t]+/g, " ").slice(0, 90);
  const invite = String(form.get("invite_token") || "");
  const requestId = String(form.get("request_id") || "");
  const secrets = loadInviteTokens(env);
  const authorized = equalToken(invite, secrets[slug]) ||
    (slug === "qa-voice" && equalToken(invite, env.QA_INVITE_TOKEN)) ||
    (slug === "mr-satan" && equalToken(invite, env.MR_SATAN_INVITE_TOKEN));
  if (!SLUG_PATTERN.test(slug) || !authorized) {
    return response({ accepted: false, error: "This interview link is not authorized for submission." }, 403, origin);
  }
  if (!ID_PATTERN.test(requestId)) {
    return response({ accepted: false, error: "Invalid request identifier." }, 400, origin);
  }
  const upload = form.get("attachment");
  if (!(upload instanceof File)) {
    return response({ accepted: false, error: "Interview attachment is required." }, 400, origin);
  }
  const ext = upload.name.toLowerCase().endsWith(".zip") ? "zip" :
    upload.name.toLowerCase().endsWith(".txt") ? "txt" : "";
  if (!ext || !upload.size || upload.size > MAX_FILE_BYTES) {
    return response({ accepted: false, error: "Provide a nonempty TXT or ZIP, maximum 12 MB." }, 413, origin);
  }
  const filename = safeFilename(upload.name, ext);
  const bytes = await upload.arrayBuffer();
  const view = new Uint8Array(bytes);
  if (ext === "zip" && (view.length < 4 || view[0] !== 0x50 || view[1] !== 0x4b || view[2] !== 0x03 || view[3] !== 0x04)) {
    return response({ accepted: false, error: "Invalid ZIP interview." }, 422, origin);
  }
  const prefix = "submissions/" + slug + "/" + requestId;
  const receiptName = "receipts/" + slug + "/" + requestId + ".json";
  const previous = await env.PRIVATE_ARCHIVE.get(receiptName, "json");
  if (previous) {
    if (previous.emailAccepted === true) {
      return response({
        accepted: true, archived: true, emailAccepted: true,
        receiptId: requestId, duplicate: true
      }, 200, origin);
    }
  }
  const objectKey = prefix + "." + ext;
  const metadata = {
    slug, guest: name, receivedAt: new Date().toISOString(),
    originalName: filename, size: upload.size, type: ext, receiptId: requestId
  };
  try {
    await env.PRIVATE_ARCHIVE.put(objectKey, bytes, {
      metadata: { slug, receiptId: requestId, contentType: ext === "zip" ? "application/zip" : "text/plain" }
    });
    await env.PRIVATE_ARCHIVE.put(receiptName, JSON.stringify({
      ...metadata, objectKey, emailAccepted: false
    }));
  } catch (error) {
    console.error("VCS archive write failed", error && error.name);
    return response({ accepted: false, archived: false, error: "Private storage failed. Your browser copy is unchanged." }, 503, origin);
  }
  // The email attachment is the exact file received; Workers KV is the private archive.
  // Resend HTTP success confirms acceptance, not inbox delivery.
  try {
    const details = [
      "The Vice City Sinner / Interview Desk",
      "Guest: " + (name || slug),
      "Interview slug: " + slug,
      "Received: " + metadata.receivedAt,
      "File: " + filename + " (" + upload.size + " bytes)",
      "Receipt: " + requestId,
      "",
      "The completed interview file is attached; a private backup is retained."
    ].join("\n");
    const emailPayload = {
      to: [EDITOR],
      from: env.SENDER_ADDRESS,
      subject: "VCS interview received: " + (name || slug),
      text: details,
      attachments: [{ filename, content: base64Encode(view) }]
    };
    const sent = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: "Bearer " + env.RESEND_API_KEY,
        "Content-Type": "application/json",
        "Idempotency-Key": "vcs-interview-" + requestId
      },
      body: JSON.stringify(emailPayload)
    });
    const result = await sent.json().catch(() => null);
    if (!sent.ok || !result || typeof result.id !== "string") {
      throw new Error("Mail API rejected request (" + sent.status + ")");
    }
    const emailId = result.id;
    try {
      await env.PRIVATE_ARCHIVE.put(receiptName, JSON.stringify({
        ...metadata, objectKey, emailAccepted: true, emailMessageId: emailId
      }));
    } catch (receiptError) {
      console.error("VCS delivery receipt update failed", receiptError && receiptError.name);
      return response({ accepted: false, archived: true, emailAccepted: true, receiptId: requestId,
        error: "Email accepted but receipt could not be saved; contact editor to verify." }, 503, origin);
    }
    return response({
      accepted: true, archived: true, emailAccepted: true,
      receiptId: requestId, emailMessageId: emailId
    }, 200, origin);
  } catch (error) {
    console.error("VCS email send not accepted", error && error.code || "unknown");
    return response({
      accepted: false, archived: true, emailAccepted: false,
      receiptId: requestId,
      error: "Interview was privately saved, but email sending was not accepted. Keep your local backup and contact the editor."
    }, 502, origin);
  }
}
export default {
  async fetch(request, env) {
    const origin = request.headers.get("Origin") || "";
    const pathname = new URL(request.url).pathname;
    if (request.method === "OPTIONS") {
      if (!ALLOWED_ORIGINS.has(origin)) return response({ error: "Origin not authorized." }, 403, origin);
      return new Response(null, {
        status: 204,
        headers: {
          "Access-Control-Allow-Origin": origin,
          "Access-Control-Allow-Methods": "POST, OPTIONS, GET",
          "Access-Control-Allow-Headers": "Content-Type",
          "Access-Control-Max-Age": "600",
          "Vary": "Origin",
          "Cache-Control": "no-store"
        }
      });
    }
    if (pathname === "/health" && request.method === "GET") {
      return response({
        service: "vcs-interview-receiver",
        ready: configurationReady(env),
        archiveReady: !!env.PRIVATE_ARCHIVE,
        mailConfigured: !!(env.RESEND_API_KEY && env.SENDER_ADDRESS),
        invitationsConfigured: !!env.INVITE_TOKENS_JSON,
        maxAttachmentBytes: MAX_FILE_BYTES
      }, 200, origin);
    }
    if (pathname !== "/submit" || request.method !== "POST") {
      return response({ error: "Not found." }, 404, origin);
    }
    return handleSubmission(request, env, origin);
  }
};
