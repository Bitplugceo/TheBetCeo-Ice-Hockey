/* PART of index.html. Inside installIHAutonomousLearner, piece 6 of 16. */
  function ihALEvaluateMultiplier(events, multiplier) {
    const eventScores = events.map((e) => ihALScoreEventAtMultiplier(e, multiplier));
    const active = eventScores.filter((e) => e.selected > 0);
    return {
      utility: eventScores.reduce((s, e) => s + e.score, 0) / Math.max(1, eventScores.length),
      selectedEvents: active.length,
      selectedMarkets: active.reduce((s, e) => s + e.selected, 0),
      hitRate: active.reduce((s, e) => s + e.win, 0) / Math.max(1, active.reduce((s, e) => s + e.win + e.loss, 0)),
      eventScores
    };
  }
