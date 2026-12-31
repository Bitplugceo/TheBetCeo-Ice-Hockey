/* LOCKED #52 SportyBet-first */
import fs from "node:fs"; import vm from "node:vm";
let pass=0,fail=0; const ok=(c,m)=>{c?pass++:(fail++,console.log("FAIL",m))};
const src=fs.readFileSync(new URL("../parts/08-engine/16-ih-sporty-first.js",import.meta.url),"utf8");
const ctx={window:{},console}; vm.createContext(ctx); vm.runInContext(src,ctx);
const S=ctx.window.IHSportyFirst; ok(!!S,"module exists");
const stash={at:1000000,eventId:"e1",lines:{
 ftMarket:{line:5.5,marketId:"18",specifier:"total=5.5",ladder:[{line:6.5,marketId:"18",specifier:"total=6.5"}]},
 teamAMarket:{line:2.5,marketId:"19",specifier:"total=2.5"},
 handicapMarket:{line:-1.5,marketId:"20",specifier:"hcp=-1.5"}},
 from:{"18#total=5.5":{book:"sportybet",at:999000},"18#total=6.5":{book:"bangbet",at:999000},
       "19#total=2.5":{book:"superbet",at:999000},"20#hcp=-1.5":{book:"sportybet",at:999000}}};
const cat=S.catalogue(stash);
ok(cat.known,"catalogue known from stash sources");
ok(cat.offered("ft",5.5),"sporty ft 5.5 offered");
ok(!cat.offered("ft",6.5),"bangbet-only ladder line not offered");
ok(!cat.offered("team_a",2.5),"superbet-only market not offered");
ok(cat.offered("handicap",-1.5),"sporty handicap offered");
ok(!S.playableKey("winner")&&!S.playableKey("winner_total"),"winner never played");
ok(S.fillAllowed(cat,"ft",5.5)&&!S.fillAllowed(cat,"team_a",2.5),"fill only inside universe");
const rows=[{marketKey:"ft",line:5.5,pick:"OVER 5.5"},{marketKey:"team_a",line:2.5,pick:"OVER 2.5"},
 {marketKey:"winner",line:null,pick:"HOME"},{marketKey:"p1",line:1.5,pick:"OVER 1.5"}];
S.filterRows(rows,cat,{now:1001000});
ok(rows[0].pick==="OVER 5.5"&&rows[0].bookable===true,"listed pick stays bookable");
ok(rows[1].pick==="NO PLAY"&&rows[1].bookable===false,"not listed NO PLAY");
ok(rows[2].pick==="NO PLAY","winner NO PLAY even if offered");
ok(rows[3].pick==="NO PLAY","absent market NO PLAY");
ok(/SportyBet/.test(rows[1].reason||""),"plain reason");
const stale=[{marketKey:"ft",line:5.5,pick:"OVER 5.5"}];
S.filterRows(stale,cat,{now:1000000+91*60000});
ok(stale[0].pick==="NO PLAY","stale catalogue NO PLAY");
const unk=[{marketKey:"ft",line:5.5,pick:"OVER 5.5"}];
S.filterRows(unk,S.catalogue(null),{now:1000,listedFixture:true});
ok(unk[0].pick==="NO PLAY","listed fixture unknown catalogue NO PLAY");
const g=S.guard({dailyCap:2,spacingMs:1000,ttlMs:5000,backoffMs:10000});
const T=100000000;
ok(g.shouldCall(T,null).call,"guard first call");
g.recordCall(T); ok(!g.shouldCall(T+2000,T).call,"cache reuse no call");
g.recordCall(T+6000); ok(!g.shouldCall(T+6500,null).call,"spacing blocks");
g.recordRefusal(T+6500); const b=g.shouldCall(T+7000,null);
ok(!b.call&&b.why==="backoff","refusal backoff stops calling");
g.recordOk();
ok(g.shouldCall(T+20000,null).why==="budget","daily budget blocks");
const order=fs.readFileSync(new URL("../parts/ORDER-index.html",import.meta.url),"utf8");
ok(order.includes("16-ih-sporty-first.js"),"named in ORDER");
const run=fs.readFileSync(new URL("../parts/09-predict/13-run-engine.js",import.meta.url),"utf8");
ok(run.includes("ihSportyFirstRows"),"wired in runEngine");
const notes=JSON.parse(fs.readFileSync(new URL("../tools/locked-notes.json",import.meta.url),"utf8"));
ok(notes.some(n=>/SportyBet-first/i.test(n.title)),"locked note present");
console.log(`sportybet-first ${pass} passed, ${fail} failed`); process.exit(fail?1:0);
