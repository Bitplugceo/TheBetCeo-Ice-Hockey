/* PART of index.html. Inside installIHGODSupervisor, piece 1 of 2. */
      if(ci.high < -0.01 && rows.length>=40){
        const applied=S.scopedThresholdMultipliers||(S.scopedThresholdMultipliers={});
        if(!(Math.abs(Number(applied[c.scope])-Number(c.newValue))<1e-9)){c.status="SUPERSEDED";c.closedAt=now();return;}
        if(Number(c.oldValue)===1)delete applied[c.scope];else applied[c.scope]=Number(c.oldValue);
        c.status="ROLLED_BACK";c.rolledBackAt=now();S.stats.rollbacks++;
        S.changes.unshift({id:"GOD-ROLLBACK-"+now().toString(36),at:new Date().toISOString(),type:"CANARY_ROLLBACK",scope:c.scope,oldValue:c.newValue,newValue:c.oldValue,evidence:c.lastEvidence,reason:"Forward canary showed statistically clear deterioration against the prior threshold; the previous setting was restored.",codeHint:"Remove the promoted overlay and retain the previous value."});
      }else if(rows.length>=120&&ci.low>0.01){c.status="PASSED";c.passedAt=now();}
      else if(rows.length>=120&&ci.mean<=0){c.status="NO_CONFIRMED_GAIN";c.closedAt=now();}
    });
  }
  function scanAndResearch(force){
    const data=marketRows(),inv=inventory(data),rows=safeThresholdRows(data.rows),groups={};
    rows.forEach(r=>(groups[r.scope]||(groups[r.scope]=[])).push(r));
    const results=[];
    Object.keys(groups).forEach(scope=>{const active=num((S.scopedThresholdMultipliers||{})[scope]);const r=candidateForScope(groups[scope],active==null?1:active);r.scope=scope;r.p=pApprox(r.ci);results.push(r);});
    const tested=results.filter(r=>r.ci && Number(r.n)>=MIN_EVENTS && Number(r.holdoutN)>=MIN_HOLDOUT);
    benjaminiHochberg(tested);
    const qMap=new Map(tested.map(r=>[r.scope,r.q]));
    results.forEach(r=>{if(r.status==="PROVEN"){r.q=qMap.get(r.scope);if(!(Number.isFinite(r.q)&&r.q<=0.05))r.status="PROMISING_MULTIPLE_TEST_CORRECTION";}});
    S.inventory=inv;S.scopes={};results.forEach(r=>S.scopes[r.scope]=r);
    S.lastScanAt=now();S.lastResearchAt=now();S.stats.scans++;S.stats.eventsSeen=rows.length;S.stats.eligibleRows=rows.length;S.stats.scopeTests=results.length;
     
    const al=stateAL();const current=al&&al.mode||"GUARD";
    if(current!=="GUARD"&&!(function(){try{return localStorage.getItem("IH_LEARNER_OWNER_OFF")==="1";}catch(_o){return false;}})()&&window.__ihALBridge&&typeof window.__ihALBridge.saveMeta==="function"){
      try{al.mode="GUARD";window.__ihALBridge.saveMeta();}catch(_e){}
    }
    const applied=S.scopedThresholdMultipliers||(S.scopedThresholdMultipliers={});
    results.filter(r=>r.status==="PROVEN"&&r.q<=0.05&&Math.abs(Number(r.candidate)-Number(applied[r.scope]||1))>=0.04).forEach(r=>{
      const old=Number(applied[r.scope]||1),next=Number(r.candidate);if(!(next>=0.70&&next<=1.35))return;
      applied[r.scope]=next;const change={id:"GOD-THR-"+now().toString(36)+"-"+Math.random().toString(36).slice(2,6),at:new Date().toISOString(),type:"SCOPED_EDGE_THRESHOLD",scope:r.scope,oldValue:old,newValue:next,evidence:{n:r.n,trainN:r.trainN,holdoutN:r.holdoutN,baseline:r.baselineHoldout,candidate:r.candidateHoldout,pairedBootstrap:r.ci,qValue:r.q},reason:r.note,rollbackAvailable:true,codeHint:"Copy this exact scope multiplier into IH_GOD_HARDCODED_SCOPED_THRESHOLDS."};
      S.changes.unshift(change);S.canaries.unshift({changeId:change.id,scope:r.scope,oldValue:old,newValue:next,appliedAt:now(),status:"WATCHING",settledEvents:0,checkedEvents:0});if(next<old)S.stats.promotions++;else S.stats.demotions++;
    });
    processCanaries(rows);
    S.changes=S.changes.slice(0,800);S.canaries=S.canaries.slice(0,400);S.status=rows.length?"AUTONOMOUS · EVIDENCE GATED":"WAITING · no settled rows with a line and a stored threshold yet";save();
    return {inventory:inv,scopes:results};
  }
