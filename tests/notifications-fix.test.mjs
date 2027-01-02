/* Notifications fix (owner approved): cron watch works with the app closed, learner
   settlement is scheduled, settled batches dedupe under a stable tag, every
   notification carries the 🏒 identity, and auto-pause does not flap.
   node tests/notifications-fix.test.mjs */
import fs from "fs";
const text = (f) => fs.readFileSync(new URL("../" + f, import.meta.url), "utf8");
let pass = 0, fail = 0;
const ok = (c, n, x) => { if (c) pass++; else { fail++; console.log("  FAIL " + n + (x === undefined ? "" : " — " + JSON.stringify(x))); } };

const worker = text("new-worker.js"), page = text("index.html"), sw = text("sw-app.js");

/* 1. cron watch, app closed: the page must prove the PIN unlock to the push
   routes (they answer 401 without it), and the worker timer must tick the watch */
const notifyPart = text("parts/17-phone-app/06-app-notify.js") + text("parts/17-phone-app/06-app-notify-02.js");
ok(/X-Engine-Proxy-Token/.test(notifyPart) && /IH_LOCK_TOKEN_V3/.test(notifyPart), "page push calls carry the unlock token (no 401 pin_required)");
ok(!/if \(!push\.on\) \{ seen = null; return; \}/.test(notifyPart), "settled watch in the open app is not switched off when background push is off");
ok(/pushWatchTick\(env, IH_PUSH_CFG\)/.test(text("parts/19-server/18-worker-v3-default.js")), "worker scheduled() ticks the settled watch");
ok(/crons = \["\*\/5 \* \* \* \*"\]/.test(text("wrangler.toml")), "worker cron runs every five minutes");

/* 2. learner settlement is scheduled, not only a side effect of opening pages */
const omegaBoot = text("parts/12-learner/31-omega-12-ensure-learner-info-buttons-02.js");
ok(/setInterval\(function \(\) \{ try \{ catchUpSettle\(false\); \} catch \(_e\) \{\} \}, 300000\)/.test(omegaBoot), "learner catch-up settlement runs on its own five-minute schedule");
ok(/brain-open\.mjs hockey auto/.test(text(".github/workflows/clock.yml")), "the hourly clock still runs the private learner with the app closed");

/* 3+4. settled batch: dedupe, stable tag, 🏒 identity */
const cut = (src, name) => { const i = src.indexOf("function " + name + "("); let d = 0; for (let j = src.indexOf("{", i); j < src.length; j++) { if (src[j] === "{") d++; else if (src[j] === "}" && --d === 0) return src.slice(i, j + 1); } return ""; };
const msg = new Function("const PUSH_ICON = { win: '✅', loss: '❌', push: '➖', void: '⚪', final: '🏁', off: '⏸' };\n" + cut(worker, "pushSettledMessage") + "\nreturn pushSettledMessage;")();
const cfg = { engine: "ih", name: "🏒 Ice Hockey" };
const items = [
  { st: "win", pk: "Over 6.5", mt: "A vs B", sc: "4–3" },
  { st: "loss", pk: "Under 5.5", mt: "C vs D", sc: "5–2" },
  { st: "win", pk: "Over 6.5", mt: "A vs B", sc: "4–3" }
];
const m1 = msg(cfg, items), m2 = msg(cfg, items.slice().reverse());
ok(m1.title.startsWith("🏒 Ice Hockey · 2 settled"), "batch title carries 🏒 and counts deduped picks", m1.title);
ok(m1.tag === m2.tag && !/\d{10,}/.test(m1.tag), "same batch, same stable tag (a retry replaces, never stacks)", [m1.tag, m2.tag]);
ok(msg(cfg, [items[0]]).tag !== msg(cfg, [items[1]]).tag, "different picks get different tags");
ok(msg(cfg, [items[0]]).title.startsWith("🏒"), "single settled title carries 🏒", msg(cfg, [items[0]]).title);
ok(/name: "🏒 Ice Hockey"/.test(worker), "worker push identity is 🏒 Ice Hockey");
ok(/NAME = "🏒 Ice Hockey"/.test(notifyPart), "page notification identity is 🏒 Ice Hockey");
ok(sw.includes('"🏒 Ice Hockey"') && !sw.includes('"Ice Hockey"'), "service-worker fallback title carries 🏒");
ok(/notify\("pause", "🏒 ⏸ Auto-paused"/.test(page) && /notify\("pause", "🏒 ▶ Market reopened"/.test(page), "pause/reopen notifications carry 🏒");
ok(/IH_EL_PAUSE_NOTIFIED/.test(page), "pause/reopen telling has an anti-flap cooldown per scope");

/* 5. pause flap hysteresis, on the real replay code */
const pct = (x, d) => x == null || !isFinite(x) ? "NaN" : (x * 100).toFixed(d == null ? 1 : d) + "%";
const label = (k) => String(k || "?");
const fns = ["wilson", "tally", "winReset", "winPush", "triggerFromState", "triggerCheck", "recoverCheck", "replayScope", "computeScopes"].map((n) => cut(page, n)).join("\n");
const CFG = { z: 1.645, minWin: 0.55, lm: { min: 20, recent: 20, recentMax: 0.35 }, gm: { min: 40, recent: 30, recentMax: 0.37 }, lg: { min: 30, recent: 20, recentMax: 0.35, noCooldown: true }, resumeMin: 20, resumeFloor: 0.55, resumeMargin: 0.02, cooldownDays: 28, hyst: { resumeOverall: 0.55, repeatMargin: 0.05 } };
const P = new Function("CFG", "pct", "label", "var DAY = 86400000;\n" + fns + "\nreturn { recoverCheck, replayScope };")(CFG, pct, label);
const rows = (spec) => spec.flatMap(([w, l], b) => Array.from({ length: w + l }, (_, i) => ({ result: i < w ? "WIN" : "LOSS", settled: (b * 100 + i) * 3600000, t: 0, cap: 0 })));
const lm = CFG.lm, now = 300 * 3600000;
ok(P.replayScope(rows([[7, 13]]), lm, now).status === "PAUSED", "first pause still lands at 7 of 20");
ok(P.recoverCheck(rows([[12, 8]])) === true, "recovery at 12 of 20 shadow picks");
ok(P.recoverCheck(rows([[6, 14], [12, 8]])) === false, "a lucky last block does not reopen a scope whose whole shadow record is losing");
const flap = P.replayScope(rows([[7, 13], [12, 8], [7, 13]]), lm, now);
ok(flap.status === "ACTIVE" && flap.pauses === 1, "after one recovery the same 7-of-20 does not pause again at once (hysteresis)", flap);
const again = P.replayScope(rows([[7, 13], [12, 8], [5, 15]]), lm, now);
ok(again.status === "PAUSED" && again.pauses === 2, "clearly worse play after recovery still pauses again", again);

console.log(`notifications-fix: ${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
