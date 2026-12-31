/* PART of index.html. Inside renderTrackerAnalytics, piece 2 of 3. */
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
