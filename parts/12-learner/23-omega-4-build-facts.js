/* PART of index.html. Inside installIHOmega, piece 4 of 12. */

  function ihStartFinishTendency(rows) {
    const fin = v => ihStrictFinite(v);
    const wilson = (w, n, z) => {
      if (!n) return [0, 1];
      const p = w / n, d = 1 + z * z / n, c = p + z * z / (2 * n), sd = z * Math.sqrt(Math.max(0, p * (1 - p) / n + z * z / (4 * n * n)));
      return [Math.max(0, (c - sd) / d), Math.min(1, (c + sd) / d)];
    };
    let roleA = ""; /* where team A plays, in the game looked at now */
    const tendOf = (row, side, mk) => {
    const m = row.features || row, sd = /team_a$/.test(mk) ? "TEAM A" : /team_b$/.test(mk) ? "TEAM B" : String(side || "").toUpperCase();
      const picked = sd === "TEAM A" ? "A" : sd === "TEAM B" ? "B" : roleA !== "home" && roleA !== "away" ? "" : sd === "HOME" ? (roleA === "home" ? "A" : "B") : sd === "AWAY" ? (roleA === "home" ? "B" : "A") : "";
if (picked === "A") return String(m.startFinishA || "unknown");
if (picked === "B") return String(m.startFinishB || "unknown");
      return "unknown";
    };
    const out = { summary: null, findings: [] };
    const list = Array.isArray(rows) ? rows : [];
    const buckets = {};
    let totalRows = 0, tendRows = 0;
    list.forEach(r => {
      const m = r && r.m ? r.m : null;
      if (!r || !m) return;
      const res = String(m.result || "").toUpperCase();
      if (res !== "WIN" && res !== "LOSS") return;
      if (!fin(r.line) || !fin(r.actual)) return;
      totalRows++;
      const side = String(m.side || "?").toUpperCase();
      const lg = String(r.league || "?").toLowerCase();
      const mk = String(r.mk || "").toLowerCase();
      roleA = r.roleA;
      const tend = tendOf(m, side, mk);
      if (tend !== "fast-start" && tend !== "strong-finish" && tend !== "balanced") return;
      tendRows++;
      const key = lg + "|" + mk + "|" + tend;
      const b = buckets[key] = buckets[key] || { key: key, n: 0, wins: 0, errSum: 0 };
      b.n++;
      if (res === "WIN") b.wins++;
      if (fin(r.p0) && fin(r.actual)) b.errSum += Math.abs(Number(r.p0) - Number(r.actual));
    });
    if (!totalRows) return out;
    const segs = Object.keys(buckets).map(k => {
      const b = buckets[k];
      return { key: k, n: b.n, wins: b.wins, winRate: b.wins / b.n, low: wilson(b.wins, b.n, 1.28)[0], high: wilson(b.wins, b.n, 1.28)[1], avgErr: b.errSum / b.n };
    });
    const notable = segs.filter(s => s.n >= 5).sort((a, b) => Math.abs(b.winRate - 0.5) - Math.abs(a.winRate - 0.5)).slice(0, 3);
    out.summary = { totalRows: totalRows, tendencyCoverage: totalRows ? +(tendRows / totalRows).toFixed(3) : 0, at: (new Date).toISOString() };
    notable.forEach(s => {
      if (s.winRate > 0.45 && s.winRate < 0.55) return;
      out.findings.push({
        sev: s.n >= 8 && (s.winRate >= 0.65 || s.winRate <= 0.35) ? "MED" : "INFO",
        id: "tendency-" + s.key,
        title: "Tendency " + s.key + ": " + s.wins + "W in " + s.n + " (" + Math.round(s.winRate * 100) + "%)",
        detail: "Picks on " + s.key.split("|").pop() + " teams " + (s.winRate >= 0.55 ? "settle better" : "settle worse") + " in this bucket (avg projection error " + s.avgErr.toFixed(2) + " goals). Descriptive only.",
        fix: ""
      });
    });
    return out;
  }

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

  const TEAM_STOP = new Set(["hc", "ihc", "hk", "hf", "ik", "if", "sc", "sk", "fc", "cd", "ud", "ac", "as", "hockey", "ishockey", "eishockey", "club", "de", "del", "la", "le", "les", "el", "los", "the", "of", "and", "y", "e", "team", "women", "w"]);
  const TEAM_SYN = { prague: "praha", praga: "praha", wien: "vienna", tel: "tel", roma: "rome", milano: "milan", napoli: "naples", munchen: "munich", jackjumpers: "jackjumpers", "jack": "jack" };
  /* Words that make another club of the same name: a second team, a youth team, a school. */
  const OTHER_CLUB_WORD = /^(state|tech|central|southern|northern|eastern|western|north|south|east|west|ii|iii|junior|juniors|jr|u\d\d)$/;
  const otherClub = (a, b) => Array.from(a).some((x) => !b.has(x) && OTHER_CLUB_WORD.test(x)) || Array.from(b).some((x) => !a.has(x) && OTHER_CLUB_WORD.test(x));
  function canonToks(n) { return n.split(" ").map((x) => TEAM_SYN[x] || x).filter((x) => x.length > 1 && !TEAM_STOP.has(x)); }
  function canonIndex(F) {
    if (F.canonIdx) return F.canonIdx;
    const exact = new Map(), list = [];
    F.nameToId.forEach((ids, nm) => { const toks = canonToks(nm); if (!toks.length) return; const key = toks.join(" ").replace(/ /g, ""); if (!exact.has(key)) exact.set(key, []); ids.forEach((id) => exact.get(key).push(id)); list.push({ toks: new Set(toks), key, ids }); });
    return (F.canonIdx = { exact, list });
  }
  const mostGames = (F, ids, competitionId) => { let best = null, bc = -1; ids.forEach((id) => { const indexes=F.byTeam.get(id)||[]; const c=competitionId?indexes.filter(i=>String(F.games[i]&&F.games[i].competitionId||"")===String(competitionId)).length:indexes.length; if (c > bc) { bc = c; best = id; } }); return bc>0?best:null; };
  window.ihOmegaRefreshFacts = function () { FB = null; try { const F = loadFacts(true); S.unresolved = {}; return { games: F.games.length, teams: F.byTeam.size, sources: F.sourceCounts, diagnostics: F.diagnostics }; } catch (e) { return { games: 0, teams: 0, error: String(e && e.message || e) }; } };
  function resolveTeam(name, competitionId) {
    const F = loadFacts(); const n = norm(name); if (!n || !competitionId) return null;
    const validIds=(ids)=>Array.from(new Set(ids||[])).filter(id=>mostGames(F,[id],competitionId));
    if (S.alias[n] && F.byTeam.has(S.alias[n]) && validIds([S.alias[n]]).length) return S.alias[n];
    const ex = F.nameToId.get(n); if (ex && ex.length) { const matches=validIds(ex); return matches.length===1?matches[0]:mostGames(F,matches,competitionId); }
    F.rtCache = F.rtCache || new Map(); const cacheKey=n+"|COMP:"+String(competitionId);
    if (F.rtCache.has(cacheKey)) { const hit = F.rtCache.get(cacheKey); if (hit && validIds([hit]).length) return hit; if(!hit){S.unresolved[n] = (S.unresolved[n] || 0) + 1; return null;} }
    const found = (() => {
      const CI = canonIndex(F), toks = canonToks(n); if (!toks.length) return null;
      const key = toks.join(" ").replace(/ /g, "");
      const eq = CI.exact.get(key); if (eq && eq.length) { const matches=validIds(eq); return matches.length===1?matches[0]:mostGames(F,matches,competitionId); }
       
      const tset = new Set(toks), cands = [];
      CI.list.forEach((c) => { if (otherClub(tset, c.toks)) return; const small = tset.size <= c.toks.size ? tset : c.toks, big = tset.size <= c.toks.size ? c.toks : tset; let all = true; small.forEach((x) => { if (!big.has(x)) all = false; }); if (!all) return; const lone = small.size === 1 ? Array.from(small)[0] : ""; if (small.size === 1 && lone.length < 4) return; if (small.size >= 2 || (F.byTeam.get(mostGames(F, c.ids, competitionId)) || []).filter(i=>String(F.games[i]&&F.games[i].competitionId||"")===String(competitionId)).length >= 3) cands.push(c); });
      if (cands.length === 1) { const matches=validIds(cands[0].ids); return matches.length===1?matches[0]:mostGames(F,matches,competitionId); }
      if (cands.length > 1) { const ids = []; cands.forEach((c) => c.ids.forEach((id) => ids.push(id))); const withGames = validIds(ids); const uniq = Array.from(new Set(withGames)); if (uniq.length === 1) return uniq[0]; }
       
      let best = null, bs = 0, second = 0;
      CI.list.forEach((c) => { if (otherClub(tset, c.toks)) return; let inter = 0; tset.forEach((x) => { if (c.toks.has(x)) inter++; }); const jac = inter / (tset.size + c.toks.size - inter); if (jac > bs) { second = bs; bs = jac; best = c.ids; } else if (jac > second) second = jac; });
      if (best && bs >= 0.5 && bs - second >= 0.15) { const matches=validIds(best); return matches.length===1?matches[0]:mostGames(F,matches,competitionId); }
      return null;
    })();
    F.rtCache.set(cacheKey, found || null);
    if (found) { S.alias[n] = found; delete S.unresolved[n]; return found; }
    S.unresolved[n] = (S.unresolved[n] || 0) + 1; return null;
  }
  const upper = (arr, v) => { let lo = 0, hi = arr.length; while (lo < hi) { const mid = (lo + hi) >> 1; if (arr[mid] < v) lo = mid + 1; else hi = mid; } return lo; };
  /* LOCKED INPUT leagueBase: owner order, do not change. */
  function leagueBase(ut, cn, tMs, competitionId) {
    const F=loadFacts(); if(!competitionId)return null; let n=0,sum=0,sumSq=0,homeDiff=0,homeN=0;
    for(const g of F.games){if(g.ut!==ut||String(g.competitionId||"")!==String(competitionId)||!(g.t<tMs))continue;const c=g.c&&g.c[cn];if(!c)continue;const total=Number(c[0])+Number(c[1]);if(!Number.isFinite(total))continue;n++;sum+=total;sumSq+=total*total;if(g.homeKnown!==false){homeDiff+=Number(c[0])-Number(c[1]);homeN++;}}
    if(n<25)return null;const mTot=sum/n,varTot=Math.max(1,sumSq/n-mTot*mTot);
    return {n,mu:sum/(2*n),muTot:mTot,sdTot:Math.sqrt(varTot),ha:homeN?homeDiff/(2*homeN):0};
  }
  /* END LOCKED INPUT */
  const MCOMP = { p1: "q1", ft: "ft", h1: "h1", h2: "h2", q1: "q1", q2: "q2", q3: "q3", q4: "q4", team_a: "ft", team_b: "ft", h1_team_a: "h1", h1_team_b: "h1", q1_team_a: "q1", q1_team_b: "q1", winner: "ft", handicap: "ft" };
   
  function fixtureUt(idA, idB, asOf, competitionId) {
    if(!competitionId)return null;const F=loadFacts(),counts=new Map();
    [idA,idB].forEach(id=>{const indexes=F.byTeam.get(id)||[],ts=F.teamTs.get(id)||[];for(let j=upper(ts,asOf+1)-1,c=0;j>=0&&c<30;j--){const g=F.games[indexes[j]];if(String(g.competitionId||"")!==String(competitionId))continue;c++;counts.set(g.ut,(counts.get(g.ut)||0)+1);}});
    let ut=null,best=0;counts.forEach((n,k)=>{if(n>best){best=n;ut=k;}});return ut;
  }
