/* PART of index.html. */
function pollLiveGameClocks() {
  if (_liveClockPollPromise) return _liveClockPollPromise;
   
  const mine = _liveClockPollPromise = _pollLiveGameClocksImpl().finally(() => {
    if (_liveClockPollPromise === mine) _liveClockPollPromise = null;
  });
  return mine;
}
/* Design: the raid never waits for a check of the live games that was already running (it may hang or be old): that one is put aside and a new one starts */
function freshLiveGameClocks() { _liveClockPollPromise = null; _liveClockPollInFlight = false; return pollLiveGameClocks(); }
 
async function _pollLiveGameClocksImpl() {
  if (_liveClockPollInFlight) return;
  _liveClockPollInFlight = true;
   
  if (_liveClockPollAbort) {
    try { _liveClockPollAbort.abort(); } catch (_eAbort) {}
  }
  const mine = _liveClockPollAbort = (typeof AbortController !== "undefined") ? new AbortController() : { signal: {} }, aside = () => !!mine.signal.aborted; /* put aside: it writes nothing any more */
   
  try {
  const byLeague = pendingTrackedEventIdsByLeague();
   
  if (!byLeague.size) {
     
    if (g_liveGameStatus.size) {
      g_liveGameStatus.clear();
      renderTrackedPicks();
    }
    return;
  }
  let didChange = false;
   
  await Promise.all([...byLeague].map(async ([league, eventIds]) => {
     
    if (!(window.isIceHockeyLeague && window.isIceHockeyLeague(league))) return;
     
    try {
      const _pool = ihRdLimiter(IH_RD_FETCH_POOL), events = (await Promise.all(Array.from(eventIds).map((id) => _pool(() => ihLiveFetchHockeyEvents([id]))))).flat();
      if (!events.length || aside()) return;
      events.forEach((ev) => {
        const eid = String(ev.id || "");
        if (!eventIds.has(eid)) return;
        try {
        const comp = ev?.competitions?.[0];
        if (!comp) return;
         
