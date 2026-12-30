/* PART of index.html. */
 

 
 
 
 

 
 


function ihNormalizeGradeLabel(value) {
  var g = String(value == null ? "" : value).trim().toUpperCase();
  if (g === "NAN" || g === "—" || g === "–" || g === "-") return "";
  if (g === "D" || /^C(?:[+-])?$/.test(g)) return "C";
  if (/^A[+-]?$/.test(g)) return "A";
  if (/^B[+-]?$/.test(g)) return "B";
  return g;
}

function parseFinalScore(raw) {
  if (raw == null || raw === "") return { home: NaN, away: NaN, total: NaN, raw: raw };
  if (typeof raw === "number") {
    return Number.isSafeInteger(raw) && raw >= 0 ? { home: NaN, away: NaN, total: raw, raw: raw } : { home: NaN, away: NaN, total: NaN, raw: raw };
  }
  const s = String(raw).trim();
  if (/^(tie|push)$/i.test(s)) return { home: NaN, away: NaN, total: NaN, raw: s, tie: true };
  if (/^(home|away)$/i.test(s)) return { home: NaN, away: NaN, total: NaN, raw: s, side: s.toLowerCase() };
  const m = s.match(/^(\d+)\s*[-–:]\s*(\d+)$/);
  if (m) {
    const home = Number(m[1]), away = Number(m[2]);
    if (Number.isSafeInteger(home) && Number.isSafeInteger(away) && home >= 0 && away >= 0) return { home, away, total: home + away, raw: s };
    return { home: NaN, away: NaN, total: NaN, raw: s };
  }
  if (/^\d+$/.test(s)) {
    const n = Number(s);
    if (Number.isSafeInteger(n) && n >= 0) return { home: NaN, away: NaN, total: n, raw: s };
  }
  return { home: NaN, away: NaN, total: NaN, raw: s };
}

function actualForMarket(pick) {
  if (!pick) return NaN;
  const mk = String(pick.marketKey || pick.snapshot?.marketKey || "").toLowerCase();
  const raw = pick.actualScore;
  if (raw == null || raw === "") return NaN;
  if (mk === "winner" || mk.indexOf("margin") === 0) return NaN;
  if (typeof raw === "number") return Number.isSafeInteger(raw) && raw >= 0 ? raw : NaN;
  const s = String(raw).trim();
  const parsed = parseFinalScore(s);
  const looksScoreline = /^\d+\s*[-–:]\s*\d+$/.test(s);
  if (mk === "team_a" || mk === "team_b" || mk.indexOf("_team_") !== -1) {
    if (looksScoreline) {
      const _v = /team_b$/.test(mk) ? parsed.away : parsed.home;
      return Number.isSafeInteger(_v) && _v >= 0 ? _v : NaN;
    }
    const n = /^\d+$/.test(s) ? Number(s) : NaN;
    return Number.isSafeInteger(n) && n >= 0 ? n : NaN;
  }
  return Number.isFinite(parsed.total) ? parsed.total : NaN;
}
