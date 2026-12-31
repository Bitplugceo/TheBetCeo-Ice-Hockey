/* PART of index.html. */
function ihLast5MarginQualification(series, line, team, h2h) {
  const rows = Array.isArray(series) ? series : [];
  const margins = rows.map(function(r){return r&&typeof r==="object"?Number(r.m):Number(r);})
    .filter(function(m){return Number.isFinite(m);}).slice(0,IH_LAST5.h2hWindow);
  const n=margins.length;
  if(n<IH_LAST5.h2hMinMeetings)return {status:"UNAVAILABLE",eligible:rows.length,used:n,hits:null,requiredHits:null,pushes:null,decided:null,vetoApplied:false,reason:"FEWER_THAN_2_VALID_SAME_MARKET_MEETINGS_H2H_NOT_APPLIED"};
  let hits=0,pushes=0;
  margins.forEach(function(m){const v=m+Number(line);if(v===0)pushes++;else if(team==="A"?v>0:v<0)hits++;});
  const decided=n-pushes;
  if(decided<2)return {status:"UNAVAILABLE",eligible:rows.length,used:n,hits:hits,requiredHits:null,pushes:pushes,decided:decided,vetoApplied:false,reason:"FEWER_THAN_2_DECIDED_SAME_MARKET_MEETINGS_H2H_NOT_APPLIED"};
  const requiredHits=ihLast5H2HRequiredHits(decided);
  return {status:hits>=requiredHits?"PASS":"FAIL",eligible:rows.length,used:n,hits:hits,requiredHits:requiredHits,pushes:pushes,decided:decided,supportShare:hits/decided,vetoApplied:true,reason:"VERIFIED_SAME_MARKET_MEETINGS_"+n};
}
function ihLast5EvaluateMargin(p, mk) {
  var txt=String(p.pick||p.displayPick||"").trim().toUpperCase(),pickA;
  var sd=String(p.side||"").toUpperCase();
  if(sd==="TEAM_A")pickA=true;else if(sd==="TEAM_B")pickA=false;else if(/^TEAM A\b/.test(txt))pickA=true;else if(/^TEAM B\b/.test(txt))pickA=false;else if(/^(HOME|AWAY)\b/.test(txt)){var roleA="";try{roleA=typeof getFixtureSideRole==="function"?getFixtureSideRole("A"):"";}catch(_r){}if(roleA!=="home"&&roleA!=="away")return {ok:false,fails:["SIDE_UNKNOWN"],info:{margin:true}};pickA=/^HOME\b/.test(txt)===(roleA==="home");}else return null;
  var line=mk==="handicap"?Number(p.line):0;if(!Number.isFinite(line))return {ok:false,fails:["LINE_INVALID"],info:{margin:true}};
  return {ok:true,fails:[],info:{margin:true,pickTeam:pickA?"A":"B",line:line}};
}
/* the whole rule for one market, line and side: "" when both agree, else what stands in the way */
function ihLast5Check(mk, line, side) {
  mk = String(mk || "").toLowerCase(); side = String(side || "").toUpperCase();
  if (mk === "winner" || mk === "handicap") { const t = /B$/.test(side) ? "B" : "A", l = mk === "winner" ? 0 : Number(line); return engineRule.agree(ihLast5MarginQualification(ihLast5H2HMargins(), l, t, true), ihLast5MarginFormCheck(t, l)); }
  const m = mk === "winner_total" ? "ft" : mk; return engineRule.agree(ihLast5H2HQualification(window.ihLast5.h2h(m), Number(line), side), ihLast5FormCheck(m, Number(line), side));
}
/* a pick stopped by its honest chance: what the meetings and the last five games say is still shown and kept; it decides nothing */
function ihLast5Shown(p) {
  const mk = String(p.marketKey || "").toLowerCase(), m = mk === "winner_total" ? "ft" : mk, side = String(p.side || "").toUpperCase(), line = Number(p.line); if (!Number.isFinite(line) || !Number.isFinite(ihLast5CutoffMs())) return;
  const team = /B$/.test(side) ? "B" : "A", margin = mk === "handicap" || mk === "winner", h2h = margin ? ihLast5MarginQualification(ihLast5H2HMargins(), line, team, true) : ihLast5H2HQualification(ihLast5H2H(m), line, side), form = margin ? ihLast5MarginFormCheck(team, line) : ihLast5FormCheck(m, line, side);
  p.meetingsForm = { ok: false, status: engineRule.agree(h2h, form) ? "FAIL" : "PASS", rule: "MEETINGS_AND_FORM", market: mk, form: form, h2h: h2h };
}
/* a gate that could not be asked lets nothing through */
function ihGateFailed(p, name) {
  if (!p || p.pick === "NO PLAY") return;
  const why = "The " + name + " check did not work, so there is no pick.";
  if (typeof forcePickNoPlayWithNote === "function") forcePickNoPlayWithNote(p, why);
  p.pick = p.displayPick = p.status = "NO PLAY"; p.noPlay = true; p.noPlayReason = p.noPlayReason || why; p.winProbability = null;
}
function ihLast5ApplyGate(p, rawMarketInputs) {
  if (!p || typeof p !== "object") return false;
  const mk = String(p.marketKey || "").toLowerCase().trim();
  const pickText = String(p.pick || p.displayPick || p.blockedPick || "").trim();
  const directionMatch = /\b(OVER|UNDER)\b/i.exec(pickText);
  const direction = directionMatch ? directionMatch[1].toUpperCase() : "";
  const marginMarket = ["winner", "handicap"].indexOf(mk) >= 0;
  /* how far the line may move before the 60% break, for both sides; counted for a NO PLAY too, because an easier line can bring the pick back */
  if (mk !== "winner" && ihStrictFinite(p.line)) p.reach = engineRule.reach(p.line, function (l, up) { return !ihLast5Check(mk, l, marginMarket ? (up ? "TEAM B" : "TEAM A") : up ? "OVER" : "UNDER"); });
  /* Design: a market the bookmaker does not offer keeps its own words ("line has not been supplied"); there is no pick to check. */
  if (pickText === "LINE UNAVAILABLE") return false;
  const fail = (code, detail, info) => {
    p.meetingsForm = Object.assign({ ok: false, status: "FAIL", rule: "MEETINGS_AND_FORM", code: code, detail: String(detail || "") }, info || {});
    /* in Normal nothing the meetings or the form say stops a pick, a list that was not read included */
    if (!engineRule.hard() && /^(H2H_PROVIDER_INCOMPLETE|CUTOFF_UNAVAILABLE)$/.test(code)) return false;
    forcePickNoPlayWithNote(p, (code === "FORM_FAIL" ? "RECENT FORM: " : "H2H QUALIFICATION: ") + code + (detail ? " \u2014 " + detail : ""));
    return true;
  };
  /* the meetings and the last five games must both stand behind the pick; without two meetings that decide the form decides alone */
  const settle = (h2h, form) => {
    const why = engineRule.agree(h2h, form);
    p.h2hIdentity = { resolved: true, note: "" };
    p.formWindowDiagnostics = { market: mk, direction: direction, line: Number(p.line), status: form.status, gateApplied: engineRule.hard(), rule: engineRule.id, form: form };
    p.meetingsForm = { ok: !why || !engineRule.hard(), status: why ? "FAIL" : "PASS", rule: "MEETINGS_AND_FORM", hardVetoWouldApply: !!why && !engineRule.hard(), market: mk, form: form, h2h: h2h };
    if (!engineRule.hard()) return false;
    if (why === "meetings") return fail("H2H_SUPPORT_FAIL", h2h.used + " verified same-market meeting(s) do not meet the support threshold (" + h2h.hits + "/" + h2h.used + " support; " + h2h.requiredHits + " needed; " + h2h.pushes + " push(es) excluded; support is measured over decided meetings only).", { form: form, h2h: h2h });
    if (why) return fail("FORM_FAIL", "the last five games do not back this pick: " + form.text + ".", { form: form, h2h: h2h });
    return false;
  };
  try {
    if (!mk) return fail("MARKET_UNRESOLVED", "Prediction market identity is missing; mandatory qualification cannot be performed.");
    if (marginMarket) {
      const mi = typeof ihLast5EvaluateMargin === "function" ? ihLast5EvaluateMargin(p, mk) : null;
      if (!mi || !mi.info || !mi.info.pickTeam) return fail("SIDE_UNRESOLVED", "Winner/handicap pick cannot be mapped to Team A or Team B.");
      const team = mi.info.pickTeam, line = Number(mi.info.line || 0);
      if (!Number.isFinite(line)) return fail("LINE_INVALID", "Winner/handicap line is invalid.");
      if (!Number.isFinite(ihLast5CutoffMs())) return fail("CUTOFF_UNAVAILABLE", "Prediction cutoff is invalid; historical results cannot be trusted.");
      if (AppState && AppState.context && AppState.context.data && AppState.context.data.h2hIncomplete) return fail("H2H_PROVIDER_INCOMPLETE", "The historical provider response was incomplete; partial H2H data cannot qualify this prediction.", { providerCoverage: AppState.context.data.h2hIncomplete });
      return settle(ihLast5MarginQualification(ihLast5H2HMargins(), line, team, true), ihLast5MarginFormCheck(team, line));
    }
    if (!direction) return fail("PICK_DIRECTION_UNRESOLVED", "A total-market prediction must resolve to OVER or UNDER; unresolved pick direction cannot bypass mandatory qualification.");
    if (!(ihStrictFinite(p.line) && Number(p.line) > 0)) return fail("LINE_INVALID", "A finite positive executable market line is required.");
    if (p.displayLineUsed != null && String(p.displayLineUsed).trim() !== "") {
      const displayLine = Number(p.displayLineUsed);
      if (!Number.isFinite(displayLine) || Math.abs(displayLine - Number(p.line)) > 1e-7) return fail("LINE_MISMATCH", "The qualification line differs from the line shown to the user.");
    }
    const league = String(p.league || ihLast5LeagueKey() || "");
    const eligibility = typeof getLeagueMarketEligibility === "function" ? getLeagueMarketEligibility(league, mk) : null;
    if (!eligibility || eligibility.playable !== true) return fail("MARKET_NOT_ELIGIBLE", String(eligibility && eligibility.reason || "Market is not verified for this league."));
    if (!Number.isFinite(ihLast5CutoffMs())) return fail("CUTOFF_UNAVAILABLE", "Prediction cutoff is invalid; historical results cannot be trusted.");
    if (AppState && AppState.context && AppState.context.data && AppState.context.data.h2hIncomplete) return fail("H2H_PROVIDER_INCOMPLETE", "The historical provider response was incomplete; partial H2H data cannot qualify this prediction.", { providerCoverage: AppState.context.data.h2hIncomplete });
    const same = mk === "winner_total" ? "ft" : mk;
    return settle(ihLast5H2HQualification(ihLast5H2H(same), Number(p.line), direction), ihLast5FormCheck(same, Number(p.line), direction));
  } catch (e) {
    return fail("GATE_EXECUTION_ERROR", String(e && e.message || e || "Unknown error; fail-closed."));
  }
}
/* the price of each pick at its own line; without a price, or when the price does not pay, it is NO PLAY (shared/price-rule.js) */
const IH_PRICE_FIELD = { ft: "ftMarket", p1: "p1Market", team_a: "teamAMarket", team_b: "teamBMarket", handicap: "handicapMarket" };
function ihPricePass(picks) {
  const v = window.__ihSportyVerifiedEvent, stash = window.__ihLineStash || {}; if (!Array.isArray(picks)) return 0; const mine = !!v && String(v.fixture) === String(byIdOf("fixtureSelect"));
  const e = mine ? Object.keys(stash).map((k) => stash[k]).filter((x) => x && x.lines && String(x.eventId) === String(v.eventId)).sort((a, b) => b.at - a.at)[0] : null; let n = 0;
  picks.forEach((p) => {
    if (!p || typeof p !== "object") return; const mk = String(p.marketKey || "").toLowerCase(), rec = e ? e.lines[IH_PRICE_FIELD[mk]] : null, ln = p.line == null ? NaN : Number(p.line), side = String(p.side || "").toUpperCase();
    const row = !rec || !Number.isFinite(ln) ? null : Math.abs(Number(rec.line) - ln) < 1e-6 ? rec : (rec.ladder || []).find((x) => Math.abs(Number(x.line) - ln) < 1e-6);
    const out = !row ? null : mk === "handicap" ? (side === "TEAM_A" ? row.outcomeA : row.outcomeB) : side === "OVER" ? "12" : side === "UNDER" ? "13" : null;
    p.paid = out == null ? null : PriceRule.of(e.prices, row.marketId || rec.marketId, row.specifier, out);
    const opp = !row ? null : mk === "handicap" ? (side === "TEAM_A" ? row.outcomeB : row.outcomeA) : side === "OVER" ? "13" : side === "UNDER" ? "12" : null, id = row && (row.marketId || rec.marketId), src = row && PriceReceipt.from(e.from, id, row.specifier) || {};
    p.priceReceipt = PriceReceipt.keep(p.priceReceipt, { marketKey: mk, side: p.side, line: p.line, price: p.paid, oppositePrice: opp == null ? null : PriceRule.of(e.prices, id, row.specifier, opp), book: src.book, quoteAt: src.at || e && e.at, marketId: id, specifier: row && row.specifier, outcomeId: out, eventId: e && e.eventId, mainLine: row ? row === rec : null, reason: !Number.isFinite(ln) ? "LINE_MISSING" : !rec ? "MARKET_NOT_IN_STASH" : !row ? "LINE_NOT_IN_LADDER" : out == null ? "SIDE_UNKNOWN" : "PRICE_NOT_PUBLISHED" });
    const push = Number(p.pushProbability) || 0, c = Number(p.winProbability) / Math.max(1e-9, 1 - push);
    if (p.pick === "NO PLAY" || p.pick === "LINE UNAVAILABLE" || p.noPlay === true) return; const why = PriceRule.stops(c, p.paid); if (!why) return;
    p.blockedPick = p.blockedPick || p.pick; forcePickNoPlayWithNote(p, why); p.noPlay = true; p.status = "NO PLAY"; n++;
  });
  return n;
}
function byIdOf(id) { const x = document.getElementById(id); return x && x.value || ""; }
window.ihLast5 = { check: ihLast5Check, applyGate: ihLast5ApplyGate, h2h: ihLast5H2H, h2hMargins: ihLast5H2HMargins, qualification: ihLast5H2HQualification, config: IH_LAST5 };
 
 
 
 
 
 
 
 
 
 
 

 
 
 
 
 
 
 
 
 
 
 
 
 
 
 




var IH_H2H_Q_IDS = ["aQ1H2H", "bQ1H2H", "aQ2H2H", "bQ2H2H", "aQ3H2H", "bQ3H2H", "aQ4H2H", "bQ4H2H", "hqH2H", "lqH2H"];
