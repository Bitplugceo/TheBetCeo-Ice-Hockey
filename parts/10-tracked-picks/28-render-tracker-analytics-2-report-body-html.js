/* PART of index.html. Inside renderTrackerAnalytics, piece 2 of 3. */
   
  const reportBodyHtml = `
      <div class="tracker-kpi-grid">
        <div class="tracker-kpi-card featured">
          <div class="tracker-kpi-label">Overall (same as Tracked Picks header)</div>
          <div class="tracker-kpi-value">${allTimeRecord.wins}W</div>
          <div class="tracker-kpi-sub">Losses ${allTimeRecord.losses} • Pushes ${allTimeRecord.pushes} • Win rate ${formatPct(allTimeRecord.winPct)} • ${allTimeRecord.settled} settled picks</div>
        </div>
        <div class="tracker-kpi-card">
          <div class="tracker-kpi-label">Active picks</div>
          <div class="tracker-kpi-value">${activeCount}</div>
          <div class="tracker-kpi-sub">Current model ${safeText(currentVersion)}</div>
        </div>
        <div class="tracker-kpi-card">
          <div class="tracker-kpi-label">Settled picks (learning-eligible)</div>
          <div class="tracker-kpi-value">${settled}</div>
          <div class="tracker-kpi-sub">of ${allTimeRecord.settled} settled picks • checkpoint target ${trackerMin} • excludes pushes/no-plays/other model versions</div>
        </div>
        <div class="tracker-kpi-card">
          <div class="tracker-kpi-label">Review status</div>
          <div class="tracker-kpi-value">${safeText(checkpointStatus)}</div>
          <div class="tracker-kpi-sub">${safeText(reviewVersionSub)}</div>
        </div>
        <div class="tracker-kpi-card">
          <div class="tracker-kpi-label">All-time (matches Tracked Picks page)</div>
          <div class="tracker-kpi-value">${allTimeRecord.settled}</div>
          <div class="tracker-kpi-sub">${allTimeRecord.wins}W-${allTimeRecord.losses}L-${allTimePushes}P • every version, incl. pushes</div>
        </div>
      </div>
      <div class="tracker-analytics-card">
        <div class="tracker-analytics-card-head">
          <div class="tracker-analytics-card-title">Checkpoint review</div>
          <div class="tracker-analytics-card-meta">${safeText(checkpointStatus)}</div>
        </div>
        <div class="tracker-analytics-card-body">
          <div class="tracker-review-list">
            ${reviewRows
              .map(
                (row) => `
              <div class="tracker-review-row">
                <div class="tracker-review-top">
                  <div class="tracker-review-area">${safeText(row.area)}</div>
                  <div class="tracker-review-status ${safeText(getReviewStatusClass(row.status))}">${safeText(row.status)}</div>
                </div>
                <div class="tracker-review-text"><strong>${safeText(row.decision)}</strong> — ${safeText(row.review)}</div>
                <div class="tracker-review-action">${safeText(row.action)}</div>
              </div>
            `,
              )
              .join("")}
          </div>
        </div>
      </div>
      <div class="tracker-analytics-card">
        <div class="tracker-analytics-card-head">
          <div class="tracker-analytics-card-title">Measurement lab</div>
          <div class="tracker-analytics-card-meta">Tracked-pick evidence only</div>
        </div>
        <div class="tracker-analytics-card-body">
          <div class="tracker-report-subtitle">This layer measures what the engine actually saved to tracker. "Latest-line move" is a proxy built from the most recent line the engine has seen for that exact event/market/side. It is useful, but it is not guaranteed closing-line truth.</div>
          <div class="table-wrap tracker-report-table-wrap">
            <table class="tracker-analytics-table">
              <thead>
                <tr>
                  <th>Experiment</th>
                  <th class="num">Settled picks</th>
                  <th class="num">Wins</th>
                  <th class="num">Losses</th>
                  <th class="num">Pushes</th>
                  <th class="rate">Win rate</th>
                  <th class="num">Net wins</th>
                </tr>
              </thead>
              <tbody>
                ${
                  bestPickShadow.rows.length
                    ? bestPickShadow.rows
                        .map(
                          (row) => `
                  <tr>
                    <td>${safeText(row.mode)}</td>
                    <td class="num">${Number(row.settled || 0)}</td>
                    <td class="num">${+Number(row.wins || 0).toFixed(2)}</td>
                    <td class="num">${+Number(row.losses || 0).toFixed(2)}</td>
                    <td class="num">${+Number(row.pushes || 0).toFixed(2)}</td>
                    <td class="rate">${safeText(formatPct(row.winPct))}</td>
                    <td class="num">${ihStrictFinite(row.netWins) ? safeText(Number(row.netWins).toFixed(0)) : "NaN"}</td>
                  </tr>
                `,
                        )
                        .join("")
                    : `<tr><td colspan="7" class="note">Need settled tracked picks before the best-pick-only shadow test can say anything useful.</td></tr>`
