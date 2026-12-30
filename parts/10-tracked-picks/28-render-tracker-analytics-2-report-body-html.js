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
                           
                          const edge = ihTrackedEdgeGoalsText(p);
const _geSig = ihSigEncode(p.signature);
                           
                          return `
                    <tr>
                      <td>
                        <strong>${safeText(p.fixtureLabel || p.homeTeam + " vs " + p.awayTeam)}</strong><br>
                        <span style="color: var(--muted); font-size: 9px;">${safeText(p.marketName)} (Line: ${safeText(formatPickLine(p))})</span>
                      </td>
                      <td style="font-weight:bold;">${safeText(ihTableText(p))}</td>
                      <td onclick="settleTrackedPickManualFull(ihSigDecode('${_geSig}'))" style="font-weight:900; text-transform:uppercase; cursor:pointer; ${statusClass}" title="Click to edit or revert mistake">
                        ${TableView.isVoid(p) ? "void" : safeText(engineStatus)}
                        ${TableView.score(p.actualScore) ? `<br><span style="font-size:9px; color:var(--muted);">Score: ${safeText(TableView.score(p.actualScore))}</span>` : ""}
                      </td>
                                    <td style="font-size: 9px; color: var(--muted); line-height: 1.4;">
                        <strong>Edge:</strong> <span style="color:var(--text)">${edge}</span> | <strong>Grade:</strong> <span style="color:var(--text)">${safeText(p.confidenceGrade)}</span><br>
                        <strong>Net:</strong> A:${nA} B:${nB}<br>
                        <strong>Data:</strong> ${p.sampleTier ? safeText(String(p.sampleTier).toUpperCase()) : "NaN"}
                       </td>
                    </tr>
                  `;
                        })
                        .join("")
                    : `<tr><td colspan="4" class="note">No settled picks yet. The Eye is waiting.</td></tr>`
                }
              </tbody>
            </table>
          </div>
        </div>
      </div>
  `;
