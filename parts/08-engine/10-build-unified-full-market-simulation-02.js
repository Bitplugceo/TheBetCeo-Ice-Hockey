/* PART of index.html. Inside , piece 3 of 4. */
  var IH_UNIFIED_SIM_CONFIG = Object.freeze({ version: "unified_full_market_sim_v4_regulation_periods_ot_inclusive_ft_hockey", simulations: 6000, minValid: 5000, probabilityTolerance: 1e-9, directionConfidenceZ: 1.96 });
  function ihUnifiedSeedOf(text) {
    var h = 0x811c9dc5, s = String(text || "");
    for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 0x01000193); }
    return h >>> 0;
  }
  function ihUnifiedRng(seed) {
    var s = seed >>> 0;
    return function () {
      s = (s + 0x6D2B79F5) | 0;
      var t = Math.imul(s ^ (s >>> 15), 1 | s);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  function ihUnifiedGamma(rng, shape, scale) {
    if (!(shape > 0) || !(scale > 0)) return NaN;
    if (shape < 1) { var u = Math.max(rng(), 1e-12); return ihUnifiedGamma(rng, 1 + shape, scale) * Math.pow(u, 1 / shape); }
    var d = shape - 1 / 3, c = 1 / Math.sqrt(9 * d);
    for (;;) {
      var x, v;
      do { x = ihUnifiedNormal(rng); v = 1 + c * x; } while (v <= 0);
      v = v * v * v; var u2 = rng();
      if (u2 < 1 - 0.0331 * x * x * x * x) return d * v * scale;
      if (Math.log(u2) < 0.5 * x * x + d * (1 - v + Math.log(v))) return d * v * scale;
    }
  }
  function ihUnifiedNormal(rng) {
    var u = 0, v = 0;
    while (u === 0) u = rng();
    while (v === 0) v = rng();
    return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
  }
  function ihUnifiedPoisson(rng, lambda) {
    if (!(lambda > 0)) return 0;
    if (lambda > 30) {
      var x = ihUnifiedNormal(rng) * Math.sqrt(lambda) + lambda;
      return Math.max(0, Math.round(x));
    }
    var L = Math.exp(-lambda), k = 0, p = 1;
    do { k++; p *= rng(); } while (p > L);
    return k - 1;
  }
  function ihUnifiedSimSummary(values, line) {
    var arr = (Array.isArray(values) ? values : []).filter(function (v) { return Number.isFinite(Number(v)); }).map(Number);
    var n = arr.length;
    if (!n) return null;
    var lineN = Number(line);
    var over = 0, under = 0, push = 0, sum = 0;
    arr.forEach(function (v) { if (Number.isFinite(lineN)) { if (v > lineN) over++; else if (v < lineN) under++; else push++; } sum += v; });
    var mean = sum / n;
    var varSum = 0; arr.forEach(function (v) { varSum += (v - mean) * (v - mean); });
    var sd = Math.sqrt(varSum / n);
    return { n: n, mean: mean, sd: sd, over: Number.isFinite(lineN) ? over / n : null, under: Number.isFinite(lineN) ? under / n : null, push: Number.isFinite(lineN) ? push / n : (arr.indexOf(lineN) >= 0 ? 0 : 0), decisiveN: Number.isFinite(lineN) ? (over + under) : n,
      overSE: Number.isFinite(lineN) ? Math.sqrt((over / n) * (1 - over / n) / n) : null, underSE: Number.isFinite(lineN) ? Math.sqrt((under / n) * (1 - under / n) / n) : null, pushSE: Number.isFinite(lineN) ? Math.sqrt((push / n) * (1 - push / n) / n) : null };
  }
  function ihUnifiedSimMarginSummary(values, line) {
    return ihUnifiedSimSummary(values, line);
  }
