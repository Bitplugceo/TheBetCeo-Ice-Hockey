/* PART of new-worker.js. */
var SRM_GENERIC = { state: 1, st: 1, saint: 1, sankt: 1, san: 1, santa: 1, santo: 1, sao: 1, los: 1, las: 1, el: 1, new: 1, city: 1, north: 1, south: 1, east: 1, west: 1, central: 1, northern: 1, southern: 1, eastern: 1, western: 1, upper: 1, lower: 1, united: 1, real: 1, sporting: 1, athletic: 1, atletico: 1, atletica: 1, tech: 1, am: 1, college: 1, academy: 1, akademija: 1, academia: 1, cal: 1, union: 1, unione: 1, sportiva: 1, polisportiva: 1, women: 1, ladies: 1, jr: 1, ii: 1, iii: 1, b: 1, a: 1, m: 1, u: 1, uni: 1, uc: 1 };
/* LOCKED INPUT srmNorm: owner order, do not change. */
/* letters that do not come apart into a letter and an accent */
var SRM_LETTERS = { "ł": "l", "ø": "o", "đ": "d", "ð": "d", "æ": "ae", "œ": "oe", "ß": "ss", "þ": "th", "ı": "i" };
function srmNorm(s) { return String(s || "").toLowerCase().replace(/[łøđðæœßþı]/g, function (c) { return SRM_LETTERS[c]; }).normalize("NFKD").replace(/[\u0300-\u036f]/g, "").replace(/&/g, " and ").replace(/[^a-z0-9]+/g, " ").trim(); }
/* END LOCKED INPUT */
/* LOCKED INPUT srmWomen: owner order, do not change. */
function srmWomen(s) { return /\(w\)|\bwomen\b|\bwomens\b|\bfemenin|\bfeminin|\bladies\b|(^|\s)w$/i.test(String(s || "")); }
/* END LOCKED INPUT */
/* LOCKED INPUT srmYouth: owner order, do not change. */
function srmYouth(s) { var m = /\bu\s?-?(\d{2})\b/i.exec(String(s || "")); return m ? m[1] : ""; }
/* END LOCKED INPUT */
/* LOCKED INPUT srmReserve: owner order, do not change. */
function srmReserve(s) { return /(\s|^)(b|ii|2|res|reserves?|jun|juniors?)$/i.test(srmNorm(String(s || "").replace(/\(w\)/ig, " "))) || /ii/i.test(String(s || "")); }
/* END LOCKED INPUT */
/* LOCKED INPUT srmToks: owner order, do not change. */
function srmToks(s) { return srmNorm(String(s || "").replace(/\(w\)/ig, " ")).split(" ").filter(function (t) { return t && !SRM_STOP[t] && !/^u\d{2}$/.test(t) && t !== "w"; }); }
/* END LOCKED INPUT */
/* LOCKED INPUT srmSim: owner order, do not change. */
function srmSim(x, y) {
  if (x === y) return 1; if (x.length < 5 || y.length < 5) return 0;
  var m = x.length, n = y.length, d = []; for (var i = 0; i <= m; i++) { d[i] = [i]; } for (var j = 0; j <= n; j++) d[0][j] = j;
  for (i = 1; i <= m; i++) for (j = 1; j <= n; j++) d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (x[i - 1] === y[j - 1] ? 0 : 1));
  return 1 - d[m][n] / Math.max(m, n);
}
/* END LOCKED INPUT */
/* LOCKED INPUT srmLike: owner order, do not change. */
function srmLike(x, y) { return x === y || srmSim(x, y) >= 0.8 || (Math.min(x.length, y.length) >= 6 && (x.indexOf(y) === 0 || y.indexOf(x) === 0)); }
/* END LOCKED INPUT */
/* LOCKED INPUT srmTeamScore: owner order, do not change. */
function srmTeamScore(cb, t, gw) {
  if (!t) return 0;
  var names = [t.name, t.mediumname, t.name && t.nickname ? t.name + " " + t.nickname : ""].filter(Boolean);
  if (srmWomen(cb) !== (gw === true || names.some(srmWomen))) return 0;
  if (srmYouth(cb) !== (srmYouth(t.name) || srmYouth(t.mediumname))) return 0;
  if (srmReserve(cb) !== names.some(srmReserve)) return 0;
  var a = srmToks(cb), ac = a.join(""), best = 0;
  if (!a.length) return 0;
  names.forEach(function (n) {
    var b = srmToks(n), bc = b.join("");
    if (!b.length) return;
    if (ac === bc) { best = Math.max(best, 1); return; }
    var adc = a.filter(function (x) { return !SRM_GENERIC[x]; }).join(""), bdc = b.filter(function (x) { return !SRM_GENERIC[x]; }).join("");
    if (Math.min(adc.length, bdc.length) >= 5 && (ac.indexOf(bc) >= 0 || bc.indexOf(ac) >= 0)) best = Math.max(best, 0.9);
    var ad = a.filter(function (x) { return !SRM_GENERIC[x]; }), bd = b.filter(function (x) { return !SRM_GENERIC[x]; });
    var shared = ad.filter(function (x) { return x.length >= 3 && bd.indexOf(x) >= 0; }).length, apart = false;
    if (shared && ad.length && bd.length && shared / Math.min(ad.length, bd.length) >= 0.5) {
      var aOnly = ad.filter(function (x) { return bd.indexOf(x) < 0; }), bOnly = bd.filter(function (x) { return ad.indexOf(x) < 0; });
      var plain = function (l, o) { return l.filter(function (x) { return SRM_GENERIC[x] && x.length >= 4 && o.indexOf(x) < 0; }); };
      if (!aOnly.length && bOnly.length && plain(a, b).length) { aOnly = plain(a, b); apart = true; }
      if (!bOnly.length && aOnly.length && plain(b, a).length) { bOnly = plain(b, a); apart = true; }
      var clash = aOnly.length && bOnly.length && !aOnly.some(function (x) { return bOnly.some(function (y) { return srmLike(x, y); }); });
      best = Math.max(best, clash ? (shared >= 2 ? 0.7 : 0.55) : 0.8);
    }
    var pre = ad.length && bd.length && ad.every(function (x) { return x.length < 4 || bd.some(function (y) { return srmLike(x, y); }); }) && bd.some(function (y) { return y.length >= 4 && ad.some(function (x) { return srmLike(x, y); }); });
    if (pre && !apart) best = Math.max(best, 0.65);
  });
  var ab = String(t.abbr || "").toLowerCase();
  if (ab && ab.length >= 3 && srmNorm(cb).split(" ")[0] === ab) {
    var all = srmToks([t.name, t.mediumname, t.nickname].filter(Boolean).join(" ")), word = function (x) { return x !== ab && x.length >= 4 && !SRM_GENERIC[x]; };
    var own = srmToks(cb).filter(word), theirs = all.filter(word);
    if (!own.length || own.some(function (x) { return theirs.some(function (y) { return srmLike(x, y); }); }) || ab.length >= 4 && all.indexOf(ab) < 0) best = Math.max(best, 0.75);
  }
  /* the club name is known and the other name has an own word that fits none of its words: two different teams */
  if (best < 1 && t.nickname) {
    var words = function (l) { return l.filter(function (x) { return x.length >= 4 && !SRM_GENERIC[x] && x !== ab; }); }, mine = words(srmToks(cb)), full = srmToks([t.name, t.mediumname, t.nickname].filter(Boolean).join(" "));
    if (mine.length && !mine.some(function (x) { return full.some(function (y) { return srmLike(x, y); }); })) best = Math.min(best, 0.55);
  }
  return best;
}
/* END LOCKED INPUT */
/* LOCKED INPUT srmFind: owner order, do not change. */
function srmFind(games, home, away, startMs) {
  var t = Number(startMs) / 1000, c = [], seen = {};
  (games || []).forEach(function (g) {
    if (!g || seen[g._id]) return; seen[g._id] = 1;
    var dt = Math.abs(Number(g._dt && g._dt.uts) - t);
    if (!(dt <= 3 * 3600)) return;
    var h = srmTeamScore(home, g.teams && g.teams.home, g.__w), a = srmTeamScore(away, g.teams && g.teams.away, g.__w);
    if (h >= 0.65 && a >= 0.65) c.push({ id: String(g._id), score: h + a - dt / 36000, h: h, a: a });
  });
  if (!c.length) return null;
  c.sort(function (x, y) { return y.score - x.score; });
  if (c.length > 1 && c[0].score - c[1].score < 0.3) return null;
  return c[0];
}
/* END LOCKED INPUT */


/* LOCKED INPUT srmFlatten: owner order, do not change. */
function srmFlatten(js) {
  var out = [];
  try {
    var list = function (x) { return Array.isArray(x) ? x.filter(function (y) { return y && typeof y === "object"; }) : []; }; /* a broken country, league or game is left out, the others stay */
    list(js.doc[0].data.sport.realcategories).forEach(function (c) { list(c.tournaments).forEach(function (t) { var w = /women|womens|femenin|feminin|ladies|\bw\b/i.test(String(t.name || "")); list(t.matches).forEach(function (m) { if (m.teams && m.teams.home && m.teams.away && m._id) { m.__w = w; out.push(m); } }); }); });
  } catch (_e) {}
  return out;
}
/* END LOCKED INPUT */
