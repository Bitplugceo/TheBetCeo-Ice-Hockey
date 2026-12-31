/* PART of index.html. */
/* LOCKED INPUT ihBookmakerResolveField: owner order, do not change. */
function ihBookmakerResolveField(markets, f, home, away, want, ctx) {
  var kind = IH_SPORTY_BET_KINDS[f[0]], isQx = String(f[0]).indexOf("__qx_") === 0;
   
  if (!isQx && !IH_SPORTY_BET_LEGACY_FALLBACK) {  
    var r0 = Number.isFinite(want) ? ihBookmakerPickLine(markets, f[0], want) : null;
    return r0 || ihBookmakerPickLine(markets, f[0]);
  }
  var wants = Number.isFinite(want) ? [want, undefined] : [undefined];
   
  for (var wi = 0; wi < wants.length; wi++) {
    var w = wants[wi], r = null;

    var ids = isQx ? (IH_SPORTY_BET_QX_IDS[kind] || []) : [f[0]];
    ids.forEach(function (id) { if (!r) r = ihBookmakerPickLine(markets, String(id), w); });
    if (!r) (IH_SPORTY_BET_ALT_IDS[f[0]] || []).forEach(function (alt) { if (!r) r = ihBookmakerPickLine(markets.filter(function (m) { return !(m.desc || m.name) || ihBookmakerDescMatch(m, kind, home, away); }), alt, w); });
     
    if (!r) {
      var byDesc = markets.filter(function (m) { return ihBookmakerDescMatch(m, kind, home, away); }).map(function (m) { return Object.assign({}, m, { id: "__desc_" + f[0], _rid: m._rid != null ? m._rid : m.id }); });
      r = ihBookmakerPickLine(byDesc, "__desc_" + f[0], w);
    }
    if (r) return r;
  }
  return null;
}
/* END LOCKED INPUT */

/* LOCKED INPUT ihBookmakerParseEvent: owner order, do not change. */
function ihBookmakerParseEvent(data) {
  var out = {}; var markets = data && data.markets || [];
  var home = data && data.homeTeamName, away = data && data.awayTeamName;
  var _ctx = {};
   
  IH_SPORTY_BET_FIELDS.forEach(function (f) {
    var _leagueForSporty = document.getElementById("leagueSelect")?.value || "";
    if (!ihBookmakerFieldAllowedForLeague(f[1], _leagueForSporty)) return;
    var r = ihBookmakerResolveField(markets, f, home, away, NaN, _ctx);
    if (r) { out[f[2]] = { field: f, r: r }; if (f[2] === "FT total") _ctx.ft = Number(r.line); }
  });
  return out;
}
/* END LOCKED INPUT */


/* LOCKED INPUT ihBookmakerEngineSidesReversed: owner order, do not change. */
function ihBookmakerEngineSidesReversed(sportyHome, sportyAway, engineA, engineB, hint) {
  var direct = ihStrictTeamNameMatch(engineA, sportyHome) && ihStrictTeamNameMatch(engineB, sportyAway);
  var reverse = ihStrictTeamNameMatch(engineA, sportyAway) && ihStrictTeamNameMatch(engineB, sportyHome);
  if (reverse && !direct) return true;
  if (direct && !reverse) return false;
  var d1 = ihBookmakerNameScore2(engineA, sportyHome), d2 = ihBookmakerNameScore2(engineB, sportyAway);
  var r1 = ihBookmakerNameScore2(engineA, sportyAway), r2 = ihBookmakerNameScore2(engineB, sportyHome);
  var directScore = Math.min(d1, d2), reverseScore = Math.min(r1, r2);
  if (reverseScore >= 0.70 && reverseScore > directScore + 0.03) return true;
  if (directScore >= 0.70 && directScore > reverseScore + 0.03) return false;
  return hint === true;
}
/* END LOCKED INPUT */

/* LOCKED INPUT ihBookmakerSwapTeamField: owner order, do not change. */
function ihBookmakerSwapTeamField(field) {
  if (!field) return field;
  var pairs = {
    "227": ["228", "teamBMarket"], "228": ["227", "teamAMarket"],
    "__qx_q1a": ["__qx_q1b", "teamBQ1Market"], "__qx_q1b": ["__qx_q1a", "teamAQ1Market"]
  };
  var pair = pairs[String(field[0])];
  return pair ? [pair[0], pair[1], field[2]] : field;
}
/* END LOCKED INPUT */

