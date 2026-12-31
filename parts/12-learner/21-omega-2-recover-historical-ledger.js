/* PART of index.html. Inside installIHOmega, piece 2 of 12. */
  async function recoverHistoricalLedger() {
    if (histRecoveryBusy) return histRecoveryPromise;
    histRecoveryBusy=true;
    histRecoveryPromise=(async function(){
      let cp=await kvGet(HIST_RECOVERY_KEY);
      if(!cp||cp.v!==3) cp={v:3,processedMap:{},events:{},eligibleBatchIds:{},marginBlockedIds:{},excludedIds:{},sourceRecords:0,processed:0,eligibleBatches:0,verifiedEvents:0,recoveredGames:0,marginBlockedRecords:0,excluded:0,exclusionReasons:{},status:"starting",startedAt:nowMs(),lastProcessedAt:0};
      if(!cp.events||typeof cp.events!=="object") cp.events={};
      if(!cp.processedMap||typeof cp.processedMap!=="object") cp.processedMap={};
      if(!cp.eligibleBatchIds||typeof cp.eligibleBatchIds!=="object") cp.eligibleBatchIds={};
      if(!cp.marginBlockedIds||typeof cp.marginBlockedIds!=="object") cp.marginBlockedIds={};
      if(!cp.excludedIds||typeof cp.excludedIds!=="object") cp.excludedIds={};
      /* Design: games are stored without their start time in the name, so a moved start is not a second game. Games stored under the old name are renamed once. */
      if(!cp.renames){
        cp.renames=[]; const events={};
        Object.keys(cp.events).forEach(k=>{ const nk=k.split("|").slice(0,-1).join("|"), had=events[nk], ev=cp.events[k]; cp.renames.push([k,nk]); if(!had||Number(ev.eventDateMs)>Number(had.eventDateMs)) events[nk]=ev; });
        cp.events=events;
      }
      const processed=new Map(Object.entries(cp.processedMap));
      const st=AL(), batches=st&&Array.isArray(st.batches)?st.batches:[];
      cp.sourceRecords=batches.length; cp.status="running"; cp.lastError=null;
      let store=null; const touchedFacts=new Set(), ownFacts=new Set(), removedFacts=new Set();
      /* Design: only the games this job made are written, into the store as it is now, so a game saved in the meantime stays. */
      const writeOwnFacts=async()=>{ const fresh=histStoreRead(); ownFacts.forEach(id=>{ if(store.games[id]) fresh.games[id]=store.games[id]; }); removedFacts.forEach(id=>{ delete fresh.games[id]; }); Object.keys(store.teams).forEach(id=>{ if(id.indexOf("learner:")===0) fresh.teams[id]=store.teams[id]; }); fresh.factDiagnostics=store.factDiagnostics; store=fresh; return histStoreWrite(store); };
      const exclude=(reason,batchId)=>{const k=String(batchId||"unknown")+"|"+String(reason);if(cp.excludedIds[k])return;cp.excludedIds[k]=1;cp.excluded=(Number(cp.excluded)||0)+1;cp.exclusionReasons[reason]=(Number(cp.exclusionReasons[reason])||0)+1;};
      const pending=batches.filter(b=>b&&processed.get(histBatchId(b))!==histBatchKey(b));
      cp.pendingBeforeRun=pending.length;
      if(pending.length){
        store=histStoreRead();
        cp.renames.splice(0).forEach(([k,nk])=>{ const from="learner:"+cyrb53(k), id="learner:"+cyrb53(nk), row=store.games[from]; if(!row) return; delete store.games[from]; removedFacts.add(from); if(!store.games[id]||Number(row.t)>Number(store.games[id].t)){ row.id=id; store.games[id]=row; } ownFacts.add(id); });
      }
      let chunkNo=0;
      for(let start=0;start<pending.length;start+=HIST_RECOVERY_CHUNK){
        const part=pending.slice(start,start+HIST_RECOVERY_CHUNK), changedEvents=new Set();
        for(const b of part){
          const batchId=histBatchId(b), bid=histBatchKey(b); if(processed.get(batchId)===bid) continue;
          const kickoff=Number(b.eventDateMs),captured=Number(b.capturedAtMs),eventId=String(b.eventId||"");
          if(b.eventIdVerified!==true||b.eventIdentityVerified!==true||b.eventDateVerified!==true||!eventId||/^manual-/i.test(eventId)){exclude("EVENT_IDENTITY_UNVERIFIED",batchId);processed.set(batchId,bid);continue;}
          if(!Number.isFinite(kickoff)||kickoff<=0||!Number.isFinite(captured)||captured<=0){exclude("EVENT_DATE_MISSING",batchId);processed.set(batchId,bid);continue;}
          if(captured>=kickoff){exclude("POST_KICKOFF_CAPTURE",batchId);processed.set(batchId,bid);continue;}
          if(b.homeAwayReversedWarning){exclude("HOME_AWAY_IDENTITY_WARNING",batchId);processed.set(batchId,bid);continue;}
          const teamA=String(b.teamAName||"").trim(),teamB=String(b.teamBName||"").trim(),nA=histNorm(teamA),nB=histNorm(teamB);
          if(!teamA||!teamB||!nA||!nB||nA===nB){exclude("TEAM_NAMES_UNRESOLVED",batchId);processed.set(batchId,bid);continue;}
          const league=factLeague(b.league||"unknown"),comp=histCompetition(b);
          const competitionKey = comp.id != null ? "id:" + String(comp.id) : (comp.name ? "name:" + factLeague(comp.name) : "league:" + league);
          const eventKey=[league,competitionKey,eventId].join("|");
          let ev=cp.events[eventKey];
          if(!ev){ev=cp.events[eventKey]={eventId,league,eventDateMs:kickoff,teamA,teamB,teamAKey:nA,teamBKey:nB,roleA:b.roleA||"",homeTeam:b.homeTeam||"",awayTeam:b.awayTeam||"",fixtureMeta:histFixtureMeta(b),competition:comp,markets:{},sourceBatchIds:[],captures:0,conflict:false};}
          const reversed=histNorm(ev.teamA)===nB&&histNorm(ev.teamB)===nA;
          if(!reversed&&(histNorm(ev.teamA)!==nA||histNorm(ev.teamB)!==nB)){ev.conflict=true;changedEvents.add(eventKey);exclude("EVENT_IDENTITY_CONFLICT",batchId);processed.set(batchId,bid);continue;}
          const swapRole=(r)=>r==="home"?"away":r==="away"?"home":"";
          const roleFromBatch=reversed?swapRole(b.roleA):b.roleA;
          if (ev.roleA && roleFromBatch && ev.roleA !== roleFromBatch) { ev.roleA = ""; ev.roleConflict = true; } else if (!ev.roleA && !ev.roleConflict) ev.roleA = roleFromBatch || "";
          ev.captures++; if(kickoff>ev.eventDateMs) ev.eventDateMs=kickoff; if(ev.sourceBatchIds.indexOf(batchId)<0) ev.sourceBatchIds.push(batchId);
          const swapMarket=(mk)=>reversed?mk.replace(/(^|_)team_a$/,"$1team_tmp").replace(/(^|_)team_b$/,"$1team_a").replace(/(^|_)team_tmp$/,"$1team_b"):mk;
          const mRows=Array.isArray(b.markets)?b.markets:[];
          mRows.forEach(m=>{
            if(!m) return;
            const originalMk=String(m.marketKey||"").toLowerCase();
            if(String(m.gateClass||"").toUpperCase()==="MARGIN_BLOCK") { const mid=batchId+"|"+originalMk; if(!cp.marginBlockedIds[mid]){cp.marginBlockedIds[mid]=1;cp.marginBlockedRecords=(Number(cp.marginBlockedRecords)||0)+1;} }
            if (/manually settled/i.test(String(m.settlementNote || "")) || m.manualSettlement === true || m.settlementSource === "manual") {
              exclude("MANUAL_SETTLEMENT_NOT_AUTO_VERIFIED", batchId + "|" + originalMk);
              return;
            }
            if(m.actualValue==null||!m.settledAt||!Number.isFinite(Date.parse(m.settledAt))) return;
            const mk=swapMarket(originalMk);
            if(!/^(team_a|team_b|ft|p1|winner)$/.test(mk)) return;
            let value = ihStrictFinite(m.actualValue) ? Number(m.actualValue) : NaN;
