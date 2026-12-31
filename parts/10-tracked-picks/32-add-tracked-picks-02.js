/* PART of index.html. */
      engineDebug("addTrackedPicks: new pick matches an already-archived pick, save blocked to avoid duplicate", {
        market: p.marketKey,
        eventId: p.eventId,
        line: p.line,
        archivedResult: archived[archivedIdx]?.resultStatus || null,
        archivedSettledAt: archived[archivedIdx]?.settledAt || null,
      });
      return;
    }
    /* Design: One row per game, market, side and line: the first one stays, and an auto pick stays auto. A different side or
       line is a new prediction. */
    /* the bookmaker moved its line: the pick made first stays the one that counts, a later run writes no second row */
    if (!p.isShadow && ihOnePick.firstPick([p.eventId], p.marketKey)) { engineDebug("addTrackedPicks: this game and market already has its pick, the new line is not written", { market: p.marketKey, eventId: p.eventId, line: p.line }); return; }
    const _slot = ihSameBetSlot(p);
    if (_slot && [...current, ...archived].some((x) => ihSameBetSlot(x) === _slot)) {
      engineDebug("addTrackedPicks: same prediction already tracked (" + (p.auto === true ? "your pick" : "AUTO pick") + " holds it), not written twice", { market: p.marketKey, eventId: p.eventId, line: p.line });
      return;
    }
    /* made at or after the start of the game: no prediction any more */
    const _made = new Date(p.createdAt).getTime(), _go = new Date(p.eventDate).getTime();
    if (_made > 0 && _go > 0 && _made >= _go) return;
if (!(_made > 0) || !(_go > 0) && !(String(p.eventDate || "").trim() === "" && (!p.eventId || /^manual/i.test(String(p.eventId))))) {
engineDebug("addTrackedPicks: start time not known, not kept", { market: p.marketKey, eventId: p.eventId });
return;
}
    current.unshift(p);
    changed = true;
  });
  let persistencePromise = null;
  if (changed) persistencePromise = saveTrackedPicks(current);
  renderTrackedPicks();
  if (persistencePromise) await persistencePromise;
  return changed;
}

 
 
 
 



function ihCoerceSeasonType(v) {
  if (v == null || v === "") return null;
  const n = Number(v);
  return n === 1 || n === 2 || n === 3 ? n : null;
}
