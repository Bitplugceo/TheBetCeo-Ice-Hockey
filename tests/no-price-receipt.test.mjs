/* Owner, 2 Jan 2027 (LOCKED #55): price receipt/recipe deleted entirely — no UI,
   no counts, no storage writing priceReceipt/priced receipts/closing/
   shadow price. Settlement stands. Delete-strippers that scrub old saved
   rows are the only allowed mention. */
import fs from "node:fs";
import { coverageCounters, dailyCoverageReport } from "../worker/evidence.js";
let pass = 0, fail = 0;
const ok = (n, c, x) => { if (c) pass++; else { fail++; console.log("  FAIL " + n + (x === undefined ? "" : " " + JSON.stringify(x).slice(0, 400))); } };
const R = new URL("../", import.meta.url), read = (f) => fs.readFileSync(new URL(f, R), "utf8");

/* counts/storage: evidence coverage counts lines, never prices */
const NOW = Date.parse("2027-01-02T12:00:00Z");
const cov = coverageCounters([{ book: "bangbet", id: "42", at: NOW, quoteAt: NOW, start: NOW + 36e5, league: "NHL", p: { "18|5.5": [1.9, 1.9] }, shut: {} }], NOW);
ok("coverage counts lines, no priced counts", cov.lines === 1 && !("pricesPresent" in cov) && !("pricesMissing" in cov) && !JSON.stringify(cov).includes("prices"), cov);
const rep = dailyCoverageReport({ day: "2027-01-02", coverage: cov });
ok("daily report carries no priced counts", !("pricesPresent" in rep) && !("pricesMissing" in rep) && !JSON.stringify(rep).includes("prices"), rep);

/* source scan: no receipt/closing/shadow-price writing or UI outside strippers */
const walk = (d) => fs.readdirSync(new URL(d, R), { withFileTypes: true }).flatMap((e) => e.isDirectory() ? walk(d + e.name + "/") : /\.(js|css)$/.test(e.name) ? [d + e.name] : []);
const files = [...walk("parts/"), ...walk("shared/"), ...walk("worker/")].filter((f) => !f.includes("ORDER-"));
const strip = (t) => t.replace(/delete [^;]+;/g, "").replace(/const PRICE = \[[^\]]*\];/s, "").replace(/\[[^\]]*"priceReceipt"[^\]]*\]\.forEach[^;]*;/s, "").replace(/const _wasSaved[^;]*;/s, "");
const hits = files.filter((f) => /priceReceipt|pricedReceipt|price receipt|priced receipt|shadowPrice|shadow price|closingLine|closingPrice|pricesPresent|pricesMissing|SAVED_MS/i.test(strip(read(f))));
ok("no receipt/closing/shadow-price code stands", hits.length === 0, hits);

/* settlement stands */
const page = read("index.html");
ok("settlement stands", /resultStatus/.test(page) && /settledAt/.test(page));
console.log(`no-price-receipt: ${pass} pass, ${fail} fail`);
process.exit(fail ? 1 : 0);
