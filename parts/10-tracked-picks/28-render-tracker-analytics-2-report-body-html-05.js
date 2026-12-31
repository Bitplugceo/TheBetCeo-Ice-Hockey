/* PART of index.html. Inside renderTrackerAnalytics, piece 2 of 3. */
                  }
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>
      <div class="tracker-analytics-card">
        <div class="tracker-analytics-card-head">
          <div class="tracker-analytics-card-title">Teams one by one</div>
          <div class="tracker-analytics-card-meta">Team-by-team learning</div>
        </div>
        <div class="tracker-analytics-card-body">
          <div class="table-wrap tracker-report-table-wrap">
            <table class="tracker-analytics-table">
              <thead>
                <tr>
                  <th>Team</th>
                  <th class="num">Wins</th>
                  <th class="num">Losses</th>
                  <th class="num">Pushes</th>
                  <th class="rate">Win rate</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                ${
                  teamDisplayRows.length
                    ? teamDisplayRows
                        .map(
                          (row) => `
                  <tr>
                    <td>${safeText(row.label || row.key || "Unknown")}</td>
                    <td class="num">${+Number(row.wins || 0).toFixed(2)}</td>
                    <td class="num">${+Number(row.losses || 0).toFixed(2)}</td>
                    <td class="num">${+Number(row.pushes || 0).toFixed(2)}</td>
                    <td class="rate">${safeText(formatPct(row.winRate))}</td>
                    <td>${safeText(statusFromTeamRow(row))}</td>
                  </tr>
                `,
                        )
                        .join("")
                    : `<tr><td colspan="6" class="note">Tracker is checking teams one by one already. More settled picks will make this table stronger.</td></tr>`
                }
              </tbody>
            </table>
          </div>
        </div>
      </div>
      ${typeof ihRenderLearnerSection === "function" ? ihRenderLearnerSection() : ""}
      ${typeof ihRenderTeamMemorySection === "function" ? ihRenderTeamMemorySection() : ""}
      <div class="tracker-analytics-card" style="margin-top: 10px; border-color: #2a2a2a;">
        <div class="tracker-analytics-card-head" style="background: linear-gradient(90deg, #333 0%, #111 100%);">
          <div class="tracker-analytics-card-title" style="color: #ffd700;">👁️ GOD'S EYE: POST-MORTEM LOG</div>
          <div class="tracker-analytics-card-meta">Match-by-match diagnostic archive</div>
        </div>
        <div class="tracker-analytics-card-body">
          <div class="table-wrap tracker-report-table-wrap">
            <table class="tracker-analytics-table tracker-gods-eye-table">
              <colgroup>
                <col class="ge-col-matchup">
                <col class="ge-col-pick">
                <col class="ge-col-result">
                <col class="ge-col-context">
              </colgroup>
              <thead>
                <tr>
                  <th>Matchup & Market</th>
                  <th>Pick</th>
                  <th>Result</th>
                  <th>Context</th>
                </tr>
              </thead>
                          <tbody>
                ${
                  fallbackSettledPicks.length
                    ? [...fallbackSettledPicks]
                        .sort((a, b) => getTrackedPickTimeMs(b) - getTrackedPickTimeMs(a))
                        .slice(0, 40)
                        .map((p) => {
                          const engineStatus = ihTrackerPickOutcome(p) || "pending";
                           
                          const statusClass =
                            engineStatus === "win"
                              ? "color: var(--win-text) !important;"
                              : engineStatus === "loss"
                                ? "color: var(--loss-text) !important;"
                                : "color: var(--muted) !important;";
                          const diag = p.diagnostics || p.godsEyeMemory || {};
                           
                          const nA =
                            diag.netA != null && diag.netA !== "" && Number.isFinite(Number(diag.netA))
                              ? (Number(diag.netA) > 0 ? "+" : "") + Number(diag.netA).toFixed(1)
                              : "NaN";
                           
                          const nB =
                            diag.netB != null && diag.netB !== "" && Number.isFinite(Number(diag.netB))
                              ? (Number(diag.netB) > 0 ? "+" : "") + Number(diag.netB).toFixed(1)
                              : "NaN";
                           
