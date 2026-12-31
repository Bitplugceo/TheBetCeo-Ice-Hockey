/* PART of index.html. Inside installIHOmega, piece 4 of 12. */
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
