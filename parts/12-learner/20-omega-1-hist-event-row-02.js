/* PART of index.html. Inside installIHOmega, piece 1 of 12. */

    const settled = (b && Array.isArray(b.markets) ? b.markets : []).map((m) => [
      String(m && m.marketKey || "").toLowerCase(), m && m.actualValue != null ? Number(m.actualValue) : null,
      m && m.settledAt || null, String(m && m.result || "").toUpperCase()
    ]).sort((a, c) => String(a[0]).localeCompare(String(c[0])));
    return histBatchId(b) + ":" + cyrb53(JSON.stringify(settled));
  }
  function histRecoverySummary(cp) {
    cp = cp || {};
    return { recoveryVersion: 3, status: String(cp.status || "starting").toUpperCase(), sourceRecords: Number(cp.sourceRecords) || 0,
      processed: Number(cp.processed) || 0, pending: Number(cp.pending) || 0, eligibleBatches: Number(cp.eligibleBatches) || 0,
      verifiedEvents: Number(cp.verifiedEvents) || 0, recoveredGames: Number(cp.recoveredGames) || 0,
      marginBlockedRecords: Number(cp.marginBlockedRecords) || 0, excluded: Number(cp.excluded) || 0,
      exclusionReasons: cp.exclusionReasons || {}, lastProcessedAt: Number(cp.lastProcessedAt) || 0,
      completedAt: Number(cp.completedAt) || 0, lastError: cp.lastError || null };
  }
  function histFixtureMeta(b) { return b && b.fixtureMeta && typeof b.fixtureMeta === "object" ? b.fixtureMeta : {}; }
  function histCompetition(b) {
    const f = histFixtureMeta(b), c = f.competition || f.comp || f.tournament || f.uniqueTournament || {};
    return { id: f.competitionId || f.competitionID || f.competition_id || f.tournamentId || f.uniqueTournamentId || c.id || c.uid || c.competitionId || (b && (b.competitionId || b.competitionID || b.competition_id || b.tournamentId)) || null,
      name: f.competitionName || f.tournamentName || c.name || f.leagueName || (b && (b.competitionName || b.tournamentName)) || null,
      seasonId: f.seasonId || f.seasonCode || (f.season && (f.season.id || f.season.code)) || (b && (b.seasonId || b.seasonCode)) || null };
  }
  function histStoreRead() {
    let raw = ""; try { raw = (window.ihDurable && window.ihDurable.getBig("IH_TEAM_RESULTS_V1")) || localStorage.getItem("IH_TEAM_RESULTS_V1") || ""; } catch (_e) {}
    try { const o = JSON.parse(raw || "{}"); if (o && typeof o === "object" && !Array.isArray(o)) { if (!o.games || typeof o.games !== "object" || Array.isArray(o.games)) o.games = {}; if (!o.teams || typeof o.teams !== "object" || Array.isArray(o.teams)) o.teams = {}; return o; } } catch (_e) {}
    return { games: {}, teams: {} };
  }
   
  async function histStoreWrite(store) {
    try { return await histStoreWriteRaw(store); } finally {}
  }
  async function histStoreWriteRaw(store) {
    const packed = JSON.stringify(store);
    let queued = false;
    try { if (window.ihDurable && typeof window.ihDurable.setBig === "function") queued = window.ihDurable.setBig("IH_TEAM_RESULTS_V1", packed) === true; } catch (_e) {}
    if (queued && window.ihDurable && typeof window.ihDurable.flush === "function") {
      try { await window.ihDurable.flush(); return "IndexedDB"; } catch (_e) {}
    }
    try { localStorage.setItem("IH_TEAM_RESULTS_V1", packed); return "localStorage fallback"; }
    catch (_e) { return "in-memory only; persistent write failed"; }
  }
  function histEventRow(ev) {
    const get = (k) => ev.markets && ev.markets[k] ? Number(ev.markets[k].value) : null;
    let scoreA = get("team_a"), scoreB = get("team_b"), scoreSource = "verified-team-totals";
    const total = get("ft"), signedMarginA = get("winner");
    if ((!histValidScore(scoreA) || !histValidScore(scoreB)) && histValidTotal(total) && histValidMargin(signedMarginA)) {
      const x = (total + signedMarginA) / 2, y = (total - signedMarginA) / 2;
      if (histValidScore(x) && histValidScore(y)) { scoreA = x; scoreB = y; scoreSource = "verified-total-plus-team-A-margin"; }
    }
    if (!histValidScore(scoreA) || !histValidScore(scoreB)) return { row: null, reason: "NO_VERIFIED_TEAM_SCORE_PAIR" };
    if (histValidTotal(total) && histValidMargin(signedMarginA)) {
      const x = (total + signedMarginA) / 2, y = (total - signedMarginA) / 2;
      if (histValidScore(x) && histValidScore(y) && (Math.abs(x-scoreA)>0.01 || Math.abs(y-scoreB)>0.01)) return { row: null, reason: "FT_SCORE_RECONCILIATION_CONFLICT" };
    }
    const teamAName = String(ev.teamA || "").trim(), teamBName = String(ev.teamB || "").trim();
    const a=histNorm(teamAName), b=histNorm(teamBName); if(!a || !b || a===b) return {row:null,reason:"TEAM_IDENTITY_CONFLICT"};
    let roleA = ev.roleA === "home" || ev.roleA === "away" ? ev.roleA : "";
    const fm = ev.fixtureMeta || {};
    if (!roleA) {
      const home = histNorm(fm.homeTeam || fm.homeTeamName || (fm.home && (fm.home.name || fm.home.displayName)) || "");
      const away = histNorm(fm.awayTeam || fm.awayTeamName || (fm.away && (fm.away.name || fm.away.displayName)) || "");
      if (home && away && home !== away) roleA = a===home && b===away ? "home" : a===away && b===home ? "away" : "";
    }
    const teamAId="learner:"+a.replace(/[^a-z0-9]+/g,"_");
    const teamBId="learner:"+b.replace(/[^a-z0-9]+/g,"_");
    const homeKnown=!!roleA, homeIsA=roleA==="home";
    const homeId=homeKnown ? (homeIsA?teamAId:teamBId) : teamAId;
    const awayId=homeKnown ? (homeIsA?teamBId:teamAId) : teamBId;
    const orient=(x,y)=>x==null||y==null?{h:null,a:null}:{h:homeKnown?(homeIsA?x:y):x,a:homeKnown?(homeIsA?y:x):y};
    const validPair=(k1,k2)=>histValidScore(get(k1))&&histValidScore(get(k2))?orient(get(k1),get(k2)):{h:null,a:null};
    let h1=validPair("h1_team_a","h1_team_b"), h2=validPair("h2_team_a","h2_team_b");
    const expectedH=homeKnown?(homeIsA?scoreA:scoreB):scoreA, expectedA=homeKnown?(homeIsA?scoreB:scoreA):scoreB;
    if(h1.h!=null && (h1.h>expectedH || h1.a>expectedA)) h1={h:null,a:null};
    if(h2.h!=null && (h2.h>expectedH || h2.a>expectedA)) h2={h:null,a:null};
    if(h1.h!=null && h2.h!=null && (Math.abs(h1.h+h2.h-expectedH)>0.01 || Math.abs(h1.a+h2.a-expectedA)>0.01)) h2={h:null,a:null};
    const q = [1,2,3,4].map((n)=>validPair("q"+n+"_team_a","q"+n+"_team_b"));
    q.forEach((pair)=>{if(pair.h!=null&&(pair.h>expectedH||pair.a>expectedA)){pair.h=null;pair.a=null;}});
     
    if(q[0].h!=null&&q[1].h!=null&&h1.h!=null&&(Math.abs(q[0].h+q[1].h-h1.h)>0.01||Math.abs(q[0].a+q[1].a-h1.a)>0.01)){q[0]={h:null,a:null};q[1]={h:null,a:null};}
    if(q[2].h!=null&&q[3].h!=null&&h2.h!=null&&(Math.abs(q[2].h+q[3].h-h2.h)>0.01||Math.abs(q[2].a+q[3].a-h2.a)>0.01)){q[2]={h:null,a:null};q[3]={h:null,a:null};}
    if(q.every(x=>x.h!=null&&x.a!=null) && (Math.abs(q.reduce((z,x)=>z+x.h,0)-expectedH)>0.01 || Math.abs(q.reduce((z,x)=>z+x.a,0)-expectedA)>0.01)) { for(let i=0;i<4;i++) q[i]={h:null,a:null}; }
    const rp=3;
    const h = expectedH, aw = expectedA;
    const c = ev.competition || {};
    const h1A=h1.h==null?null:(homeKnown?(homeIsA?h1.h:h1.a):h1.h), h1B=h1.h==null?null:(homeKnown?(homeIsA?h1.a:h1.h):h1.a);
    const h2A=h2.h==null?null:(homeKnown?(homeIsA?h2.h:h2.a):h2.h), h2B=h2.h==null?null:(homeKnown?(homeIsA?h2.a:h2.h):h2.a);
    const qA=q.map(x=>x.h==null?null:(homeKnown?(homeIsA?x.h:x.a):x.h)), qB=q.map(x=>x.h==null?null:(homeKnown?(homeIsA?x.a:x.h):x.a));
    const row={t:Math.floor(Number(ev.eventDateMs)/1000),ut:ev.league,h:homeId,a:awayId,hr:h,ar:aw,
      eventId:String(ev.eventId),competitionId:c.id==null?null:String(c.id),competitionName:c.name||null,seasonId:c.seasonId==null?null:String(c.seasonId),
      sourceProvenance:"verified-pregame-ledger",sourceBatches:(ev.sourceBatchIds||[]).slice(-20),roleA:roleA||"unknown",homeKnown,
      h1h:h1.h,h1a:h1.a,h2h:h2.h,h2a:h2.a,q1h:q[0].h,q1a:q[0].a,q2h:q[1].h,q2a:q[1].a,q3h:q[2].h,q3a:q[2].a,q4h:q[3].h,q4a:q[3].a,
      teamScores:{[teamAId]:{ft:[scoreA,scoreB],h1:h1A==null?null:[h1A,h1B],h2:h2A==null?null:[h2A,h2B],q1:qA[0]==null?null:[qA[0],qB[0]],q2:qA[1]==null?null:[qA[1],qB[1]],q3:qA[2]==null?null:[qA[2],qB[2]],q4:qA[3]==null?null:[qA[3],qB[3]]},
        [teamBId]:{ft:[scoreB,scoreA],h1:h1A==null?null:[h1B,h1A],h2:h2A==null?null:[h2B,h2A],q1:qA[0]==null?null:[qB[0],qA[0]],q2:qA[1]==null?null:[qB[1],qA[1]],q3:qA[2]==null?null:[qB[2],qA[2]],q4:qA[3]==null?null:[qB[3],qA[3]]}},hp:[],ap:[],rp:rp,fr:false,ot:false,src:scoreSource,
      eventIdentityVerified:true,finalScoreVerified:true,periodDataStatus:[h1.h!=null?"H1":"H1_MISSING",h2.h!=null?"H2":"H2_MISSING"].concat(q.map((x,i)=>x.h!=null?"Q"+(i+1):"Q"+(i+1)+"_MISSING"))};
    if(!Number.isFinite(row.t)||row.t<=0) return {row:null,reason:"INVALID_EVENT_DATE"};
    return {row,reason:null};
  }
