/* Loaded before a page test (node --require ./tests/full-phone.cjs tests/<page test>): every browser of that test has a phone storage that is full to the last
   character when the page starts, after the test has put its own values there.
   Design: a page opened as a file gets a web address here, as on a phone: this Chromium loses a full storage of a file page in about 4 of 10 starts even with an
   empty page, and never that of a web address. */
const fs = require("fs"), path = require("path"), Module = require("module"), real = Module._load; let done = false, filled = 0, told = { full: 0, room: 0, closed: 0 }; process.on("exit", () => { try { fs.writeSync(1, "\nFULL-PHONE " + [filled, told.full, told.room, told.closed].join(" ") + "\n"); } catch (_e) {} });
const fill = () => {
  if (location.protocol === "about:") return;
  /* the page itself tells whether its storage is really full: "room" is a fault of this helper */
  const word = console.debug.bind(console), tell = (x) => { if (window === top) word("FULL-PHONE " + x); };
  const see = new MutationObserver(() => {
    see.disconnect();
    try { if (localStorage.getItem("OTHER_done")) { if (localStorage.getItem("OTHER_0") === null) tell("room"); return; } localStorage.setItem("OTHER_done", "1"); let n = 1 << 20, i = 0; while (n >= 8) { try { localStorage.setItem("OTHER_" + i++, "o".repeat(n)); } catch (_e) { n >>= 1; } } try { localStorage.setItem("OTHER_probe", "o".repeat(8)); localStorage.removeItem("OTHER_probe"); tell("room"); } catch (_e) { tell("full"); } } catch (_e) { tell("closed"); }
  });
  see.observe(document, { childList: true, subtree: true });
};
Module._load = function (id, ...rest) {
  const m = real.call(this, id, ...rest);
  if (/(^|[\\/])playwright(-core)?([\\/]index\.m?js)?$/.test(id) && m && m.chromium && !done) {
    done = true; const c = m.chromium, launch = c.launch.bind(c), no = async () => { throw new Error("this way to open a browser is not full: use chromium.launch"); };
    c.launchPersistentContext = c.connect = c.connectOverCDP = no; for (const o of [m.firefox, m.webkit]) if (o) o.launch = o.launchPersistentContext = no;
    c.launch = async (...a) => {
      const b = await launch(...a), context = b.newContext.bind(b);
      b.newContext = async (...x) => { const ctx = await context(...x); await ctx.addInitScript(fill); filled++; ctx.on("console", (m) => { const x = /^FULL-PHONE (full|room|closed)$/.exec(m.text()); if (x) told[x[1]]++; }); const make = ctx.newPage.bind(ctx);
        ctx.newPage = async (...o) => {
          const page = await make(...o), go = page.goto.bind(page); let on = false;
          page.goto = async (url, opt) => {
            if (!String(url).startsWith("file:")) return go(url, opt);
            if (!on) { on = true; await page.route((u) => u.host === "localhost:8099", (r) => { const raw = new URL(r.request().url()).pathname, f = [raw.replace(/(%[0-9a-f]{2})+/gi, (x) => { try { return decodeURIComponent(x); } catch (_e) { return x; } }), raw].find((x) => fs.existsSync(x)) /* a "%" in a name is no code */; return f && fs.statSync(f).isFile() ? r.fulfill({ status: 200, contentType: { ".html": "text/html; charset=utf-8", ".js": "text/javascript", ".json": "application/json" }[path.extname(f)] || "application/octet-stream", body: fs.readFileSync(f) }) : r.abort(); }); }
            return go(String(url).replace(/^file:\/\//, "http://localhost:8099"), opt);
          };
          return page;
        };
        return ctx; };
      b.newPage = async (...x) => (await b.newContext(...x)).newPage();
      return b;
    };
  }
  return m;
};
