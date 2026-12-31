/* PART of index.html. Inside renderTrackerAnalytics, piece 2 of 3. */
          ? `
      <div class="tracker-analytics-card">
        <div class="tracker-analytics-card-head">
          <div class="tracker-analytics-card-title">CLV (Closing Line Value)</div>
          <div class="tracker-analytics-card-meta">${clvPicks.length} picks with closing line data</div>
        </div>
        <div class="tracker-analytics-card-body">
          <div class="tracker-report-subtitle">Historical line-movement statistics only. They do not affect the engine's edge/threshold decisions. Automatic closing-line enrichment is disabled in v6; manual closing lines remain optional.</div>
          
          <div class="table-wrap tracker-report-table-wrap">
            <table class="tracker-analytics-table">
              <thead><tr><th>CLV Direction</th><th class="num">Picks</th><th class="num">Wins</th><th class="num">Losses</th><th class="num">Pushes</th><th class="rate">Win rate</th></tr></thead>
              <tbody>
                ${clvPositive.length ? `<tr><td>Positive (beat line)</td><td class="num">${clvPositive.length}</td><td class="num">${clvPositiveRecord.wins}</td><td class="num">${clvPositiveRecord.losses}</td><td class="num">${clvPositiveRecord.pushes}</td><td class="rate">${safeText(formatPct(clvPositiveRecord.winPct))}</td></tr>` : ""}
                ${clvNeutral.length ? `<tr><td>Flat (at line)</td><td class="num">${clvNeutral.length}</td><td class="num">${clvNeutralRecord.wins}</td><td class="num">${clvNeutralRecord.losses}</td><td class="num">${clvNeutralRecord.pushes}</td><td class="rate">${safeText(formatPct(clvNeutralRecord.winPct))}</td></tr>` : ""}
                ${clvNegative.length ? `<tr><td>Negative (missed line)</td><td class="num">${clvNegative.length}</td><td class="num">${clvNegativeRecord.wins}</td><td class="num">${clvNegativeRecord.losses}</td><td class="num">${clvNegativeRecord.pushes}</td><td class="rate">${safeText(formatPct(clvNegativeRecord.winPct))}</td></tr>` : ""}
              </tbody>
            </table>
          </div>
        </div>
      </div>`
          : `
      <div class="tracker-analytics-card">
        <div class="tracker-analytics-card-head"><div class="tracker-analytics-card-title">CLV (Closing Line Value)</div><div class="tracker-analytics-card-meta">No data yet</div></div>
        <div class="tracker-analytics-card-body"><div class="tracker-report-subtitle">Automatic closing-line enrichment is disabled in v6. This report is historical/optional only; it does not affect edge or threshold eligibility. You can enter a closing line manually if you use line-movement tracking.</div></div>
      </div>`
      }
      <div class="tracker-analytics-grid two">
        <div class="tracker-analytics-card">
          <div class="tracker-analytics-card-head">
            <div class="tracker-analytics-card-title">Market win rates</div>
            <div class="tracker-analytics-card-meta">Top tracked markets</div>
          </div>
          <div class="tracker-analytics-card-body">
            <div class="tracker-line-list">
              ${
                marketDisplayRows.length
                  ? marketDisplayRows
                      .map(
                        (row) => `
                <div class="tracker-line-row">
                  <div class="tracker-line-top">
                    <div class="tracker-line-name">${safeText(row.label)}</div>
                    <div class="tracker-line-meta">${safeText(formatPct(row.winPct))}</div>
                  </div>
                  <div class="tracker-line-track"><div class="tracker-line-fill" style="width:${Math.max(0, Math.min(100, Number.isFinite(row.winPct) ? row.winPct : 0))}%"></div></div>
                  <div class="tracker-line-meta">Wins ${row.wins} • Losses ${row.losses} • Pushes ${row.pushes}</div>
                </div>
              `,
                      )
                      .join("")
                  : `<div class="tracker-empty-note">No settled market data yet.</div>`
              }
            </div>
          </div>
        </div>
        <div class="tracker-analytics-card">
          <div class="tracker-analytics-card-head">
            <div class="tracker-analytics-card-title">League performance</div>
            <div class="tracker-analytics-card-meta">Settled results by league</div>
          </div>
          <div class="tracker-analytics-card-body">
            <div class="table-wrap tracker-report-table-wrap">
              <table class="tracker-analytics-table">
                <thead>
                  <tr>
                    <th>League</th>
                    <th class="num">Wins</th>
                    <th class="num">Losses</th>
                    <th class="num">Pushes</th>
                    <th class="rate">Win rate</th>
                  </tr>
                </thead>
                <tbody>
                  ${
                    leagueDisplayRows.length
                      ? leagueDisplayRows
                          .map(
                            (row) => `
                    <tr>
                      <td>${safeText(row.label)}</td>
                      <td class="num">${+Number(row.wins || 0).toFixed(2)}</td>
                      <td class="num">${+Number(row.losses || 0).toFixed(2)}</td>
                      <td class="num">${+Number(row.pushes || 0).toFixed(2)}</td>
                      <td class="rate">${safeText(formatPct(row.winPct))}</td>
                    </tr>
                  `,
                          )
                          .join("")
                      : `<tr><td colspan="5" class="note">No settled league data yet.</td></tr>`
