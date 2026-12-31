/* PART of index.html. */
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
