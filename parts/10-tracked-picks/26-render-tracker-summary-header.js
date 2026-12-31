/* PART of index.html. */

 
 

function ihSyncRetryIfNeeded() {
  if (!g_ihSyncRetryNeeded && !g_ihTrackerSyncError) return;
  if (g_ihSyncRetryTimer) { clearTimeout(g_ihSyncRetryTimer); g_ihSyncRetryTimer = null;
}
g_ihSyncRetryTimer = setTimeout(() => {
g_ihSyncRetryTimer = null;
Promise.resolve(flushTrackerSave()).catch(() => {});
}, 0);
}
 
/* Design: what the counters and the list of open picks are made of, as one short text. As long as it is the same, they are not worked out again. */
let g_ihLookMemo = null;
function ihTrackerLook() {
  const st = AppState.tracker.state || {}, parts = [];
  [st.activePicks, st.archivedPicks].forEach((list) => { parts.push("#"); (Array.isArray(list) ? list : []).forEach((p) => { if (p) parts.push([p.resultStatus, p.engineResultStatus, p.actualScore, p.updatedAt, p.settledAt, p.manualSettledAt, p.manualReopenedAt, p.settlementSource, p.movedAt, p.nowOff, p.auto, p.league, p.eventId, p.eventDate, p.createdAt, p.homeTeam, p.awayTeam, p.marketKey, p.side, p.line, p.openLine, p.pickId, p.signature].join("|")); }); });
  const deleted = Array.isArray(st.deletedSignatures) ? st.deletedSignatures : [];
  const look = ihTrackerHash53(parts.join("\n")) + ":" + parts.length + ":" + deleted.length + ":" + (g_deletedSigLock ? g_deletedSigLock.size : 0) + ":" + (g_ihTk3ServerTomb ? g_ihTk3ServerTomb.size : 0), slot = Math.floor(Date.now() / 3e5);
  if (!g_ihLookMemo || g_ihLookMemo.look !== look || g_ihLookMemo.slot !== slot) g_ihLookMemo = { look, slot };
  return g_ihLookMemo;
}
function ihTrackerSummarySnapshot() {
  const kept = ihTrackerLook();
  /* NO PLAY at the line of now: not an open pick */
  const isPending = (p) => !(p && p.nowOff === true) && !ihTrackerPickOutcome(p) && ["", "pending"].includes(String(p?.resultStatus || "").toLowerCase());
  if (!kept.sum) { const pool = getCanonicalTrackedPicksPool(); kept.sum = { rec: ihTrackerRecord(pool), receipts: PriceReceipt.words(pool), total: pool.length, open: pool.filter(isPending) }; }
  const { rec, receipts, total, open: pendingPicks } = kept.sum;
   
  const live = pendingPicks.filter(
    (p) => p?.eventId && typeof g_liveGameStatus !== "undefined" && g_liveGameStatus && g_liveGameStatus.has(p.eventId),
  ).length;
  const waiting = pendingPicks.filter((p) => !TableView.onPage(safeParseDate(p.eventDate) || safeParseDate(p.createdAt))).length;
  return { ...rec, receipts, total, pending: pendingPicks.length - waiting, waiting, live };
}
 
TableView.asking(() => { ihRenderTrackerSummaryHeader(); if (window.__rvRepaint) window.__rvRepaint(); });
function ihRenderTrackerSummaryHeader() {
   
  try {
    const summaryEl = document.getElementById("trackerSummary");
    if (!summaryEl) return null;
    let el = document.getElementById("trackerSummaryCounts");
     
    if (!el) {
      summaryEl.innerHTML = '<span id="trackerSummaryCounts"></span>' + ihSrcFilterHtml();
      el = document.getElementById("trackerSummaryCounts");
    }
    const s = ihTrackerSummarySnapshot();
     
    /* the small battery in Engine Health: the share of won picks, from ten results on */
    const _n = s.wins + s.losses, _wrap = document.getElementById("engineHealthBatteryWrap"), _fill = document.getElementById("enginePerfFill"), _pct = document.getElementById("enginePerfPct"), _rate = _n >= 10 ? Math.round(100 * s.wins / _n) : 0;
    if (_wrap) _wrap.style.display = _n >= 10 ? "" : "none"; if (_fill) _fill.style.width = _rate + "%"; if (_pct) _pct.textContent = _n >= 10 ? _rate + "%" : "NaN";
    el.textContent = TableView.counts(s) + (s.receipts || "") +
      (g_ihTrackerSyncError ? ` • ⚠ server sync: ${g_ihTrackerSyncError.msg}` : "");
    return s;
  } catch (_eHdr) {
    return null;
  }
}
