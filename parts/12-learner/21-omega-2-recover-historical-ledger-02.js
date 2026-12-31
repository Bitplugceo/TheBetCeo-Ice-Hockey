/* PART of index.html. Inside installIHOmega, piece 2 of 12. */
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
   
