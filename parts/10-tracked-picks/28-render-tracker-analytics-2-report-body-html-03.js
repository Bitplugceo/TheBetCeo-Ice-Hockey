/* PART of index.html. Inside renderTrackerAnalytics, piece 2 of 3. */
                  }
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>
      <div class="tracker-analytics-grid two">
        <div class="tracker-analytics-card">
          <div class="tracker-analytics-card-head">
            <div class="tracker-analytics-card-title">Tracker impact performance</div>
            <div class="tracker-analytics-card-meta">See whether tracker influence is helping</div>
          </div>
          <div class="tracker-analytics-card-body">
            <div class="table-wrap tracker-report-table-wrap">
              <table class="tracker-analytics-table">
                <thead>
                  <tr>
                    <th>Tracker action</th>
                    <th class="num">Settled</th>
                    <th class="num">Wins</th>
                    <th class="num">Losses</th>
                    <th class="num">Pushes</th>
                    <th class="rate">Win rate</th>
                  </tr>
                </thead>
                <tbody>
                  ${
                    trackerImpactRows.length
                      ? trackerImpactRows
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
                      : `<tr><td colspan="6" class="note">Tracker has not influenced any settled picks yet.</td></tr>`
                  }
                </tbody>
              </table>
            </div>
          </div>
        </div>
        <div class="tracker-analytics-card">
          <div class="tracker-analytics-card-head">
            <div class="tracker-analytics-card-title">Latest-line move check</div>
            <div class="tracker-analytics-card-meta">Proxy for line movement, not guaranteed CLV</div>
          </div>
          <div class="tracker-analytics-card-body">
            <div class="table-wrap tracker-report-table-wrap">
              <table class="tracker-analytics-table">
                <thead>
                  <tr>
                    <th>Line move</th>
                    <th class="num">Settled</th>
                    <th class="num">Wins</th>
                    <th class="num">Losses</th>
                    <th class="num">Pushes</th>
                    <th class="rate">Win rate</th>
                  </tr>
                </thead>
                <tbody>
                  ${
                    lineMoveRows.length
                      ? lineMoveRows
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
                      : `<tr><td colspan="6" class="note">The engine has not seen enough later line updates for a movement check yet.</td></tr>`
                  }
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>
      ${
        hasCLVData
