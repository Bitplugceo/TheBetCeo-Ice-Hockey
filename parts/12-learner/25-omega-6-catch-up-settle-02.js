/* PART of index.html. Inside installIHOmega, piece 6 of 12. */
  let lastStoreGuard = 0;
  function storageGuard(force) {
    if (!force && nowMs() - lastStoreGuard < 10 * 60000) return; lastStoreGuard = nowMs();
    try { if (typeof window.ihLsChars === "function" && window.ihLsChars() * 2 > 3.6 * 1048576) { const freed = window.ihFreeStorage(); S.storageFreed = (S.storageFreed || 0) + freed; log("Storage steward freed " + (freed * 2 / 1048576).toFixed(2) + " MB of browser storage."); save(); } } catch (_e) {}
  }

  const IH_WAITING_GAMES_KV_KEY = "ihWaitingGamesSnapshotV3";
  let ihWaitingGamesCache = null;
  async function ihWaitingGamesSave(snap) {
    return await kvSet(IH_WAITING_GAMES_KV_KEY, snap);
  }
  async function ihWaitingGamesLoad() {
    try {
      const o = await kvGet(IH_WAITING_GAMES_KV_KEY);
      if (o && typeof o === "object" && Number(o.v) === 3 && Array.isArray(o.games)) return o;
    } catch (_eKv) {}
    return null;
  }
  function ihWaitingGamesCapture() {
    try { if (typeof alReady === "function" && !alReady()) return null; } catch (_eR) {}
    const st = AL();
    const batches = st && Array.isArray(st.batches) ? st.batches : [];
const lim = nowMs() - SETTLE_GRACE_MS;
    const byEv = new Map;
    batches.forEach(b => {
      if (!b || !b.eventId || !fin(b.eventDateMs) || b.eventDateMs >= lim || !Array.isArray(b.markets)) return;
      if (!b.markets.some(m => m && !m.result)) return;
      const k = norm(b.league) + ":" + String(b.eventId);
      let ev = byEv.get(k);
      if (!ev) {
        ev = {
          i: String(b.eventId),
          l: norm(b.league),
          n: String(b.league || ""),
          a: String(b.teamAName || ""),
          b: String(b.teamBName || ""),
          t: Number(b.eventDateMs) || 0,
          m: []
        };
        byEv.set(k, ev);
      }
      if (!ev.a && b.teamAName) ev.a = String(b.teamAName);
      if (!ev.b && b.teamBName) ev.b = String(b.teamBName);
      if (!ev.t && b.eventDateMs) ev.t = Number(b.eventDateMs) || 0;
      b.markets.forEach(m => {
        if (!m || m.result) return;
        const mk2 = String(m.marketKey || "");
        const ln2 = m.line != null && Number.isFinite(Number(m.line)) ? Number(m.line) : null;
if (ev.m.some(x => x && x.k === mk2 && x.ln === ln2 && String(x.pk || "").toUpperCase() === String(m.pick || "").toUpperCase())) return;
        ev.m.push({
          k: mk2,
          ln: ln2,
          pk: String(m.pick || ""),
          op: m.originalPick && String(m.originalPick).toUpperCase() !== String(m.pick || "").toUpperCase() ? String(m.originalPick).toUpperCase() : "",
          g: m.confidence ? String(m.confidence) : "",
          av: null,
          r: ""
        });
      });
    });
    if (!byEv.size) return null;
    const games = Array.from(byEv.values()).sort((x, y) => x.t - y.t);
    return { v: 3, at: nowMs(), games: games };
  }
  window.ihWaitingGamesRecapture = async function() {
    try {
      ihWaitingGamesEnabled = true;
try { if (typeof alReady === "function" && !alReady()) return "the records are not loaded yet; the list stays as it is"; } catch (_eR) {}
const snap = ihWaitingGamesCapture();
      if (!snap) {
        ihWaitingGamesCache = { v: 1, at: nowMs(), games: [], cleared: true };
        await ihWaitingGamesSave(ihWaitingGamesCache);
        ihRenderWaitingGames(true);
        return "nothing waiting right now";
      }
      await ihWaitingGamesSave(snap);
      ihWaitingGamesCache = snap;
      ihRenderWaitingGames(true);
      return "captured " + snap.games.reduce((n, g) => n + (g.m || []).length, 0) + " waiting record(s) across " + snap.games.length + " game(s)";
    } catch (e) {
      return "capture failed: " + String(e && e.message || e);
    }
  };
  window.ihWaitingGamesClear = async function() {
    try {
      ihWaitingGamesEnabled = false;
      ihWaitingGamesCache = { v: 1, at: nowMs(), games: [], cleared: true };
      await ihWaitingGamesSave(ihWaitingGamesCache);
      ihRenderWaitingGames(true);
      return "cleared";
    } catch (e) {
      return "clear failed: " + String(e && e.message || e);
    }
  };
  let ihWaitingGamesRowsHtml = "";
  let ihWaitingGamesRowsKey = "";
