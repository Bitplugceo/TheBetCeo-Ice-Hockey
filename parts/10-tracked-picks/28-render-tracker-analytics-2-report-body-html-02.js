/* PART of index.html. Inside renderTrackerAnalytics, piece 2 of 3. */
                }
              </tbody>
            </table>
          </div>
        </div>
      </div>
      <div class="tracker-analytics-grid two">
        <div class="tracker-analytics-card">
          <div class="tracker-analytics-card-head">
            <div class="tracker-analytics-card-title">Confidence performance</div>
            <div class="tracker-analytics-card-meta">Do higher grades actually win more?</div>
          </div>
          <div class="tracker-analytics-card-body">
            <div class="table-wrap tracker-report-table-wrap">
              <table class="tracker-analytics-table">
                <thead>
                  <tr>
                    <th>Grade</th>
                    <th class="num">Settled</th>
                    <th class="num">Wins</th>
                    <th class="num">Losses</th>
                    <th class="num">Pushes</th>
                    <th class="rate">Win rate</th>
                  </tr>
                </thead>
                <tbody>
                  ${
                    confidenceRows.length
                      ? confidenceRows
                          .map(
                            (row) => `
                    <tr>
                      <td>${safeText(row.label)}</td>
                      <td class="num">${Number(row.settled || 0)}</td>
                      <td class="num">${+Number(row.wins || 0).toFixed(2)}</td>
                      <td class="num">${+Number(row.losses || 0).toFixed(2)}</td>
                      <td class="num">${+Number(row.pushes || 0).toFixed(2)}</td>
                      <td class="rate">${safeText(formatPct(row.winPct))}</td>
                    </tr>
                  `,
                          )
                          .join("")
                      : `<tr><td colspan="6" class="note">No confidence-grade data yet.</td></tr>`
                  }
                </tbody>
              </table>
            </div>
          </div>
        </div>
        <div class="tracker-analytics-card">
          <div class="tracker-analytics-card-head">
            <div class="tracker-analytics-card-title">Edge bucket performance</div>
            <div class="tracker-analytics-card-meta">Check whether bigger edges are actually stronger</div>
          </div>
          <div class="tracker-analytics-card-body">
            <div class="table-wrap tracker-report-table-wrap">
              <table class="tracker-analytics-table">
                <thead>
                  <tr>
                    <th>Edge bucket</th>
                    <th class="num">Settled</th>
                    <th class="num">Wins</th>
                    <th class="num">Losses</th>
                    <th class="num">Pushes</th>
                    <th class="rate">Win rate</th>
                  </tr>
                </thead>
                <tbody>
                  ${
                    edgeRows.length
                      ? edgeRows
                          .map(
                            (row) => `
                    <tr>
                      <td>${safeText(row.label)}</td>
                      <td class="num">${Number(row.settled || 0)}</td>
                      <td class="num">${+Number(row.wins || 0).toFixed(2)}</td>
                      <td class="num">${+Number(row.losses || 0).toFixed(2)}</td>
                      <td class="num">${+Number(row.pushes || 0).toFixed(2)}</td>
                      <td class="rate">${safeText(formatPct(row.winPct))}</td>
                    </tr>
                  `,
                          )
                          .join("")
                      : `<tr><td colspan="6" class="note">No settled edge-bucket data yet.</td></tr>`
