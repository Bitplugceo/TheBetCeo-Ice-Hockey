/* PART of index.html. Inside renderTrackerAnalytics, piece 1 of 3. */
    /* a team that never won has 0%, which is a number too */
    const rateOr = (x, none) => (Number.isFinite(x.winRate) ? x.winRate : none);
    const weakTeam = [...eligibleTeams].sort(
      (a, b) => rateOr(a, 999) - rateOr(b, 999),
    )[0];
     
    const strongTeam = [...eligibleTeams].sort(
      (a, b) => rateOr(b, -1) - rateOr(a, -1),
    )[0];
     
    if (strongTeam && Number(strongTeam.settled || 0) >= 10 && Number(strongTeam.winRate || 0) >= 70) {
       
      reviewRows.push(
        makeReviewItem(
          "Strong team signal",
          "KEEP",
          "Watching",
          `${strongTeam.label || strongTeam.key} is trending strong at ${formatPct(strongTeam.winRate)} across ${Number(strongTeam.settled || 0)} settled picks.`,
          "Treat this as a positive team note. Keep collecting more team-by-team evidence.",
        ),
      );
    }
     
    if (weakTeam && rateOr(weakTeam, 100) <= 45) {
       
      reviewRows.push(
        makeReviewItem(
          "Weak team signal",
          "WATCH",
          Number(weakTeam.settled || 0) >= 4 ? "Candidate review" : "Watching",
          `${weakTeam.label || weakTeam.key} is underperforming at ${formatPct(weakTeam.winRate)} across ${Number(weakTeam.settled || 0)} settled picks.`,
          "Keep this team on watch. Do not apply a global engine edit from one team alone.",
        ),
      );
    }
     
    if (bestLeague && bestLeague.settled >= 4) {
       
      reviewRows.push(
        makeReviewItem(
          "Best league",
          "KEEP",
          "Watching",
          `${bestLeague.label} is the strongest tracked league so far at ${formatPct(bestLeague.winPct)}.`,
          "Use this as context only. Do not add an automatic league boost.",
        ),
      );
    }
  }   else {
     
    reviewRows.push(
      makeReviewItem(
        "Checkpoint",
        "COLLECT MORE",
        "Watching",
        `${settled}/${trackerMin} settled picks collected so far.`,
        `${checkpointLeft} more settled picks are needed before the tracker can give a full review.`,
      ),
    );
  }
  const teamDisplayRows = teamRows.slice(0, 8);
  const marketDisplayRows = marketRows.slice(0, 5);
  const leagueDisplayRows = leagueRows.slice(0, 5);
   
  syncTrackerModalView();
  panel.classList.toggle("tracker-hidden", currentView === "picks");
  panel.style.display = currentView === "picks" ? "none" : "block";
