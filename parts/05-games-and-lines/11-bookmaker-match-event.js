/* PART of index.html. */

/* LOCKED INPUT ihBookmakerMatchEvent: owner order, do not change. */
function ihBookmakerMatchEvent(events, home, away, startMs, opts) {
  opts = opts || {};
  var mem = {}; try { mem = JSON.parse(localStorage.getItem("IH_SPORTY_BET_MATCHES") || "{}"); } catch (_e) {}
  if (!mem || typeof mem !== "object" || Array.isArray(mem)) mem = {};
  var memKey = ihNormTeam(home).join(" ") + "|" + ihNormTeam(away).join(" ");
  var league = String(opts.league || (typeof ihCurLeague === "function" ? ihCurLeague() : document.getElementById("leagueSelect")?.value) || "").toLowerCase().trim();
  var leagueSelect = document.getElementById("leagueSelect");
  var leagueOption = leagueSelect ? (opts.league ? Array.prototype.find.call(leagueSelect.options, function(o) { return String(o.value).toLowerCase() === league; }) : leagueSelect.options[leagueSelect.selectedIndex]) : null;
  var leagueLabel = leagueOption ? String(leagueOption.textContent || "") : "";
  var selectedCompetitionText = (league + " " + leagueLabel).toLowerCase();
  var isNCAACompetition = /\bncaa\b|usa_ncaa|college_hockey/.test(selectedCompetitionText);
  var selectedWomensNCAA = /\b(women|women's|womens|ladies|female|girls|ncaaw)\b/.test(selectedCompetitionText);
   
  function wrongLeagueGender(e) {
    var competitionText = [e && e.__tn, e && e.__tcat, e && e.tournamentName, e && e.competitionName,
      e && e.leagueName, e && e.categoryName, e && e.sportName].filter(Boolean).join(" ").toLowerCase();
    var womenLabelled = /\b(women|women's|womens|ladies|female|girls|ncaaw)\b/.test(competitionText);
    var menLabelled = /\b(men|men's|mens|male|ncaam)\b/.test(competitionText);
    if (isNCAACompetition && !selectedWomensNCAA && womenLabelled) return true;
     
    var _wn = function (n) { return ihNormTeam(n).some(function (w) { return /^(w|women|womens|ladies|fem|femenino|feminin|feminine)$/.test(w); }); };
    if (isNCAACompetition && !selectedWomensNCAA && (_wn(e && e.homeTeamName) || _wn(e && e.awayTeamName)) && !(_wn(home) || _wn(away))) return true;
    if (isNCAACompetition && selectedWomensNCAA && menLabelled && !womenLabelled) return true;
    return false;
  }
   
  if (opts.srMatchId) {
    var want = String(opts.srMatchId).replace(/^sr:match:/, "");
    var byId = (events || []).filter(function (e) { return String(e.eventId || "").replace(/^sr:match:/, "") === want; })[0];
    var idTs = Number(byId && byId.estimateStartTime) || 0;
    if (byId && !wrongLeagueGender(byId) && (!startMs || (idTs > 0 && Math.abs(idTs - startMs) <= 2 * 3600000)))
      return { event: byId, score: 2, memKey: memKey, top: [{ event: byId, score: 2 }], how: "id", exactFixtureId: true };
  }
   
  function scoreAll() {
    var out = [];
     
    (events || []).forEach(function (e) {
      var t = Number(e && e.estimateStartTime) || 0;
      if (wrongLeagueGender(e)) return;
      

      var dt = NaN;
      if (startMs) {
        if (!(t > 0) || !Number.isFinite(t)) return;
        dt = Math.abs(t - startMs);
        if (dt > 2 * 3600000) return;
      }
      var sh = ihBookmakerNameScore2(home, e.homeTeamName), sa = ihBookmakerNameScore2(away, e.awayTeamName);
      var xh = ihBookmakerNameScore2(home, e.awayTeamName), xa = ihBookmakerNameScore2(away, e.homeTeamName);
      var sc = Math.min(sh, sa) * 0.8 + (sh + sa) / 2 * 0.2;
      var sx = (Math.min(xh, xa) * 0.8 + (xh + xa) / 2 * 0.2) * 0.95;  
      var swapped = sx > sc && !!(startMs && t); if (swapped) sc = sx;
      if (Math.min(swapped ? xh : sh, swapped ? xa : sa) < 0.3) sc = Math.min(sc, 0.3);  
      sc += ihBookmakerLeagueBoost(e, league);
       
      if (startMs && Number.isFinite(dt)) sc += Math.max(0, 0.20 - (dt / (2 * 3600000)) * 0.20);
       
      if (mem[memKey] && mem[memKey].home === e.homeTeamId && mem[memKey].away === e.awayTeamId) sc += startMs ? 0.02 : 0.08;
      if (sc > 0) out.push({ event: e, score: sc, swapped: swapped, kickoffDeltaMs: Number.isFinite(dt) ? dt : null });
    });
    return out.sort(function (x, y) { return y.score - x.score; });
  }
  var need = startMs ? 0.5 : 0.55;
  var scored = scoreAll(), ok = scored.filter(function (x) { return x.score >= need; }), how = startMs ? "±2h + competition" : "today/tomorrow";
   
  if (!ok.length) return null;
  var r = { event: ok[0].event, score: ok[0].score, memKey: memKey, top: ok.slice(0, 3).map(function (x) { return { event: x.event, score: x.score }; }), how: how, swapped: ok[0].swapped };
  if (ok.length > 1 && ok[0].score < 1.5 && ok[0].score - ok[1].score < 0.1) r.ambiguous = true;
  return r;
}
/* END LOCKED INPUT */

/* LOCKED INPUT ihBookmakerOutcomeIds: owner order, do not change. */
function ihBookmakerOutcomeIds(m) {
  var out = { over: null, under: null };
  ((m && (m.outcomes || m.outcomeList || m.selections)) || []).forEach(function (o) {
    if (!o || typeof o !== "object" || o.id == null) return;
    var label = String(o.desc || o.description || o.name || o.label || "").toLowerCase(), id = String(o.id);
    var side = /\bover\b/.test(label) ? "over" : /\bunder\b/.test(label) ? "under" : (id === "12" ? "over" : id === "13" ? "under" : "");
    if (side) out[side] = id;
  });
  return out;
}
/* END LOCKED INPUT */

