/* PART of index.html. */
(function ihRatingsInstall() {
  "use strict";
  /* Design: The numbers of the coming games, made by the server every day from every past game (tools/ratings-job.mjs). The app reads that file when it
     starts and every three hours. A game is found by its Sportradar number, else by its two teams and its day. A game without enough earlier games, or a
     file older than four days, gives no number; then the last games of both teams decide, as before. */
  var EVERY_MS = 3 * 36e5, OLD_MS = 4 * 864e5, AGAIN_MS = 60e3, st = { file: null, byId: null, at: 0, triedAt: 0, error: null, fails: 0 }, busy = null;
  function pull(force) {
    if (busy) return busy;
    if (!force && (st.file && Date.now() - st.at < EVERY_MS || st.error && Date.now() - st.triedAt < AGAIN_MS)) return Promise.resolve(st.file);
    st.triedAt = Date.now();
    busy = (async function () {
      var ctl = new AbortController(), stop = setTimeout(function () { ctl.abort(); }, 15000);
      try {
        var gz = typeof DecompressionStream === "function", r = await fetch(String(IH_WORKER_BASE_URL).replace(/\/+$/, "") + "/ih/ratings" + (gz ? "" : "?plain=1"), { credentials: "omit", signal: ctl.signal }); if (!r.ok) throw new Error("HTTP " + r.status);
        var f = gz ? await new Response(r.body.pipeThrough(new DecompressionStream("gzip"))).json() : await r.json(); if (!f || f.v !== 1 || !Array.isArray(f.games)) throw new Error("not a ratings file");
        st.byId = new Map(f.games.map(function (g) { return [String(g[0]), g]; })); st.file = f; st.at = Date.now(); st.error = null; st.fails = 0;
      } catch (e) { st.error = String(e && e.message || e); st.fails++; } finally { clearTimeout(stop); busy = null; }
      return st.file;
    })();
    return busy;
  }
  /* a prediction that needs the numbers does not go on without them after one failed try: they are asked for again five seconds later, eight seconds at most in all. After three failures in a row the minute counts again */
  function ready() {
    var wait = function (ms) { return new Promise(function (f) { setTimeout(f, ms); }); }, have = !!st.file;
    return Promise.race([have || busy || st.fails >= 3 ? pull(false) : wait(Math.max(0, st.triedAt + 5e3 - Date.now())).then(function () { return pull(true); }), wait(8000).then(function () { return st.file; })]);
  }
  /* m: { eventId, homeId, awayId, startMs } -> what the formula needs, seen from the home side of m, or null */
  function find(m) {
    if (!st.file || !(st.file.at - Date.now() < 36e5) || !m) return null; /* Batch 4: age decays weight and widens variance in the blend, no 4-day cliff */ var h = String(m.homeId || ""), a = String(m.awayId || ""), start = Number(m.startMs), g = st.byId.get(String(m.eventId || "").replace(/^sr:match:/, "")) || null;
    var same = function (x) { return String(x[2]) === h && String(x[3]) === a ? 1 : String(x[2]) === a && String(x[3]) === h ? -1 : 0; };
    if (g && h && a && !same(g)) g = null;
    if (!g && h && a && start > 0) g = st.file.games.filter(function (x) { return same(x) && Math.abs(x[1] * 1000 - start) < 36 * 36e5; }).sort(function (x, y) { return Math.abs(x[1] * 1000 - start) - Math.abs(y[1] * 1000 - start); })[0] || null;
    if (!g) return null; /* thin/unknown teams bridge in buildModel */ var w = g[4], side = h && a ? same(g) : 1;
    /* Design: the new absences of both teams, only where they are proven (shared/absences.js) */
    var miss = window.engineAbsences ? window.engineAbsences.find({ event: g[0], a: side > 0 ? g[2] : g[3], b: side > 0 ? g[3] : g[2], start: g[1] * 1000 }) : null;
    return { id: String(st.file.id).split("/")[1] || "", game: g[0], n: w[6], t: w[0] + (miss ? miss.t : 0), d: side * w[1] + (miss ? miss.d : 0), p: [w[2], w[3], 1 - w[2] - w[3]], r: side * w[4], e: w[5], vt: Number(w[8]) > 0 ? Number(w[8]) : null, vd: Number(w[9]) > 0 ? Number(w[9]) : null, ageDays: Math.max(0, (Date.now() - st.file.at) / 864e5) };
  }
  /* Design: The formula is judged by the past seasons, not by the few games on this phone: every day the server plays all stored games again, each with what
     was known that morning (tools/backtest-job.mjs). These rows tell its result: [name, text]. */
  function rows() {
    var f = st.file, P = f && f.past, date = function (ms) { return new Date(ms).toLocaleDateString(); }, per = function (x) { return (100 * x).toFixed(1) + "%"; }, names = { ft: "Full game", p1: "Period 1", team_a: "Home team goals", team_b: "Away team goals", winner: "Winner", handicap: "Handicap", winner_total: "Winner & Total", w_ou: "Winner & Total" };
    var out = [["Formula", "version " + IHFormula.ID + (f ? " · team ratings of " + date(f.at) : " · the team ratings of the server have not been read yet")]];
    if (!P) { if (f) out.push(["Past seasons", "they are being played again with this version"]); return out; }
    out.push(["Games", P.games.toLocaleString() + " games of " + P.leagues + " competitions, " + date(P.from) + " to " + date(P.to) + "; the numbers below are for the games since " + date(P.since)], ["Other settings that did better", P.near ? P.near + " (being looked at)" : "none"]);
    Object.keys(P.markets || {}).filter(function (k) { return k !== "winner"; }).forEach(function (k) { /* no winner market: it is not told either */
      var m = P.markets[k]; out.push([names[k] || k, "misses by " + m[1].toFixed(2) + " goals (the last five games alone: " + m[2].toFixed(2) + ")" + "; " + m[3].toLocaleString() + " calls of 58% or more were called " + per(m[4]) + " and won " + per(m[5])]);
    });
    return out;
  }
  /* the honest win chance and its test, when it belongs to this version of the formula and the ratings */
  function honest() { var f = st.file, H = f && f.honest; return H && H.id === "H1/" + f.id && String(f.id).split("/")[0] === IHFormula.ID ? Object.assign({ formula: f.id }, H) : null; }
  function ownRows() {
    var f = st.file, H = honest(), o = f && f.own, per = function (x) { return (100 * x).toFixed(1) + "%"; }, tl = function (t) { return t && t.n ? t.won + " of " + t.n + " won (" + per(t.share) + (t.se ? " ±" + (100 * t.se).toFixed(1) : "") + ", " + t.games + " games)" : "none yet"; }, out = [];
    if (o) out.push(["The engine's own games at the bookmaker's main line", "Played: " + tl(o.play) + ". Played and not played: " + tl(o.all) + ". " + (o.games < 300 ? "Too few games to believe it yet (" + o.games + " of 300)." : "Enough games to believe the big numbers.")], ["Profit at the prices really offered", (function (m) { return m && m.n ? "100 on each of " + m.n + " played picks with a recorded price (average " + Number(m.odds).toFixed(2) + ") brought back " + Number(m.back).toFixed(1) + (m.se > 0 ? " ±" + Number(m.se).toFixed(1) : "") + (m.games < 300 ? ". Too few games to believe it yet (" + m.games + " of 300)." : ".") : "no played pick with a recorded price yet"; })(o.money)]);
    if (H) out.push(["Honest win chance", H.state === "LIVE" ? "LIVE since " + new Date(H.live).toLocaleDateString() + ": the shown chances and grades are the honest ones" : "TESTING itself: " + (H.needs || []).join("; ") + ". It goes live by itself when it passes; until then the shown chance is the model's own"], ["Trust in our own number", Object.keys(H.par.trust).filter(function (k) { return k.indexOf("|") < 0; }).map(function (k) { return (k === "*" ? "all markets" : k) + " " + Math.round(100 * H.par.trust[k]) + "%"; }).join(", ") + ". The rest of our difference is luck; the bookmaker's line counts for it"]);
    return out;
  }
  window.ihRatings = { ready: ready, state: st, pull: pull, find: find, rows: rows, honest: honest, ownRows: ownRows };
  /* Design: A learner judges only the formula that plays now: picks of another version say nothing about it. m: a saved market */
  window.ihOwnFormula = function (m) { return !!m && String(m.formula || "").split("/")[0] === IHFormula.ID; };
  setTimeout(function () { pull(false); }, 4000);
  setInterval(function () { if (!document.hidden) pull(false); }, 30 * 60 * 1000);
})();
