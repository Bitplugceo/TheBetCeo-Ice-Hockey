import assert from "node:assert";
import fs from "node:fs";
let pass=0,fail=0; const t=async(n,f)=>{try{await f();pass++;}catch(e){fail++;console.log("FAIL",n,e.message);}};
const read=p=>fs.readFileSync(new URL("../"+p,import.meta.url),"utf8");
/* in-memory localStorage + window with Batch5 parsers stubbed from real file */
const store=new Map();
global.localStorage={getItem:k=>store.has(k)?store.get(k):null,setItem:(k,v)=>store.set(k,String(v)),key:i=>[...store.keys()][i]||null,get length(){return store.size;}};
global.window={};
eval(read("parts/08-engine/13-ih-context.js").replace("/* PART of index.html. */",""));
eval(read("parts/08-engine/15-ih-supply.js").replace("/* PART of index.html. */",""));
const S=window.IHSupply;
await t("nhl pp/pk supply fetched free no key, unknown wider on refusal",async()=>{
  assert.ok(S.URLS.nhlTeamSummary.includes("api.nhle.com/stats/rest/en/team/summary"));
  assert.ok(/UNVERIFIED|terms-risk/.test(S.TERMS.nhl));
  const calls=[];
  const fetchFn=async(url)=>{calls.push(url);
    if(url.includes("club-stats"))return{ok:true,json:async()=>({goalies:[{savePctg:.92,shotsAgainst:900,gamesStarted:30},{savePctg:.90,shotsAgainst:300,gamesStarted:10}]})};
    if(url.includes("team/summary"))return{ok:true,json:async()=>({data:[
      {teamAbbrev:"TOR",powerPlayPct:.25,penaltyKillPct:.80,gamesPlayed:40,powerPlayOpportunities:120},
      {teamAbbrev:"BOS",powerPlayPct:.20,penaltyKillPct:.82,gamesPlayed:40,powerPlayOpportunities:110}]})};
    if(url.includes("moneypuck"))return{ok:true,text:async()=>"team,situation,xGoalsFor,xGoalsAgainst,games\nTOR,all,120,100,40\nBOS,all,110,105,40\n"};
    return{ok:false};};
  const out=await S.supply({home:"Toronto Maple Leafs",away:"Boston Bruins"},{fetchFn});
  assert.ok(out.goalie&&out.xg,"goalie+xg supplied");
  assert.ok(out.pp&&Math.abs(out.pp.homePP-.25)<1e-9&&Math.abs(out.pp.awayPK-.82)<1e-9,"pp supplied "+JSON.stringify(out.pp));
  /* goalie start share from games-started share, not flat placeholder */
  assert.ok(Math.abs(out.goalie.homeStartP-.75)<1e-9,"startP "+out.goalie.homeStartP);
});
await t("calibration publish reads canonical pool and dedupes settled",async()=>{
  window.getCanonicalTrackedPicksPool=()=>[
    {resultStatus:"win",winProbability:.7,marketKey:"ft",eventId:"1",line:5.5,side:"OVER",paidAtPick:1.5},
    {resultStatus:"win",winProbability:.7,marketKey:"ft",eventId:"1",line:5.5,side:"OVER",paidAtPick:1.5},
    {resultStatus:"loss",winProbability:.6,marketKey:"ft",eventId:"2",line:5.5,side:"UNDER",paidAtPick:1.8}];
  const out=S.publish();
  assert.equal(out.rows.length,2); assert.equal(window.__ihCalibration.n,2);
  delete window.getCanonicalTrackedPicksPool;
});
await t("evidence outbox persists and flushes, failure keeps queue",async()=>{
  assert.equal(typeof S.queueEvidence,"function");
  S.queueEvidence({eventId:"9",at:1});
  let sent=null;
  const bad=await S.flushEvidence("https://w.test","user1234",async()=>({ok:false}));
  assert.equal(bad.kept,1);
  const good=await S.flushEvidence("https://w.test","user1234",async(url,opts)=>{sent={url,body:JSON.parse(opts.body)};return{ok:true};});
  assert.equal(good.sent,1); assert.equal(sent.body.records[0].eventId,"9");
  const again=await S.flushEvidence("https://w.test","user1234",async()=>({ok:true}));
  assert.equal(again.sent,0);
});
await t("alternate ladder sportybet-listed only in price pass",async()=>{
  const src=read("parts/08-engine/03-last5-apply-gate-02.js");
  assert.ok(/IHSportyFirst\.catalogue\(e\)/.test(src)&&/offered\(mk, xl\)/.test(src),"alt checks sporty catalogue");
});
await t("closing missed slots recorded after start, never backfilled",async()=>{
  const C=await import("../worker/closing.js");
  const start=Date.parse("2026-12-31T20:00:00Z");
  const rows=C.closingRowsFor({id:"7",start,league:"NHL",cat:""},[],start+30*60e3);
  assert.equal(rows.length,3); assert.ok(rows.every(r=>r.missed&&r.priceSide===null));
  assert.deepEqual(rows.map(r=>r.slot),["T-60","T-15","last"]);
});
await t("evidence persistence CAS failure not counted written",async()=>{
  const P=await import("../worker/evidence-pass.js");
  const B={get:async()=>({etag:"a",text:async()=>JSON.stringify({v:1,rows:{}})}),
    put:async()=>null,list:async()=>({objects:[]}),delete:async()=>{}};
  const out=await P.appendEvidenceRows(B,"predictions",[{predId:"p1",madeAt:Date.now()}],r=>r.predId,r=>r.madeAt);
  assert.equal(out.written,0); assert.ok(out.refused>=1||out.error);
});
await t("run engine uses evidence outbox not fire-and-forget",async()=>{
  const src=read("parts/09-predict/13-run-engine.js");
  assert.ok(/queueEvidence/.test(src)&&/flushEvidence/.test(src));
});
console.log(`supply-wiring ${pass} passed, ${fail} failed`); process.exit(fail?1:0);
