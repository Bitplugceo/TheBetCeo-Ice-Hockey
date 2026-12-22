/* === IH-FORMULA BEGIN === */
/* Design: The one formula of the ice hockey engine. The app, its learner and the backtest on past seasons all work with this file, so a setting that was
   proven is the setting that plays. The app carries a copy in index.html (node tools/sync-formula.mjs). Goals count in regular time.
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
  var LIVE = Object.freeze({ window: 10, decay: 0.92, prior: 20, priorMin: 4, priorMax: 80, priorScale: 1, venue: 0.5, h2h: 0.03, h2hMax: 0.15, share: 12, tilt: 0.5, wide: 1 });
  var MAX_GOALS = 16, LEAGUE_GAMES = 30, MIN_GAMES = 5;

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
  /* inp: the app's lists, newest game first: goals for and against of both teams, the home team's at home, the away team's away, the games against each
     other, and the goals of each period. base: league() or null. opt: { cfg, neutral } */
  function build(inp, base, opt) {
    var C = opt && opt.cfg || LIVE, last = function (l) { return l.slice(0, C.window); }, aFor = last(inp.aFTScored), aAg = last(inp.aFTAllowed), bFor = last(inp.bFTScored), bAg = last(inp.bFTAllowed), pooled = mean([].concat(aFor, aAg, bFor, bAg));
    var muHome = base ? base.home : pooled, muAway = base ? base.away : pooled, f = 1;
    if (!base) {
      var hv = [].concat(inp.aFTScoredHome || [], inp.bFTAllowedAway || []), av = [].concat(inp.bFTScoredAway || [], inp.aFTAllowedHome || []);
      if (hv.length >= 6 && av.length >= 6 && mean(av) > 0) { f = Math.sqrt(1 + 0.5 * (mean(hv) / mean(av) - 1)); if (isFinite(f) && f > 0) { muHome = pooled * f; muAway = pooled / f; } }
    }
    var venueHome = muHome, venueAway = muAway;
    if (opt && opt.neutral) muHome = muAway = (muHome + muAway) / 2;
    var mid = (muHome + muAway) / 2, k = Math.min(C.priorMax, (base && base.k ? base.k : C.prior) * C.priorScale), hF = mid / venueHome, aF = mid / venueAway;
    /* a team's games at home are brought to the level of an average game first */
    function at(l, x) { return Array.isArray(l) ? l.map(function (g) { return g * x; }) : null; }
    var attA = pulled(aFor, at(inp.aFTScoredHome, hF), mid, k, C), defA = pulled(aAg, at(inp.aFTAllowedHome, aF), mid, k, C), attB = pulled(bFor, at(inp.bFTScoredAway, aF), mid, k, C), defB = pulled(bAg, at(inp.bFTAllowedAway, hF), mid, k, C);
    var lamH = muHome * (attA / mid) * (defB / mid), lamA = muAway * (attB / mid) * (defA / mid);
    var h2h = inp.aFTH2H && inp.bFTH2H ? Math.min(inp.aFTH2H.length, inp.bFTH2H.length) : 0, w = 0;
    if (h2h >= 3) { w = Math.min(C.h2hMax, C.h2h * h2h); var s = 1 + w * ((mean(inp.aFTH2H.slice(0, h2h)) + mean(inp.bFTH2H.slice(0, h2h))) / (lamH + lamA) - 1); lamH *= s; lamA *= s; }
    var S = [0, 0, 0], prior = base && base.share ? base.share : [1 / 3, 1 / 3, 1 / 3];
    for (var p = 1; p <= 3; p++) ["aQ" + p + "Scored", "aQ" + p + "Allowed", "bQ" + p + "Scored", "bQ" + p + "Allowed"].forEach(function (key) { var l = inp[key]; if (l && l.length >= 2) l.forEach(function (g) { S[p - 1] += g; }); });
    var all = S[0] + S[1] + S[2], share = prior.map(function (x, i) { return (S[i] + x * C.share) / (all + C.share); });
    var size = base && base.size && C.wide > 0 ? base.size / C.wide : 0, out = results(lamH, lamA, size, C.tilt, share);
    out.priorK = k; out.shareFromData = all > 0; out.h2h = h2h; out.h2hWeight = w; out.n = { aFor: aFor.length, aAg: aAg.length, bFor: bFor.length, bAg: bAg.length }; out.baseUsed = !!base; out.muHome = muHome; out.muAway = muAway;
    return out;
  }
  /* the first period's goals; f: a factor on its expected goals */
  function firstPeriod(m, f) { f = f || 1; return convolve(pmf(m.lamH * m.share[0] * f, m.size, 14), pmf(m.lamA * m.share[0] * f, m.size, 14), 14); }
  /* the chances of every final margin, home less away, with overtime and shoot-out: a draw becomes a win by one goal. [chance of -16, ..., of 16] */
  function margins(m) {
    var M = m.M, out = new Array(2 * M + 1), h, a, t = isFinite(m.tieHomeWinProbability) ? m.tieHomeWinProbability : 0.5;
    for (h = 0; h <= 2 * M; h++) out[h] = 0;
    for (h = 0; h <= M; h++) for (a = 0; a <= M; a++) { var p = m.pH[h] * m.pA[a]; if (h !== a) out[M + h - a] += p; else { out[M + 1] += p * t; out[M - 1] += p * (1 - t); } }
    return out;
  }
  /* a handicap on the home side: the chances that it covers, that the away side does, and of neither */
  function handicap(m, line) {
    var d = margins(m), a = 0, b = 0, push = 0;
    for (var i = 0; i < d.length; i++) { var x = i - m.M + line; if (x > 1e-9) a += d[i]; else if (x < -1e-9) b += d[i]; else push += d[i]; }
    return { a: a, b: b, push: push };
  }

  /* Design: every pick carries the version of the formula that made it: a number, and a code made from the formula's own text, so no change goes unseen */
  function codeId(parts) {
    var s = parts.map(function (f) { return (typeof f === "string" ? f : typeof f === "function" ? String(f) : JSON.stringify(f)).replace(/\/\*[\s\S]*?\*\//g, "").replace(/\s+/g, ""); }).join("|"), h = 2166136261 >>> 0;
    for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; }
    return h.toString(36);
  }
  var NO = 1, ID = NO + "." + codeId([LIVE, pmf, convolve, league, pulled, results, build, firstPeriod, margins, handicap]);
  return { LIVE: LIVE, NO: NO, ID: ID, MAX_GOALS: MAX_GOALS, LEAGUE_GAMES: LEAGUE_GAMES, MIN_GAMES: MIN_GAMES, mean: mean, pmf: pmf, convolve: convolve, overUnder: overUnder, league: league, results: results, build: build, firstPeriod: firstPeriod, margins: margins, handicap: handicap, codeId: codeId };
});
/* === IH-FORMULA END === */
