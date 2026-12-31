/* === IH-FORMULA BEGIN === */
/* Design: The one formula of the ice hockey engine. The app, its learner and the backtest on past seasons all work with this file, so a setting that was
   proven is the setting that plays. The app carries a copy in index.html (node tools/build.mjs). Goals count in regular time.
   A team's goals for and against come from its last games: newer games count more, its games at home (or away) count extra, and everything is pulled
   toward the league's average, the more the fewer games there are. A side's expected goals are the league's home (or away) average times how much this team
   scores and how much that team lets in. The games against each other move the total a little. From the expected goals come the chances of every result. */
(function (root, factory) {
  var api = factory();
  if (typeof module === "object" && module && module.exports) module.exports = api; else root.IHFormula = api;
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  "use strict";
  /* window: last games used; decay: weight of a game against the one after it; prior: average games the league's average counts for (min and max when the
     league's own spread of teams gives the number, times priorScale); venue: extra weight of the games on the same side; h2h: weight of the games against each
     other, per game and at most; share: goals of the league's own split over the periods; tilt: how much the stronger side is favoured after a draw;
     wide: how much of the league's extra spread of totals is used (1 as measured, 0 none) */
  var LIVE = Object.freeze({ window: 5, decay: 0.92, prior: 20, priorMin: 4, priorMax: 80, priorScale: 1, venue: 0.5, h2h: 0.03, h2hMax: 0.15, share: 1000, tilt: 0.5, wide: 1 });
  var MAX_GOALS = 16, LEAGUE_GAMES = 30, MIN_GAMES = 5, SPLIT = [0.31, 0.35, 0.34]; /* the usual share of the goals in each period */

  function mean(l) { if (!l || !l.length) return NaN; var s = 0; for (var i = 0; i < l.length; i++) s += l[i]; return s / l.length; }
  /* the chances of 0, 1, 2 ... goals around an average; size: extra spread (none when 0) */
  function pmf(mu, size, max) {
    var out = new Array(max + 1), k, s = 0;
    for (k = 0; k <= max; k++) out[k] = 0;
    if (!(mu > 0)) { out[0] = 1; return out; }
    if (size && size > 0) { var p = size / (size + mu); out[0] = Math.pow(p, size); for (k = 0; k < max; k++) out[k + 1] = out[k] * ((k + size) / (k + 1)) * (1 - p); }
    else { out[0] = Math.exp(-mu); for (k = 0; k < max; k++) out[k + 1] = out[k] * mu / (k + 1); }
    for (k = 0; k <= max; k++) s += out[k];
    for (k = 0; k <= max; k++) out[k] /= s;
    return out;
  }
  function convolve(a, b, max) {
    var out = new Array(max + 1), i, j;
    for (i = 0; i <= max; i++) out[i] = 0;
    for (i = 0; i < a.length; i++) for (j = 0; j < b.length && i + j <= max; j++) out[i + j] += a[i] * b[j];
    return out;
  }
  /* the chances over, under and exactly on a line; a quarter line is half of each neighbour */
  function overUnder(dist, line) {
    function one(L) { var o = 0, u = 0, p = 0; for (var k = 0; k < dist.length; k++) { if (k > L) o += dist[k]; else if (k < L) u += dist[k]; else p += dist[k]; } return { over: o, under: u, push: p }; }
    var frac = Math.round((line - Math.floor(line)) * 100) / 100;
    if (frac !== 0.25 && frac !== 0.75) return one(line);
    var lo = frac === 0.25 ? Math.floor(line) : Math.floor(line) + 0.5, a = one(lo), b = one(lo + 0.5);
    return { over: (a.over + b.over) / 2, under: (a.under + b.under) / 2, push: (a.push + b.push) / 2 };
  }

  /* what is usual in a league, from the games of its running season: [{ h, a: the teams, hg, ag: their goals, p: goals of each period or null }] */
  function league(rows) {
    if (!rows || rows.length < LEAGUE_GAMES) return null;
    var tot = rows.map(function (r) { return r.hg + r.ag; }), m = mean(tot), varT = tot.reduce(function (s, x) { return s + (x - m) * (x - m); }, 0) / (tot.length - 1), per = [0, 0, 0], perGoals = 0, t = new Map();
    function add(id, gf, ga) { var o = t.get(id); if (!o) t.set(id, o = { n: 0, gf: 0, ga: 0 }); o.n++; o.gf += gf; o.ga += ga; }
    rows.forEach(function (r) { if (r.p) for (var i = 0; i < 3; i++) { per[i] += r.p[i]; perGoals += r.p[i]; } add(r.h, r.hg, r.ag); add(r.a, r.ag, r.hg); });
    var teams = Array.from(t.values()).filter(function (o) { return o.n >= 5; }), home = mean(rows.map(function (r) { return r.hg; })), away = mean(rows.map(function (r) { return r.ag; })), mid = (home + away) / 2, k = null;
    /* k: how many average games the league's average is worth: few where the teams differ much, many where luck decides */
    if (teams.length >= 6) {
      var one = 0; rows.forEach(function (r) { one += (r.hg - mid) * (r.hg - mid) + (r.ag - mid) * (r.ag - mid); }); one /= 2 * rows.length - 1;
      var between = function (key) { return teams.reduce(function (s, o) { var d = o[key] / o.n - mid; return s + d * d; }, 0) / (teams.length - 1); };
      k = Math.min(LIVE.priorMax, Math.max(LIVE.priorMin, one / Math.max(0.0005, (between("gf") + between("ga")) / 2 - one / mean(teams.map(function (o) { return o.n; })))));
    }
    return { n: rows.length, home: home, away: away, total: m, size: varT > m * 1.05 ? Math.min(200, Math.max(5, (m * m) / (varT - m))) : 0, share: perGoals >= 100 ? per.map(function (x) { return x / perGoals; }) : null, k: k };
  }

  /* a team's average pulled toward mu, which counts for k games */
  function pulled(overall, venue, mu, k, C) {
    var sum = 0, w = 0, i, x;
    for (i = 0; i < overall.length; i++) { x = Math.pow(C.decay, i); sum += x * overall[i]; w += x; }
    if (venue) for (i = 0; i < venue.length && i < C.window; i++) { x = C.venue * Math.pow(C.decay, i); sum += x * venue[i]; w += x; }
    return (sum + k * mu) / (w + k);
  }
  /* the chances of every result from the expected goals of both sides in regular time */
  function results(lamH, lamA, size, tilt, share) {
    var M = MAX_GOALS, pH = pmf(lamH, size, M), pA = pmf(lamA, size, M), h, a, p, home = 0, draw = 0, away = 0;
    for (h = 0; h <= M; h++) for (a = 0; a <= M; a++) { p = pH[h] * pA[a]; if (h > a) home += p; else if (h < a) away += p; else draw += p; }
    var t = 0.5 + tilt * (lamH / (lamH + lamA) - 0.5);
    return { lamH: lamH, lamA: lamA, pH: pH, pA: pA, totalDist: convolve(pH, pA, 2 * M), size: size, M: M, pHomeReg: home, pDraw: draw, pAwayReg: away, pHomeWin: home + draw * t, pAwayWin: away + draw * (1 - t), tieHomeWinProbability: t, share: share };
  }
  /* Design: Ice hockey is not plain luck around two averages. Of 98,661 past games 20% were level after regular time (plain luck says 15%), 20% were
     decided by one goal (28%) and 20% by three (15%): a level game is played safe at the end, and a side that is one or two behind takes its goalkeeper off.
     by: how much more or less often a difference of 0, 1, 2 ... goals happens; sure: how firm the split of the goals between both sides is. The other
     numbers turn ratings into expected goals: level and slope of the total and of the margin, big: more goals the more one-sided a game is (times the
     margin squared), rest: goals for the side that rested when only the other one played the day before, late: goals after day 150 of a season; tilt and
     ot: who wins after a draw; first: the first period's part. All were fitted on the 60,786 games before July 2025 and held on the 37,875 since. */
  var SHAPE = Object.freeze({ level: 0.9843, big: 0.0421, slope: 0.9625, rest: 0.315, late: -0.095, sure: 80, by: Object.freeze([1.32, 0.707, 0.918, 1.33, 1.088, 0.95]), tilt: 0.7625, ot: -0.0106, first: 1.016 });
  /* the chances of every score of regular time around an expected total t and margin d (home less away); cells: a list that takes each score */
  function scores(t, d, share, cells) {
    var K = SHAPE, M = MAX_GOALS, N = 2 * M, tt = Math.max(0.6, t), p = Math.max(0.04, Math.min(0.96, 0.5 + d / (2 * tt))), k = K.sure, pk = p * k, qk = (1 - p) * k, pH = [], pA = [], tot = [], reg = [], all = 0, i, n, h, mh = 0, ma = 0;
    for (i = 0; i <= N; i++) { tot[i] = 0; reg[i] = 0; if (i <= M) { pH[i] = 0; pA[i] = 0; } }
    var pn = Math.exp(-tt), first = 1;
    for (n = 0; n <= N; n++) {
      if (n) { pn *= tt / n; first *= (qk + n - 1) / (k + n - 1); }
      for (h = 0, i = first; h <= n; h++) {
        var a = n - h, m = Math.abs(h - a), x = pn * i * (m < K.by.length ? K.by[m] : 1);
        if (h <= M && a <= M) { all += x; pH[h] += x; pA[a] += x; tot[n] += x; reg[M + h - a] += x; mh += x * h; ma += x * a; if (cells) cells.push([h, a, x]); }
        i *= (n - h) / (h + 1) * (pk + h) / (qk + n - h - 1);
      }
    }
    function part(v) { return v.map(function (y) { return y / all; }); }
    var home = 0, away = 0, w = Math.max(0.02, Math.min(0.98, 0.5 + K.ot + K.tilt * d / (2 * tt))); reg = part(reg); for (i = 1; i <= M; i++) { home += reg[M + i]; away += reg[M - i]; }
    return { t: tt, d: d, lamH: mh / all, lamA: ma / all, pH: part(pH), pA: part(pA), totalDist: part(tot), reg: reg, size: 0, M: M, pHomeReg: home, pDraw: reg[M], pAwayReg: away, pHomeWin: home + reg[M] * w, pAwayWin: away + reg[M] * (1 - w), tieHomeWinProbability: w, share: share, p1: K.first * tt / K.level * share[0] };
  }
  /* the same scores as a list: [home, away, the chance of this score or one before it], for drawing single games */
  function cells(m) { var list = [], sum = 0, all = 0; scores(m.t, m.d, m.share, list); list.forEach(function (c) { all += c[2]; }); list.forEach(function (c) { sum += c[2] / all; c[2] = sum; }); return list; }
  /* the same model with its expected goals moved: dt for both teams together, dd for home less away */
  function moved(m, dt, dd) { return scores((m.t || m.lamH + m.lamA) + dt, (m.t ? m.d : m.lamH - m.lamA) + dd, m.share); }
  /* a game from the ratings of the day (tools/ratings-job.mjs). x: { t: goals of both teams, d: home less away, p: share of each period, r: 1 when only the
     away side played the day before, -1 when only the home side did, e: 1 after day 150 of the season } */
  function rated(x) { if (!x || !(x.t > 0) || !isFinite(x.d) || !x.p) return null; var K = SHAPE; return scores(K.level * x.t + K.big * x.d * x.d + K.late * (x.e ? 1 : 0), K.slope * x.d + K.rest * (x.r || 0), x.p); }
  /* inp: the app's lists, newest game first: goals for and against of both teams, the home team's at home, the away team's away, the games against each
     other, and the goals of each period. base: league() or null. opt: { cfg, neutral } */
  function build(inp, base, opt) {
    var C = opt && opt.cfg || LIVE, last = function (l) { return l.slice(0, C.window); }, aFor = last(inp.aFTScored), aAg = last(inp.aFTAllowed), bFor = last(inp.bFTScored), bAg = last(inp.bFTAllowed), pooled = mean([].concat(aFor, aAg, bFor, bAg));
    var muHome = base ? base.home : pooled, muAway = base ? base.away : pooled, f = 1;
    if (!base) {
      var hv = [].concat((inp.aFTScoredHome || []).slice(0, C.window), (inp.bFTAllowedAway || []).slice(0, C.window)), av = [].concat((inp.bFTScoredAway || []).slice(0, C.window), (inp.aFTAllowedHome || []).slice(0, C.window));
      if (hv.length >= 6 && av.length >= 6 && mean(av) > 0) { f = Math.sqrt(1 + 0.5 * (mean(hv) / mean(av) - 1)); if (isFinite(f) && f > 0) { muHome = pooled * f; muAway = pooled / f; } }
    }
    var venueHome = muHome, venueAway = muAway;
    if (opt && opt.neutral) muHome = muAway = (muHome + muAway) / 2;
    var mid = (muHome + muAway) / 2, k = Math.min(C.priorMax, (base && base.k ? base.k : C.prior) * C.priorScale), hF = mid / Math.max(0.05, venueHome), aF = mid / Math.max(0.05, venueAway);
    /* a team's games at home are brought to the level of an average game first */
    function at(l, x) { return Array.isArray(l) ? l.map(function (g) { return g * x; }) : null; }
    var attA = pulled(aFor, at(inp.aFTScoredHome, hF), mid, k, C), defA = pulled(aAg, at(inp.aFTAllowedHome, aF), mid, k, C), attB = pulled(bFor, at(inp.bFTScoredAway, aF), mid, k, C), defB = pulled(bAg, at(inp.bFTAllowedAway, hF), mid, k, C);
    var lamH = muHome * (attA / mid) * (defB / mid), lamA = muAway * (attB / mid) * (defA / mid);
    var h2h = inp.aFTH2H && inp.bFTH2H ? Math.min(C.window, inp.aFTH2H.length, inp.bFTH2H.length) : 0, w = 0;
    if (h2h >= 3) { w = Math.min(C.h2hMax, C.h2h * h2h); var s = 1 + w * ((mean(inp.aFTH2H.slice(0, h2h)) + mean(inp.bFTH2H.slice(0, h2h))) / (lamH + lamA) - 1); lamH *= s; lamA *= s; }
    var S = [0, 0, 0], prior = base && base.share ? base.share : SPLIT;
    for (var p = 1; p <= 3; p++) ["aQ" + p + "Scored", "aQ" + p + "Allowed", "bQ" + p + "Scored", "bQ" + p + "Allowed"].forEach(function (key) { var l = inp[key]; if (l && l.length >= 2) l.slice(0, C.window).forEach(function (g) { S[p - 1] += g; }); });
    var all = S[0] + S[1] + S[2], share = prior.map(function (x, i) { return (S[i] + x * C.share) / (all + C.share); });
    var size = base && base.size && C.wide > 0 ? base.size / C.wide : 0, out = results(lamH, lamA, size, C.tilt, share);
    out.priorK = k; out.shareFromData = all > 0; out.h2h = h2h; out.h2hWeight = w; out.n = { aFor: aFor.length, aAg: aAg.length, bFor: bFor.length, bAg: bAg.length }; out.baseUsed = !!base; out.muHome = muHome; out.muAway = muAway;
    return out;
  }
  /* a game without a rating: the expected goals of the last games with the real spread of scores */
  function fromLast(inp, base, opt) { var b = build(inp, base, opt); return scores(b.lamH + b.lamA, b.lamH - b.lamA, b.share); }
  /* the first period's goals; f: a factor on its expected goals */
  function firstPeriod(m, f) { f = f || 1; if (m.p1) return pmf(m.p1 * f, 0, 14); return convolve(pmf(m.lamH * m.share[0] * f, m.size, 14), pmf(m.lamA * m.share[0] * f, m.size, 14), 14); }
  /* the chances of every final margin, home less away, with overtime and shoot-out: a draw becomes a win by one goal. [chance of -16, ..., of 16] */
  function margins(m) {
    var M = m.M || m.pH.length - 1, out = new Array(2 * M + 1), h, a, t = isFinite(m.tieHomeWinProbability) ? m.tieHomeWinProbability : 0.5;
    if (m.reg) { out = m.reg.slice(); out[M + 1] += out[M] * t; out[M - 1] += out[M] * (1 - t); out[M] = 0; return out; }
    for (h = 0; h <= 2 * M; h++) out[h] = 0;
    for (h = 0; h <= M; h++) for (a = 0; a <= M; a++) { var p = m.pH[h] * m.pA[a]; if (h !== a) out[M + h - a] += p; else { out[M + 1] += p * t; out[M - 1] += p * (1 - t); } }
    return out;
  }
  /* a handicap on the home side: the chances that it covers, that the away side does, and of neither */
  function handicap(m, line) {
    var d = margins(m), M = (d.length - 1) / 2, a = 0, b = 0, push = 0;
    for (var i = 0; i < d.length; i++) { var x = i - M + line; if (x > 1e-9) a += d[i]; else if (x < -1e-9) b += d[i]; else push += d[i]; }
    return { a: a, b: b, push: push };
  }

  /* Design: The honest win chance (tools/honest-core.mjs on the server). H: the state of its test and the trust learnt from finished games. While it is still
     being tested nothing changes and this gives null. Once it is live it gives the honest chance for the first side (over, home, player A): the main line is
     an even bet, and only the proven share of our own difference moves it. main: our chance at the main line, here: our chance at the line that is played */
  var HONEST_FROM = 0.525;
  function honest(H, id, k, lg, main, here) {
    if (!H || H.state !== "LIVE" || H.id !== "H1/" + id || !H.par || !(main > 0 && main < 1) || !(here > 0 && here < 1)) return null;
    var T = H.par.trust || {}, t = T[k + "|" + lg] !== undefined ? T[k + "|" + lg] : T[k] !== undefined ? T[k] : T["*"] || 0, L = function (p) { var q = Math.min(0.95, Math.max(0.05, p)); return Math.log(q / (1 - q)); };
    return 1 / (1 + Math.exp(-(t * (L(main) - ((H.par.lean || {})[k] || 0)) + L(here) - L(main))));
  }

  /* Design: every pick carries the version of the formula that made it: a number, and a code made from the formula's own text, so no change goes unseen */
  function codeId(parts) {
    var s = parts.map(function (f) { return (typeof f === "string" ? f : typeof f === "function" ? String(f) : JSON.stringify(f)).replace(/\/\*[\s\S]*?\*\//g, "").replace(/\s+/g, ""); }).join("|"), h = 2166136261 >>> 0;
    for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; }
    return h.toString(36);
  }
  /* 1: 22 Dec 2026, one formula and the ratings; 2: the same evening, the middle line only (the owner's order), so the chances and results of picks one step beside it do not count for it */
  /* Design: What was left out of that code: every number and function here plays a part too. The last word is the code of their text of today, so nothing that was
     learnt is lost now, and any change of them from now on makes a new version. */
  function plus(id, more, known) { var c = codeId(more); return c === known ? id : id + "." + c; }
  var NO = 2, ID = NO + "." + codeId([LIVE, SHAPE, SPLIT, pmf, convolve, overUnder, league, pulled, results, build, scores, moved, rated, fromLast, firstPeriod, margins, handicap]);
  ID = plus(ID, [MAX_GOALS, LEAGUE_GAMES, MIN_GAMES, HONEST_FROM, honest, cells, mean], "1tzgxaj");
  return { honest: honest, HONEST_FROM: HONEST_FROM, SHAPE: SHAPE, scores: scores, cells: cells, moved: moved, rated: rated, fromLast: fromLast, LIVE: LIVE, NO: NO, ID: ID, MAX_GOALS: MAX_GOALS, LEAGUE_GAMES: LEAGUE_GAMES, MIN_GAMES: MIN_GAMES, mean: mean, pmf: pmf, convolve: convolve, overUnder: overUnder, league: league, results: results, build: build, firstPeriod: firstPeriod, margins: margins, handicap: handicap, codeId: codeId };
});
/* === IH-FORMULA END === */
