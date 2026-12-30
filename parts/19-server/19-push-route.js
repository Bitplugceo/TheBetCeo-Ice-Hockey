/* PART of new-worker.js. */
function pushPairOk(v) {
  try { if (!v || typeof v.pub !== "string" || !v.jwk || typeof v.jwk.d !== "string" || !v.jwk.d) return false; const p = pushUnb64u(v.pub); return p.length === 65 && p[0] === 4 && pushB64u(p.slice(1, 33)) === String(v.jwk.x) && pushB64u(p.slice(33)) === String(v.jwk.y); } catch (_e) { return false; }
}
async function pushPairWorks(v) {
  if (!pushPairOk(v)) return false;
  try {
    const how = { name: "ECDSA", namedCurve: "P-256" }, sign = { name: "ECDSA", hash: "SHA-256" }, word = pushTxt("test");
    const sig = await crypto.subtle.sign(sign, await crypto.subtle.importKey("jwk", v.jwk, how, false, ["sign"]), word);
    return await crypto.subtle.verify(sign, await crypto.subtle.importKey("raw", pushUnb64u(v.pub), how, false, ["verify"]), sig, word);
  } catch (_e) { return false; }
}
async function pushVapid(env, st) {
  const broken = await pushPairWorks(st.vapid) ? null : JSON.stringify(st.vapid || null); if (broken) st = Object.assign(st, { vapid: null });
  if (!pushPairOk(st.vapid)) {
    const kp = await crypto.subtle.generateKey({ name: "ECDSA", namedCurve: "P-256" }, true, ["sign", "verify"]);
    const made = { pub: pushB64u(await crypto.subtle.exportKey("raw", kp.publicKey)), jwk: await crypto.subtle.exportKey("jwk", kp.privateKey), at: Date.now() };
    st.vapid = (await pushChange(env, (x) => { if (!pushPairOk(x.vapid) || JSON.stringify(x.vapid) === broken) x.vapid = made; })).vapid;
  }
  return st.vapid;
}
async function pushJwt(endpoint, vapid, subject) {
  const aud = new URL(endpoint).origin;
  const head = pushB64u(pushTxt(JSON.stringify({ typ: "JWT", alg: "ES256" })));
  const body = pushB64u(pushTxt(JSON.stringify({ aud: aud, exp: Math.floor(Date.now() / 1000) + 12 * 3600, sub: subject })));
  const key = await crypto.subtle.importKey("jwk", vapid.jwk, { name: "ECDSA", namedCurve: "P-256" }, false, ["sign"]);
  const sig = await crypto.subtle.sign({ name: "ECDSA", hash: "SHA-256" }, key, pushTxt(head + "." + body));
  return head + "." + body + "." + pushB64u(sig);
}
async function pushEncrypt(p256dh, authSecret, plaintext, fixed) {
  const uaPub = pushUnb64u(p256dh), auth = pushUnb64u(authSecret);
  if (uaPub.length !== 65 || auth.length !== 16) throw new Error("bad subscription keys");
  const asKeys = fixed && fixed.asKeys ? fixed.asKeys : await crypto.subtle.generateKey({ name: "ECDH", namedCurve: "P-256" }, true, ["deriveBits"]);
  const asPub = new Uint8Array(await crypto.subtle.exportKey("raw", asKeys.publicKey));
  const uaKey = await crypto.subtle.importKey("raw", uaPub, { name: "ECDH", namedCurve: "P-256" }, false, []);
  const ecdh = new Uint8Array(await crypto.subtle.deriveBits({ name: "ECDH", public: uaKey }, asKeys.privateKey, 256));
  const prkKey = await pushHmac(auth, ecdh);
  const ikm = await pushHmac(prkKey, pushCat(pushTxt("WebPush: info"), new Uint8Array([0]), uaPub, asPub, new Uint8Array([1])));
  const salt = fixed && fixed.salt ? fixed.salt : crypto.getRandomValues(new Uint8Array(16));
  const prk = await pushHmac(salt, ikm);
  const cek = (await pushHmac(prk, pushCat(pushTxt("Content-Encoding: aes128gcm"), new Uint8Array([0, 1])))).slice(0, 16);
  const nonce = (await pushHmac(prk, pushCat(pushTxt("Content-Encoding: nonce"), new Uint8Array([0, 1])))).slice(0, 12);
  const aes = await crypto.subtle.importKey("raw", cek, { name: "AES-GCM" }, false, ["encrypt"]);
  const ct = new Uint8Array(await crypto.subtle.encrypt({ name: "AES-GCM", iv: nonce }, aes, pushCat(plaintext, new Uint8Array([2]))));
  const rs = 4096, head = new Uint8Array(21); head.set(salt, 0); head[16] = (rs >>> 24) & 255; head[17] = (rs >>> 16) & 255; head[18] = (rs >>> 8) & 255; head[19] = rs & 255; head[20] = asPub.length;
  return pushCat(head, asPub, ct);
}
async function pushSendOne(sub, msg, vapid, subject) {
  const body = await pushEncrypt(sub.keys.p256dh, sub.keys.auth, pushTxt(JSON.stringify(msg)));
  const jwt = await pushJwt(sub.endpoint, vapid, subject);
  const r = await fetch(sub.endpoint, { method: "POST", signal: AbortSignal.timeout(10000), headers: { "Content-Encoding": "aes128gcm", "Content-Type": "application/octet-stream", TTL: "86400", Urgency: "high", Authorization: "vapid t=" + jwt + ", k=" + vapid.pub }, body: body });
  return r.status;
}
async function pushSendAll(env, st, cfg, msg, settled, skip) {
  const subs = Array.isArray(st.subs) ? st.subs : []; if (!subs.length) return { sent: 0, subs: 0 };
  const vapid = await pushVapid(env, st); const res = [], codes = new Map();
  for (const s of subs) {
    if (settled && s.off) continue;
    if (skip && skip.has(s.endpoint)) continue;
    let code = 0; try { code = await pushSendOne(s, msg, vapid, cfg.subject); } catch (e) { code = await pushKeysUsable(s) ? -1 : -2; }
    res.push(code); codes.set(s.endpoint, code);
  }
  if (!res.length) return { sent: 0, subs: subs.length }; /* every phone has this kind switched off: nothing was sent, so nothing is written down */
  const gone = (s) => codes.get(s.endpoint) === 404 || codes.get(s.endpoint) === 410 || codes.get(s.endpoint) === -2;
  try { await pushChange(env, (x) => {
    x.gone = (x.subs || []).filter(gone).map((s) => ({ endpoint: s.endpoint, auth: s.keys && s.keys.auth, off: !!s.off, at: Date.now() })).concat(x.gone || []).slice(0, 12); x.subs = (x.subs || []).filter((s) => !gone(s)).map((s) => codes.has(s.endpoint) ? Object.assign(s, { lastCode: codes.get(s.endpoint), lastAt: Date.now() }) : s); x.sentAt = Date.now();
    x.log = [{ at: Date.now(), title: String(msg.title || "").slice(0, 80), codes: res }].concat(Array.isArray(x.log) ? x.log : []).slice(0, 20);
  }); } catch (_log) { /* the messages are out, so the true number goes back even if the diary could not be written */ }
  return { sent: res.filter((c) => c >= 200 && c < 300).length, subs: subs.length, codes: res, by: codes };
}
const PUSH_ICON = { win: "✅", loss: "❌", push: "➖", void: "⚪", final: "🏁", off: "⏸" };
function pushSettledMessage(cfg, items) {
  items = (items || []).filter(Boolean); if (!items.length) return null;
  const line = (x) => (PUSH_ICON[x.st] || "") + " " + (x.pk || "pick") + (x.mt ? " · " + x.mt : "") + (x.sc ? " (" + x.sc + ")" : "");
  if (items.length === 1) {
    const x = items[0], word = { win: "WIN", loss: "LOSS", push: "PUSH", void: "VOID", final: "FINAL", off: "NOT PLAYED" }[x.st] || "";
    return { title: (PUSH_ICON[x.st] || "") + " " + word + " · " + (x.pk || cfg.name), body: (x.mt || "") + (x.sc ? " · " + x.sc : ""), tag: cfg.engine + "-settled-" + Date.now() };
  }
  const c = (k) => items.filter((x) => x.st === k).length;
  const parts = [["win", "✅"], ["loss", "❌"], ["push", "➖"], ["void", "⚪"], ["final", "🏁"], ["off", "⏸"]].filter(([k]) => c(k)).map(([k, ic]) => c(k) + " " + ic);
  const shown = items.slice(0, 5).map(line); if (items.length > 5) shown.push("… and " + (items.length - 5) + " more in Tracked Picks");
  return { title: cfg.name + " · " + items.length + " settled: " + parts.join(" "), body: shown.join("\n"), tag: cfg.engine + "-settled-" + Date.now() };
}
function pushCleanWatch(p) {
  if (!p || typeof p !== "object") return null;
  const k = String(p.k || "").slice(0, 160), ev = String(p.ev || ""), t = Number(p.t);
  const m = /^(?:sr:match:)?(\d{4,12})$/.exec(ev); if (!k || !m || !(t > 0) || t > Date.now() + 366 * 864e5) return null;
  const g = p.g && typeof p.g === "object" ? { s: ["sum", "home", "away", "hcap"].includes(p.g.s) ? p.g.s : "sum", p: p.g.p === "res" ? "res" : (Array.isArray(p.g.p) ? [...new Set(p.g.p.map(String))].filter((x) => /^p\d$/.test(x)).slice(0, 7) : []) } : null;
  const side = String(p.side || "").toLowerCase(), line = Number(p.line);
  const okSide = g && g.s === "hcap" ? side === "home" || side === "away" : side === "over" || side === "under";
  return { k, ev: m[1], t, pk: String(p.pk || "").slice(0, 60), mt: String(p.mt || "").slice(0, 80), side: okSide ? side : "", line: Number.isFinite(line) ? line : null, g: g && (g.p === "res" || g.p.length) && okSide && Number.isFinite(line) ? g : null };
}
async function pushSrFinal(id) {
  try {
    const r = await fetch(PUSH_GISMO + id, { signal: AbortSignal.timeout(10000), headers: { Accept: "application/json", "User-Agent": "Mozilla/5.0" } });
    if (!r.ok) return null; const j = await r.json(); const m = j && j.doc && j.doc[0] && j.doc[0].data && j.doc[0].data.match; return m && m.status ? m : null;
  } catch (_e) { return null; }
}
const PUSH_NEVER = /cancel|abandon|walkover|forfeit|\bvoid|no[ _-]?contest|not[ _-]?played|retired|disqualif/i, PUSH_LATER = /postpon|suspend|delay|interrupt/i;
function pushVerdict(w, m) {
  const pushScore = (v) => { return typeof v === "number" ? (Number.isFinite(v) && v >= 0 ? v : null) : typeof v === "string" && /^\d+$/.test(v.trim()) ? Number(v) : null; };
  const name = String(m.status && m.status.name || ""), sid = Number(m.status && m.status._id);
  const th = m.teams && m.teams.home && m.teams.home.name, ta = m.teams && m.teams.away && m.teams.away.name;
  /* the words of the page (ihNotPlayedKind in index.html): never played, or not within 48 hours */
  if (/walkover|forfeit|cancel|abandon/i.test(name)) return { st: "off", pk: w.pk, mt: w.mt, sc: name };
  if (PUSH_NEVER.test(name) || PUSH_LATER.test(name) && Date.now() - w.t > 48 * 36e5) return { st: "off", pk: w.pk, mt: w.mt, sc: name };
  if (PUSH_LATER.test(name)) return null;
  const ended = String(m.matchstatus || "") === "result" || sid === 100 || sid === 110 || sid === 120;
  if (!ended) return null;
  const r = m.result || {}; if (r.home == null || r.away == null) return null;
  if (pushScore(r.home) !== null && pushScore(r.home) === pushScore(r.away)) return null;
  const sc = (th ? th + " " : "") + r.home + "–" + r.away + (ta ? " " + ta : "") + (sid === 110 ? " (OT)" : sid === 120 ? " (pens/SO)" : "");
  const g = w.g; let val = null;
  if (g) {
    let h = null, a = null;
    if (g.p === "res") { h = pushScore(r.home); a = pushScore(r.away); }
    else { const per = m.periods || {}; if (g.p.every((k) => per[k] && pushScore(per[k].home) !== null && pushScore(per[k].away) !== null)) { h = g.p.reduce((s, k) => s + pushScore(per[k].home), 0); a = g.p.reduce((s, k) => s + pushScore(per[k].away), 0); } }
    if (h !== null && a !== null) val = g.s === "home" ? h : g.s === "away" ? a : g.s === "hcap" ? (w.side === "home" ? h - a : a - h) + w.line : h + a;
  }
  if (val === null) return { st: "final", pk: w.pk, mt: w.mt, sc };
  if (g.s === "hcap") return { st: val === 0 ? "push" : val > 0 ? "win" : "loss", pk: w.pk, mt: w.mt, sc };
  return { st: val === w.line ? "push" : (val > w.line) === (w.side === "over") ? "win" : "loss", pk: w.pk, mt: w.mt, sc: sc + " · " + val };
}
async function pushWatchTick(env, cfg) {
  const st = await pushLoad(env); const watch = st.watch && typeof st.watch === "object" ? st.watch : {};
  const now = Date.now(), keys = Object.keys(watch); if (!keys.length) return { watch: 0 };
  const byEv = new Map(), gone = [], seen = [], ended = [], late = [];
  keys.forEach((k) => {
    const w = watch[k]; if (!w) return;
    if (now - w.t > (w.late ? PUSH_LATE_GIVE_UP_MS : PUSH_GIVE_UP_MS)) { gone.push(k); return; }
    if (w.t + cfg.endAfterMs > now || (w.chk && now - w.chk < (w.late ? PUSH_LATE_RECHECK_MS : PUSH_RECHECK_MS))) return;
    if (!byEv.has(w.ev)) byEv.set(w.ev, []); byEv.get(w.ev).push(k);
  });
  const evs = Array.from(byEv.keys()).sort((a, b) => (watch[byEv.get(a)[0]].chk || 0) - (watch[byEv.get(b)[0]].chk || 0)).slice(0, PUSH_SR_PER_TICK);
  const items = [];
  for (const ev of evs) {
    const m = await pushSrFinal(ev);
    for (const k of byEv.get(ev)) { seen.push(k); const v = m ? pushVerdict(watch[k], m) : null; if (v) { items.push(v); ended.push(k); } else if (PUSH_LATER.test(String(m && m.status && m.status.name || ""))) late.push(k); }
  }
  let left = keys.length, mine = items;
  if (evs.length || gone.length) await pushChange(env, (x) => {
    const list = x.watch || {}, over = x.done || {};
    /* two looks at the same moment: a game is told by the one that takes it off the list */
    mine = items.filter((_v, i) => list[ended[i]]);
    gone.forEach((k) => { delete list[k]; }); seen.forEach((k) => { if (list[k]) list[k].chk = now; }); late.forEach((k) => { if (list[k]) list[k].late = 1; }); ended.forEach((k) => { delete list[k]; over[k] = now; });
    Object.keys(over).forEach((k) => { if (now - over[k] > 4 * 864e5) delete over[k]; });
    x.watch = list; x.done = over; x.watchTickAt = now; left = Object.keys(list).length;
  });
  /* a message that reached nobody is tried again at the next look */
  if (mine.length) {
    const who = (st.subs || []).filter((s) => s && !s.off), groups = new Map(), again = [];
    ended.forEach((k, i) => { if (mine.indexOf(items[i]) < 0) return; const had = Array.isArray(watch[k].sentTo) ? watch[k].sentTo : [], id = had.slice().sort().join("\n"); if (!groups.has(id)) groups.set(id, { had, items: [], keys: [] }); const g = groups.get(id); g.items.push(items[i]); g.keys.push(k); });
    for (const g of groups.values()) {
      const left_ = who.filter((s) => g.had.indexOf(s.endpoint) < 0); if (!left_.length) continue;
      let r = null; try { r = await pushSendAll(env, st, cfg, pushSettledMessage(cfg, g.items), true, new Set(g.had)); } catch (_e) {}
      const done = left_.filter((s) => { const c = r && r.by ? r.by.get(s.endpoint) : r && r.sent >= left_.length ? 200 : 0; return c >= 200 && c < 300 || c === 404 || c === 410; }).map((s) => s.endpoint); /* a dead address alone is no phone that has it: the message waits for the new one */
      if (!g.had.length && !left_.some((s) => { const c = r && r.by ? r.by.get(s.endpoint) : r && r.sent ? 200 : 0; return c >= 200 && c < 300; })) done.length = 0;
      if (done.length < left_.length) g.keys.forEach((k) => again.push([k, g.had.concat(done)]));
    }
    if (!(st.subs || []).length) ended.forEach((k, i) => { if (mine.indexOf(items[i]) >= 0) again.push([k, []]); });
    if (again.length) { await pushChange(env, (x) => { x.watch = x.watch || {}; x.done = x.done || {}; again.forEach(([k, sentTo]) => { if (!x.watch[k]) x.watch[k] = Object.assign({}, watch[k], { chk: now, sentTo }); delete x.done[k]; }); left = Object.keys(x.watch).length; }); return { watch: left, read: evs.length, pushed: mine.length - again.length }; }
  }
  return { watch: left, read: evs.length, pushed: mine.length };
}
/* the address of a phone and its two keys, checked: { rec } or { error } */
async function pushCleanSub(s, off) {
  let host = ""; try { const u = new URL(String(s && s.endpoint || "")); host = u.protocol === "https:" && !u.port && !u.username && !u.password && !u.hash ? u.hostname : ""; /* no other door, name or mark in it */ } catch (_e) { host = ""; }
  if (!PUSH_HOSTS.test(host)) return { error: "endpoint_not_a_push_service" }; if (String(s.endpoint).length > 4000) return { error: "endpoint_too_long" }; /* a cut address could never be reached and never be taken off */
  const keys = s.keys || {}; let pk = null, au = null; try { pk = pushUnb64u(keys.p256dh); au = pushUnb64u(keys.auth); if (pk.length !== 65 || au.length !== 16) throw 0; await crypto.subtle.importKey("raw", pk, { name: "ECDH", namedCurve: "P-256" }, false, []); /* a key that is none could never be written to */ } catch (_e) { return { error: "bad_keys" }; }
  return { rec: { endpoint: String(s.endpoint), keys: { p256dh: pushB64u(pk), auth: pushB64u(au) }, at: Date.now(), off: off === true } };
}
/* Design (as in the owner's VCF app): a phone that was given a new address tells it by itself, with the app closed, so without the PIN. It proves with its old address and the secret of it, which only that phone and this server know,
   that it is a phone the owner signed up. Nothing else can be done or read here. A phone whose old address is dead already is remembered for 30 days */
async function pushRenew(request, url, env) {
  if (url.pathname !== "/push-v1/renew") return null;
  const H = { "Content-Type": "application/json", "Cache-Control": "no-store", "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "*", "Access-Control-Allow-Methods": "POST, OPTIONS" }, out = (o, s) => new Response(JSON.stringify(o), { status: s || 200, headers: H });
  if (request.method === "OPTIONS") return new Response(null, { status: 204, headers: H }); if (request.method !== "POST") return out({ ok: false, error: "method_not_allowed" }, 405); if (!pushBucket(env)) return out({ ok: false, error: "no_store" }, 503);
  let body = null; try { const rd = request.body.getReader(), dec = new TextDecoder(); let t = ""; for (;;) { const c = await rd.read(); if (c.done) break; t += dec.decode(c.value, { stream: true }); if (t.length > 12000) { rd.cancel().catch(() => {}); return out({ ok: false, error: "too_large" }, 413); } } body = JSON.parse(t); } catch (_e) { body = null; }
  const old = body && body.old, no = () => out({ ok: false, error: "unknown_phone" }, 403); if (!old || typeof old.endpoint !== "string" || typeof old.auth !== "string" || !old.auth) return no();
  const c = await pushCleanSub(body.sub, false); if (c.error) return out({ ok: false, error: c.error }, 400);
  const is = (s) => s && s.endpoint === old.endpoint && String(s.keys && s.keys.auth || s.auth || "") === old.auth.replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
  let st; try { st = await pushLoad(env); } catch (_e) { return out({ ok: false, error: "store_not_readable" }, 503); } if (!st.subs.concat(st.gone).some(is)) return no();
  let done = false; await pushChange(env, (x) => { const was = x.subs.concat(x.gone).find(is); done = !!was; if (!was) return; x.subs = [Object.assign({}, c.rec, { off: !!was.off })].concat(x.subs.filter((s) => !is(s) && s.endpoint !== c.rec.endpoint)).slice(0, PUSH_MAX_SUBS); x.gone = x.gone.filter((s) => !is(s)); });
  return done ? out({ ok: true }) : no();
}
async function pushRoute(request, url, env, cfg) {
  if (!url.pathname.startsWith("/push-v1/")) return null;
  const H = { "Content-Type": "application/json", "Cache-Control": "no-store", "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "*", "Access-Control-Allow-Methods": "GET, POST, OPTIONS" };
  const out = (o, s) => new Response(JSON.stringify(o), { status: s || 200, headers: H });
  if (request.method === "OPTIONS") return new Response(null, { status: 204, headers: H });
  if (!pushBucket(env)) return out({ ok: false, error: "no_store" }, 503);
  const op = url.pathname.slice("/push-v1/".length);
  let body = {}; if (request.method === "POST") {
    /* the cap is bytes, counted while reading: a body over it is refused without being buffered whole */
    const parts = []; let n = 0, tooLarge = false;
    try { const rd = request.body && request.body.getReader ? request.body.getReader() : null;
      if (rd) { for (;;) { const c = await rd.read(); if (c.done) break; n += c.value.length; if (n > 200000) { tooLarge = true; try { await rd.cancel(); } catch (_c) {} break; } parts.push(c.value); } }
      else { const buf = new Uint8Array(await request.arrayBuffer()); n = buf.length; tooLarge = n > 200000; if (!tooLarge) parts.push(buf); }
    } catch (_e) { return out({ ok: false, error: "bad_json" }, 400); }
    if (tooLarge) return out({ ok: false, error: "too_large" }, 413);
    try { const buf = new Uint8Array(n); let at = 0; for (const p of parts) { buf.set(p, at); at += p.length; } const t = new TextDecoder().decode(buf); body = t ? JSON.parse(t) : {}; } catch (_e) { return out({ ok: false, error: "bad_json" }, 400); }
  }
  let st; try { st = await pushLoad(env); } catch (_e) { return out({ ok: false, error: "store_not_readable" }, 503); }
  if (op === "key") { const v = await pushVapid(env, st); return out({ ok: true, key: v.pub }); }
  if (op === "status") return out({ ok: true, subs: (st.subs || []).length, watch: Object.keys(st.watch || {}).length, sentAt: st.sentAt || 0, watchTickAt: st.watchTickAt || 0, log: (st.log || []).slice(0, 5) });
  if (request.method !== "POST") return out({ ok: false, error: "method_not_allowed" }, 405);
  if (op === "subscribe") {
    const c = await pushCleanSub(body && body.sub, body.settled === false); if (c.error) return out({ ok: false, error: c.error }, 400); const rec = c.rec;
    let full = false; await pushVapid(env, st); st = await pushChange(env, (x) => { const others = (x.subs || []).filter((s) => s.endpoint !== rec.endpoint); full = others.length >= PUSH_MAX_SUBS; if (!full) x.subs = [rec].concat(others); });
    if (full) return out({ ok: false, error: "subscriptions_full", max: PUSH_MAX_SUBS }, 409);
    return out({ ok: true, subs: st.subs.length });
  }
  if (op === "unsubscribe") { const e = String(body && body.endpoint || ""); st = await pushChange(env, (y) => { y.subs = (y.subs || []).filter((x) => x.endpoint !== e); }); return out({ ok: true, subs: st.subs.length }); }
  if (op === "test") { const r = await pushSendAll(env, st, cfg, { title: cfg.name, body: "Notifications are working, even with the app closed.", tag: cfg.engine + "-test" }); return out(Object.assign({ ok: r.sent > 0 }, r)); }
  if (op === "watch") {
    if (!cfg.watch) return out({ ok: false, error: "settled_on_worker" }, 400);
    if (!Array.isArray(body && body.picks)) return out({ ok: false, error: "picks_not_a_list" }, 400);
    let next = {};
    await pushChange(env, (y) => { const old = y.watch || {}, done = y.done || {}; next = {};
    Object.keys(done).forEach((k) => { if (Date.now() - done[k] > 4 * 864e5) delete done[k]; });
    (Array.isArray(body && body.picks) ? body.picks : []).slice(0, PUSH_MAX_WATCH).forEach((p) => { const w = pushCleanWatch(p); if (w && !done[w.k]) next[w.k] = Object.assign(w, old[w.k] && old[w.k].ev === w.ev ? { chk: old[w.k].chk || 0, late: old[w.k].late || 0 } : {}); });
    y.watch = next; });
    return out({ ok: true, watch: Object.keys(next).length });
  }
  return out({ ok: false, error: "not_found" }, 404);
}
const IH_PUSH_CFG = { engine: "ih", name: "Ice Hockey", subject: "https://bitplugceo.github.io/TheBetCeo-Ice-Hockey/", watch: true, endAfterMs: 2.5 * 3600e3 };
