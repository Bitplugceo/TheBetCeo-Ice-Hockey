/* PART of index.html. */
 
 

 
 
 
 




 
 

 
 

 
 
 
 
 

 
 
 
 

 
 
 

 
 
 
 
 











function ihCollapsePicksToEventObservations(picks) {
  const groups = new Map();
   
  (Array.isArray(picks) ? picks : []).forEach((pick, index) => {
    const outcome = ihTrackerPickOutcome(pick);
    if (outcome !== "win" && outcome !== "loss") return;
     
    const directEventId = [
      pick?.eventId,
      pick?.snapshot?.fixtureMeta?.eventId,
      pick?.fixtureMeta?.eventId,
      pick?.fixtureId,
      pick?.gameId,
      pick?.sportyEventId].map((value) => value == null ? "" : String(value).trim()).find(Boolean);
const noId = !directEventId || /^(?:unmatched|unknown|noevent|null|undefined)$/i.test(directEventId), startMs = ihParseEventTimeMs(pick?.eventDate || pick?.fixtureMeta?.eventDate || pick?.snapshot?.fixtureMeta?.eventDate);
const eventKey = noId ? "__independent_pick__" + String(pick?.pickId || pick?.id || index) : [ typeof normalizeLeagueKey === "function" ? normalizeLeagueKey(pick?.league || "") : String(pick?.league || ""), Number.isFinite(startMs) ? new Date(startMs).toISOString().slice(0, 10) : "", directEventId ].join("|");
    const ts = Date.parse(pick?.createdAt || "");
     
    if (!groups.has(eventKey)) {
      groups.set(eventKey, { eventKey, wins: 0, pickCount: 0, firstTs: Number.isFinite(ts) ? ts : 0, lastTs: Number.isFinite(ts) ? ts : 0, firstIndex: index });
    }
    const event = groups.get(eventKey);
    event.wins += outcome === "win" ? 1 : 0;
    event.pickCount++;
     
    if (Number.isFinite(ts)) {
      event.firstTs = event.firstTs ? Math.min(event.firstTs, ts) : ts;
      event.lastTs = Math.max(event.lastTs, ts);
    }
  });
   
  return Array.from(groups.values())
    .filter((event) => event.pickCount > 0)
    .map((event) => ({ ...event, winFraction: event.wins / event.pickCount, ts: event.lastTs || event.firstTs || 0 }))
    .sort((a, b) => a.ts - b.ts || a.firstIndex - b.firstIndex);
}

 
 
function ihMeanEventWinFraction(events) {
  if (!Array.isArray(events) || !events.length) return NaN;
  return events.reduce((sum, event) => sum + Number(event.winFraction), 0) / events.length;
}

 
 
function ihEventMeanStandardError(events) {
  if (!Array.isArray(events) || events.length < 2) return NaN;
  const mean = ihMeanEventWinFraction(events);
  const variance = events.reduce((sum, event) => sum + Math.pow(Number(event.winFraction) - mean, 2), 0) / (events.length - 1);
  return Math.sqrt(Math.max(0, variance) / events.length);
}
