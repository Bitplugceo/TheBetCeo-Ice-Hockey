/* PART of index.html. Inside installIHAutonomousLearner, piece 4 of 16. */
  function ihALCaptureVisibleInputs() {
    const out = [];
    try {
      const nodes = document.querySelectorAll ? Array.from(document.querySelectorAll("input,textarea,select")) : [];
      nodes.forEach((el) => {
        if (!el) return;
        const type = String(el.type || "").toLowerCase();
        if (["password", "hidden", "file", "submit", "button", "reset"].includes(type)) return;
        const ident = [el.id, el.name, el.getAttribute && el.getAttribute("aria-label"), el.placeholder, el.type].filter(Boolean).join(" ").slice(0, 180);
        if (/api.?key|access.?token|refresh.?token|password|secret|authorization|auth.?token|e-?mail|phone|session.?id|cookie|\bpin\b|pass.?code|\botp\b|one.?time|\bcode\b/i.test(ident)) return;
if ((type === "checkbox" || type === "radio") && !el.checked) return;
        let visible = true;
        try { if (typeof el.getClientRects === "function") visible = el.getClientRects().length > 0; } catch (_e) {}
         
        const relevant = /team|score|history|series|form|h2h|line|market|player|injur|pace|offen|defen|quarter|period|recency|league|fixture|handicap|total|project|predict/i.test(ident);
        if (!visible && !relevant) return;
        const value = el.value == null ? "" : String(el.value);
        if (!value.trim()) return;
        out.push({ id: String(el.id || "").slice(0, 120), name: String(el.name || "").slice(0, 120), label: ident, type: type || "text", value: value.length > 1800 ? value.slice(0, 1800) + "…[truncated]" : value, checked: typeof el.checked === "boolean" ? el.checked : null });
      });
    } catch (_e) {}
    return out.slice(0, 140);
  }
  /* The rest days of both teams, and whether a team scores more of its goals early or late: the studies in the Edge Lab read these. */
  function ihRestAndStart() {
    const of = (s) => { try { return AppState.context.data[s] || {}; } catch (_e) { return {}; } };
    const rest = (d) => ihStrictFinite(d.restDays) ? Number(d.restDays) : null;
    const start = (d) => {
      const rows = (d.overall && Array.isArray(d.overall.gameRows5) ? d.overall.gameRows5 : []).map((r) => r && r.periods && r.periods.mine).filter((m) => Array.isArray(m) && m.length >= 3 && m.slice(0, 3).every((x) => ihStrictFinite(x)));
      const sum = (i) => rows.reduce((s, m) => s + Number(m[i]), 0), all = sum(0) + sum(1) + sum(2);
      if (rows.length < 5 || !all) return "unknown";
      return sum(0) / all >= 0.4 ? "fast-start" : sum(2) / all >= 0.4 ? "strong-finish" : "balanced";
    };
    const a = of("A"), b = of("B");
    return { restDaysA: rest(a), restDaysB: rest(b), startFinishA: start(a), startFinishB: start(b) };
  }
