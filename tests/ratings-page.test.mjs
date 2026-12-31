import "./no-pin-open.mjs";
/* The ratings of the day on their way from the storage to the page: the Worker's route hands out the stored file as it is, the page's own script reads it
   and finds a game by its Sportradar number or by its two teams and its day. Cut straight from index.html, run without a browser; made-up games only.
   Run: node tests/ratings-page.test.mjs */
import fs from "fs"; import path from "path"; import vm from "vm"; import zlib from "zlib"; import { fileURLToPath } from "url"; import { createRequire } from "module"; const F = createRequire(import.meta.url)("../shared/ih-formula.js");
const html = fs.readFileSync(path.join(path.dirname(fileURLToPath(import.meta.url)), "..", "index.html"), "utf8"), W = (await import("../new-worker.js")).default;
let pass = 0, fail = 0; const ok = (name, c, x) => { if (c) pass++; else { fail++; console.log("  FAIL " + name + (x === undefined ? "" : " — " + JSON.stringify(x).slice(0, 600))); } };
const now = Date.now(), H = 3600, S = Math.floor(now / 1000), KEY = "ih-seasons/v1/next.json.gz";
/* [game, start, home, away, [total, margin, share of period 1 and 2, rest, late, earlier games, competition]] */
const game = (id, at, h, a, n = 40) => [id, at, h, a, [6.2, 0.8, 0.31, 0.35, 1, 0, n, 77]];
const past = { at: now, from: Date.UTC(2022, 6, 1), to: now, since: Date.UTC(2025, 6, 1), games: 98673, leagues: 74, near: 0, markets: { ft: [37875, 1.84, 1.87, 5000, 0.62, 0.61], winner: [37000, 0.4, 0.42, 15000, 0.66, 0.655] } };
const file = (x) => Object.assign({ v: 1, id: F.ID + "/r9", at: now - 3600e3, games: [game(501, S + 5 * H, 11, 12), game(502, S + 30 * H, 13, 14), game(503, S + 100 * H, 13, 14), game(504, S + 6 * H, 15, 16, 4)], past }, x);

/* 1. the Worker's route */
const store = new Map([[KEY, zlib.gzipSync(JSON.stringify(file()))]]), reads = [];
const env = { BRAIN_BUCKET: { get: async (k) => { reads.push(k); const b = store.get(k); return b ? { body: new Blob([b]).stream(), text: async () => b.toString() } : null; }, put: async () => {}, list: async () => ({ objects: [] }), delete: async () => {} } };
const ask = (p, init, e = env) => W.fetch(new Request("https://ih.test" + p, init), e, { waitUntil() {} });
const r1 = await ask("/ih/ratings"), raw = Buffer.from(await r1.arrayBuffer());
ok("the route hands out the stored file as it is", r1.status === 200 && r1.headers.get("Content-Type") === "application/gzip" && !r1.headers.get("Content-Encoding") && raw.equals(store.get(KEY)), [r1.status, raw.length]);
ok("a phone keeps it three hours, and only that phone", r1.headers.get("Cache-Control") === "private, max-age=10800" && r1.headers.get("Access-Control-Allow-Origin") === "*", Object.fromEntries(r1.headers));
ok("one read of the storage", reads.length === 1 && reads[0] === KEY, reads);
const r2 = await ask("/ih/ratings?plain=1"); ok("a browser that cannot unpack gets it unpacked", (await r2.json()).games.length === 4 && r2.headers.get("Content-Type") === "application/json");
ok("without a file it says so", (await ask("/ih/ratings", undefined, { BRAIN_BUCKET: { get: async () => null } })).status === 404); ok("only reading is allowed", (await ask("/ih/ratings", { method: "POST" })).status === 405);
const shut = await ask("/ih/ratings", undefined, Object.assign({}, env, { BB_ENGINE_PIN: "1234" })); ok("with a PIN set the file stays behind the lock", shut.status === 401, shut.status);

/* 2. the page's script */
const cut = (id) => html.match(new RegExp('<script id="' + id + '">([\\s\\S]*?)</script>'))[1];
const open = async (body, status = 200) => {
  const asked = [], box = { console, Date, Map, JSON, Math, Number, String, Object, Array, Promise, Error, Response, DecompressionStream, isFinite, document: { hidden: false }, IH_WORKER_BASE_URL: "https://ih.test/", setTimeout: () => 0, clearTimeout: () => {}, AbortController, setInterval: () => 0, fetch: async (u) => { asked.push(u); return new Response(body, { status }); } };
  box.window = box; box.globalThis = box; vm.createContext(box); vm.runInContext(cut("ih-formula-v1"), box); vm.runInContext(cut("ih-ratings-v1"), box); await box.ihRatings.pull(); return { R: box.ihRatings, own: box.ihOwnFormula, F: box.IHFormula, asked };
};
const gz = (x) => zlib.gzipSync(JSON.stringify(x)), P = await open(gz(file())), near = (a, b) => Math.abs(a - b) < 1e-9;
ok("the page's formula is the file's formula", P.F.ID === F.ID, P.F.ID);
ok("it asks the route once and reads the packed file", P.asked.join() === "https://ih.test/ih/ratings" && P.R.state.file.games.length === 4 && !P.R.state.error, [P.asked, P.R.state.error]);
await P.R.pull(); ok("within three hours it does not ask again", P.asked.length === 1);
const a = P.R.find({ eventId: "sr:match:501", homeId: 11, awayId: 12, startMs: now + 5 * 36e5 });
ok("a game is found by its number", a && a.t === 6.2 && a.d === 0.8 && a.r === 1 && near(a.p[0] + a.p[1] + a.p[2], 1) && a.id === "r9" && a.n === 40, a);
const b = P.R.find({ eventId: "501", homeId: "12", awayId: "11", startMs: now + 5 * 36e5 }); ok("teams the other way round turn the margin and the rest", b && b.d === -0.8 && b.r === -1 && b.t === 6.2, b);
const c = P.R.find({ eventId: "", homeId: "13", awayId: "14", startMs: now + 98 * 36e5 }); ok("without a number the two teams and the day decide", c && c.game === 503, c);
ok("the same teams on another day are another game", P.R.find({ eventId: "", homeId: "13", awayId: "14", startMs: now + 200 * 36e5 }) === null);
ok("a number that belongs to other teams is not used", P.R.find({ eventId: "501", homeId: "21", awayId: "22", startMs: now + 5 * 36e5 }) === null);
ok("a team with fewer than five earlier games has no rating yet", P.R.find({ eventId: "504", homeId: "15", awayId: "16", startMs: now + 6 * 36e5 }) === null);
const old = await open(gz(file({ at: now - 5 * 864e5 }))); ok("a file older than four days counts for nothing", old.R.state.file && old.R.find({ eventId: "501", homeId: "11", awayId: "12" }) === null);
const no = await open("{}", 404); ok("no file: no rating, no error for the user", no.R.find({ eventId: "501" }) === null && no.R.state.error === "HTTP 404", no.R.state.error);
await no.R.pull(); ok("after a failure it waits a minute before it asks again", no.asked.length === 1);
const odd = await open(gz({ v: 2, games: [] })); ok("another kind of file is refused", !odd.R.state.file && /not a ratings file/.test(odd.R.state.error), odd.R.state.error);

/* 3. what the learner may count, and what the learner page says */
ok("only picks of this formula count, whatever ratings they had", P.own({ formula: F.ID + "/r9" }) && P.own({ formula: F.ID + "/last5" }) && !P.own({ formula: "0.old/r9" }) && !P.own({}) && !P.own(null));
const rows = P.R.rows(), text = rows.map((x) => x.join(": ")).join("\n");
ok("the learner page tells the past seasons in words", /version /.test(text) && /98,673 games of 74 competitions/.test(text) && /Full game: misses by 1\.84 goals \(the last five games alone: 1\.87\); 5,000 calls of 58% or more were called 62\.0% and won 61\.0%/.test(text) && !/Winner: right side/.test(text) && /did better: none/.test(text), text);
const young = await open(gz(file({ past: null }))); ok("a new version says that the seasons are being played again", young.R.rows().some((x) => /being played again/.test(x[1])), young.R.rows()); ok("without the file the page names the version alone", no.R.rows().length === 1 && /have not been read yet/.test(no.R.rows()[0][1]), no.R.rows());
/* 3b. the honest win chance and the engine's own games come in the same file */
{ const id = F.ID + "/r9", hon = (state, hid) => ({ honest: { id: "H1/" + (hid || id), state, live: now, needs: ["12 of 300 new games"], par: { trust: { "*": 0.2, ft: 0.4, "ft|nhl": 0 }, lean: { ft: 0.1 } } }, own: { games: 240, play: { n: 228, won: 128, share: 0.561, se: 0.034, games: 198 }, all: { n: 507, won: 288, share: 0.568, se: 0.022, games: 240 } } });
  const T = await open(gz(file(hon("TESTING")))), V = await open(gz(file(hon("LIVE")))), O = await open(gz(file(hon("LIVE", "0.old/r9")))), say = T.R.ownRows().map((x) => x.join(": ")).join("\n"), HV = V.R.honest(), L = (p) => Math.log(p / (1 - p));
  ok("the Learning page tells the own games and the test", /Played: 128 of 228 won \(56\.1% ±3\.4, 198 games\)/.test(say) && /240 of 300/.test(say) && /TESTING itself: 12 of 300 new games/.test(say) && /all markets 20%, ft 40%/.test(say), say); ok("while it is tested no chance comes out", V.F.honest(T.R.honest(), id, "ft", "khl", 0.7, 0.7) === null);
  ok("live: the proven share of our difference, by league where it is known", Math.abs(L(V.F.honest(HV, HV.formula, "ft", "khl", 0.7, 0.7)) - 0.4 * (L(0.7) - 0.1)) < 1e-9 && Math.abs(L(V.F.honest(HV, HV.formula, "p1", "khl", 0.6, 0.7)) - (0.2 * L(0.6) + L(0.7) - L(0.6))) < 1e-9 && V.F.honest(HV, HV.formula, "ft", "nhl", 0.7, 0.7) === 0.5); ok("a test of another formula counts for nothing", O.R.honest() === null); }
/* 4. the order of the scripts: the formula stands before everything that asks for its version */
const at = (x) => { const i = html.indexOf(x); if (i < 0) throw new Error("not in the page: " + x); return i; }, first = at('<script id="ih-formula-v1">');
ok("the formula and the ratings stand before the learners", first < at('<script id="ih-ratings-v1">') && html.slice(0, first).indexOf("IHFormula") < 0 && html.slice(0, first).indexOf("ihOwnFormula") < 0 && at('<script id="ih-ratings-v1">') < at("installIHGODSupervisor"));
console.log("ratings on the page: " + pass + " passed, " + fail + " failed"); process.exit(fail ? 1 : 0);
