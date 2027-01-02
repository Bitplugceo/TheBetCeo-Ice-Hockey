/* LOCKED #1 LOCKED #19 LOCKED #22 LOCKED #23 LOCKED #24 LOCKED #46 LOCKED #47 LOCKED #48 LOCKED #52 LOCKED #53 Diana decisions 1 Jan 2027 (ice hockey only) */
import fs from "node:fs"; import vm from "node:vm"; import path from "node:path";
let pass=0,fail=0; const ok=(c,m)=>{c?pass++:(fail++,console.log("FAIL",m))};
const R=new URL("../",import.meta.url), read=f=>fs.readFileSync(new URL(f,R),"utf8");
const walk=d=>fs.readdirSync(new URL(d,R),{withFileTypes:true}).flatMap(e=>e.isDirectory()?walk(d+e.name+"/"):[d+e.name]);
const src=read("parts/08-engine/16-ih-sporty-first.js");
const ctx={window:{},console}; vm.createContext(ctx); vm.runInContext(src,ctx);
const S=ctx.window.IHSportyFirst, E=ctx.window.IHEdgePct;
ok(!!S&&!!E,"sporty market check + edge-pct module exist");
/* SportyBet catalogue: market-level only. ft listed (any line), team_a not. */
const stash={at:1000000,eventId:"e1",catalogue:{at:999000,markets:["ft","handicap"]},
 lines:{ftMarket:{line:5.5,marketId:"18",specifier:"total=5.5"}}};
const cat=S.catalogue(stash);
ok(cat.known&&cat.offersMarket("ft")&&!cat.offersMarket("team_a"),"catalogue is market-level");
const rows=[{marketKey:"ft",line:6.5,pick:"Over 6.5"},{marketKey:"team_a",line:2.5,pick:"Over 2.5"},
 {marketKey:"winner",line:null,pick:"HOME"},{marketKey:"handicap",line:-1.5,pick:"A -1.5"}];
S.filterRows(rows,cat,{now:1001000,listedFixture:true});
ok(rows[0].pick==="Over 6.5","listed market plays at a Bangbet line SportyBet does not list");
ok(rows[1].pick==="NO PLAY"&&rows[3].pick==="A -1.5","unlisted market NO PLAY that market only, game others play");
ok(rows[2].pick==="NO PLAY","winner never");
const stale=[{marketKey:"ft",line:5.5,pick:"Over 5.5"}];
S.filterRows(stale,cat,{now:999000+91*60000,listedFixture:true});
ok(stale[0].pick==="NO PLAY","stale catalogue NO PLAY");
const absent=[{marketKey:"ft",line:5.5,pick:"Over 5.5"}];
S.filterRows(absent,S.catalogue(null),{now:1000,listedFixture:true});
ok(absent[0].pick==="NO PLAY","absent catalogue NO PLAY (listed fixture)");
/* percentage edge thresholds, units shown */
ok(E&&Math.abs(E.pct("ft",0.44,5.5)-8)<1e-9,"ft edge % of line");
ok(E&&E.need("ft")===5&&E.need("p1")===5&&E.need("handicap")===10,"hockey % thresholds");
ok(E&&E.ok("ft",0.3,5.5)&&!E.ok("ft",0.2,5.5),"ft gate by %");
ok(E&&E.ok("handicap",0.3,-1.5)&&!E.ok("handicap",0.1,-1.5),"handicap gate by % of line magnitude (floor 1)");
ok(E&&/goals/.test(E.words("ft",0.44,5.5))&&/%/.test(E.words("ft",0.44,5.5)),"units + % shown");
const model=read("parts/08-engine/09-run-model.js");
ok(model.includes("IHEdgePct"),"edge % wired into model picks");
/* no price/odds in decisions, no Superbet, Bangbet lines only */
const decisionFiles=["parts/08-engine/03-last5-apply-gate-02.js","parts/09-predict/13-run-engine.js",
 "shared/slip-mix.js","shared/slip-book.js","parts/03-leagues-and-teams/08-ih-scope.js"];
for(const f of decisionFiles){const t=read(f);
 ok(!/PriceRule|PriceReceipt|priceGate|evMargin|paidAtPick/.test(t.replace(/delete [^;]+;/g,"")),f+": no price decision/receipt");}
const all=[...walk("parts/"),...walk("shared/"),...walk("worker/")].filter(f=>/\.(js|html)$/.test(f));
const stripLists=t=>t.replace(/const PRICE = \[[^\]]*\];/g,"").replace(/\["paid"[^\]]*\]\.forEach/g,"[].forEach");
const superHits=all.filter(f=>/superbet/i.test(stripLists(read(f))));
ok(superHits.length===0,"Superbet deleted entirely: "+superHits.join(","));
const order=read("parts/ORDER-index.html");
ok(!order.includes("price-rule.js")&&!order.includes("price-receipt.js"),"price modules out of page");
ok(order.includes("slip-bangbet.js"),"Bangbet booking in page for double tap only (#57, supersedes #56 no-Bangbet part)");
ok(!fs.existsSync(new URL("shared/price-rule.js",R))&&!fs.existsSync(new URL("shared/price-receipt.js",R)),"price module files deleted");
const bang=read("shared/slip-book.js");
ok(/LIMIT = 50/.test(bang)&&!/Slip\.worth|worth\(/.test(bang),"SportyBet code max 50, no price-worth gate (#56)");
const bookLines=read("worker/book-lines.js");
ok(/bangbet/.test(bookLines)&&!/ORDER = \["bangbet", "sportybet"/.test(bookLines),"Bangbet lines only in join");
ok(/sportyListed|catalogue/.test(bookLines),"SportyBet market catalogue carried, not lines");
/* CLV/closing gone from decision/display paths */
const clvHits=all.filter(f=>/\bCLV\b|computeClv|captureClosing|closingLine/.test(stripLists(read(f)).replace(/delete [^;]+;/g,"")));
ok(clvHits.length===0,"CLV/closing deleted: "+clvHits.join(","));
const notes=JSON.parse(read("tools/locked-notes.json"));
ok(notes.some(n=>n.n===53&&/1 Jan/.test(n.title+n.now)),"locked note 53 recorded");
console.log(`diana-1jan ${pass} passed, ${fail} failed`); process.exit(fail?1:0);
