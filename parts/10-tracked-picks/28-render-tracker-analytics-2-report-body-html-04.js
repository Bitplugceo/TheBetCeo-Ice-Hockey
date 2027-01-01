/* PART of index.html. Inside renderTrackerAnalytics, piece 2 of 3. */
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
