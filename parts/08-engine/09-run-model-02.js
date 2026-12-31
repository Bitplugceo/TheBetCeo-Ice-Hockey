/* PART of index.html. Inside , piece 2 of 4. */
  const IH_ADV_LS = "IH_ADV_CACHE_V1", IH_ADV_LS_MAX = 2500, IH_ADV_NONE_RETRY_MS = 12 * 3600 * 1000;
  let ihAdvMem = null;
  function ihAdvStore() {
    if (ihAdvMem) return ihAdvMem;
    try { ihAdvMem = JSON.parse(localStorage.getItem(IH_ADV_LS) || "{}") || {}; } catch (_e) { ihAdvMem = {}; }
    if (!ihAdvMem || typeof ihAdvMem !== "object" || Array.isArray(ihAdvMem)) ihAdvMem = {};
    return ihAdvMem;
  }
  function ihAdvSave() {
    try {
      const m = ihAdvStore(), ks = Object.keys(m);
      if (ks.length > IH_ADV_LS_MAX) ks.sort(function (a, b) { return (Number(m[a] && m[a].at) || 0) - (Number(m[b] && m[b].at) || 0); }).slice(0, ks.length - IH_ADV_LS_MAX).forEach(function (k) { delete m[k]; });
      localStorage.setItem(IH_ADV_LS, JSON.stringify(m));
    } catch (_e) {}
  }
  /* LOCKED INPUT ihAdvRowsFor: owner order, do not change. */
  function ihAdvRowsFor(side) {
    try { const d = AppState && AppState.context && AppState.context.data && AppState.context.data[side]; const r = d && d.overall && d.overall.gameRows5; return Array.isArray(r) ? r.slice(0, 5) : []; } catch (_e) { return []; }
  }
  /* END LOCKED INPUT */
  let ihAdvBusy = null;
  /* LOCKED INPUT ihAdvLoad: owner order, do not change. */
  function ihAdvLoad() {
    const key = ihAdvRowsFor("A").concat(ihAdvRowsFor("B")).map(function (r) { return r && r.eventId; }).join();
    if (ihAdvBusy && ihAdvBusy.key === key) return ihAdvBusy.p;
    const job = { key: key, p: ihAdvRead() }; ihAdvBusy = job;
    const end = function () { if (ihAdvBusy === job) ihAdvBusy = null; }; job.p.then(end, end);
    return job.p;
  }
  /* END LOCKED INPUT */
  /* LOCKED INPUT ihAdvRead: owner order, do not change. */
  async function ihAdvRead() {
    const rowsA = ihAdvRowsFor("A"), rowsB = ihAdvRowsFor("B");
    const ids = Array.from(new Set(rowsA.concat(rowsB).map(function (r) { return String(r && r.eventId || ""); }).filter(function (x) { return /^\d{1,12}$/.test(x); })));
    if (!ids.length) return { ok: false, why: "no finished games with Sportradar ids in the team history" };
    const m = ihAdvStore(), now = Date.now();
    const need = ids.filter(function (id) { const e = m[id]; return !e || (e.s == null && now - (Number(e.at) || 0) > IH_ADV_NONE_RETRY_MS); });
    let why = "";
    if (need.length) {
      const ctrl = typeof AbortController !== "undefined" ? new AbortController() : null, tm = ctrl ? setTimeout(function () { ctrl.abort(); }, 9000) : null;
      try {
        const r = await fetch(String(IH_WORKER_BASE_URL).replace(/\/+$/, "") + "/ih/adv?ids=" + need.slice(0, 20).join(","), { cache: "no-store", credentials: "omit", signal: ctrl ? ctrl.signal : undefined });
        const j = r.ok ? await r.json() : null;
        if (j && j.ok && j.stats && typeof j.stats === "object") {
          need.slice(0, 20).forEach(function (id) { if (Object.prototype.hasOwnProperty.call(j.stats, id)) m[id] = { at: now, s: j.stats[id] || null }; });
          ihAdvSave();
        } else why = "the worker's special-teams route answered HTTP " + r.status;
      } catch (e) { why = "the special-teams request failed (" + String(e && e.name === "AbortError" ? "timed out" : (e && e.message || e)).slice(0, 60) + ")"; }
      finally { if (tm) clearTimeout(tm); }
    }
    const stats = {};
    ids.forEach(function (id) { if (m[id] && m[id].s) stats[id] = m[id].s; });
    return { ok: true, rowsA: rowsA, rowsB: rowsB, stats: stats, why: why };
  }
  /* END LOCKED INPUT */
  function ihAdvTeamGames(rows, stats) {
    const out = [];
    (rows || []).slice(0, 5).forEach(function (r) {
      const s = r && stats[String(r.eventId)];
      if (!s || !s.h || !s.a) return;
      const me = r.isHome ? s.h : s.a, op = r.isHome ? s.a : s.h, gf = Number(r.myFT), ga = Number(r.oppFT);
      if (![gf, ga, me.ppg, me.pp, op.ppg, op.pp].every(function (v) { return Number.isFinite(Number(v)) && Number(v) >= 0; })) return;
      if (me.ppg > me.pp || op.ppg > op.pp || me.pp > 15 || op.pp > 15) return;
      out.push({ gf: gf, ga: ga, ppgF: Number(me.ppg), ppF: Number(me.pp), ppgA: Number(op.ppg), ppA: Number(op.pp) });
    });
    return out;
  }
  function ihAdvProjection(model, adv) {
    if (!adv || !adv.ok) return { ok: false, why: String(adv && adv.why || "special-teams stats not loaded") };
    const A = ihAdvTeamGames(adv.rowsA, adv.stats), B = ihAdvTeamGames(adv.rowsB, adv.stats);
    /* Batch 5: PP/PK continuous, never exactly-5-or-nothing; fewer
       games shrink the ratio toward 1 instead of silencing it. */
    if (!A.length || !B.length) return { ok: false, why: "special-teams numbers for " + A.length + " and " + B.length + " of the last games" + (adv.why ? "; " + adv.why : "") };
    const sum = function (a, f) { let t = 0; a.forEach(function (x) { t += f(x); }); return t; }, avg = function (a, f) { return sum(a, f) / a.length; };
    const all = A.concat(B), oppAll = sum(all, function (x) { return x.ppF + x.ppA; });
    const c0 = oppAll > 0 ? sum(all, function (x) { return x.ppgF + x.ppgA; }) / oppAll : 0.2, K = 15;
    function side(X, Y, lam) {
      const simple = 0.5 * (avg(X, function (x) { return x.gf; }) + avg(Y, function (y) { return y.ga; }));
      const es = 0.5 * (avg(X, function (x) { return Math.max(0, x.gf - x.ppgF); }) + avg(Y, function (y) { return Math.max(0, y.ga - y.ppgA); }));
      const opp = 0.5 * (avg(X, function (x) { return x.ppF; }) + avg(Y, function (y) { return y.ppA; }));
      const conv = (sum(X, function (x) { return x.ppgF; }) + sum(Y, function (y) { return y.ppgA; }) + 2 * K * c0) / (sum(X, function (x) { return x.ppF; }) + sum(Y, function (y) { return y.ppA; }) + 2 * K);
      if (!(simple > 0.2) || !(lam > 0)) return null;
      const shrinkW = Math.min(A.length, B.length) / 5; /* Batch 5 continuous */
      const ratio = 1 + (Math.max(0.75, Math.min(1.33, (es + opp * conv) / simple)) - 1) * shrinkW;
      return { lam: lam * ratio, ratio: ratio, es: es, ppExpected: opp, conv: conv };
    }
    const a = side(A, B, model.lamH), b = side(B, A, model.lamA);
    if (!a || !b) return { ok: false, why: "too few goals in the last games to compare" };
    const r4 = function (x) { return Math.round(x * 10000) / 10000; };
    return { ok: true, ft: a.lam + b.lam, p1: (model.p1 ? model.p1 * (a.lam + b.lam) / (model.lamH + model.lamA) : (a.lam + b.lam) * model.share[0]), team_a: a.lam, team_b: b.lam,
      detail: { games: [A.length, B.length], poolConv: r4(c0), a: { ratio: r4(a.ratio), es: r4(a.es), pp: r4(a.ppExpected), conv: r4(a.conv) }, b: { ratio: r4(b.ratio), es: r4(b.es), pp: r4(b.ppExpected), conv: r4(b.conv) } } };
  }

