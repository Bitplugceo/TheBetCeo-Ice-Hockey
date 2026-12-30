/* PART of index.html. Inside installIHGODSupervisor, piece 1 of 2. */
 
(function installIHGODSupervisor(){
  "use strict";
  if (window.__ihGODSupervisorInstalled) return;
  window.__ihGODSupervisorInstalled = true;
  const KEY = "IH_GOD_AUTONOMY_V1";
  /* Design: 120 settled games per league and market, never pooled across leagues; every setting is tried and the winner
     must also win on the newest games. */
  const MIN_EVENTS = 120, MIN_HOLDOUT = 36, MIN_SELECTED_HOLD = 15, MIN_SELECTED_TRAIN = 25, MIN_BASE_HOLD = 12;
  const MULTIPLIERS = Array.from({length:66},(_,i)=>Math.round((0.70+i*0.01)*100)/100);
  const now = () => Date.now();
  const safe = (v) => String(v == null ? "" : v).replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
  const num = v => v == null || v === "" || !Number.isFinite(Number(v)) ? null : Number(v);
  const norm = v => { try { return typeof normalizeLeagueKey === "function" ? String(normalizeLeagueKey(v)||"").toLowerCase() : String(v||"").toLowerCase().replace(/[^a-z0-9]+/g,"_").replace(/^_+|_+$/g,""); } catch(_e) { return String(v||"").toLowerCase().replace(/[^a-z0-9]+/g,"_"); } };
  const defaults = () => ({v:1,createdAt:now(),lastScanAt:0,lastSettleAt:0,lastResearchAt:0,inventory:{},scopes:{},changes:[],canaries:[],excluded:{},status:"BOOTING",errors:[],stats:{scans:0,eventsSeen:0,eligibleRows:0,scopeTests:0,promotions:0,demotions:0,rollbacks:0}});
  let S = (()=>{try{const x=JSON.parse(localStorage.getItem(KEY)||"null");if(x&&x.v===1)return Object.assign(defaults(),x,{stats:Object.assign(defaults().stats,x.stats||{})});}catch(_e){}return defaults();})();
  function save(){try{S.changes=(S.changes||[]).slice(-800);S.canaries=(S.canaries||[]).slice(-400);S.errors=(S.errors||[]).slice(-30);localStorage.setItem(KEY,JSON.stringify(S));}catch(_e){try{S.changes=(S.changes||[]).slice(-100);localStorage.setItem(KEY,JSON.stringify(S));}catch(_e2){}}}
  /* Design: A setting that was proven with another formula says nothing about this one, so with a new formula every setting starts again at its normal value. */
  if(S.formula!==IHFormula.ID){
    Object.keys(S.scopedThresholdMultipliers||{}).forEach((k,i)=>S.changes.unshift({id:"GOD-FORMULA-"+now().toString(36)+"-"+i,at:new Date().toISOString(),type:"NEW_FORMULA",scope:k,oldValue:S.scopedThresholdMultipliers[k],newValue:1,evidence:null,reason:"The formula is new (" + IHFormula.ID + "). This setting was proven with the old one, so it starts again."}));
    (S.canaries||[]).forEach(c=>{if(c&&c.status==="WATCHING"){c.status="NEW_FORMULA";c.closedAt=now();}});
    S.scopedThresholdMultipliers={};S.scopes={};S.formula=IHFormula.ID;save();
  }
  function pushError(where,e){S.errors.unshift({at:now(),where,error:String(e&&e.message||e).slice(0,300)});S.errors=S.errors.slice(0,30);}
  function stateAL(){try{return window.ihALGetState?window.ihALGetState():null;}catch(_e){return null;}}
  function stateOmega(){try{return window.ihOmega&&window.ihOmega.state?window.ihOmega.state():null;}catch(_e){return null;}}
  function compId(b){const f=b&&b.fixtureMeta||{},c=f.competition||f.comp||f.tournament||f.uniqueTournament||{};const v=f.competitionId||f.competitionID||f.competition_id||f.tournamentId||f.uniqueTournamentId||c.id||c.uid||c.competitionId||b&&b.competitionId||null;return v==null?"":String(v);}
  function pregameVerified(b){return !!(b&&num(b.eventDateMs)&&num(b.capturedAtMs)&&b.capturedAtMs<b.eventDateMs&&b.eventDateVerified&&b.eventIdVerified&&b.eventIdentityVerified!==false&&!b.homeAwayReversedWarning&&b.eventId);}
  function validSettled(m){return !!(m&&m.settledAt&&Number.isFinite(Date.parse(m.settledAt))&&num(m.actualValue)!=null&&/^(WIN|LOSS|PUSH)$/i.test(String(m.result||"")));}
  function marketRows(){const al=stateAL(),bs=al&&Array.isArray(al.batches)?al.batches:[],out=[];bs.forEach(b=>(b.markets||[]).forEach(m=>out.push({b,m})));return {batches:bs,rows:out};}
  function wilsonLow(w,n){if(!n)return 0;const z=1.96,p=w/n,d=1+z*z/n,c=p+z*z/(2*n),s=z*Math.sqrt(p*(1-p)/n+z*z/(4*n*n));return (c-s)/d;}
  function deterministicCI(diffs, rounds){if(!diffs.length)return {mean:0,low:0,high:0,n:0};const mean=diffs.reduce((a,b)=>a+b,0)/diffs.length;let seed=0x5f3759df+diffs.length*7919;const rnd=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};const n=rounds||1000,vals=[];for(let k=0;k<n;k++){let sum=0;for(let j=0;j<diffs.length;j++)sum+=diffs[Math.floor(rnd()*diffs.length)];vals.push(sum/diffs.length);}vals.sort((a,b)=>a-b);return {mean,low:vals[Math.floor(n*.025)],high:vals[Math.floor(n*.975)],n:diffs.length};}
  function eventUtility(r, mult){const edge=Math.abs(r.edge),thr=r.kind==="probability"?0.5+(r.threshold-0.5)*mult:r.threshold*mult,selected=(r.kind==="probability"?r.prob:edge)+1e-9>=thr; if(!selected)return {selected:false,u:0};return {selected:true,u:ihLineScore(r.result)||0};}
  function inventory(data){
    const al=stateAL()||{},bs=data.batches,rows=data.rows,seen=new Set(),byMarket=Object.create(null),byLeague=Object.create(null),byGate=Object.create(null),byComp=Object.create(null),excluded={pregame:0,identity:0,unsettled:0,missingLine:0,missingThreshold:0,missingEdge:0,unknownCompetition:0};
    rows.forEach(({b,m})=>{
      const mk=String(m.marketKey||"unknown").toLowerCase(),lg=norm(b.league)||"unknown";byMarket[mk]=(byMarket[mk]||0)+1;byLeague[lg]=(byLeague[lg]||0)+1;byGate[m.gateClass||m.decision||"UNKNOWN"]=(byGate[m.gateClass||m.decision||"UNKNOWN"]||0)+1;
      const ci=compId(b)||"UNVERIFIED";byComp[ci]=(byComp[ci]||0)+1;
      if(!pregameVerified(b)){excluded.pregame++;if(!b.eventIdVerified||b.eventIdentityVerified===false||b.homeAwayReversedWarning)excluded.identity++;}
      if(!validSettled(m))excluded.unsettled++;
      if(num(m.line)==null)excluded.missingLine++;if(num(m.baseThreshold)==null)excluded.missingThreshold++;if(m.thresholdKind!=="probability"&&num(m.edge)==null)excluded.missingEdge++;
      if(!compId(b))excluded.unknownCompetition++;
      if(validSettled(m)&&pregameVerified(b))seen.add(String(b.eventKey||b.eventId)+"|"+mk);
    });
    let fact={games:null,teams:null,sources:{},competitionCounts:{},missingCompetitionIdentity:null};
    try{const f=window.ihOmega&&window.ihOmega._internals&&window.ihOmega._internals.loadFacts?window.ihOmega._internals.loadFacts(true):null;if(f)fact={games:(f.games||[]).length,teams:(f.byTeam&&f.byTeam.size)||0,sources:f.sourceCounts||{},competitionCounts:f.competitionCounts||{},missingCompetitionIdentity:f.missingCompetitionIdentity||null};}catch(_e){}
    return {at:now(),batches:bs.length,marketRows:rows.length,uniqueSettledPregameMarketEvents:seen.size,byMarket,byLeague,byGate,byCompetition:byComp,excluded,facts:fact,learner:{mode:al.mode,dbStatus:al.dbStatus,settled:al.lastTrainingSettledKeys||0,changeCount:(al.changes||[]).length,models:Object.keys(al.models||{}).length},omega:{level:(stateOmega()||{}).level,job:(stateOmega()||{}).job||null}};
  }
  function safeThresholdRows(rows){
    const map=new Map();
    rows.forEach(({b,m})=>{
      if(!pregameVerified(b)||!validSettled(m)||!window.ihOwnFormula(m))return;
      const mk=String(m.marketKey||"").toLowerCase(),gate=String(m.gateClass||"").toUpperCase();
      if(!mk||!(["PLAY","THRESHOLD_BLOCK"].includes(gate)))return;
      const kind=m.thresholdKind==="probability"?"probability":"edge";
      const edge=num(m.edge),threshold=num(m.baseThreshold),line=num(m.line),side=String(m.side||"").toUpperCase();
      const wp=num(m.winProbability!=null?m.winProbability:m.winProbabilityRaw)/* the corrected chance, the one live play is judged by */,push=num(m.pushProbability)||0;
      const prob=wp==null?null:wp/Math.max(1e-9,1-push);
      if((kind==="edge"&&edge==null)||(kind==="probability"&&prob==null)||threshold==null||threshold<=0||line==null||!side)return;
      const league=norm(b.league)||"unknown",competition=compId(b);
       
      if(!competition)return;
      const scope=league+"|COMP:"+competition+"|"+mk;
      const event=String(b.eventKey||b.eventId||"");if(!event)return;
      const r={scope,event,t:b.eventDateMs,captured:b.capturedAtMs,settled:Date.parse(m.settledAt),edge:Math.abs(edge||0),kind,prob,threshold,line,side,result:String(m.result).toUpperCase(),gate,league,competition,market:mk,teamA:b.teamAName,teamB:b.teamBName};
      const key=scope+"|"+event;const old=map.get(key);if(!old||r.captured>old.captured)map.set(key,r);
    });
    return Array.from(map.values()).sort((a,b)=>a.t-b.t);
  }
  function score(rows,mult){let u=0,n=0,w=0,l=0,p=0;const eventD=[];rows.forEach(r=>{const x=eventUtility(r,mult);if(!x.selected){eventD.push(0);return;}u+=x.u;n++;if(r.result==="WIN")w++;else if(r.result==="LOSS")l++;else p++;eventD.push(x.u);});return {units:u,selected:n,wins:w,losses:l,pushes:p,winRate:(w+l)?w/(w+l):null,eventUtility:eventD};}
  function candidateForScope(rows,currentMult){
    const N=rows.length;if(N<MIN_EVENTS)return {status:"GATHERING",n:N,required:MIN_EVENTS};
    const cut=Math.floor(N*.7),train=rows.slice(0,cut),hold=rows.slice(cut);if(hold.length<MIN_HOLDOUT)return {status:"GATHERING",n:N,holdout:hold.length,requiredHoldout:MIN_HOLDOUT};
    const baseMult=Number.isFinite(Number(currentMult))?Number(currentMult):1,baseTrain=score(train,baseMult);let best={mult:baseMult,score:baseTrain};
    const candidates=Array.from(new Set(MULTIPLIERS.concat([baseMult])));
    candidates.forEach(mult=>{const z=score(train,mult);if(z.selected>=MIN_SELECTED_TRAIN&&(z.units>best.score.units+1e-9||(Math.abs(z.units-best.score.units)<1e-9&&Math.abs(mult-baseMult)<Math.abs(best.mult-baseMult))))best={mult,score:z};});
    if(Math.abs(best.mult-baseMult)<1e-9)return {status:"KEEP",n:N,trainN:train.length,holdoutN:hold.length,current:baseMult,candidate:baseMult,note:"No training-period candidate beat the currently active scoped setting."};
    const b=score(hold,baseMult),c=score(hold,best.mult),diff=c.eventUtility.map((v,i)=>v-b.eventUtility[i]),ci=deterministicCI(diff,2000),holdoutWinLow=wilsonLow(c.wins,c.wins+c.losses);
    const enough=c.selected>=MIN_SELECTED_HOLD&&b.selected>=MIN_BASE_HOLD;
    const proven=enough&&ci.low>0.02&&ci.mean>0.03&&c.winRate>=window.IH_MIN_WIN_RATE&&holdoutWinLow>0.49;
    return {status:proven?"PROVEN":ci.mean>0?"PROMISING":"REJECTED",n:N,trainN:train.length,holdoutN:hold.length,current:baseMult,candidate:best.mult,tried:candidates.length,train:best.score,baselineHoldout:{units:b.units,selected:b.selected,wins:b.wins,losses:b.losses,winRate:b.winRate},candidateHoldout:{units:c.units,selected:c.selected,wins:c.wins,losses:c.losses,winRate:c.winRate,wilsonLow:holdoutWinLow},ci,note:proven?"Candidate beat the currently active setting on chronological unseen events; the 95% paired-bootstrap lower bound is positive.":"Insufficient or negative unseen-event evidence against the current setting; no runtime change."};
  }
  function benjaminiHochberg(items){const xs=items.slice().sort((a,b)=>a.p-b.p),m=xs.length;let q=1;for(let i=m-1;i>=0;i--){q=Math.min(q,xs[i].p*m/(i+1));xs[i].q=Math.min(1,q);}return items;}
  function pApprox(ci){if(!ci||!ci.n||ci.low<=0)return 1;const z=ci.mean/(Math.max(1e-9,(ci.high-ci.low)/3.92));return Math.max(0.0001,Math.min(1,Math.exp(-0.717*z-0.416*z*z)));}
  function processCanaries(allRows){
    const active=(S.canaries||[]).filter(c=>c&&c.status==="WATCHING");
    active.forEach(c=>{
      const sample=allRows.filter(r=>r.scope===c.scope&&Number(r.settled)>=Number(c.appliedAt)).sort((a,b)=>a.settled-b.settled);
      const unique=new Map();sample.forEach(r=>{const old=unique.get(r.event);if(!old||r.settled>old.settled)unique.set(r.event,r);});
      const rows=Array.from(unique.values());c.settledEvents=rows.length;c.checkedAt=now();
      if(rows.length<40)return;
      const diffs=rows.map(r=>eventUtility(r,Number(c.newValue)).u-eventUtility(r,Number(c.oldValue)).u);
      const ci=deterministicCI(diffs,1600);c.lastEvidence={n:rows.length,mean:ci.mean,low:ci.low,high:ci.high};
       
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
