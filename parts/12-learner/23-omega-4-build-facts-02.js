/* PART of index.html. Inside installIHOmega, piece 4 of 12. */
  function factLeague(v) {
    const rawLeague = String(v || "unknown").trim();
    try { if (typeof normalizeLeagueKey === "function") { const k = normalizeLeagueKey(rawLeague); if (k) return String(k).toLowerCase().trim(); } } catch (_e) {}
    return rawLeague.toLowerCase().replace(/[^a-z0-9]+/g, "_").replace(/^_+|_+$/g, "") || "unknown";
  }
  let FB = null;  function loadFacts(force) {
    if (FB && !force && FB.checkedAt && Date.now() - FB.checkedAt < 5000) return FB;
    let raw = "", key = "";
    try {
      raw = (window.ihDurable && window.ihDurable.getBig("IH_TEAM_RESULTS_V1")) || localStorage.getItem("IH_TEAM_RESULTS_V1") || "";
      const learnerState = window.ihALGetState && window.ihALGetState();
      const ledgerBatches = learnerState && Array.isArray(learnerState.batches) ? learnerState.batches : [];
      const ledgerSettled = ledgerBatches.reduce((n, b) => n + (b.markets || []).filter((m) => m && m.actualValue != null && m.settledAt).length, 0);
      const ledgerLatest = ledgerBatches.reduce((n, b) => Math.max(n, Number(b.capturedAtMs) || 0, ...(b.markets || []).map((m) => Date.parse(m && m.settledAt) || 0)), 0);
      key = raw.length + ":" + raw.slice(-40) + "|L:" + ledgerBatches.length + ":" + ledgerSettled + ":" + ledgerLatest;
    } catch (_e) {}
    if (FB && !force && FB.key === key) { FB.checkedAt = Date.now(); return FB; }
    let store = {};
    try { store = JSON.parse(raw || "{}") || {}; } catch (_e) { store = {}; }
    if (!store.games || typeof store.games !== "object" || Array.isArray(store.games)) store.games = {}; if (!store.teams || typeof store.teams !== "object" || Array.isArray(store.teams)) store.teams = {};
    const recovery = store.factDiagnostics || {};
    try { const cp = window.__ihOmegaHistoricalRecoveryState || null; if (cp) Object.assign(recovery, cp); } catch (_e) {}
    store.factDiagnostics = recovery;
    { const __fb = (FB = buildFacts(store, key)); try { __fb.checkedAt = Date.now(); } catch (_e) {} return __fb; }
  }
  function buildFacts(store, key) {
    const games = [], rawTeamNames = store.teams || {}, teamNames = {}, byTeam = new Map(), nameToId = new Map(), uts = new Map();
    const teamId = (id) => {
      const rawId = String(id == null ? "" : id), name = norm(rawTeamNames[rawId] || "");
      const canonical = name && name.length >= 4 ? "name:" + name : rawId;
      if (name) teamNames[canonical] = rawTeamNames[rawId];
      return canonical;
    };
    const comp = (g) => {
      const hp = g.hp || [], ap = g.ap || [], ok = (v) => v != null && Number.isFinite(Number(v));
      const isTwoHalves = Number(g.rp || g.regPeriods || 0) === 2 || (hp.length === 2 && ap.length === 2);
      const c = { ft: ok(g.hr) && ok(g.ar) ? [Number(g.hr), Number(g.ar)] : null };
      const pair = (i, j) => { const idx = j == null ? [i] : [i, j]; return idx.every((x) => ok(hp[x]) && ok(ap[x])) ? [idx.reduce((s, x) => s + Number(hp[x]), 0), idx.reduce((s, x) => s + Number(ap[x]), 0)] : null; };
      c.h1 = ok(g.h1h) && ok(g.h1a) ? [Number(g.h1h), Number(g.h1a)] : (isTwoHalves ? pair(0) : pair(0, 1));
      c.h2 = ok(g.h2h) && ok(g.h2a) ? [Number(g.h2h), Number(g.h2a)] : (isTwoHalves ? pair(1) : pair(2, 3));
      c.q1 = ok(g.q1h) && ok(g.q1a) ? [Number(g.q1h), Number(g.q1a)] : (isTwoHalves ? null : pair(0));
      c.q2 = ok(g.q2h) && ok(g.q2a) ? [Number(g.q2h), Number(g.q2a)] : (isTwoHalves ? null : pair(1));
      c.q3 = ok(g.q3h) && ok(g.q3a) ? [Number(g.q3h), Number(g.q3a)] : (isTwoHalves ? null : pair(2));
      c.q4 = ok(g.q4h) && ok(g.q4a) ? [Number(g.q4h), Number(g.q4a)] : (isTwoHalves ? null : pair(3));
      return c;
    };
    const seenGames = new Set();
    Object.keys(store.games || {}).forEach((id) => {
      const g = store.games[id]; if (!g || !g.t || g.fr) return;
      const h = teamId(g.h), a = teamId(g.a);
      const t = Number(g.t) * 1000, ut = factLeague(g.utn || g.league || g.ut || "?");
      const teamScores = {};
      if (g.teamScores && typeof g.teamScores === "object") Object.keys(g.teamScores).forEach((rawTeamId) => { teamScores[teamId(rawTeamId)] = g.teamScores[rawTeamId]; });
      const rec = { id, t, ut, competitionId: g.competitionId == null ? null : String(g.competitionId), competitionName: g.competitionName || null, seasonId: g.seasonId == null ? null : String(g.seasonId), source: g.src || "existing-store", h, a, ot: !!g.ot, homeKnown: g.homeKnown !== false, teamScores, c: comp(g) };
      if (!rec.c.ft) return;
       
      const scorePair = [[h, rec.c.ft[0]], [a, rec.c.ft[1]]].sort((x, y) => String(x[0]).localeCompare(String(y[0])));
      const dupKey = g.eventId
        ? [ut, "competition", String(g.competitionId || "UNVERIFIED"), "event", String(g.eventId)].join("|")
        : [Math.floor(t / 86400000), ut, "competition", String(g.competitionId || "UNVERIFIED"),
          String(g.seasonId || "UNKNOWN_SEASON"), scorePair[0][0], scorePair[0][1], scorePair[1][0], scorePair[1][1]].join("|");
      if (seenGames.has(dupKey)) return; seenGames.add(dupKey);
      games.push(rec);
    });
    games.sort((x, y) => x.t - y.t);
    Object.keys(teamNames).forEach((id) => { const n = norm(teamNames[id]); if (!n) return; if (!nameToId.has(n)) nameToId.set(n, []); nameToId.get(n).push(id); });
    games.forEach((g, i) => { [g.h, g.a].forEach((id) => { if (!byTeam.has(id)) byTeam.set(id, []); byTeam.get(id).push(i); }); if (!uts.has(g.ut)) uts.set(g.ut, []); uts.get(g.ut).push(i); });
    const teamTs = new Map(); byTeam.forEach((l, id) => teamTs.set(id, l.map((i) => games[i].t)));
     
    const pref = new Map();
    uts.forEach((idxs, ut) => {
      const P = { ts: idxs.map((i) => games[i].t), idxs, comps: {} };
      ["ft", "h1", "h2", "q1", "q2", "q3", "q4"].forEach((cn) => {
        const n = [0], sp = [0], st = [0], qt = [0], sd = [0], haN = [0];
        idxs.forEach((i) => { const c = games[i].c[cn], known = games[i].homeKnown !== false; if (c) { n.push(n[n.length - 1] + 1); sp.push(sp[sp.length - 1] + c[0] + c[1]); st.push(st[st.length - 1] + c[0] + c[1]); qt.push(qt[qt.length - 1] + (c[0] + c[1]) * (c[0] + c[1])); sd.push(sd[sd.length - 1] + (known ? c[0] - c[1] : 0)); haN.push(haN[haN.length - 1] + (known ? 1 : 0)); } else { n.push(n[n.length - 1]); sp.push(sp[sp.length - 1]); st.push(st[st.length - 1]); qt.push(qt[qt.length - 1]); sd.push(sd[sd.length - 1]); haN.push(haN[haN.length - 1]); } });
        P.comps[cn] = { n, sp, st, qt, sd, haN };
      });
      pref.set(ut, P);
    });
    const sourceCounts = {}, competitionCounts = {}, missingCompetitionIdentity = { count: 0, byLeague: {} };
    games.forEach((g) => { const src = String((store.games[g.id] && store.games[g.id].src) || "existing-store"); sourceCounts[src] = (sourceCounts[src] || 0) + 1; const ck = g.competitionId || "UNVERIFIED_COMPETITION"; competitionCounts[ck] = (competitionCounts[ck] || 0) + 1; if (!g.competitionId) { missingCompetitionIdentity.count++; missingCompetitionIdentity.byLeague[g.ut] = (missingCompetitionIdentity.byLeague[g.ut] || 0) + 1; } });
    return { key, games, byTeam, teamTs, nameToId, teamNames, uts, pref, sourceCounts, competitionCounts, missingCompetitionIdentity,
      diagnostics: store.factDiagnostics || { baseGames: games.length, qxGames: 0, ledgerGamesAdded: 0 }, builtAt: nowMs() };
  }

