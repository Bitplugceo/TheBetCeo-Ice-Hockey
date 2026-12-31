/* PART of new-worker.js. */
const APP_MIRROR_TYPES = { html: "text/html; charset=utf-8", js: "text/javascript; charset=utf-8", json: "application/json", webmanifest: "application/manifest+json", png: "image/png", jpg: "image/jpeg", jpeg: "image/jpeg", svg: "image/svg+xml", css: "text/css; charset=utf-8" };
/* Design: GitHub sends no visitor on from the page address of a renamed repository. An app that was put on the home screen under the old name gets its new versions here, from the new
   address; before is the old one, asked only while the new one does not have the file. */
async function appMirrorRoute(request, url, repoPath, before) {
  if (!url.pathname.startsWith("/app-mirror/")) return null;
  const H = { "Access-Control-Allow-Origin": "*", "Cache-Control": "no-store", "X-App-Mirror": "1" };
  if (request.method === "OPTIONS") return new Response(null, { status: 204, headers: Object.assign({ "Access-Control-Allow-Methods": "GET", "Access-Control-Allow-Headers": "*" }, H) });
  if (request.method !== "GET") return new Response("method not allowed", { status: 405, headers: H });
  let rel = null; try { rel = decodeURIComponent(url.pathname.slice("/app-mirror/".length)); } catch (_e) { return new Response("bad path", { status: 400, headers: H }); }
  if (!/^[A-Za-z0-9._\/-]{0,200}$/.test(rel) || rel.indexOf("..") >= 0 || rel.indexOf("//") >= 0) return new Response("bad path", { status: 400, headers: H });
  const file = rel === "" || rel.endsWith("/") ? rel + "index.html" : rel;
  const ext = (/\.([a-z0-9]+)$/i.exec(file) || [])[1] || "";
  if (!Object.prototype.hasOwnProperty.call(APP_MIRROR_TYPES, ext.toLowerCase())) return new Response("not served", { status: 404, headers: H });
  let r;
  const get = (from) => fetch(APP_MIRROR_ORIGIN + from + file, { signal: AbortSignal.timeout(15000), cf: { cacheTtl: 20, cacheEverything: true } });
  try { r = await get(repoPath).catch((x) => { if (before) return null; throw x; }); if (before && (!r || !r.ok)) { const old = await get(before).catch(() => null); if (old && old.ok || !r) r = old; } if (!r) throw new Error("no answer"); /* any trouble at the new address asks the old one */ }
  catch (_e) { return new Response("github unreachable", { status: 502, headers: H }); }
  if (!r.ok) return new Response("github " + r.status, { status: r.status === 404 ? 404 : 502, headers: H });
  const tag = String(r.headers.get("ETag") || "").replace(/^W\//, "");
  if (tag && url.searchParams.get("have") === tag) { try { await r.body.cancel(); } catch (_c) {} return new Response(null, { status: 204, headers: H }); }
  H["X-App-Tag"] = tag; H["Access-Control-Expose-Headers"] = "X-App-Tag";
  return new Response(r.body, { status: 200, headers: Object.assign({ "Content-Type": APP_MIRROR_TYPES[ext.toLowerCase()] }, H) });
}

/* Design: Notifications are sent by this worker as web push, so they arrive with the app closed. */
const PUSH_STATE_KEY = "push-v1/state.json";
const PUSH_HOSTS = /^(web\.push\.apple\.com|fcm\.googleapis\.com|updates\.push\.services\.mozilla\.com|push\.services\.mozilla\.com|[a-z0-9-]+\.notify\.windows\.com)$/;
const PUSH_MAX_SUBS = 6, PUSH_MAX_WATCH = 600, PUSH_SR_PER_TICK = 8, PUSH_RECHECK_MS = 10 * 60e3, PUSH_GIVE_UP_MS = 30 * 3600e3, PUSH_LATE_GIVE_UP_MS = 96 * 3600e3, PUSH_LATE_RECHECK_MS = 3600e3;
const PUSH_GISMO = "https://stats.fn.sportradar.com/sportradar/en/Etc:UTC/gismo/match_info/";
function pushBucket(env) { return (env && (env.BRAIN_BUCKET || env.TT_BUCKET)) || null; }
function pushB64u(buf) { const b = buf instanceof Uint8Array ? buf : new Uint8Array(buf); let s = ""; for (let i = 0; i < b.length; i++) s += String.fromCharCode(b[i]); return btoa(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, ""); }
function pushUnb64u(str) { const s = String(str || "").replace(/-/g, "+").replace(/_/g, "/"); const bin = atob(s + "===".slice((s.length + 3) % 4)); const out = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i); return out; }
function pushCat() { const parts = Array.prototype.slice.call(arguments); const n = parts.reduce((s, p) => s + p.length, 0); const out = new Uint8Array(n); let o = 0; parts.forEach((p) => { out.set(p, o); o += p.length; }); return out; }
const pushTxt = (s) => new TextEncoder().encode(s);
async function pushHmac(key, data) { const k = await crypto.subtle.importKey("raw", key, { name: "HMAC", hash: "SHA-256" }, false, ["sign"]); return new Uint8Array(await crypto.subtle.sign("HMAC", k, data)); }
async function pushLoad(env) {
  const b = pushBucket(env); const def = { v: 1, subs: [], watch: {}, done: {}, sentAt: 0, log: [] };
  if (!b) return def;
  const o = await b.get(PUSH_STATE_KEY); if (!o) return def;
  const text = await o.text(); let j = null; try { j = JSON.parse(text); } catch (_e) {}
  const whole = !!j && typeof j === "object" && !Array.isArray(j) && (j.subs === undefined || Array.isArray(j.subs)); Object.assign(def, whole ? j : j && typeof j === "object" && !Array.isArray(j) ? Object.assign({}, j, { subs: [] }) : {});
  /* only what can be used is taken; the rest is kept aside like a file that can not be read */
  def.subs = def.subs.filter((s) => s && typeof s === "object" && typeof s.endpoint === "string" && pushKeysOk(s)); ["log", "out", "gone"].forEach((k) => { if (!Array.isArray(def[k])) def[k] = []; }); def.out = def.out.filter((m) => m && m.id && m.msg && Array.isArray(m.had)); def.gone = def.gone.filter((s) => s && s.endpoint && s.auth && Date.now() - s.at < 30 * 864e5); ["watch", "done"].forEach((k) => { if (!def[k] || typeof def[k] !== "object" || Array.isArray(def[k])) def[k] = {}; });
  Object.defineProperty(def, "etag", { value: o.etag || "" }); if (!whole) Object.defineProperty(def, "raw", { value: text }); return def;
}
async function pushChange(env, change) {
  const b = pushBucket(env);
  for (let i = 0; i < 6; i++) {
    let st; try { st = await pushLoad(env); } catch (e) { if (i < 5) continue; throw e; } change(st); if (!b) return st;
    if (st.raw) { /* the bytes that can not be read are kept once, under a name made from them, before a new list takes their place */
      let h = 5381; for (let c = 0; c < st.raw.length; c++) h = ((h << 5) + h + st.raw.charCodeAt(c)) >>> 0;
      await b.put(PUSH_STATE_KEY + ":unreadable-" + h.toString(36), st.raw, { onlyIf: { etagDoesNotMatch: "*" } });
    }
    if (await b.put(PUSH_STATE_KEY, JSON.stringify(st), { httpMetadata: { contentType: "application/json" }, onlyIf: st.etag ? { etagMatches: st.etag } : { etagDoesNotMatch: "*" } })) return st;
  }
  throw new Error("push_state_busy");
}
/* the two halves of the stored key belong together, or it can sign nothing a phone accepts */
function pushKeysOk(s) { try { const p = pushUnb64u(s.keys.p256dh); return p.length === 65 && p[0] === 4 && pushUnb64u(s.keys.auth).length === 16; } catch (_e) { return false; } }
async function pushKeysUsable(s) { if (!pushKeysOk(s)) return false; try { await crypto.subtle.importKey("raw", pushUnb64u(s.keys.p256dh), { name: "ECDH", namedCurve: "P-256" }, false, []); return true; } catch (_e) { return false; } }
