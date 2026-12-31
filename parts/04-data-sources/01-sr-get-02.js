/* PART of index.html. */
          const timeoutError = new Error("Sportradar request timed out after " + timeout + " ms: " + path);
          timeoutError.name = "TimeoutError";
          lastError = timeoutError;
        } else lastError = err;
        const retryable = lastError && (lastError.status === 429 || lastError.status >= 500 || lastError.name === "TypeError" || lastError.name === "TimeoutError");
        if (!retryable || attempt === maxAttempts - 1) break;
        const delay = lastError.retryAfterMs || Math.min(5000, 400 * Math.pow(2, attempt));
        await new Promise(function (resolve) { setTimeout(resolve, delay); });
      } finally {
        if (timer) clearTimeout(timer);
        if (outerAbort && operationSignal) operationSignal.removeEventListener("abort", outerAbort);
      }
    }
    try {
      window.__ihSportradarRequestState = window.__ihSportradarRequestState || {};
      window.__ihSportradarRequestState[path] = { ok: false, at: Date.now(), error: String(lastError && lastError.message || lastError || "request failed") };
    } catch (_diagError) {}
    throw lastError || new Error("Sportradar request failed without a usable response.");
  })();
  const mine = { request: request, action: action };
  _srInflight.set(path, mine);
  try { return await request; }
  finally { if (_srInflight.get(path) === mine) _srInflight.delete(path); }
}
/* END LOCKED INPUT */

function srHockeyStatusText(m) {
  const vals = [];
  const add = function (v) {
    if (v == null) return;
    if (typeof v === "string" || typeof v === "number") vals.push(String(v));
    else if (typeof v === "object") [v.name, v.description, v.short_name, v.shortName, v.value, v.status, v.type].forEach(add);
  };
  add(m && m.status); add(m && m.matchstatus); add(m && m.status_name);
  return vals.join(" ").toLowerCase().replace(/[_-]+/g, " ").replace(/\s+/g, " ").trim();
}

function srHockeyNotPlayed(m) {
  if (!m) return false;
  return !!(m.postponed || m.cancelled || m.canceled || m.abandoned || m.walkover) || /postpon|cancel|abandon|walkover/.test(srHockeyStatusText(m));
}

function srHockeyIsEnded(m) {
  if (!m || srHockeyNotPlayed(m) || m.interrupted === true) return false;
  const sid = m.status && typeof m.status === "object" ? Number(m.status._id) : NaN;
  if ([100, 110, 120].indexOf(sid) !== -1) return true;
  const text = srHockeyStatusText(m);
  if (/\b(interrupt|delay|suspend|live|started|in progress|not started|scheduled|created|period|pause|break|intermission)\b/.test(text)) return false;
  const per = m.periods && typeof m.periods === "object" ? m.periods : {};
  const ftHome = per.ft ? Number(per.ft.home) : NaN;
  const ftAway = per.ft ? Number(per.ft.away) : NaN;
  const hasFtScore = Number.isFinite(ftHome) && Number.isFinite(ftAway);
  const resultObj = m.result && typeof m.result === "object" ? m.result : {};
  const hasWinner = resultObj.winner === "home" || resultObj.winner === "away";
  const resultPeriod = String(resultObj.period || "").toLowerCase();
  if (hasFtScore && (hasWinner || resultPeriod === "nt" || resultPeriod === "ot" || resultPeriod === "ap" || resultPeriod === "aet" || resultPeriod === "p")) return true;
  if (String(m.matchstatus || "") === "result") return true;
  return /\b(ended|closed|complete|completed|finished|final|result|after overtime|after ot|after penalties|aot|aet)\b/.test(text);
}

