/* PART of index.html. Inside installIHOmega, piece 6 of 12. */
  function ihWaitingGamesMarketLabel(mk) {
const labels = {
winner: "Winner",
      ft: "FT Total",
      p1: "P1 Total O/U",
      p2: "P2 Total O/U",
      p3: "P3 Total O/U",
      ot: "OT Total O/U",
      team_a: "Team A Total",
      team_b: "Team B Total",
      p1_team_a: "Team A P1",
      p1_team_b: "Team B P1",
      handicap: "FT Handicap",
      w_ou: "Winner & Total",
      hq: "Highest Period O/U",
      lq: "Lowest Period O/U"
    };
    const k = String(mk || "").toLowerCase().trim();
    return labels[k] || (k && k !== "nan" && k !== "—" && k !== "–" && k !== "-" ? String(mk).toUpperCase() : "NaN");
  }
  let ihWaitingGamesEnabled = false;
