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
if (!Number.isFinite(value) || (mk==="winner" ? (Math.abs(value)>200 || Math.abs(value-Math.round(value))>1e-6) : (value<0 || value>400))) return;
            if(reversed&&mk==="winner") value=-value;
            const stamp=Date.parse(m.settledAt),prior=ev.markets[mk];
            if(!prior||stamp>Number(prior.stamp||0)) ev.markets[mk]={value,stamp,settledAt:m.settledAt,sourceBatchId:bid};
            else if(stamp===Number(prior.stamp||0)&&Math.abs(Number(prior.value)-value)>0.01) ev.conflict=true;
          });
          changedEvents.add(eventKey);
          if(!cp.eligibleBatchIds[batchId]){cp.eligibleBatchIds[batchId]=1;cp.eligibleBatches=(Number(cp.eligibleBatches)||0)+1;}
          processed.set(batchId,bid);
        }
        changedEvents.forEach(eventKey=>{
          const ev=cp.events[eventKey], takeBack=()=>{ const id="learner:"+cyrb53(eventKey); delete store.games[id]; ownFacts.delete(id); removedFacts.add(id); };
          if(!ev||ev.conflict){exclude("SETTLEMENT_OR_IDENTITY_CONFLICT",eventKey);takeBack();return;}
          const built=histEventRow(ev); if(!built.row){ev.lastRecoveryReason=built.reason;takeBack();return;}
          const row=built.row, gameId="learner:"+cyrb53(eventKey); row.id=gameId;
          const normA="learner:"+histNorm(ev.teamA).replace(/[^a-z0-9]+/g,"_");
          const normB="learner:"+histNorm(ev.teamB).replace(/[^a-z0-9]+/g,"_");
          store.teams[normA]=ev.teamA; store.teams[normB]=ev.teamB; row.h=row.homeKnown?(ev.roleA==="home"?normA:normB):normA; row.a=row.homeKnown?(ev.roleA==="home"?normB:normA):normB;
          store.games[gameId]=row; ownFacts.add(gameId); removedFacts.delete(gameId); touchedFacts.add(gameId); ev.lastRecoveryReason=null;
        });
        chunkNo++;
        if (chunkNo%10===0) {
        cp.processedMap=Object.fromEntries(processed); cp.processed=batches.filter((x)=>x&&processed.get(histBatchId(x))===histBatchKey(x)).length; cp.pending=Math.max(0,batches.length-cp.processed); cp.verifiedEvents=Object.keys(cp.events).length;
        cp.recoveredGames=Object.keys(store.games).filter(id=>id.indexOf("learner:")===0&&store.games[id]&&store.games[id].sourceProvenance==="verified-pregame-ledger").length;
        cp.lastProcessedAt=nowMs(); cp.status="running";
        store.factDiagnostics={recoveryVersion:3,ledgerBatches:cp.sourceRecords,ledgerEligibleBatches:cp.eligibleBatches||0,ledgerEvents:cp.verifiedEvents||0,ledgerGamesAdded:cp.recoveredGames||0,
          marginBlockedRecords:cp.marginBlockedRecords||0,rejectedUnverifiedIdentity:cp.exclusionReasons.EVENT_IDENTITY_UNVERIFIED||0,rejectedPostKick:(cp.exclusionReasons.POST_KICKOFF_CAPTURE||0),
          excluded:cp.excluded||0,exclusionReasons:cp.exclusionReasons||{},recoveryProcessed:cp.processed,recoveryTotal:cp.sourceRecords,
          recoveryPending:Math.max(0,cp.sourceRecords-cp.processed),recoveryPercent:cp.sourceRecords?Math.min(99,Math.floor(100*cp.processed/cp.sourceRecords)):0,
          recoveryStatus:"RUNNING",recoveryAt:cp.lastProcessedAt,backfillPersistence: "saved with the team results"};
        const persist= touchedFacts.size||removedFacts.size?await writeOwnFacts():"no new team-result rows in this batch";
        store.factDiagnostics.backfillPersistence=persist;
        if(/in-memory only/.test(String(persist))) throw new Error("The recovered games could not be saved; they are tried again.");
        touchedFacts.clear();
        await kvSet(HIST_RECOVERY_KEY,cp);
        window.__ihOmegaHistoricalRecoveryState=histRecoverySummary(cp); FB=null;
        try { refreshUi(true); } catch (_e) {}
        }
        await new Promise((r)=>setTimeout(r,30));
      }
      if(pending.length && store){
      cp.processedMap=Object.fromEntries(processed);cp.sourceRecords=batches.length;cp.processed=batches.filter((x)=>x&&processed.get(histBatchId(x))===histBatchKey(x)).length;cp.pending=Math.max(0,batches.length-cp.processed);
      cp.verifiedEvents=Object.keys(cp.events).length;cp.recoveredGames=Object.keys(store.games).filter(id=>id.indexOf("learner:")===0&&store.games[id]&&store.games[id].sourceProvenance==="verified-pregame-ledger").length;
      cp.status=cp.pending===0?"complete":"partial";cp.completedAt=cp.pending===0?nowMs():null;
      store.factDiagnostics=Object.assign({},store.factDiagnostics||{}, {recoveryStatus:cp.status.toUpperCase(),recoveryProcessed:cp.processed,recoveryTotal:cp.sourceRecords,recoveryPending:cp.pending,
        recoveryPercent:cp.sourceRecords?Math.min(100,Math.floor(100*cp.processed/cp.sourceRecords)):0,recoveryCompletedAt:cp.completedAt||null,ledgerBatches:cp.sourceRecords,ledgerEligibleBatches:cp.eligibleBatches||0,ledgerEvents:cp.verifiedEvents||0,ledgerGamesAdded:cp.recoveredGames||0,marginBlockedRecords:cp.marginBlockedRecords||0,excluded:cp.excluded||0,exclusionReasons:cp.exclusionReasons||{}});
      const persist=await writeOwnFacts();store.factDiagnostics.backfillPersistence=persist; if(/in-memory only/.test(String(persist))) throw new Error("The recovered games could not be saved; they are tried again."); await kvSet(HIST_RECOVERY_KEY,cp);
      }
      if(!pending.length){
        cp.processed=batches.filter((x)=>x&&processed.get(histBatchId(x))===histBatchKey(x)).length;cp.pending=Math.max(0,batches.length-cp.processed);
        cp.status=cp.pending===0?"complete":"partial"; if(cp.pending===0&&!cp.completedAt) cp.completedAt=nowMs();
        try{ const st2=histStoreRead(); const fd=st2&&st2.factDiagnostics; if(fd&&String(fd.recoveryStatus||"").toUpperCase()==="RUNNING"){ st2.factDiagnostics=Object.assign({},fd,{recoveryStatus:cp.status.toUpperCase(),recoveryProcessed:cp.processed,recoveryTotal:batches.length,recoveryPending:cp.pending,recoveryPercent:batches.length?Math.min(100,Math.floor(100*cp.processed/batches.length)):100,recoveryCompletedAt:cp.completedAt||null}); await histStoreWrite(st2); FB=null; } }catch(_fd){}
        await kvSet(HIST_RECOVERY_KEY,cp);
      }
      window.__ihOmegaHistoricalRecoveryState=histRecoverySummary(cp);
      if(pending.length){ FB=null; try { loadFacts(true); } catch (_e) {} }
      return cp;
    })().catch(async e=>{
      const cp=await kvGet(HIST_RECOVERY_KEY)||{};cp.pendingBeforeRun=0;cp.status="error";cp.lastError=String(e&&e.message||e).slice(0,240);cp.lastErrorAt=nowMs();await kvSet(HIST_RECOVERY_KEY,cp);window.__ihOmegaHistoricalRecoveryState=histRecoverySummary(cp);return cp;
    }).finally(()=>{histRecoveryBusy=false;histRecoveryPromise=null;});
    return histRecoveryPromise;
  }

   
  const AL = () => { try { return window.ihALGetState ? window.ihALGetState() : null; } catch (_e) { return null; } };
  const BR = () => window.__ihALBridge || {};
  function alReady() { const st = AL(); return !!(st && Array.isArray(st.batches) && st.dbStatus && st.dbStatus !== "opening"); }

   
  /* Design: An era is one version of the formula. What is learned from picks belongs to the version that made them (window.ihOwnFormula), so a new version
     starts with nothing learned, and a change elsewhere in the page starts no new era. */
  function checkEra() {
    const last = S.eras[S.eras.length - 1]; if (last && last.sig === IHFormula.ID) return false;
    S.eraNo = (Number(S.eraNo) || S.eras.length) + 1;
    S.eras.push({ id: "E" + S.eraNo, sig: IHFormula.ID, at: nowMs(), diffs: last ? [(last.fns ? "an engine without a version number" : "formula " + last.sig) + " became formula " + IHFormula.ID] : [] }); S.eras = S.eras.slice(-8); S.lab.lastSig = "";
    log((last ? "NEW FORMULA " : "First formula recorded: ") + IHFormula.ID + ". Settings are learned again from its own picks; the record keeps every pick."); save(); return true;
  }

  function allRowsRaw() { const st = AL(); const out = []; if (!st) return out; st.batches.forEach((b) => { if (!b || !Array.isArray(b.markets)) return; b.markets.forEach((m) => { if (m) out.push({ b, m }); }); }); return out; }
  /* Design: What is learned from finished picks counts for the formula that made them: only picks of the formula that plays now are tested. */
  function ownRowsRaw() { return allRowsRaw().filter(({ m }) => window.ihOwnFormula(m)); }
  function latestPerEventMarket(rows) { const hasL = (m) => (window.ihALHasLine ? window.ihALHasLine(m) : m && m.line != null); const by = new Map(); rows.forEach((r) => { const k = String(r.b.eventKey) + "|" + r.m.marketKey; const prev = by.get(k); const cap = r.b.capturedAtMs || 0; const hl = hasL(r.m), hp = prev ? hasL(prev.m) : false; if (!prev || (hl && !hp) || (hl === hp && cap > (prev.b.capturedAtMs || 0))) by.set(k, r); }); return Array.from(by.values()); }
  function settledAnyCount() { let n = 0; allRowsRaw().forEach((r) => { if (r.m.result && r.m.actualValue != null) n++; }); return n; }
   
  function labRows() {
    const raw = ownRowsRaw().filter(({ b, m }) => {
      if (!SUP.has(String(m.marketKey || "").toLowerCase())) return false;
      if (!fin(b.eventDateMs) || !fin(b.capturedAtMs) || !(b.capturedAtMs < b.eventDateMs)) return false;
      if (!b.eventDateVerified || !b.eventIdVerified || b.eventIdentityVerified === false || b.homeAwayReversedWarning) return false;
      if (!histCompetition(b).id) return false;
      if (!fin(m.line) || !fin(m.actualValue) || !(fin(m.baseProjection) || fin(m.projection))) return false;
      if (!fin(m.thresholdUsed) && !fin(m.baseThreshold)) return false;
      if (!m.settledAt || !Number.isFinite(Date.parse(m.settledAt))) return false;
      if (!/^(WIN|LOSS|PUSH)$/i.test(String(m.result || ""))) return false;
      const g = String(m.gateClass || "");
      return g === "PLAY" || g === "THRESHOLD_BLOCK";
    });
    const rows = latestPerEventMarket(raw).map(({ b, m }) => {
      const mk = String(m.marketKey).toLowerCase();
      const p0 = fin(m.projection) ? Number(m.projection) : Number(m.baseProjection) + (Number(m.appliedCorrection) || 0);
      const thr = fin(m.thresholdUsed) ? Number(m.thresholdUsed) : Number(m.baseThreshold);
      const played = String(m.gateClass) === "PLAY" && String(m.decision || "PLAY").toUpperCase() !== "NO PLAY";
      const baseRes = /^(WIN|LOSS|PUSH)$/i.test(String(m.result || "")) ? String(m.result).toUpperCase() : null;
      return { b, m, mk, t: b.eventDateMs, cap: b.capturedAtMs, line: Number(m.line), p0, thr, actual: Number(m.actualValue), played,
        baseRes, teamA: b.teamAName, teamB: b.teamBName, roleA: b.roleA,
        league: b.league, competitionId: String(histCompetition(b).id) };
    });
    rows.sort((a, c) => a.t - c.t);
    return rows;
  }
