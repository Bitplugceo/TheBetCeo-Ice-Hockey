/* PART of new-worker.js. */
async function bbLockRoute(request, env, url) {
  const now = Date.now();
  const bad = bbPinBad(env), configured = bad || !!bbPinOf(env);
  const noStore = { "Cache-Control": "no-store" };
  if (url.pathname === "/lock/v1/check") {
    if (!configured) return jsonResponse({ ok: true, configured: false }, 200, noStore);
    return jsonResponse({ ok: true, configured: true, valid: !bad && await bbLockTokenValid(env, url.searchParams.get("token"), now) }, 200, noStore);
  }
  if (url.pathname !== "/lock/v1/unlock" || request.method !== "POST") return jsonResponse({ ok: false, error: "not_found" }, 404, noStore);
  /* the PIN can be typed on the engine's own page only (also on the copy of it that this server hands out): another website the owner visits can neither try PINs nor read an answer. Without an Origin it is one of our own jobs */
  /* LOCKED NOTE #9: chosen by the owner, see LOCKED-NOTES.md. */
  /* the engines are opened from Cloudflare Pages (thebetceo-<sport>.pages.dev) and from GitHub Pages: both are their own page */
  const OWN_PAGES = /^https:\/\/(?:bitplugceo\.github\.io|(?:[a-z0-9-]+\.)?thebetceo-(?:basketball|ice-hockey|american-football|baseball|tennis|football)\.pages\.dev)$/;
  const from = request.headers.get("Origin"); if (from && !OWN_PAGES.test(from) && from !== url.origin && !/^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(from)) return jsonResponse({ ok: false, configured: configured, error: "not_the_engines_page" }, 403, noStore);
  if (!configured) return jsonResponse({ ok: false, configured: false }, 200, noStore);
  if (bad) return jsonResponse({ ok: false, configured: true, error: "pin_not_4_to_8_digits" }, 503, noStore);
  let body = null;
  try { body = JSON.parse(await shortText(request, 200)); } catch (_e) { body = null; }
  const pin = String(body && body.pin || "");
  const ip = request.headers.get("CF-Connecting-IP") || "unknown";
  if (env.IH_GATE) {
    let j = null;
    try {
      const stub = env.IH_GATE.get(env.IH_GATE.idFromName("ih-lock-v1"));
      const r = await stub.fetch("https://ih-lock.internal/op", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ op: "lock_try", pin: pin, caller: ihLockCallerKey(ip) }) });
      j = await r.json();
    } catch (_e) { j = null; }
    if (!j) return jsonResponse({ ok: false, configured: true, error: "lock_unavailable" }, 503, noStore);
    if (j.locked) return jsonResponse({ ok: false, configured: true, locked: true, retryInMs: Number(j.retryInMs) || 0 }, 429, noStore);
    if (!j.ok) return jsonResponse({ ok: false, configured: true, wrong: true, triesLeft: Number(j.triesLeft) || 0, retryInMs: Number(j.retryInMs) || 0 }, 403, noStore);
    let t0;
    try { t0 = await bbLockMakeToken(env, now); } catch (_e) { return jsonResponse({ ok: false, configured: true, error: "lock_secret_missing" }, 503, noStore); }
    return jsonResponse({ ok: true, configured: true, token: t0.token, exp: t0.exp }, 200, noStore);
  }
  const failKey = "lock/v1/fails/" + (await bbLockSha256Hex("bb-lock|" + ip)).slice(0, 32);
  /* the try is counted before the PIN is looked at, and only one of several at the same moment gets its place */
  const B = env.BRAIN_BUCKET;
  const count = async (k, free, quiet) => {
    let f = { n: 0, until: 0 };
    for (let i = 0; i < 5; i++) {
      let o = null; try { o = await B.get(k); f = (o && JSON.parse(await o.text())) || { n: 0, until: 0 }; } catch (_e) { f = { n: 0, until: 0 }; }
      if (Number(f.until) > now) return { wait: Number(f.until) - now };
      if (quiet && now - (Number(f.at) || now) > quiet) f = { n: 0, until: 0 };
      f = { n: (Number(f.n) || 0) + 1, until: 0, at: now }; if (f.n > free) f.until = now + Math.min(3600e3, 30e3 * Math.pow(2, f.n - free - 1));
      try { if (await B.put(k, JSON.stringify(f), { onlyIf: o ? { etagMatches: o.etag } : { etagDoesNotMatch: "*" } }) !== null) return f; } catch (_e) {} /* null: somebody else was first */
    }
    return { wait: 5000 };
  };
  if (!B) return jsonResponse({ ok: false, configured: true, error: "lock_unavailable" }, 503, noStore); /* without a place to count the tries nobody is let in */
  const fails = await count(failKey, BB_LOCK_FREE_TRIES); if (fails.wait) return jsonResponse({ ok: false, configured: true, locked: true, retryInMs: fails.wait }, 429, noStore);
  /* and all callers together: many addresses do not make many more tries. A day without a wrong one starts it anew */
  const allKey = "lock/v1/fails/all", all = await count(allKey, BB_LOCK_FREE_TRIES_ALL, 864e5); if (all.wait) return jsonResponse({ ok: false, configured: true, locked: true, retryInMs: all.wait }, 429, noStore);
  const good = /^\d{4,8}$/.test(pin) && bbLockSameHex(await bbLockSha256Hex("bb-pin|" + pin), await bbLockSha256Hex("bb-pin|" + bbPinOf(env)));
  if (good) {
    try { await B.delete(failKey); } catch (_e) { }
    try { const o = await B.get(allKey), f = (o && JSON.parse(await o.text())) || null; if (f) await B.put(allKey, JSON.stringify({ n: Math.max(0, (Number(f.n) || 0) - 1), until: 0, at: f.at }), { onlyIf: { etagMatches: o.etag } }); } catch (_e) { } /* a right PIN is no wrong try */
    let t;
    try { t = await bbLockMakeToken(env, now); } catch (_e) { return jsonResponse({ ok: false, configured: true, error: "lock_secret_missing" }, 503, noStore); }
    return jsonResponse({ ok: true, configured: true, token: t.token, exp: t.exp }, 200, noStore);
  }
  return jsonResponse({ ok: false, configured: true, wrong: true, triesLeft: Math.max(0, BB_LOCK_FREE_TRIES + 1 - fails.n), retryInMs: Math.max(fails.until, all.until) ? Math.max(fails.until, all.until) - now : 0 }, 403, noStore);
}
