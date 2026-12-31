/* PART of new-worker.js. */
var BB_PURGE_CONFIRM = "purge-everything-step4";
/* the saved state of the old tracker is one file; the name of another user can begin the same way */
function bbLegacyTrackerKey(userKey) { return "kv/tracker_state_v2:" + userKey; }
function bbIsLegacyTracker(prefix) { return prefix.startsWith("kv/tracker_state_v2:"); }
function bbPurgePrefixes(userKey) {
  return ["hist/" + userKey + "/", "learn/" + userKey + "/", "evidence/" + userKey + "/", "kv/tk3:" + userKey + ":", bbLegacyTrackerKey(userKey)];
}
async function bbPurgeListAll(bucket, prefix) {
  const keys = [];
  let cursor = undefined;
  do {
    const l = await bucket.list(cursor ? { prefix: prefix, cursor: cursor, limit: 1000 } : { prefix: prefix, limit: 1000 });
    for (const o of ((l && l.objects) || [])) keys.push(o.key);
    cursor = l && l.truncated ? l.cursor : undefined;
  } while (cursor);
  return bbIsLegacyTracker(prefix) ? keys.filter((k) => k === prefix) : keys;
}
var BB_LOCK_TTL_MS = 12 * 3600000;
var BB_LOCK_FREE_TRIES = 4;
async function bbLockSha256Hex(text) {
  const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(String(text)));
  return Array.from(new Uint8Array(buf)).map(function (b) { return b.toString(16).padStart(2, "0"); }).join("");
}
async function bbLockHmacHex(keyText, msg) {
  const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(String(keyText)), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const sig = await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(String(msg)));
  return Array.from(new Uint8Array(sig)).map(function (b) { return b.toString(16).padStart(2, "0"); }).join("");
}
function bbLockSameHex(a, b) {
  a = String(a || ""); b = String(b || "");
  if (a.length !== b.length || !a.length) return false;
  let d = 0;
  for (let i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return d === 0;
}
var IH_LOCK_SECRET_KEY = "lock/v1/secret";
var ihLockSecretMemo = new WeakMap();
async function ihLockSecret(env) {
  if (env && typeof env.LOCK_SECRET === "string" && env.LOCK_SECRET.length >= 32) return env.LOCK_SECRET;
  if (!env || !env.BRAIN_BUCKET) return null;
  if (ihLockSecretMemo.has(env.BRAIN_BUCKET)) return ihLockSecretMemo.get(env.BRAIN_BUCKET).k;
  try {
    const o = await env.BRAIN_BUCKET.get(IH_LOCK_SECRET_KEY);
    const t = o ? String(await o.text()).trim() : "";
    if (/^[0-9a-f]{64}$/.test(t)) { ihLockSecretMemo.set(env.BRAIN_BUCKET, { k: t, at: Date.now() }); return t; }
    const b = new Uint8Array(32); crypto.getRandomValues(b);
    const fresh = Array.from(b).map(function (x) { return x.toString(16).padStart(2, "0"); }).join("");
    try { await env.BRAIN_BUCKET.put(IH_LOCK_SECRET_KEY, fresh, { onlyIf: { etagDoesNotMatch: "*" } }); } catch (_p) {}
    let o2 = await env.BRAIN_BUCKET.get(IH_LOCK_SECRET_KEY);
    if (!o2) { await env.BRAIN_BUCKET.put(IH_LOCK_SECRET_KEY, fresh); o2 = await env.BRAIN_BUCKET.get(IH_LOCK_SECRET_KEY); }
    const t2 = o2 ? String(await o2.text()).trim() : "";
    if (/^[0-9a-f]{64}$/.test(t2)) { ihLockSecretMemo.set(env.BRAIN_BUCKET, { k: t2, at: Date.now() }); return t2; }
  } catch (_e) {}
  return null;
}
async function bbLockMakeToken(env, nowMs) {
  const exp = nowMs + BB_LOCK_TTL_MS;
  const body = "v2." + exp;
  const key = await ihLockSecret(env);
  if (!key) throw new Error("lock_secret_missing");
  return { token: body + "." + await bbLockHmacHex("ih-lock-v3|" + key, body), exp: exp };
}
/* the PIN of the engine, without spaces around it. A PIN is saved but it is no PIN (not 4 to 8 digits): the engine stays shut and says so, it never stands open without a word */
function bbPinOf(env) { const p = String(env && env.BB_ENGINE_PIN || "").trim(); return /^\d{4,8}$/.test(p) ? p : ""; }
function bbPinBad(env) { return !bbPinOf(env) && String(env && env.BB_ENGINE_PIN || "").trim() !== ""; }
async function bbLockTokenValid(env, token, nowMs) {
  if (!bbPinOf(env)) return false;
  const m = /^v2\.(\d{10,16})\.([0-9a-f]{64})$/.exec(String(token || ""));
  if (!m || !(Number(m[1]) > nowMs) || Number(m[1]) > nowMs + BB_LOCK_TTL_MS + 60000) return false;
  const key = await ihLockSecret(env);
  if (!key) return false;
  if (bbLockSameHex(m[2], await bbLockHmacHex("ih-lock-v3|" + key, "v2." + m[1]))) return true;
  /* the secret may have been made anew since this copy of it: it is read again, once a minute at most */
  const memo = env.BRAIN_BUCKET && ihLockSecretMemo.get(env.BRAIN_BUCKET); if (!memo || Date.now() - memo.at < 60e3) return false;
  ihLockSecretMemo.delete(env.BRAIN_BUCKET); const key2 = await ihLockSecret(env); return !!key2 && key2 !== key && bbLockSameHex(m[2], await bbLockHmacHex("ih-lock-v3|" + key2, "v2." + m[1]));
}
/* Design: Wrong PINs are counted per caller and for everyone together; the owner is never locked out for good. */
var BB_LOCK_FREE_TRIES_ALL = 20;
function ihLockCallerKey(ip) {
  ip = String(ip || "unknown");
  if (ip.indexOf(":") >= 0) {
    const full = ip.split("::");
    const head = full[0] ? full[0].split(":") : [], tail = full.length > 1 && full[1] ? full[1].split(":") : [];
    const groups = full.length > 1 ? head.concat(new Array(Math.max(0, 8 - head.length - tail.length)).fill("0"), tail) : head;
    return "v6:" + groups.slice(0, 4).map(function (g) { return (g || "0").toLowerCase().replace(/^0+(?=.)/, ""); }).join(":");
  }
  return "v4:" + ip;
}
/* a stored count that is damaged starts clean; no wait is ever longer than an hour */
function soundCount(v, now) {
  const o = v && typeof v === "object" && !Array.isArray(v) ? v : {}, num = (x) => (typeof x === "number" && Number.isFinite(x) && x > 0 ? x : 0), until = num(o.until), at = num(o.at);
  return { n: num(o.n), until: until > now + 3600e3 ? 0 : until, at: at > now ? 0 : at };
}
function ihLockWait(n, free, now) { return n > free ? now + Math.min(3600000, 30000 * Math.pow(2, n - free - 1)) : 0; }
/* Design: With a PIN set, every request needs the unlock token. */
/* the tests of the other parts run a server without a PIN. Only code inside the same process can set this mark; no setting, address or request can */
function lockTestMark(env) { return !ihPinConfigured(env) && globalThis[Symbol.for("engine-lock.tests")] === true; }
function ihPinConfigured(env) { return bbPinBad(env) || !!bbPinOf(env); }
