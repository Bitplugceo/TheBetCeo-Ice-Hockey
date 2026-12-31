# TheBetCeo Ice Hockey 🏒

<!-- FILES START: written by node tools/audit.mjs --write -->

## 📂 The code, in small files

Every subject stands alone in its own folder. Tap a folder to open it, or tap a file below.

| | Subject | Folder | Files |
|---|---|---|---|
| 01 | **Start of the page: first safety, addresses, storage, buttons** | [`parts/01-start`](parts/01-start) | 26 |
| 03 | **Leagues and teams** | [`parts/03-leagues-and-teams`](parts/03-leagues-and-teams) | 16 |
| 04 | **Where games, results and statistics come from** | [`parts/04-data-sources`](parts/04-data-sources) | 16 |
| 05 | **Games of the day and betting lines** | [`parts/05-games-and-lines`](parts/05-games-and-lines) | 34 |
| 06 | **Last matches (form) and head to head** | [`parts/06-form-and-meetings`](parts/06-form-and-meetings) | 8 |
| 08 | **The engine: the numbers behind a prediction** | [`parts/08-engine`](parts/08-engine) | 28 |
| 09 | **Predict page: from the numbers to the pick** | [`parts/09-predict`](parts/09-predict) | 22 |
| 10 | **Tracked Picks page** | [`parts/10-tracked-picks`](parts/10-tracked-picks) | 82 |
| 11 | **Settling picks: win, loss, push** | [`parts/11-settle-picks`](parts/11-settle-picks) | 24 |
| 12 | **Learner** | [`parts/12-learner`](parts/12-learner) | 94 |
| 13 | **Brain that works in the background** | [`parts/13-background-brain`](parts/13-background-brain) | 18 |
| 14 | **Auto Parlay** | [`parts/14-auto-parlay`](parts/14-auto-parlay) | 29 |
| 15 | **Results by match and reports** | [`parts/15-results-and-reports`](parts/15-results-and-reports) | 4 |
| 16 | **Debug** | [`parts/16-debug`](parts/16-debug) | 19 |
| 17 | **Phone app: messages, storage, refresh, cloud copy** | [`parts/17-phone-app`](parts/17-phone-app) | 18 |
| 18 | **Look: colours, sizes, places** | [`parts/18-look`](parts/18-look) | 36 |
| 19 | **Server** | [`parts/19-server`](parts/19-server) | 56 |
| 20 | **Files that all six engines share** | [`shared`](shared) | 22 |
| 21 | **Server: its other files** | [`worker`](worker) | 18 |
| 22 | **App: service worker and small pages** | front folder | 1 |
| 23 | **Jobs and tools that run on GitHub** | [`tools`](tools) | 53 |
| 24 | **Timers on GitHub** | [`.github/workflows`](.github/workflows) | 7 |

### Every file

<details>
<summary><b>01. Start of the page: first safety, addresses, storage, buttons</b> (26)</summary>

- [parts/ORDER-index.html](parts/ORDER-index.html)
- [parts/01-start/01-addresses.js](parts/01-start/01-addresses.js)
- [parts/01-start/02-ios-no-focus-zoom.js](parts/01-start/02-ios-no-focus-zoom.js)
- [parts/01-start/03-move-old-storage-02.js](parts/01-start/03-move-old-storage-02.js)
- [parts/01-start/03-move-old-storage-03.js](parts/01-start/03-move-old-storage-03.js)
- [parts/01-start/03-move-old-storage.js](parts/01-start/03-move-old-storage.js)
- [parts/01-start/04-one-heavy-job-at-a-time.js](parts/01-start/04-one-heavy-job-at-a-time.js)
- [parts/01-start/05-free-storage.js](parts/01-start/05-free-storage.js)
- [parts/01-start/06-boot-errors-02.js](parts/01-start/06-boot-errors-02.js)
- [parts/01-start/06-boot-errors.js](parts/01-start/06-boot-errors.js)
- [parts/01-start/07-init-database-02.js](parts/01-start/07-init-database-02.js)
- [parts/01-start/07-init-database-03.js](parts/01-start/07-init-database-03.js)
- [parts/01-start/07-init-database.js](parts/01-start/07-init-database.js)
- [parts/01-start/08-write-async-storage-02.js](parts/01-start/08-write-async-storage-02.js)
- [parts/01-start/08-write-async-storage-03.js](parts/01-start/08-write-async-storage-03.js)
- [parts/01-start/08-write-async-storage.js](parts/01-start/08-write-async-storage.js)
- [parts/01-start/09-purge-zombie-tracker-storage-keys.js](parts/01-start/09-purge-zombie-tracker-storage-keys.js)
- [parts/01-start/10-app-state-02.js](parts/01-start/10-app-state-02.js)
- [parts/01-start/10-app-state-03.js](parts/01-start/10-app-state-03.js)
- [parts/01-start/10-app-state.js](parts/01-start/10-app-state.js)
- [parts/01-start/11-page-is-ready-1-02.js](parts/01-start/11-page-is-ready-1-02.js)
- [parts/01-start/11-page-is-ready-1-03.js](parts/01-start/11-page-is-ready-1-03.js)
- [parts/01-start/11-page-is-ready-1-04.js](parts/01-start/11-page-is-ready-1-04.js)
- [parts/01-start/11-page-is-ready-1-05.js](parts/01-start/11-page-is-ready-1-05.js)
- [parts/01-start/11-page-is-ready-1.js](parts/01-start/11-page-is-ready-1.js)
- [parts/01-start/12-page-is-ready-2.js](parts/01-start/12-page-is-ready-2.js)

</details>

<details>
<summary><b>03. Leagues and teams</b> (16)</summary>

- [parts/03-leagues-and-teams/01-ih-league-group.js](parts/03-leagues-and-teams/01-ih-league-group.js)
- [parts/03-leagues-and-teams/02-strict-team-name-match.js](parts/03-leagues-and-teams/02-strict-team-name-match.js)
- [parts/03-leagues-and-teams/03-normalize-league-key-02.js](parts/03-leagues-and-teams/03-normalize-league-key-02.js)
- [parts/03-leagues-and-teams/03-normalize-league-key.js](parts/03-leagues-and-teams/03-normalize-league-key.js)
- [parts/03-leagues-and-teams/04-set-team-input-integrity-tag-02.js](parts/03-leagues-and-teams/04-set-team-input-integrity-tag-02.js)
- [parts/03-leagues-and-teams/04-set-team-input-integrity-tag.js](parts/03-leagues-and-teams/04-set-team-input-integrity-tag.js)
- [parts/03-leagues-and-teams/05-on-team-input-02.js](parts/03-leagues-and-teams/05-on-team-input-02.js)
- [parts/03-leagues-and-teams/05-on-team-input-03.js](parts/03-leagues-and-teams/05-on-team-input-03.js)
- [parts/03-leagues-and-teams/05-on-team-input-04.js](parts/03-leagues-and-teams/05-on-team-input-04.js)
- [parts/03-leagues-and-teams/05-on-team-input.js](parts/03-leagues-and-teams/05-on-team-input.js)
- [parts/03-leagues-and-teams/06-on-league-change-02.js](parts/03-leagues-and-teams/06-on-league-change-02.js)
- [parts/03-leagues-and-teams/06-on-league-change.js](parts/03-leagues-and-teams/06-on-league-change.js)
- [parts/03-leagues-and-teams/07-league-picker-02.js](parts/03-leagues-and-teams/07-league-picker-02.js)
- [parts/03-leagues-and-teams/07-league-picker.js](parts/03-leagues-and-teams/07-league-picker.js)
- [parts/03-leagues-and-teams/08-ih-scope.js](parts/03-leagues-and-teams/08-ih-scope.js)
- [parts/03-leagues-and-teams/08-league-base.js](parts/03-leagues-and-teams/08-league-base.js)

</details>

<details>
<summary><b>04. Where games, results and statistics come from</b> (16)</summary>

- [parts/04-data-sources/01-sr-get-02.js](parts/04-data-sources/01-sr-get-02.js)
- [parts/04-data-sources/01-sr-get-03.js](parts/04-data-sources/01-sr-get-03.js)
- [parts/04-data-sources/01-sr-get-04.js](parts/04-data-sources/01-sr-get-04.js)
- [parts/04-data-sources/01-sr-get.js](parts/04-data-sources/01-sr-get.js)
- [parts/04-data-sources/02-hockey-process-team-events-core-02.js](parts/04-data-sources/02-hockey-process-team-events-core-02.js)
- [parts/04-data-sources/02-hockey-process-team-events-core.js](parts/04-data-sources/02-hockey-process-team-events-core.js)
- [parts/04-data-sources/03-fetch-t.js](parts/04-data-sources/03-fetch-t.js)
- [parts/04-data-sources/04-load-league-options-02.js](parts/04-data-sources/04-load-league-options-02.js)
- [parts/04-data-sources/04-load-league-options-03.js](parts/04-data-sources/04-load-league-options-03.js)
- [parts/04-data-sources/04-load-league-options-04.js](parts/04-data-sources/04-load-league-options-04.js)
- [parts/04-data-sources/04-load-league-options.js](parts/04-data-sources/04-load-league-options.js)
- [parts/04-data-sources/05-fetch-ice-hockey-team-stats-02.js](parts/04-data-sources/05-fetch-ice-hockey-team-stats-02.js)
- [parts/04-data-sources/05-fetch-ice-hockey-team-stats-03.js](parts/04-data-sources/05-fetch-ice-hockey-team-stats-03.js)
- [parts/04-data-sources/05-fetch-ice-hockey-team-stats-04.js](parts/04-data-sources/05-fetch-ice-hockey-team-stats-04.js)
- [parts/04-data-sources/05-fetch-ice-hockey-team-stats-05.js](parts/04-data-sources/05-fetch-ice-hockey-team-stats-05.js)
- [parts/04-data-sources/05-fetch-ice-hockey-team-stats.js](parts/04-data-sources/05-fetch-ice-hockey-team-stats.js)

</details>

<details>
<summary><b>05. Games of the day and betting lines</b> (34)</summary>

- [parts/05-games-and-lines/01-fixture-start-ms-02.js](parts/05-games-and-lines/01-fixture-start-ms-02.js)
- [parts/05-games-and-lines/01-fixture-start-ms-03.js](parts/05-games-and-lines/01-fixture-start-ms-03.js)
- [parts/05-games-and-lines/01-fixture-start-ms.js](parts/05-games-and-lines/01-fixture-start-ms.js)
- [parts/05-games-and-lines/02-sporty-flatten-events-02.js](parts/05-games-and-lines/02-sporty-flatten-events-02.js)
- [parts/05-games-and-lines/02-sporty-flatten-events.js](parts/05-games-and-lines/02-sporty-flatten-events.js)
- [parts/05-games-and-lines/03-sporty-json-02.js](parts/05-games-and-lines/03-sporty-json-02.js)
- [parts/05-games-and-lines/03-sporty-json-03.js](parts/05-games-and-lines/03-sporty-json-03.js)
- [parts/05-games-and-lines/03-sporty-json-04.js](parts/05-games-and-lines/03-sporty-json-04.js)
- [parts/05-games-and-lines/03-sporty-json.js](parts/05-games-and-lines/03-sporty-json.js)
- [parts/05-games-and-lines/04-sporty-fetch-event.js](parts/05-games-and-lines/04-sporty-fetch-event.js)
- [parts/05-games-and-lines/05-bookmaker-names-02.js](parts/05-games-and-lines/05-bookmaker-names-02.js)
- [parts/05-games-and-lines/05-bookmaker-names.js](parts/05-games-and-lines/05-bookmaker-names.js)
- [parts/05-games-and-lines/06-auto-resolve-sporty-event.js](parts/05-games-and-lines/06-auto-resolve-sporty-event.js)
- [parts/05-games-and-lines/07-line-entry.js](parts/05-games-and-lines/07-line-entry.js)
- [parts/05-games-and-lines/08-auto-apply-event.js](parts/05-games-and-lines/08-auto-apply-event.js)
- [parts/05-games-and-lines/09-auto-parse-diag.js](parts/05-games-and-lines/09-auto-parse-diag.js)
- [parts/05-games-and-lines/10-auto-fetch-lines-02.js](parts/05-games-and-lines/10-auto-fetch-lines-02.js)
- [parts/05-games-and-lines/10-auto-fetch-lines.js](parts/05-games-and-lines/10-auto-fetch-lines.js)
- [parts/05-games-and-lines/11-bookmaker-match-event-02.js](parts/05-games-and-lines/11-bookmaker-match-event-02.js)
- [parts/05-games-and-lines/11-bookmaker-match-event-03.js](parts/05-games-and-lines/11-bookmaker-match-event-03.js)
- [parts/05-games-and-lines/11-bookmaker-match-event-04.js](parts/05-games-and-lines/11-bookmaker-match-event-04.js)
- [parts/05-games-and-lines/11-bookmaker-match-event-05.js](parts/05-games-and-lines/11-bookmaker-match-event-05.js)
- [parts/05-games-and-lines/11-bookmaker-match-event.js](parts/05-games-and-lines/11-bookmaker-match-event.js)
- [parts/05-games-and-lines/12-parse-market-range-meta-02.js](parts/05-games-and-lines/12-parse-market-range-meta-02.js)
- [parts/05-games-and-lines/12-parse-market-range-meta.js](parts/05-games-and-lines/12-parse-market-range-meta.js)
- [parts/05-games-and-lines/13-get-current-fixture-meta-02.js](parts/05-games-and-lines/13-get-current-fixture-meta-02.js)
- [parts/05-games-and-lines/13-get-current-fixture-meta.js](parts/05-games-and-lines/13-get-current-fixture-meta.js)
- [parts/05-games-and-lines/14-load-fixtures-02.js](parts/05-games-and-lines/14-load-fixtures-02.js)
- [parts/05-games-and-lines/14-load-fixtures-03.js](parts/05-games-and-lines/14-load-fixtures-03.js)
- [parts/05-games-and-lines/14-load-fixtures-04.js](parts/05-games-and-lines/14-load-fixtures-04.js)
- [parts/05-games-and-lines/14-load-fixtures.js](parts/05-games-and-lines/14-load-fixtures.js)
- [parts/05-games-and-lines/15-pick-fixture-02.js](parts/05-games-and-lines/15-pick-fixture-02.js)
- [parts/05-games-and-lines/15-pick-fixture-03.js](parts/05-games-and-lines/15-pick-fixture-03.js)
- [parts/05-games-and-lines/15-pick-fixture.js](parts/05-games-and-lines/15-pick-fixture.js)

</details>

<details>
<summary><b>06. Last matches (form) and head to head</b> (8)</summary>

- [parts/06-form-and-meetings/01-last5-h2h.js](parts/06-form-and-meetings/01-last5-h2h.js)
- [parts/06-form-and-meetings/02-extract-h2h-from-events-02.js](parts/06-form-and-meetings/02-extract-h2h-from-events-02.js)
- [parts/06-form-and-meetings/02-extract-h2h-from-events.js](parts/06-form-and-meetings/02-extract-h2h-from-events.js)
- [parts/06-form-and-meetings/03-validate-last5-series-inputs-02.js](parts/06-form-and-meetings/03-validate-last5-series-inputs-02.js)
- [parts/06-form-and-meetings/03-validate-last5-series-inputs-03.js](parts/06-form-and-meetings/03-validate-last5-series-inputs-03.js)
- [parts/06-form-and-meetings/03-validate-last5-series-inputs.js](parts/06-form-and-meetings/03-validate-last5-series-inputs.js)
- [parts/06-form-and-meetings/04-filter-events-as-of.js](parts/06-form-and-meetings/04-filter-events-as-of.js)
- [parts/06-form-and-meetings/05-l5-ui.js](parts/06-form-and-meetings/05-l5-ui.js)

</details>

<details>
<summary><b>08. The engine: the numbers behind a prediction</b> (28)</summary>

- [parts/08-engine/01-strict-finite-02.js](parts/08-engine/01-strict-finite-02.js)
- [parts/08-engine/01-strict-finite.js](parts/08-engine/01-strict-finite.js)
- [parts/08-engine/02-last5-form-rows-02.js](parts/08-engine/02-last5-form-rows-02.js)
- [parts/08-engine/02-last5-form-rows.js](parts/08-engine/02-last5-form-rows.js)
- [parts/08-engine/03-last5-apply-gate-02.js](parts/08-engine/03-last5-apply-gate-02.js)
- [parts/08-engine/03-last5-apply-gate.js](parts/08-engine/03-last5-apply-gate.js)
- [parts/08-engine/04-merge-t6-into-integrity.js](parts/08-engine/04-merge-t6-into-integrity.js)
- [parts/08-engine/05-record-margin-reason-02.js](parts/08-engine/05-record-margin-reason-02.js)
- [parts/08-engine/05-record-margin-reason.js](parts/08-engine/05-record-margin-reason.js)
- [parts/08-engine/06-resolve-prediction-as-of-02.js](parts/08-engine/06-resolve-prediction-as-of-02.js)
- [parts/08-engine/06-resolve-prediction-as-of-03.js](parts/08-engine/06-resolve-prediction-as-of-03.js)
- [parts/08-engine/06-resolve-prediction-as-of.js](parts/08-engine/06-resolve-prediction-as-of.js)
- [parts/08-engine/07-get-league-market-eligibility-02.js](parts/08-engine/07-get-league-market-eligibility-02.js)
- [parts/08-engine/07-get-league-market-eligibility.js](parts/08-engine/07-get-league-market-eligibility.js)
- [parts/08-engine/08-ratings.js](parts/08-engine/08-ratings.js)
- [parts/08-engine/09-run-model-02.js](parts/08-engine/09-run-model-02.js)
- [parts/08-engine/09-run-model-03.js](parts/08-engine/09-run-model-03.js)
- [parts/08-engine/09-run-model.js](parts/08-engine/09-run-model.js)
- [parts/08-engine/10-build-unified-full-market-simulation-02.js](parts/08-engine/10-build-unified-full-market-simulation-02.js)
- [parts/08-engine/10-build-unified-full-market-simulation-03.js](parts/08-engine/10-build-unified-full-market-simulation-03.js)
- [parts/08-engine/10-build-unified-full-market-simulation-04.js](parts/08-engine/10-build-unified-full-market-simulation-04.js)
- [parts/08-engine/10-build-unified-full-market-simulation.js](parts/08-engine/10-build-unified-full-market-simulation.js)
- [parts/08-engine/11-ih-intervals.js](parts/08-engine/11-ih-intervals.js)
- [parts/08-engine/12-ih-core.js](parts/08-engine/12-ih-core.js)
- [parts/08-engine/13-ih-context.js](parts/08-engine/13-ih-context.js)
- [parts/08-engine/14-ih-learning.js](parts/08-engine/14-ih-learning.js)
- [parts/08-engine/15-ih-supply.js](parts/08-engine/15-ih-supply.js)
- [parts/08-engine/16-ih-sporty-first.js](parts/08-engine/16-ih-sporty-first.js)

</details>

<details>
<summary><b>09. Predict page: from the numbers to the pick</b> (22)</summary>

- [parts/09-predict/01-page-league-section-02.html](parts/09-predict/01-page-league-section-02.html)
- [parts/09-predict/01-page-league-section.html](parts/09-predict/01-page-league-section.html)
- [parts/09-predict/02-page-a-qx-section-02.html](parts/09-predict/02-page-a-qx-section-02.html)
- [parts/09-predict/02-page-a-qx-section.html](parts/09-predict/02-page-a-qx-section.html)
- [parts/09-predict/03-page-h2h-section-02.html](parts/09-predict/03-page-h2h-section-02.html)
- [parts/09-predict/03-page-h2h-section.html](parts/09-predict/03-page-h2h-section.html)
- [parts/09-predict/04-update-team-ui-from-stats-02.js](parts/09-predict/04-update-team-ui-from-stats-02.js)
- [parts/09-predict/04-update-team-ui-from-stats-03.js](parts/09-predict/04-update-team-ui-from-stats-03.js)
- [parts/09-predict/04-update-team-ui-from-stats.js](parts/09-predict/04-update-team-ui-from-stats.js)
- [parts/09-predict/05-validate-fetch-section-02.js](parts/09-predict/05-validate-fetch-section-02.js)
- [parts/09-predict/05-validate-fetch-section.js](parts/09-predict/05-validate-fetch-section.js)
- [parts/09-predict/06-set-manual-source.js](parts/09-predict/06-set-manual-source.js)
- [parts/09-predict/07-venue-skip-notice-02.js](parts/09-predict/07-venue-skip-notice-02.js)
- [parts/09-predict/07-venue-skip-notice.js](parts/09-predict/07-venue-skip-notice.js)
- [parts/09-predict/08-clear-side-fields.js](parts/09-predict/08-clear-side-fields.js)
- [parts/09-predict/09-make-sections-collapsible.js](parts/09-predict/09-make-sections-collapsible.js)
- [parts/09-predict/10-fill-venue-market-inputs-02.js](parts/09-predict/10-fill-venue-market-inputs-02.js)
- [parts/09-predict/10-fill-venue-market-inputs.js](parts/09-predict/10-fill-venue-market-inputs.js)
- [parts/09-predict/11-wipe-match-state.js](parts/09-predict/11-wipe-match-state.js)
- [parts/09-predict/12-clear-all.js](parts/09-predict/12-clear-all.js)
- [parts/09-predict/13-run-engine-02.js](parts/09-predict/13-run-engine-02.js)
- [parts/09-predict/13-run-engine.js](parts/09-predict/13-run-engine.js)

</details>

<details>
<summary><b>10. Tracked Picks page</b> (82)</summary>

- [parts/10-tracked-picks/01-page-tracker-analytics-panel-02.html](parts/10-tracked-picks/01-page-tracker-analytics-panel-02.html)
- [parts/10-tracked-picks/01-page-tracker-analytics-panel.html](parts/10-tracked-picks/01-page-tracker-analytics-panel.html)
- [parts/10-tracked-picks/02-get-tracker-user-key-02.js](parts/10-tracked-picks/02-get-tracker-user-key-02.js)
- [parts/10-tracked-picks/02-get-tracker-user-key.js](parts/10-tracked-picks/02-get-tracker-user-key.js)
- [parts/10-tracked-picks/03-load-tracker-state-from-local-02.js](parts/10-tracked-picks/03-load-tracker-state-from-local-02.js)
- [parts/10-tracked-picks/03-load-tracker-state-from-local-03.js](parts/10-tracked-picks/03-load-tracker-state-from-local-03.js)
- [parts/10-tracked-picks/03-load-tracker-state-from-local-04.js](parts/10-tracked-picks/03-load-tracker-state-from-local-04.js)
- [parts/10-tracked-picks/03-load-tracker-state-from-local.js](parts/10-tracked-picks/03-load-tracker-state-from-local.js)
- [parts/10-tracked-picks/04-get-canonical-tracked-picks-pool-02.js](parts/10-tracked-picks/04-get-canonical-tracked-picks-pool-02.js)
- [parts/10-tracked-picks/04-get-canonical-tracked-picks-pool.js](parts/10-tracked-picks/04-get-canonical-tracked-picks-pool.js)
- [parts/10-tracked-picks/05-rd-build-tracker-derived-state-from-02.js](parts/10-tracked-picks/05-rd-build-tracker-derived-state-from-02.js)
- [parts/10-tracked-picks/05-rd-build-tracker-derived-state-from-03.js](parts/10-tracked-picks/05-rd-build-tracker-derived-state-from-03.js)
- [parts/10-tracked-picks/05-rd-build-tracker-derived-state-from-04.js](parts/10-tracked-picks/05-rd-build-tracker-derived-state-from-04.js)
- [parts/10-tracked-picks/05-rd-build-tracker-derived-state-from.js](parts/10-tracked-picks/05-rd-build-tracker-derived-state-from.js)
- [parts/10-tracked-picks/06-perma-deleted-picks.js](parts/10-tracked-picks/06-perma-deleted-picks.js)
- [parts/10-tracked-picks/07-is-perma-deleted-pick.js](parts/10-tracked-picks/07-is-perma-deleted-pick.js)
- [parts/10-tracked-picks/08-tracker-panel-copy-text.js](parts/10-tracked-picks/08-tracker-panel-copy-text.js)
- [parts/10-tracked-picks/09-tracker-views-02.js](parts/10-tracked-picks/09-tracker-views-02.js)
- [parts/10-tracked-picks/09-tracker-views.js](parts/10-tracked-picks/09-tracker-views.js)
- [parts/10-tracked-picks/10-format-pick-line-02.js](parts/10-tracked-picks/10-format-pick-line-02.js)
- [parts/10-tracked-picks/10-format-pick-line.js](parts/10-tracked-picks/10-format-pick-line.js)
- [parts/10-tracked-picks/11-ensure-tracked-pick-keys-02.js](parts/10-tracked-picks/11-ensure-tracked-pick-keys-02.js)
- [parts/10-tracked-picks/11-ensure-tracked-pick-keys-03.js](parts/10-tracked-picks/11-ensure-tracked-pick-keys-03.js)
- [parts/10-tracked-picks/11-ensure-tracked-pick-keys.js](parts/10-tracked-picks/11-ensure-tracked-pick-keys.js)
- [parts/10-tracked-picks/12-rebuild-tracker-stats.js](parts/10-tracked-picks/12-rebuild-tracker-stats.js)
- [parts/10-tracked-picks/13-push-tracker-state-to-server-02.js](parts/10-tracked-picks/13-push-tracker-state-to-server-02.js)
- [parts/10-tracked-picks/13-push-tracker-state-to-server-03.js](parts/10-tracked-picks/13-push-tracker-state-to-server-03.js)
- [parts/10-tracked-picks/13-push-tracker-state-to-server-04.js](parts/10-tracked-picks/13-push-tracker-state-to-server-04.js)
- [parts/10-tracked-picks/13-push-tracker-state-to-server.js](parts/10-tracked-picks/13-push-tracker-state-to-server.js)
- [parts/10-tracked-picks/14-repair-missing-tracker-coverage-02.js](parts/10-tracked-picks/14-repair-missing-tracker-coverage-02.js)
- [parts/10-tracked-picks/14-repair-missing-tracker-coverage-03.js](parts/10-tracked-picks/14-repair-missing-tracker-coverage-03.js)
- [parts/10-tracked-picks/14-repair-missing-tracker-coverage.js](parts/10-tracked-picks/14-repair-missing-tracker-coverage.js)
- [parts/10-tracked-picks/15-tk3-load-missing-snapshots-02.js](parts/10-tracked-picks/15-tk3-load-missing-snapshots-02.js)
- [parts/10-tracked-picks/15-tk3-load-missing-snapshots-03.js](parts/10-tracked-picks/15-tk3-load-missing-snapshots-03.js)
- [parts/10-tracked-picks/15-tk3-load-missing-snapshots-04.js](parts/10-tracked-picks/15-tk3-load-missing-snapshots-04.js)
- [parts/10-tracked-picks/15-tk3-load-missing-snapshots-05.js](parts/10-tracked-picks/15-tk3-load-missing-snapshots-05.js)
- [parts/10-tracked-picks/15-tk3-load-missing-snapshots.js](parts/10-tracked-picks/15-tk3-load-missing-snapshots.js)
- [parts/10-tracked-picks/16-refresh-tracker-in-background-02.js](parts/10-tracked-picks/16-refresh-tracker-in-background-02.js)
- [parts/10-tracked-picks/16-refresh-tracker-in-background.js](parts/10-tracked-picks/16-refresh-tracker-in-background.js)
- [parts/10-tracked-picks/17-live-remember.js](parts/10-tracked-picks/17-live-remember.js)
- [parts/10-tracked-picks/18-poll-live-game-clocks-impl-02.js](parts/10-tracked-picks/18-poll-live-game-clocks-impl-02.js)
- [parts/10-tracked-picks/18-poll-live-game-clocks-impl-03.js](parts/10-tracked-picks/18-poll-live-game-clocks-impl-03.js)
- [parts/10-tracked-picks/18-poll-live-game-clocks-impl-04.js](parts/10-tracked-picks/18-poll-live-game-clocks-impl-04.js)
- [parts/10-tracked-picks/18-poll-live-game-clocks-impl.js](parts/10-tracked-picks/18-poll-live-game-clocks-impl.js)
- [parts/10-tracked-picks/19-hydrate-tracked-picks-02.js](parts/10-tracked-picks/19-hydrate-tracked-picks-02.js)
- [parts/10-tracked-picks/19-hydrate-tracked-picks-03.js](parts/10-tracked-picks/19-hydrate-tracked-picks-03.js)
- [parts/10-tracked-picks/19-hydrate-tracked-picks.js](parts/10-tracked-picks/19-hydrate-tracked-picks.js)
- [parts/10-tracked-picks/20-mid-line-copy.js](parts/10-tracked-picks/20-mid-line-copy.js)
- [parts/10-tracked-picks/21-merge-tracker-states-02.js](parts/10-tracked-picks/21-merge-tracker-states-02.js)
- [parts/10-tracked-picks/21-merge-tracker-states-03.js](parts/10-tracked-picks/21-merge-tracker-states-03.js)
- [parts/10-tracked-picks/21-merge-tracker-states.js](parts/10-tracked-picks/21-merge-tracker-states.js)
- [parts/10-tracked-picks/22-reconcile-tracker-bucket-conflicts-02.js](parts/10-tracked-picks/22-reconcile-tracker-bucket-conflicts-02.js)
- [parts/10-tracked-picks/22-reconcile-tracker-bucket-conflicts-03.js](parts/10-tracked-picks/22-reconcile-tracker-bucket-conflicts-03.js)
- [parts/10-tracked-picks/22-reconcile-tracker-bucket-conflicts.js](parts/10-tracked-picks/22-reconcile-tracker-bucket-conflicts.js)
- [parts/10-tracked-picks/23-sort-tracked-picks-by-status-and.js](parts/10-tracked-picks/23-sort-tracked-picks-by-status-and.js)
- [parts/10-tracked-picks/24-one-pick-02.js](parts/10-tracked-picks/24-one-pick-02.js)
- [parts/10-tracked-picks/24-one-pick.js](parts/10-tracked-picks/24-one-pick.js)
- [parts/10-tracked-picks/25-render-tracked-picks-02.js](parts/10-tracked-picks/25-render-tracked-picks-02.js)
- [parts/10-tracked-picks/25-render-tracked-picks-03.js](parts/10-tracked-picks/25-render-tracked-picks-03.js)
- [parts/10-tracked-picks/25-render-tracked-picks-04.js](parts/10-tracked-picks/25-render-tracked-picks-04.js)
- [parts/10-tracked-picks/25-render-tracked-picks.js](parts/10-tracked-picks/25-render-tracked-picks.js)
- [parts/10-tracked-picks/26-render-tracker-summary-header.js](parts/10-tracked-picks/26-render-tracker-summary-header.js)
- [parts/10-tracked-picks/27-render-tracker-analytics-1-build-grouped-rows-02.js](parts/10-tracked-picks/27-render-tracker-analytics-1-build-grouped-rows-02.js)
- [parts/10-tracked-picks/27-render-tracker-analytics-1-build-grouped-rows-03.js](parts/10-tracked-picks/27-render-tracker-analytics-1-build-grouped-rows-03.js)
- [parts/10-tracked-picks/27-render-tracker-analytics-1-build-grouped-rows-04.js](parts/10-tracked-picks/27-render-tracker-analytics-1-build-grouped-rows-04.js)
- [parts/10-tracked-picks/27-render-tracker-analytics-1-build-grouped-rows.js](parts/10-tracked-picks/27-render-tracker-analytics-1-build-grouped-rows.js)
- [parts/10-tracked-picks/28-render-tracker-analytics-2-report-body-html-02.js](parts/10-tracked-picks/28-render-tracker-analytics-2-report-body-html-02.js)
- [parts/10-tracked-picks/28-render-tracker-analytics-2-report-body-html-03.js](parts/10-tracked-picks/28-render-tracker-analytics-2-report-body-html-03.js)
- [parts/10-tracked-picks/28-render-tracker-analytics-2-report-body-html-04.js](parts/10-tracked-picks/28-render-tracker-analytics-2-report-body-html-04.js)
- [parts/10-tracked-picks/28-render-tracker-analytics-2-report-body-html-05.js](parts/10-tracked-picks/28-render-tracker-analytics-2-report-body-html-05.js)
- [parts/10-tracked-picks/28-render-tracker-analytics-2-report-body-html-06.js](parts/10-tracked-picks/28-render-tracker-analytics-2-report-body-html-06.js)
- [parts/10-tracked-picks/28-render-tracker-analytics-2-report-body-html.js](parts/10-tracked-picks/28-render-tracker-analytics-2-report-body-html.js)
- [parts/10-tracked-picks/29-render-tracker-analytics-3-g-last-rendered-tracker-version.js](parts/10-tracked-picks/29-render-tracker-analytics-3-g-last-rendered-tracker-version.js)
- [parts/10-tracked-picks/30-margin-pick-text.js](parts/10-tracked-picks/30-margin-pick-text.js)
- [parts/10-tracked-picks/31-handle-tracked-picks-action-click-02.js](parts/10-tracked-picks/31-handle-tracked-picks-action-click-02.js)
- [parts/10-tracked-picks/31-handle-tracked-picks-action-click-03.js](parts/10-tracked-picks/31-handle-tracked-picks-action-click-03.js)
- [parts/10-tracked-picks/31-handle-tracked-picks-action-click-04.js](parts/10-tracked-picks/31-handle-tracked-picks-action-click-04.js)
- [parts/10-tracked-picks/31-handle-tracked-picks-action-click.js](parts/10-tracked-picks/31-handle-tracked-picks-action-click.js)
- [parts/10-tracked-picks/32-add-tracked-picks-02.js](parts/10-tracked-picks/32-add-tracked-picks-02.js)
- [parts/10-tracked-picks/32-add-tracked-picks.js](parts/10-tracked-picks/32-add-tracked-picks.js)
- [parts/10-tracked-picks/33-tracker-fullscreen-02.js](parts/10-tracked-picks/33-tracker-fullscreen-02.js)
- [parts/10-tracked-picks/33-tracker-fullscreen.js](parts/10-tracked-picks/33-tracker-fullscreen.js)

</details>

<details>
<summary><b>11. Settling picks: win, loss, push</b> (24)</summary>

- [parts/11-settle-picks/01-parse-final-score.js](parts/11-settle-picks/01-parse-final-score.js)
- [parts/11-settle-picks/02-restore-wrongly-repaired-picks.js](parts/11-settle-picks/02-restore-wrongly-repaired-picks.js)
- [parts/11-settle-picks/03-prompt-manual-settle-value-02.js](parts/11-settle-picks/03-prompt-manual-settle-value-02.js)
- [parts/11-settle-picks/03-prompt-manual-settle-value-03.js](parts/11-settle-picks/03-prompt-manual-settle-value-03.js)
- [parts/11-settle-picks/03-prompt-manual-settle-value.js](parts/11-settle-picks/03-prompt-manual-settle-value.js)
- [parts/11-settle-picks/04-settle-tracked-pick-manual-full-02.js](parts/11-settle-picks/04-settle-tracked-pick-manual-full-02.js)
- [parts/11-settle-picks/04-settle-tracked-pick-manual-full-03.js](parts/11-settle-picks/04-settle-tracked-pick-manual-full-03.js)
- [parts/11-settle-picks/04-settle-tracked-pick-manual-full-04.js](parts/11-settle-picks/04-settle-tracked-pick-manual-full-04.js)
- [parts/11-settle-picks/04-settle-tracked-pick-manual-full.js](parts/11-settle-picks/04-settle-tracked-pick-manual-full.js)
- [parts/11-settle-picks/05-early-wrong.js](parts/11-settle-picks/05-early-wrong.js)
- [parts/11-settle-picks/06-settle-pending-picks-from-competition-02.js](parts/11-settle-picks/06-settle-pending-picks-from-competition-02.js)
- [parts/11-settle-picks/06-settle-pending-picks-from-competition-03.js](parts/11-settle-picks/06-settle-pending-picks-from-competition-03.js)
- [parts/11-settle-picks/06-settle-pending-picks-from-competition.js](parts/11-settle-picks/06-settle-pending-picks-from-competition.js)
- [parts/11-settle-picks/07-regulation-goals.js](parts/11-settle-picks/07-regulation-goals.js)
- [parts/11-settle-picks/08-period-scoreline-for-pick-02.js](parts/11-settle-picks/08-period-scoreline-for-pick-02.js)
- [parts/11-settle-picks/08-period-scoreline-for-pick.js](parts/11-settle-picks/08-period-scoreline-for-pick.js)
- [parts/11-settle-picks/09-settle-tracked-pick-from-competition-core-02.js](parts/11-settle-picks/09-settle-tracked-pick-from-competition-core-02.js)
- [parts/11-settle-picks/09-settle-tracked-pick-from-competition-core-03.js](parts/11-settle-picks/09-settle-tracked-pick-from-competition-core-03.js)
- [parts/11-settle-picks/09-settle-tracked-pick-from-competition-core-04.js](parts/11-settle-picks/09-settle-tracked-pick-from-competition-core-04.js)
- [parts/11-settle-picks/09-settle-tracked-pick-from-competition-core.js](parts/11-settle-picks/09-settle-tracked-pick-from-competition-core.js)
- [parts/11-settle-picks/10-refresh-tracked-pick-results-02.js](parts/11-settle-picks/10-refresh-tracked-pick-results-02.js)
- [parts/11-settle-picks/10-refresh-tracked-pick-results-03.js](parts/11-settle-picks/10-refresh-tracked-pick-results-03.js)
- [parts/11-settle-picks/10-refresh-tracked-pick-results-04.js](parts/11-settle-picks/10-refresh-tracked-pick-results-04.js)
- [parts/11-settle-picks/10-refresh-tracked-pick-results.js](parts/11-settle-picks/10-refresh-tracked-pick-results.js)

</details>

<details>
<summary><b>12. Learner</b> (94)</summary>

- [parts/12-learner/01-is-pick-eligible-for-learning.js](parts/12-learner/01-is-pick-eligible-for-learning.js)
- [parts/12-learner/02-get-bucket-reliability-score.js](parts/12-learner/02-get-bucket-reliability-score.js)
- [parts/12-learner/03-render-team-memory-section.js](parts/12-learner/03-render-team-memory-section.js)
- [parts/12-learner/04-collapse-picks-to-event-observations.js](parts/12-learner/04-collapse-picks-to-event-observations.js)
- [parts/12-learner/05-line-score.js](parts/12-learner/05-line-score.js)
- [parts/12-learner/06-learner-1-al-reopen-02.js](parts/12-learner/06-learner-1-al-reopen-02.js)
- [parts/12-learner/06-learner-1-al-reopen-03.js](parts/12-learner/06-learner-1-al-reopen-03.js)
- [parts/12-learner/06-learner-1-al-reopen-04.js](parts/12-learner/06-learner-1-al-reopen-04.js)
- [parts/12-learner/06-learner-1-al-reopen.js](parts/12-learner/06-learner-1-al-reopen.js)
- [parts/12-learner/07-learner-2-al-init-02.js](parts/12-learner/07-learner-2-al-init-02.js)
- [parts/12-learner/07-learner-2-al-init-03.js](parts/12-learner/07-learner-2-al-init-03.js)
- [parts/12-learner/07-learner-2-al-init-04.js](parts/12-learner/07-learner-2-al-init-04.js)
- [parts/12-learner/07-learner-2-al-init.js](parts/12-learner/07-learner-2-al-init.js)
- [parts/12-learner/08-learner-3-al-import-legacy-tracker-pick-02.js](parts/12-learner/08-learner-3-al-import-legacy-tracker-pick-02.js)
- [parts/12-learner/08-learner-3-al-import-legacy-tracker-pick-03.js](parts/12-learner/08-learner-3-al-import-legacy-tracker-pick-03.js)
- [parts/12-learner/08-learner-3-al-import-legacy-tracker-pick.js](parts/12-learner/08-learner-3-al-import-legacy-tracker-pick.js)
- [parts/12-learner/09-learner-4-al-try-legacy-migration-02.js](parts/12-learner/09-learner-4-al-try-legacy-migration-02.js)
- [parts/12-learner/09-learner-4-al-try-legacy-migration-03.js](parts/12-learner/09-learner-4-al-try-legacy-migration-03.js)
- [parts/12-learner/09-learner-4-al-try-legacy-migration.js](parts/12-learner/09-learner-4-al-try-legacy-migration.js)
- [parts/12-learner/10-learner-5-al-capture-prediction-batch-02.js](parts/12-learner/10-learner-5-al-capture-prediction-batch-02.js)
- [parts/12-learner/10-learner-5-al-capture-prediction-batch-03.js](parts/12-learner/10-learner-5-al-capture-prediction-batch-03.js)
- [parts/12-learner/10-learner-5-al-capture-prediction-batch.js](parts/12-learner/10-learner-5-al-capture-prediction-batch.js)
- [parts/12-learner/11-learner-6-al-settle-from-competition-02.js](parts/12-learner/11-learner-6-al-settle-from-competition-02.js)
- [parts/12-learner/11-learner-6-al-settle-from-competition-03.js](parts/12-learner/11-learner-6-al-settle-from-competition-03.js)
- [parts/12-learner/11-learner-6-al-settle-from-competition-04.js](parts/12-learner/11-learner-6-al-settle-from-competition-04.js)
- [parts/12-learner/11-learner-6-al-settle-from-competition.js](parts/12-learner/11-learner-6-al-settle-from-competition.js)
- [parts/12-learner/12-learner-7-al-fit-bias-02.js](parts/12-learner/12-learner-7-al-fit-bias-02.js)
- [parts/12-learner/12-learner-7-al-fit-bias-03.js](parts/12-learner/12-learner-7-al-fit-bias-03.js)
- [parts/12-learner/12-learner-7-al-fit-bias.js](parts/12-learner/12-learner-7-al-fit-bias.js)
- [parts/12-learner/13-learner-8-al-train-all-02.js](parts/12-learner/13-learner-8-al-train-all-02.js)
- [parts/12-learner/13-learner-8-al-train-all-03.js](parts/12-learner/13-learner-8-al-train-all-03.js)
- [parts/12-learner/13-learner-8-al-train-all-04.js](parts/12-learner/13-learner-8-al-train-all-04.js)
- [parts/12-learner/13-learner-8-al-train-all.js](parts/12-learner/13-learner-8-al-train-all.js)
- [parts/12-learner/14-learner-9-rl-pull-02.js](parts/12-learner/14-learner-9-rl-pull-02.js)
- [parts/12-learner/14-learner-9-rl-pull-03.js](parts/12-learner/14-learner-9-rl-pull-03.js)
- [parts/12-learner/14-learner-9-rl-pull.js](parts/12-learner/14-learner-9-rl-pull.js)
- [parts/12-learner/15-al-render-page-1-form-window-audit-html.js](parts/12-learner/15-al-render-page-1-form-window-audit-html.js)
- [parts/12-learner/16-al-render-page-2-ih-engine-section.js](parts/12-learner/16-al-render-page-2-ih-engine-section.js)
- [parts/12-learner/17-learner-13-iho-backtest-02.js](parts/12-learner/17-learner-13-iho-backtest-02.js)
- [parts/12-learner/17-learner-13-iho-backtest-03.js](parts/12-learner/17-learner-13-iho-backtest-03.js)
- [parts/12-learner/17-learner-13-iho-backtest-04.js](parts/12-learner/17-learner-13-iho-backtest-04.js)
- [parts/12-learner/17-learner-13-iho-backtest.js](parts/12-learner/17-learner-13-iho-backtest.js)
- [parts/12-learner/18-learner-14-iho-readiness-html-02.js](parts/12-learner/18-learner-14-iho-readiness-html-02.js)
- [parts/12-learner/18-learner-14-iho-readiness-html.js](parts/12-learner/18-learner-14-iho-readiness-html.js)
- [parts/12-learner/19-learner-15-br-run-02.js](parts/12-learner/19-learner-15-br-run-02.js)
- [parts/12-learner/19-learner-15-br-run.js](parts/12-learner/19-learner-15-br-run.js)
- [parts/12-learner/20-omega-1-hist-event-row-02.js](parts/12-learner/20-omega-1-hist-event-row-02.js)
- [parts/12-learner/20-omega-1-hist-event-row.js](parts/12-learner/20-omega-1-hist-event-row.js)
- [parts/12-learner/21-omega-2-recover-historical-ledger-02.js](parts/12-learner/21-omega-2-recover-historical-ledger-02.js)
- [parts/12-learner/21-omega-2-recover-historical-ledger-03.js](parts/12-learner/21-omega-2-recover-historical-ledger-03.js)
- [parts/12-learner/21-omega-2-recover-historical-ledger.js](parts/12-learner/21-omega-2-recover-historical-ledger.js)
- [parts/12-learner/22-omega-3-loss-forensics-02.js](parts/12-learner/22-omega-3-loss-forensics-02.js)
- [parts/12-learner/22-omega-3-loss-forensics-03.js](parts/12-learner/22-omega-3-loss-forensics-03.js)
- [parts/12-learner/22-omega-3-loss-forensics-04.js](parts/12-learner/22-omega-3-loss-forensics-04.js)
- [parts/12-learner/22-omega-3-loss-forensics.js](parts/12-learner/22-omega-3-loss-forensics.js)
- [parts/12-learner/23-omega-4-build-facts-02.js](parts/12-learner/23-omega-4-build-facts-02.js)
- [parts/12-learner/23-omega-4-build-facts-03.js](parts/12-learner/23-omega-4-build-facts-03.js)
- [parts/12-learner/23-omega-4-build-facts.js](parts/12-learner/23-omega-4-build-facts.js)
- [parts/12-learner/24-omega-5-run-lab-02.js](parts/12-learner/24-omega-5-run-lab-02.js)
- [parts/12-learner/24-omega-5-run-lab-03.js](parts/12-learner/24-omega-5-run-lab-03.js)
- [parts/12-learner/24-omega-5-run-lab.js](parts/12-learner/24-omega-5-run-lab.js)
- [parts/12-learner/25-omega-6-catch-up-settle-02.js](parts/12-learner/25-omega-6-catch-up-settle-02.js)
- [parts/12-learner/25-omega-6-catch-up-settle-03.js](parts/12-learner/25-omega-6-catch-up-settle-03.js)
- [parts/12-learner/25-omega-6-catch-up-settle.js](parts/12-learner/25-omega-6-catch-up-settle.js)
- [parts/12-learner/26-omega-7-watchdog-02.js](parts/12-learner/26-omega-7-watchdog-02.js)
- [parts/12-learner/26-omega-7-watchdog.js](parts/12-learner/26-omega-7-watchdog.js)
- [parts/12-learner/27-omega-8-css-02.js](parts/12-learner/27-omega-8-css-02.js)
- [parts/12-learner/27-omega-8-css-03.js](parts/12-learner/27-omega-8-css-03.js)
- [parts/12-learner/27-omega-8-css.js](parts/12-learner/27-omega-8-css.js)
- [parts/12-learner/28-omega-9-info.js](parts/12-learner/28-omega-9-info.js)
- [parts/12-learner/29-omega-10-learning-hub-html.js](parts/12-learner/29-omega-10-learning-hub-html.js)
- [parts/12-learner/30-omega-11-render.js](parts/12-learner/30-omega-11-render.js)
- [parts/12-learner/31-omega-12-ensure-learner-info-buttons-02.js](parts/12-learner/31-omega-12-ensure-learner-info-buttons-02.js)
- [parts/12-learner/31-omega-12-ensure-learner-info-buttons.js](parts/12-learner/31-omega-12-ensure-learner-info-buttons.js)
- [parts/12-learner/32-learner-suite-02.js](parts/12-learner/32-learner-suite-02.js)
- [parts/12-learner/32-learner-suite.js](parts/12-learner/32-learner-suite.js)
- [parts/12-learner/33-god-supervisor-1-scan-and-research-02.js](parts/12-learner/33-god-supervisor-1-scan-and-research-02.js)
- [parts/12-learner/33-god-supervisor-1-scan-and-research.js](parts/12-learner/33-god-supervisor-1-scan-and-research.js)
- [parts/12-learner/34-god-supervisor-2-render.js](parts/12-learner/34-god-supervisor-2-render.js)
- [parts/12-learner/35-learner-start.js](parts/12-learner/35-learner-start.js)
- [parts/12-learner/36-edge-lab-1-ledger-rows-02.js](parts/12-learner/36-edge-lab-1-ledger-rows-02.js)
- [parts/12-learner/36-edge-lab-1-ledger-rows-03.js](parts/12-learner/36-edge-lab-1-ledger-rows-03.js)
- [parts/12-learner/36-edge-lab-1-ledger-rows.js](parts/12-learner/36-edge-lab-1-ledger-rows.js)
- [parts/12-learner/37-edge-lab-2-calibration-02.js](parts/12-learner/37-edge-lab-2-calibration-02.js)
- [parts/12-learner/37-edge-lab-2-calibration-03.js](parts/12-learner/37-edge-lab-2-calibration-03.js)
- [parts/12-learner/37-edge-lab-2-calibration.js](parts/12-learner/37-edge-lab-2-calibration.js)
- [parts/12-learner/38-edge-lab-3-render-pause-02.js](parts/12-learner/38-edge-lab-3-render-pause-02.js)
- [parts/12-learner/38-edge-lab-3-render-pause.js](parts/12-learner/38-edge-lab-3-render-pause.js)
- [parts/12-learner/39-edge-lab-two-1-w-02.js](parts/12-learner/39-edge-lab-two-1-w-02.js)
- [parts/12-learner/39-edge-lab-two-1-w-03.js](parts/12-learner/39-edge-lab-two-1-w-03.js)
- [parts/12-learner/39-edge-lab-two-1-w.js](parts/12-learner/39-edge-lab-two-1-w.js)
- [parts/12-learner/40-edge-lab-two-2-render-tools-02.js](parts/12-learner/40-edge-lab-two-2-render-tools-02.js)
- [parts/12-learner/40-edge-lab-two-2-render-tools.js](parts/12-learner/40-edge-lab-two-2-render-tools.js)
- [parts/12-learner/41-glance-ui.js](parts/12-learner/41-glance-ui.js)

</details>

<details>
<summary><b>13. Brain that works in the background</b> (18)</summary>

- [parts/13-background-brain/01-build-best-pick-only-shadow-experiment.js](parts/13-background-brain/01-build-best-pick-only-shadow-experiment.js)
- [parts/13-background-brain/02-evidence-promotions-adapter.js](parts/13-background-brain/02-evidence-promotions-adapter.js)
- [parts/13-background-brain/03-point-in-time-window-02.js](parts/13-background-brain/03-point-in-time-window-02.js)
- [parts/13-background-brain/03-point-in-time-window-03.js](parts/13-background-brain/03-point-in-time-window-03.js)
- [parts/13-background-brain/03-point-in-time-window.js](parts/13-background-brain/03-point-in-time-window.js)
- [parts/13-background-brain/04-flatten-02.js](parts/13-background-brain/04-flatten-02.js)
- [parts/13-background-brain/04-flatten-03.js](parts/13-background-brain/04-flatten-03.js)
- [parts/13-background-brain/04-flatten-04.js](parts/13-background-brain/04-flatten-04.js)
- [parts/13-background-brain/04-flatten.js](parts/13-background-brain/04-flatten.js)
- [parts/13-background-brain/05-threshold-experiment-02.js](parts/13-background-brain/05-threshold-experiment-02.js)
- [parts/13-background-brain/05-threshold-experiment-03.js](parts/13-background-brain/05-threshold-experiment-03.js)
- [parts/13-background-brain/05-threshold-experiment.js](parts/13-background-brain/05-threshold-experiment.js)
- [parts/13-background-brain/06-run-all-02.js](parts/13-background-brain/06-run-all-02.js)
- [parts/13-background-brain/06-run-all-03.js](parts/13-background-brain/06-run-all-03.js)
- [parts/13-background-brain/06-run-all.js](parts/13-background-brain/06-run-all.js)
- [parts/13-background-brain/07-evidence-runner-02.js](parts/13-background-brain/07-evidence-runner-02.js)
- [parts/13-background-brain/07-evidence-runner-03.js](parts/13-background-brain/07-evidence-runner-03.js)
- [parts/13-background-brain/07-evidence-runner.js](parts/13-background-brain/07-evidence-runner.js)

</details>

<details>
<summary><b>14. Auto Parlay</b> (29)</summary>

- [parts/14-auto-parlay/01-load-02.js](parts/14-auto-parlay/01-load-02.js)
- [parts/14-auto-parlay/01-load-03.js](parts/14-auto-parlay/01-load-03.js)
- [parts/14-auto-parlay/01-load-04.js](parts/14-auto-parlay/01-load-04.js)
- [parts/14-auto-parlay/01-load.js](parts/14-auto-parlay/01-load.js)
- [parts/14-auto-parlay/02-draw-leagues-all-02.js](parts/14-auto-parlay/02-draw-leagues-all-02.js)
- [parts/14-auto-parlay/02-draw-leagues-all-03.js](parts/14-auto-parlay/02-draw-leagues-all-03.js)
- [parts/14-auto-parlay/02-draw-leagues-all-04.js](parts/14-auto-parlay/02-draw-leagues-all-04.js)
- [parts/14-auto-parlay/02-draw-leagues-all.js](parts/14-auto-parlay/02-draw-leagues-all.js)
- [parts/14-auto-parlay/03-predict-one-now-02.js](parts/14-auto-parlay/03-predict-one-now-02.js)
- [parts/14-auto-parlay/03-predict-one-now-03.js](parts/14-auto-parlay/03-predict-one-now-03.js)
- [parts/14-auto-parlay/03-predict-one-now.js](parts/14-auto-parlay/03-predict-one-now.js)
- [parts/14-auto-parlay/04-render-all-games-02.js](parts/14-auto-parlay/04-render-all-games-02.js)
- [parts/14-auto-parlay/04-render-all-games-03.js](parts/14-auto-parlay/04-render-all-games-03.js)
- [parts/14-auto-parlay/04-render-all-games-04.js](parts/14-auto-parlay/04-render-all-games-04.js)
- [parts/14-auto-parlay/04-render-all-games.js](parts/14-auto-parlay/04-render-all-games.js)
- [parts/14-auto-parlay/05-book-slip-now-02.js](parts/14-auto-parlay/05-book-slip-now-02.js)
- [parts/14-auto-parlay/05-book-slip-now-03.js](parts/14-auto-parlay/05-book-slip-now-03.js)
- [parts/14-auto-parlay/05-book-slip-now.js](parts/14-auto-parlay/05-book-slip-now.js)
- [parts/14-auto-parlay/06-run-split-02.js](parts/14-auto-parlay/06-run-split-02.js)
- [parts/14-auto-parlay/06-run-split-03.js](parts/14-auto-parlay/06-run-split-03.js)
- [parts/14-auto-parlay/06-run-split.js](parts/14-auto-parlay/06-run-split.js)
- [parts/14-auto-parlay/07-bind-02.js](parts/14-auto-parlay/07-bind-02.js)
- [parts/14-auto-parlay/07-bind-03.js](parts/14-auto-parlay/07-bind-03.js)
- [parts/14-auto-parlay/07-bind-04.js](parts/14-auto-parlay/07-bind-04.js)
- [parts/14-auto-parlay/07-bind.js](parts/14-auto-parlay/07-bind.js)
- [parts/14-auto-parlay/08-page-ap-modal-02.html](parts/14-auto-parlay/08-page-ap-modal-02.html)
- [parts/14-auto-parlay/08-page-ap-modal.html](parts/14-auto-parlay/08-page-ap-modal.html)
- [parts/14-auto-parlay/09-lock-rank-02.js](parts/14-auto-parlay/09-lock-rank-02.js)
- [parts/14-auto-parlay/09-lock-rank.js](parts/14-auto-parlay/09-lock-rank.js)

</details>

<details>
<summary><b>15. Results by match and reports</b> (4)</summary>

- [parts/15-results-and-reports/01-results-by-match-02.js](parts/15-results-and-reports/01-results-by-match-02.js)
- [parts/15-results-and-reports/01-results-by-match-03.js](parts/15-results-and-reports/01-results-by-match-03.js)
- [parts/15-results-and-reports/01-results-by-match-04.js](parts/15-results-and-reports/01-results-by-match-04.js)
- [parts/15-results-and-reports/01-results-by-match.js](parts/15-results-and-reports/01-results-by-match.js)

</details>

<details>
<summary><b>16. Debug</b> (19)</summary>

- [parts/16-debug/01-early-debug.js](parts/16-debug/01-early-debug.js)
- [parts/16-debug/02-usage-refresh-02.js](parts/16-debug/02-usage-refresh-02.js)
- [parts/16-debug/02-usage-refresh.js](parts/16-debug/02-usage-refresh.js)
- [parts/16-debug/03-tracker-debug.js](parts/16-debug/03-tracker-debug.js)
- [parts/16-debug/04-debug-panel-02.js](parts/16-debug/04-debug-panel-02.js)
- [parts/16-debug/04-debug-panel-03.js](parts/16-debug/04-debug-panel-03.js)
- [parts/16-debug/04-debug-panel-04.js](parts/16-debug/04-debug-panel-04.js)
- [parts/16-debug/04-debug-panel-05.js](parts/16-debug/04-debug-panel-05.js)
- [parts/16-debug/04-debug-panel.js](parts/16-debug/04-debug-panel.js)
- [parts/16-debug/05-trigger-tracker-military-raid-02.js](parts/16-debug/05-trigger-tracker-military-raid-02.js)
- [parts/16-debug/05-trigger-tracker-military-raid-03.js](parts/16-debug/05-trigger-tracker-military-raid-03.js)
- [parts/16-debug/05-trigger-tracker-military-raid-04.js](parts/16-debug/05-trigger-tracker-military-raid-04.js)
- [parts/16-debug/05-trigger-tracker-military-raid.js](parts/16-debug/05-trigger-tracker-military-raid.js)
- [parts/16-debug/06-is-ignored-engine-watch-line-02.js](parts/16-debug/06-is-ignored-engine-watch-line-02.js)
- [parts/16-debug/06-is-ignored-engine-watch-line.js](parts/16-debug/06-is-ignored-engine-watch-line.js)
- [parts/16-debug/07-render-health-dashboard-panel-02.js](parts/16-debug/07-render-health-dashboard-panel-02.js)
- [parts/16-debug/07-render-health-dashboard-panel-03.js](parts/16-debug/07-render-health-dashboard-panel-03.js)
- [parts/16-debug/07-render-health-dashboard-panel.js](parts/16-debug/07-render-health-dashboard-panel.js)
- [parts/16-debug/08-compute-model-health-from-picks.js](parts/16-debug/08-compute-model-health-from-picks.js)

</details>

<details>
<summary><b>17. Phone app: messages, storage, refresh, cloud copy</b> (18)</summary>

- [parts/17-phone-app/01-durable-storage-1-hydrate-02.js](parts/17-phone-app/01-durable-storage-1-hydrate-02.js)
- [parts/17-phone-app/01-durable-storage-1-hydrate-03.js](parts/17-phone-app/01-durable-storage-1-hydrate-03.js)
- [parts/17-phone-app/01-durable-storage-1-hydrate-04.js](parts/17-phone-app/01-durable-storage-1-hydrate-04.js)
- [parts/17-phone-app/01-durable-storage-1-hydrate.js](parts/17-phone-app/01-durable-storage-1-hydrate.js)
- [parts/17-phone-app/02-durable-storage-2-restore-from-input-02.js](parts/17-phone-app/02-durable-storage-2-restore-from-input-02.js)
- [parts/17-phone-app/02-durable-storage-2-restore-from-input-03.js](parts/17-phone-app/02-durable-storage-2-restore-from-input-03.js)
- [parts/17-phone-app/02-durable-storage-2-restore-from-input-04.js](parts/17-phone-app/02-durable-storage-2-restore-from-input-04.js)
- [parts/17-phone-app/02-durable-storage-2-restore-from-input.js](parts/17-phone-app/02-durable-storage-2-restore-from-input.js)
- [parts/17-phone-app/03-tk3-push-delta-02.js](parts/17-phone-app/03-tk3-push-delta-02.js)
- [parts/17-phone-app/03-tk3-push-delta.js](parts/17-phone-app/03-tk3-push-delta.js)
- [parts/17-phone-app/04-fast-install-02.js](parts/17-phone-app/04-fast-install-02.js)
- [parts/17-phone-app/04-fast-install.js](parts/17-phone-app/04-fast-install.js)
- [parts/17-phone-app/05-refresh-fab.js](parts/17-phone-app/05-refresh-fab.js)
- [parts/17-phone-app/06-app-notify-02.js](parts/17-phone-app/06-app-notify-02.js)
- [parts/17-phone-app/06-app-notify.js](parts/17-phone-app/06-app-notify.js)
- [parts/17-phone-app/07-app-fullbleed.js](parts/17-phone-app/07-app-fullbleed.js)
- [parts/17-phone-app/08-refresh-on-open-02.js](parts/17-phone-app/08-refresh-on-open-02.js)
- [parts/17-phone-app/08-refresh-on-open.js](parts/17-phone-app/08-refresh-on-open.js)

</details>

<details>
<summary><b>18. Look: colours, sizes, places</b> (36)</summary>

- [parts/18-look/01-critical-lock.css](parts/18-look/01-critical-lock.css)
- [parts/18-look/02-engine-1-ffffff-dark-mode-02.css](parts/18-look/02-engine-1-ffffff-dark-mode-02.css)
- [parts/18-look/02-engine-1-ffffff-dark-mode-03.css](parts/18-look/02-engine-1-ffffff-dark-mode-03.css)
- [parts/18-look/02-engine-1-ffffff-dark-mode-04.css](parts/18-look/02-engine-1-ffffff-dark-mode-04.css)
- [parts/18-look/02-engine-1-ffffff-dark-mode.css](parts/18-look/02-engine-1-ffffff-dark-mode.css)
- [parts/18-look/03-engine-2-dark-mode-section-02.css](parts/18-look/03-engine-2-dark-mode-section-02.css)
- [parts/18-look/03-engine-2-dark-mode-section-03.css](parts/18-look/03-engine-2-dark-mode-section-03.css)
- [parts/18-look/03-engine-2-dark-mode-section-04.css](parts/18-look/03-engine-2-dark-mode-section-04.css)
- [parts/18-look/03-engine-2-dark-mode-section.css](parts/18-look/03-engine-2-dark-mode-section.css)
- [parts/18-look/04-engine-3-tracked-picks-table-dark-mode-02.css](parts/18-look/04-engine-3-tracked-picks-table-dark-mode-02.css)
- [parts/18-look/04-engine-3-tracked-picks-table-dark-mode-03.css](parts/18-look/04-engine-3-tracked-picks-table-dark-mode-03.css)
- [parts/18-look/04-engine-3-tracked-picks-table-dark-mode-04.css](parts/18-look/04-engine-3-tracked-picks-table-dark-mode-04.css)
- [parts/18-look/04-engine-3-tracked-picks-table-dark-mode.css](parts/18-look/04-engine-3-tracked-picks-table-dark-mode.css)
- [parts/18-look/05-engine-4-engine-alert-manual-settle-card-02.css](parts/18-look/05-engine-4-engine-alert-manual-settle-card-02.css)
- [parts/18-look/05-engine-4-engine-alert-manual-settle-card-03.css](parts/18-look/05-engine-4-engine-alert-manual-settle-card-03.css)
- [parts/18-look/05-engine-4-engine-alert-manual-settle-card-04.css](parts/18-look/05-engine-4-engine-alert-manual-settle-card-04.css)
- [parts/18-look/05-engine-4-engine-alert-manual-settle-card.css](parts/18-look/05-engine-4-engine-alert-manual-settle-card.css)
- [parts/18-look/06-engine-5-tracker-analytics-table-tracker-gods-eye-02.css](parts/18-look/06-engine-5-tracker-analytics-table-tracker-gods-eye-02.css)
- [parts/18-look/06-engine-5-tracker-analytics-table-tracker-gods-eye-03.css](parts/18-look/06-engine-5-tracker-analytics-table-tracker-gods-eye-03.css)
- [parts/18-look/06-engine-5-tracker-analytics-table-tracker-gods-eye-04.css](parts/18-look/06-engine-5-tracker-analytics-table-tracker-gods-eye-04.css)
- [parts/18-look/06-engine-5-tracker-analytics-table-tracker-gods-eye.css](parts/18-look/06-engine-5-tracker-analytics-table-tracker-gods-eye.css)
- [parts/18-look/07-engine-6-tracked-picks-table-tracker-panel-02.css](parts/18-look/07-engine-6-tracked-picks-table-tracker-panel-02.css)
- [parts/18-look/07-engine-6-tracked-picks-table-tracker-panel-03.css](parts/18-look/07-engine-6-tracked-picks-table-tracker-panel-03.css)
- [parts/18-look/07-engine-6-tracked-picks-table-tracker-panel-04.css](parts/18-look/07-engine-6-tracked-picks-table-tracker-panel-04.css)
- [parts/18-look/07-engine-6-tracked-picks-table-tracker-panel.css](parts/18-look/07-engine-6-tracked-picks-table-tracker-panel.css)
- [parts/18-look/08-theme.js](parts/18-look/08-theme.js)
- [parts/18-look/09-edge-lab.css](parts/18-look/09-edge-lab.css)
- [parts/18-look/10-league-picker.css](parts/18-look/10-league-picker.css)
- [parts/18-look/11-auto-parlay-02.css](parts/18-look/11-auto-parlay-02.css)
- [parts/18-look/11-auto-parlay-03.css](parts/18-look/11-auto-parlay-03.css)
- [parts/18-look/11-auto-parlay-04.css](parts/18-look/11-auto-parlay-04.css)
- [parts/18-look/11-auto-parlay.css](parts/18-look/11-auto-parlay.css)
- [parts/18-look/12-glance.css](parts/18-look/12-glance.css)
- [parts/18-look/13-copy-confirm.js](parts/18-look/13-copy-confirm.js)
- [parts/18-look/14-tracker-fullscreen.css](parts/18-look/14-tracker-fullscreen.css)
- [parts/18-look/15-touch-area.css](parts/18-look/15-touch-area.css)

</details>

<details>
<summary><b>19. Server</b> (56)</summary>

- [parts/ORDER-new-worker.js](parts/ORDER-new-worker.js)
- [parts/19-server/01-sb-settle-batch-candidate-02.js](parts/19-server/01-sb-settle-batch-candidate-02.js)
- [parts/19-server/01-sb-settle-batch-candidate.js](parts/19-server/01-sb-settle-batch-candidate.js)
- [parts/19-server/02-ice-hockey-gate-1-repair-tick-02.js](parts/19-server/02-ice-hockey-gate-1-repair-tick-02.js)
- [parts/19-server/02-ice-hockey-gate-1-repair-tick-03.js](parts/19-server/02-ice-hockey-gate-1-repair-tick-03.js)
- [parts/19-server/02-ice-hockey-gate-1-repair-tick-04.js](parts/19-server/02-ice-hockey-gate-1-repair-tick-04.js)
- [parts/19-server/02-ice-hockey-gate-1-repair-tick.js](parts/19-server/02-ice-hockey-gate-1-repair-tick.js)
- [parts/19-server/03-ice-hockey-gate-2-settle-scan-step-02.js](parts/19-server/03-ice-hockey-gate-2-settle-scan-step-02.js)
- [parts/19-server/03-ice-hockey-gate-2-settle-scan-step-03.js](parts/19-server/03-ice-hockey-gate-2-settle-scan-step-03.js)
- [parts/19-server/03-ice-hockey-gate-2-settle-scan-step-04.js](parts/19-server/03-ice-hockey-gate-2-settle-scan-step-04.js)
- [parts/19-server/03-ice-hockey-gate-2-settle-scan-step.js](parts/19-server/03-ice-hockey-gate-2-settle-scan-step.js)
- [parts/19-server/04-sb-shared-gate-fetch-02.js](parts/19-server/04-sb-shared-gate-fetch-02.js)
- [parts/19-server/04-sb-shared-gate-fetch-03.js](parts/19-server/04-sb-shared-gate-fetch-03.js)
- [parts/19-server/04-sb-shared-gate-fetch.js](parts/19-server/04-sb-shared-gate-fetch.js)
- [parts/19-server/05-sporty-book-route-02.js](parts/19-server/05-sporty-book-route-02.js)
- [parts/19-server/05-sporty-book-route.js](parts/19-server/05-sporty-book-route.js)
- [parts/19-server/06-cache-status.js](parts/19-server/06-cache-status.js)
- [parts/19-server/07-book-games.js](parts/19-server/07-book-games.js)
- [parts/19-server/08-events-batch-route-02.js](parts/19-server/08-events-batch-route-02.js)
- [parts/19-server/08-events-batch-route-03.js](parts/19-server/08-events-batch-route-03.js)
- [parts/19-server/08-events-batch-route.js](parts/19-server/08-events-batch-route.js)
- [parts/19-server/09-tk3-handle-get-02.js](parts/19-server/09-tk3-handle-get-02.js)
- [parts/19-server/09-tk3-handle-get-03.js](parts/19-server/09-tk3-handle-get-03.js)
- [parts/19-server/09-tk3-handle-get-04.js](parts/19-server/09-tk3-handle-get-04.js)
- [parts/19-server/09-tk3-handle-get.js](parts/19-server/09-tk3-handle-get.js)
- [parts/19-server/10-tk3-delta-attempt-02.js](parts/19-server/10-tk3-delta-attempt-02.js)
- [parts/19-server/10-tk3-delta-attempt-03.js](parts/19-server/10-tk3-delta-attempt-03.js)
- [parts/19-server/10-tk3-delta-attempt-04.js](parts/19-server/10-tk3-delta-attempt-04.js)
- [parts/19-server/10-tk3-delta-attempt.js](parts/19-server/10-tk3-delta-attempt.js)
- [parts/19-server/11-learn-route-02.js](parts/19-server/11-learn-route-02.js)
- [parts/19-server/11-learn-route-03.js](parts/19-server/11-learn-route-03.js)
- [parts/19-server/11-learn-route-04.js](parts/19-server/11-learn-route-04.js)
- [parts/19-server/11-learn-route.js](parts/19-server/11-learn-route.js)
- [parts/19-server/12-evidence-route-02.js](parts/19-server/12-evidence-route-02.js)
- [parts/19-server/12-evidence-route-03.js](parts/19-server/12-evidence-route-03.js)
- [parts/19-server/12-evidence-route.js](parts/19-server/12-evidence-route.js)
- [parts/19-server/13-inventory-route-02.js](parts/19-server/13-inventory-route-02.js)
- [parts/19-server/13-inventory-route-03.js](parts/19-server/13-inventory-route-03.js)
- [parts/19-server/13-inventory-route.js](parts/19-server/13-inventory-route.js)
- [parts/19-server/14-lock-route-02.js](parts/19-server/14-lock-route-02.js)
- [parts/19-server/14-lock-route-03.js](parts/19-server/14-lock-route-03.js)
- [parts/19-server/14-lock-route-04.js](parts/19-server/14-lock-route-04.js)
- [parts/19-server/14-lock-route.js](parts/19-server/14-lock-route.js)
- [parts/19-server/15-ihs-refresh-02.js](parts/19-server/15-ihs-refresh-02.js)
- [parts/19-server/15-ihs-refresh-03.js](parts/19-server/15-ihs-refresh-03.js)
- [parts/19-server/15-ihs-refresh.js](parts/19-server/15-ihs-refresh.js)
- [parts/19-server/16-book-translated-02.js](parts/19-server/16-book-translated-02.js)
- [parts/19-server/16-book-translated.js](parts/19-server/16-book-translated.js)
- [parts/19-server/17-own-pages.js](parts/19-server/17-own-pages.js)
- [parts/19-server/18-worker-v3-default-02.js](parts/19-server/18-worker-v3-default-02.js)
- [parts/19-server/18-worker-v3-default-03.js](parts/19-server/18-worker-v3-default-03.js)
- [parts/19-server/18-worker-v3-default.js](parts/19-server/18-worker-v3-default.js)
- [parts/19-server/19-push-route-02.js](parts/19-server/19-push-route-02.js)
- [parts/19-server/19-push-route-03.js](parts/19-server/19-push-route-03.js)
- [parts/19-server/19-push-route.js](parts/19-server/19-push-route.js)
- [parts/19-server/20-evidence2-route.js](parts/19-server/20-evidence2-route.js)

</details>

<details>
<summary><b>20. Files that all six engines share</b> (22)</summary>

- [shared/absences.js](shared/absences.js)
- [shared/brain-watch.js](shared/brain-watch.js)
- [shared/data-quality.js](shared/data-quality.js)
- [shared/decided.js](shared/decided.js)
- [shared/games-used.js](shared/games-used.js)
- [shared/ih-formula.js](shared/ih-formula.js)
- [shared/learner-honest.js](shared/learner-honest.js)
- [shared/line-watch.js](shared/line-watch.js)
- [shared/look.css](shared/look.css)
- [shared/look.js](shared/look.js)
- [shared/match-list.js](shared/match-list.js)
- [shared/match-open.js](shared/match-open.js)
- [shared/one-rule.js](shared/one-rule.js)
- [shared/phone-room.js](shared/phone-room.js)
- [shared/price-receipt.js](shared/price-receipt.js)
- [shared/price-rule.js](shared/price-rule.js)
- [shared/push-all.js](shared/push-all.js)
- [shared/raid.js](shared/raid.js)
- [shared/slip-bangbet.js](shared/slip-bangbet.js)
- [shared/slip-book.js](shared/slip-book.js)
- [shared/slip-mix.js](shared/slip-mix.js)
- [shared/table-view.js](shared/table-view.js)

</details>

<details>
<summary><b>21. Server: its other files</b> (18)</summary>

- [worker/aim.js](worker/aim.js)
- [worker/book-lines.js](worker/book-lines.js)
- [worker/book-log.js](worker/book-log.js)
- [worker/books-01.js](worker/books-01.js)
- [worker/books-02.js](worker/books-02.js)
- [worker/books-03.js](worker/books-03.js)
- [worker/books-sport.js](worker/books-sport.js)
- [worker/books.js](worker/books.js)
- [worker/closing.js](worker/closing.js)
- [worker/evidence-01.js](worker/evidence-01.js)
- [worker/evidence-02.js](worker/evidence-02.js)
- [worker/evidence-pass.js](worker/evidence-pass.js)
- [worker/evidence.js](worker/evidence.js)
- [worker/lines-sport.js](worker/lines-sport.js)
- [worker/lines.js](worker/lines.js)
- [worker/registry-01.js](worker/registry-01.js)
- [worker/registry-02.js](worker/registry-02.js)
- [worker/registry.js](worker/registry.js)

</details>

<details>
<summary><b>22. App: service worker and small pages</b> (1)</summary>

- [sw-app.js](sw-app.js)

</details>

<details>
<summary><b>23. Jobs and tools that run on GitHub</b> (53)</summary>

- [tools/again.mjs](tools/again.mjs)
- [tools/audit.mjs](tools/audit.mjs)
- [tools/backtest-core.mjs](tools/backtest-core.mjs)
- [tools/backtest-job.mjs](tools/backtest-job.mjs)
- [tools/brain-open.mjs](tools/brain-open.mjs)
- [tools/build.mjs](tools/build.mjs)
- [tools/cf-guard.py](tools/cf-guard.py)
- [tools/clock-jobs.mjs](tools/clock-jobs.mjs)
- [tools/clock.mjs](tools/clock.mjs)
- [tools/engine-lock.client.js](tools/engine-lock.client.js)
- [tools/ev-lab.mjs](tools/ev-lab.mjs)
- [tools/every-ten.mjs](tools/every-ten.mjs)
- [tools/honest-core.mjs](tools/honest-core.mjs)
- [tools/lines-check.mjs](tools/lines-check.mjs)
- [tools/lines-core-01.mjs](tools/lines-core-01.mjs)
- [tools/lines-core-02.mjs](tools/lines-core-02.mjs)
- [tools/lines-core.mjs](tools/lines-core.mjs)
- [tools/lines-job.mjs](tools/lines-job.mjs)
- [tools/lines-lab.mjs](tools/lines-lab.mjs)
- [tools/lines-names.mjs](tools/lines-names.mjs)
- [tools/lock-inputs.mjs](tools/lock-inputs.mjs)
- [tools/locked-notes.mjs](tools/locked-notes.mjs)
- [tools/money-core.mjs](tools/money-core.mjs)
- [tools/own-job.mjs](tools/own-job.mjs)
- [tools/past-lines-ask.mjs](tools/past-lines-ask.mjs)
- [tools/past-lines-job.mjs](tools/past-lines-job.mjs)
- [tools/past-lines.mjs](tools/past-lines.mjs)
- [tools/players-core.mjs](tools/players-core.mjs)
- [tools/players-job.mjs](tools/players-job.mjs)
- [tools/players-read.mjs](tools/players-read.mjs)
- [tools/players-sport.mjs](tools/players-sport.mjs)
- [tools/r2-store.mjs](tools/r2-store.mjs)
- [tools/ratings-bench.mjs](tools/ratings-bench.mjs)
- [tools/ratings-core.mjs](tools/ratings-core.mjs)
- [tools/ratings-facts.mjs](tools/ratings-facts.mjs)
- [tools/ratings-fit.mjs](tools/ratings-fit.mjs)
- [tools/ratings-job.mjs](tools/ratings-job.mjs)
- [tools/ratings-shape.mjs](tools/ratings-shape.mjs)
- [tools/record-core.mjs](tools/record-core.mjs)
- [tools/record-job.mjs](tools/record-job.mjs)
- [tools/room.mjs](tools/room.mjs)
- [tools/run-end.js](tools/run-end.js)
- [tools/scoreboard.mjs](tools/scoreboard.mjs)
- [tools/season-fill.mjs](tools/season-fill.mjs)
- [tools/season-store.mjs](tools/season-store.mjs)
- [tools/settings-core-01.mjs](tools/settings-core-01.mjs)
- [tools/settings-core-02.mjs](tools/settings-core-02.mjs)
- [tools/settings-core.mjs](tools/settings-core.mjs)
- [tools/settings-job.mjs](tools/settings-job.mjs)
- [tools/settings-run.mjs](tools/settings-run.mjs)
- [tools/shadow-run.js](tools/shadow-run.js)
- [tools/slate-report.mjs](tools/slate-report.mjs)
- [tools/split-text.mjs](tools/split-text.mjs)

</details>

<details>
<summary><b>24. Timers on GitHub</b> (7)</summary>

- [.github/workflows/backtest.yml](.github/workflows/backtest.yml)
- [.github/workflows/brain.yml](.github/workflows/brain.yml)
- [.github/workflows/clock.yml](.github/workflows/clock.yml)
- [.github/workflows/deploy-worker.yml](.github/workflows/deploy-worker.yml)
- [.github/workflows/locked-inputs.yml](.github/workflows/locked-inputs.yml)
- [.github/workflows/page-tests.yml](.github/workflows/page-tests.yml)
- [.github/workflows/shadow-run.yml](.github/workflows/shadow-run.yml)

</details>

`index.html`, `new-worker.js` do not stand here: they are joined from these small files by `node tools/build.mjs` when the engine is published, because the phone and the server ask for one file.

<!-- FILES END -->

## Notes

- [LOCKED-NOTES.md](LOCKED-NOTES.md): what the owner chose
- [AUDIT-PROMPT.md](AUDIT-PROMPT.md): how an audit goes
- [MAP.md](MAP.md): every file, what stands in it and which files it works with
