/* PART of index.html. */
/* Batch 3 intervals (owner approved all 22, live-immediately): every pick
   carries an honest 80% range, not one bare number. The range comes from
   moving the score grid by the rating posterior sigma (total and margin)
   or, on the last-games fallback, by a placeholder sigma from the
   effective number of games. Thin evidence and book disagreement widen
   it further. Grade, LOCK and rank read the low end (qLo): A from 65%,
   B from 58%. Placeholder coefficients are labelled until settled
   evidence fits them; the engine learns and demotes if they are wrong.
   No price is shown here, ever. */
(function () {
  "use strict";
  var Z80 = 1.2816; /* 80% interval */
  var THIN_WIDEN = 0.10; /* placeholder: thin league / thin evidence */
  var LUCK_T = 5.5, LUCK_D = 6.5; /* placeholder fallback luck, mirrors ratings SPORT */
  var fin = function (v) { return v !== null && v !== undefined && v !== "" && Number.isFinite(Number(v)); };
  var clamp01 = function (x) { return Math.max(0.01, Math.min(0.99, x)); };
  function formula() {
    if (typeof IHFormula !== "undefined") return IHFormula;
    if (typeof window !== "undefined" && window.IHFormula) return window.IHFormula;
    return null;
  }
  function gradeOf(qLo) { return qLo >= 0.65 ? "A" : qLo >= 0.58 ? "B" : "C"; }
  /* effective games under the formula decay (0.92) plus venue extra weight */
  function effectiveN(overall, venue) {
    var sw = 0, sw2 = 0, i, w;
    var list = Array.isArray(overall) ? overall.slice(0, 5) : [];
    for (i = 0; i < list.length; i++) { w = Math.pow(0.92, i); sw += w; sw2 += w * w; }
    var v = Array.isArray(venue) ? venue.slice(0, 5) : [];
    for (i = 0; i < v.length; i++) { w = 0.5 * Math.pow(0.92, i); sw += w; sw2 += w * w; }
    return sw2 > 0 ? (sw * sw) / sw2 : 0;
  }
  /* placeholder: sigma of expected total/margin from effective games */
  function fallbackSigma(nA, nB) {
    var a = Math.max(1, Number(nA) || 1), b = Math.max(1, Number(nB) || 1);
    var inv = 1 / a + 1 / b;
    return { sigT: Math.sqrt(LUCK_T * inv / 2), sigD: Math.sqrt(LUCK_D * inv / 2), placeholder: true };
  }
  /* win/push chance of one market+side+line on a score-grid model,
     recomputed from the grid for that exact line */
  function chanceAt(model, key, side, line) {
    var F = formula(); if (!F || !model) return null;
    var ln = Number(line); if (!Number.isFinite(ln)) return null;
    var sd = String(side || "").toUpperCase();
    if (key === "handicap") {
      var c = F.handicap(model, ln);
      return sd === "TEAM_B" ? { win: c.b, push: c.push } : { win: c.a, push: c.push };
    }
    var dist = key === "ft" ? model.totalDist
      : key === "team_a" ? model.pH
      : key === "team_b" ? model.pA
      : key === "p1" ? F.firstPeriod(model, 1) : null;
    if (!dist) return null;
    var r = F.overUnder(dist, ln);
    return sd === "UNDER" ? { win: r.under, push: r.push } : { win: r.over, push: r.push };
  }
  function whyLabel(p) {
    var pc = function (x) { return Math.round(100 * x) + "%"; };
    return "Chance " + pc(p.q) + ", honest range " + pc(p.qLo) + "–" + pc(p.qHi) +
      " (80% range, placeholder width until results fit it); grade on the low end" +
      (fin(p.nEff) ? "; about " + Math.round(Number(p.nEff)) + " effective games behind it." : ".");
  }
  function setGrade(p) {
    if (!p.confidence && p.pick === "NO PLAY") return;
    if (p.confidence || (p.pick && p.pick !== "NO PLAY" && p.pick !== "LINE UNAVAILABLE")) {
      p.confidence = p.confidenceGrade = gradeOf(p.qLo);
      p.confidenceDisplay = p.confidence;
    }
    p.intervalWhy = whyLabel(p);
  }
  /* attach q/qLo/qHi/nEff to every pick with a chance; model carries
     sigT/sigD/nEff (rating posterior or fallback placeholder) */
  function apply(picks, model, opts) {
    opts = opts || {};
    if (!Array.isArray(picks) || !model) return picks;
    var F = formula(); if (!F) return picks;
    var sigT = fin(model.sigT) ? Number(model.sigT) : 0.6;
    var sigD = fin(model.sigD) ? Number(model.sigD) : 0.7;
    var widen = (opts.thin ? THIN_WIDEN : 0) + (fin(opts.widen) ? Number(opts.widen) : 0);
    var t0 = fin(model.t) ? Number(model.t) : model.lamH + model.lamA;
    var d0 = fin(model.d) ? Number(model.d) : model.lamH - model.lamA;
    var share = model.share || [0.31, 0.35, 0.34];
    var moved = [[Z80 * sigT, 0], [-Z80 * sigT, 0], [0, Z80 * sigD], [0, -Z80 * sigD],
      [Z80 * sigT, Z80 * sigD], [-Z80 * sigT, -Z80 * sigD], [Z80 * sigT, -Z80 * sigD], [-Z80 * sigT, Z80 * sigD]];
    var grids = moved.map(function (m) { return F.scores(t0 + m[0], d0 + m[1], share); });
    picks.forEach(function (p) {
      if (!p || !fin(p.winProbability) || !(Number(p.winProbability) > 0)) return;
      var push = fin(p.pushProbability) ? Number(p.pushProbability) : 0;
      var q = clamp01(Number(p.winProbability) / Math.max(1e-9, 1 - push));
      var centre = chanceAt(model, p.marketKey, p.side, p.line);
      var lo = q, hi = q;
      if (centre && centre.win > 0) {
        var c0 = centre.win / Math.max(1e-9, 1 - (centre.push || 0));
        grids.forEach(function (g) {
          var c = chanceAt(g, p.marketKey, p.side, p.line);
          if (!c) return;
          var cq = c.win / Math.max(1e-9, 1 - (c.push || 0));
          lo = Math.min(lo, q - (c0 - cq)); hi = Math.max(hi, q + (cq - c0));
        });
      } else { lo = q - 0.08; hi = q + 0.08; } /* placeholder when grid cannot speak */
      p.q = q;
      p.qLo = clamp01(Math.min(q, lo - widen));
      p.qHi = clamp01(Math.max(q, hi + widen));
      if (p.qLo > q) p.qLo = q;
      if (p.qHi < q) p.qHi = q;
      p.nEff = fin(model.nEff) ? Number(model.nEff) : null;
      p.sigT = sigT; p.sigD = sigD;
      p.intervalSource = model.intervalSource || "placeholder";
      setGrade(p);
    });
    return picks;
  }
  /* book disagreement (Batch 1 verifiedWiden) widens after the fact */
  function widen(p, w) {
    if (!p || !fin(p.qLo) || !(Number(w) > 0)) return p;
    p.qLo = clamp01(Math.min(p.q, p.qLo - Number(w)));
    p.qHi = clamp01(Math.max(p.q, p.qHi + Number(w)));
    setGrade(p);
    return p;
  }
  /* expected value with push counted; pay is the book's own number for
     that exact listed line, used for the gate and never shown */
  function evOf(win, push, pay) {
    if (!fin(win) || !fin(pay) || !(Number(pay) > 1)) return -Infinity;
    var pu = fin(push) ? Number(push) : 0;
    return Number(win) * Number(pay) - (1 - Number(win) - pu);
  }
  function bestAlt(rows, minEv) {
    var best = null;
    (Array.isArray(rows) ? rows : []).forEach(function (r) {
      var ev = evOf(r.win, r.push, r.pay);
      if (ev > (fin(minEv) ? Number(minEv) : 0) && (!best || ev > best.ev)) best = Object.assign({}, r, { ev: ev });
    });
    return best;
  }
  /* one evidence record for the Batch 2 POST route: interval fields in,
     no book number of any kind in the record */
  function evidenceRecord(o) {
    o = o || {};
    return {
      eventId: String(o.eventId || ""), at: Number(o.at) || Date.now(),
      league: o.league || null, cat: o.cat || null,
      home: o.home || "", away: o.away || "", hid: o.hid || null, aid: o.aid || null,
      start: fin(o.start) ? Number(o.start) : null, model: o.model || "", build: o.build || "",
      candidates: Array.isArray(o.candidates) ? o.candidates : [],
      markets: (Array.isArray(o.picks) ? o.picks : []).filter(Boolean).map(function (p) {
        return { k: String(p.marketKey || ""), line: fin(p.line) ? Number(p.line) : null,
          chosenLine: fin(p.line) ? Number(p.line) : null, side: p.side || null,
          q: fin(p.q) ? Number(p.q) : null, qLo: fin(p.qLo) ? Number(p.qLo) : null,
          qHi: fin(p.qHi) ? Number(p.qHi) : null, nEff: fin(p.nEff) ? Number(p.nEff) : null,
          push: fin(p.pushProbability) ? Number(p.pushProbability) : null,
          proj: fin(p.proj) ? Number(p.proj) : null,
          basis: p.settlementBasis || "regulation",
          pick: p.pick || null, reason: p.noPlayReason || null };
      })
    };
  }
  var api = { Z80: Z80, PLACEHOLDER: true, THIN_WIDEN: THIN_WIDEN, gradeOf: gradeOf,
    effectiveN: effectiveN, fallbackSigma: fallbackSigma, chanceAt: chanceAt,
    apply: apply, widen: widen, evOf: evOf, bestAlt: bestAlt,
    whyLabel: whyLabel, evidenceRecord: evidenceRecord };
  if (typeof window !== "undefined") window.IHBatch3 = api;
  if (typeof globalThis !== "undefined") globalThis.IHBatch3 = api;
})();
