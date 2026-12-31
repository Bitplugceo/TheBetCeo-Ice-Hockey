# Map of this engine

Written by `node tools/audit.mjs --write`. Do not change it by hand.

The audit goes from number 1 to the last number. A file is finished after two clean audits in a row. When the file is changed, it opens again by itself.

306 files, 0 finished.

- **Works with**: the numbers of the files it shares names with, the closest first. Look at them when a fault leaves the file.
- 🔒: it holds a LOCKED INPUT part, which is changed only when the owner asks for it.

The big files `index.html`, `new-worker.js` are joined from the parts by `node tools/build.mjs`; they are not in this list.

## 01. Start of the page: first safety, addresses, storage, buttons

| No. | File | Lines | What stands in it | Works with | Audit |
|---|---|---|---|---|---|
| 1 | `parts/ORDER-index.html` | 572 | #time-limit-v1, #phone-room-v1, #line-watch-v1, #slip-book-v1, #ih-ios-no-focus-zoom-v1, #engine-one-rule-v1, #look-css, #look-js and 32 more | 21, 28, 29, 36, 111, 138, 149, 151, 157, 261 | open |
| 2 | `parts/01-start/01-addresses.js` | 6 | ENGINE_LOCK_CFG | 111, 229, 261 | open |
| 3 | `parts/01-start/02-ios-no-focus-zoom.js` | 9 |  |  | open |
| 4 | `parts/01-start/03-move-old-storage.js` | 179 | v2Target, migrateLocalStorage, openDb, listDbNames, readStore, done, copyDb, openWithSchema and 3 more | 8, 29, 119, 132, 161, 179, 180 | open |
| 5 | `parts/01-start/04-one-heavy-job-at-a-time.js` | 56 | ihQuiet, ihTouched, from, free, turn, breath, ihHeavy, ihIdle and 4 more | 36, 46, 72, 85, 125, 131, 139, 150, 152, 160 | open |
| 6 | `parts/01-start/05-free-storage.js` | 64 | ihLsChars, ihFreeStorage, done, readJ, writeJ, tailArr, trimTeamStore | 118, 137, 138, 179, 180 | open |
| 7 | `parts/01-start/06-boot-errors.js` | 153 | spawnFatalTerminal, __betceoWatchdogError, __betceoWatchdogRejection, whenLoaded, __BETCEO_WATCHDOG_LOADED, __BETCEO_ENGINE_BOOT_SEEN, __BETCEO_FATAL_SHOWN, __BETCEO_PAGE_LOADED and 2 more | 29, 34, 36, 69, 118, 138, 172, 232 | open |
| 8 | `parts/01-start/07-init-database.js` | 263 | defaultInjuryMeta, defaultMassacreFetchContext, ihKeepActive, _ihResetDb, initIHDatabase, _schedCache, _summaryCache, _fixtureCache and 22 more | 9, 11, 18, 19, 26, 41, 67, 68, 174, 182 | open |
| 9 | `parts/01-start/08-write-async-storage.js` | 271 | _ihIdbTx, ihNewerTrackerCopy, readAsyncStorage, ihLeanTrackerJson, writeAsyncStorage, purgeLineMemoryTTL, IH_TRACKER_HEAVY_FIELDS, TRACKER_USER_KEY_STORAGE and 10 more | 8, 10, 24, 29, 34, 71, 72, 83, 84, 113 | open |
| 10 | `parts/01-start/09-purge-zombie-tracker-storage-keys.js` | 47 | purgeZombieTrackerStorageKeys | 9, 29, 71, 72, 175 | open |
| 11 | `parts/01-start/10-app-state.js` | 230 | engineDebug, g_fetchAuditIssues, g_engineAlertNeedsReview, g_engineAlertLastLine, AppState | 8, 12, 61, 72, 73, 74, 76, 173, 175, 176 | open |
| 12 | `parts/01-start/11-page-is-ready-1.js` | 403 | resumeLiveTrackerNow, fixtureSelect, __ihMatchGen, __IH_GLOBAL_REJECTION_LISTENER__ | 8, 18, 19, 29, 38, 40, 41, 76, 78, 87 | open |
| 13 | `parts/01-start/12-page-is-ready-2.js` | 28 | updateLeagueDropdownIndicators | 29 | open |

## 03. Leagues and teams

| No. | File | Lines | What stands in it | Works with | Audit |
|---|---|---|---|---|---|
| 14 | `parts/03-leagues-and-teams/01-ih-league-group.js` | 66 | IH_LEAGUE_GROUP | 129 | open |
| 15 | `parts/03-leagues-and-teams/02-strict-team-name-match.js` | 80 | ihNormTeam, ihNameScore, ihStrictTeamNameMatch, IH_TEAM_ALIASES, IH_TEAM_PHRASES, A, hit, women | 31, 32, 37 | open |
| 16 | `parts/03-leagues-and-teams/03-normalize-league-key.js` | 114 | isAutoFetchLeague, normalizeLeagueKey, _k | 18, 19, 27, 53, 61, 74, 86, 88, 105, 108 | open |
| 17 | `parts/03-leagues-and-teams/04-set-team-input-integrity-tag.js` | 130 | setTeamInputIntegrityTag, id, el | 60 | open |
| 18 | `parts/03-leagues-and-teams/05-on-team-input.js` 🔒 | 259 | clearAutoFill, updateSectionLocks, getDateKeyLocal, getLocalDateKey, setFixtureDay, dateStringToLocalKey, fetchLeagueTeamCatalog, highlight and 4 more | 8, 12, 19, 26, 38, 40, 61, 62, 64, 68 | open |
| 19 | `parts/03-leagues-and-teams/06-on-league-change.js` | 176 | onLeagueChange, applySystemTheme, applySavedTheme, __ihLabelInit, __ihPickedFixtureTeams, __ihLabelLeague | 8, 12, 16, 18, 38, 40, 41, 62, 63, 67 | open |
| 20 | `parts/03-leagues-and-teams/07-league-picker.js` | 141 | init, opts, letterOf, label, render, measure, jump, startLabelPolling and 5 more | 19, 25, 118, 138, 140, 177, 227, 229, 231, 232 | open |
| 21 | `parts/03-leagues-and-teams/08-league-base.js` 🔒 | 54 | series, leagueBase, buildModel | 1, 22, 26, 40, 42, 48, 49, 54, 55, 227 | open |

## 04. Where games, results and statistics come from

| No. | File | Lines | What stands in it | Works with | Audit |
|---|---|---|---|---|---|
| 22 | `parts/04-data-sources/01-sr-get.js` 🔒 | 308 | hockeyPeriodGoals, srGismoErrorMessage, srGet, srHockeyStatusText, srHockeyNotPlayed, srHockeyIsEnded, srMatchToHockeyEvent, hockeyEventToCompetition and 9 more | 21, 23, 24, 25, 26, 28, 29, 30, 43, 182 | open |
| 23 | `parts/04-data-sources/02-hockey-process-team-events-core.js` 🔒 | 169 | hockeyEventTournamentId, hockeyProcessTeamEvents, hockeyProcessTeamEventsCore | 22, 26, 60, 66, 87, 164, 172, 182, 226, 235 | open |
| 24 | `parts/04-data-sources/03-fetch-t.js` 🔒 | 46 | ihFetchT, _timeoutError, _timedBodyReader, ctrl, timeoutMs, t, o, te and 1 more | 9, 22, 29, 83, 161, 162, 165, 206 | open |
| 25 | `parts/04-data-sources/04-load-league-options.js` 🔒 | 346 | seasonIdValue, currentSeasonId, collectTournaments, readCache, writeCache, fetchCatalogFromFeed, getCatalog, sortRows and 21 more | 20, 22, 26, 28, 29, 30, 32, 40, 69, 162 | open |
| 26 | `parts/04-data-sources/05-fetch-ice-hockey-team-stats.js` 🔒 | 304 | leagueTeams, resolveTeamId, fetchTeamMatches, mergeEvents, boot, srHockeySeasonEvents, loadFixturesIceHockey, __ihPendingFixture and 8 more | 8, 11, 12, 18, 22, 25, 40, 60, 62, 182 | open |

## 05. Games of the day and betting lines

| No. | File | Lines | What stands in it | Works with | Audit |
|---|---|---|---|---|---|
| 27 | `parts/05-games-and-lines/01-fixture-start-ms.js` | 200 | ihPickSide, relabel, ihCurLeague, ihFixtureStartMs, a, ihRelabelH2H, __ihSeasonInfo, __ihH2HInfo | 12, 16, 36, 37, 39, 67, 149, 161, 235 | open |
| 28 | `parts/05-games-and-lines/02-sporty-flatten-events.js` 🔒 | 128 | ihWorkerBase, ihSportyIsEstimatedMarket, ihBookmakerCompactOutcomes, ihTodayTomorrow, ihYounger, ihSportyFlattenEvents, ihSpListQuality, ihSpListStore and 22 more | 1, 22, 29, 30, 31, 32, 34, 37, 149, 160 | open |
| 29 | `parts/05-games-and-lines/03-sporty-json.js` 🔒 | 329 | ihSportyFindPayload, ihSportyResponseDiagnostic, ihLinesLog, ihSportyEventFlags, ihSportySelectionSnapshot, ihSportySelectionStillCurrent, ihSportyTimingStart, ihSportyTimingFinish and 64 more | 28, 30, 32, 125, 131, 133, 149, 161, 163, 164 | open |
| 30 | `parts/05-games-and-lines/04-sporty-fetch-event.js` 🔒 | 64 | ihSportyFetchEvent, base, eventKey, _fresh, cached, _order, envelope, _evFlags and 8 more | 22, 25, 28, 29, 32, 36, 73, 207, 208, 209 | open |
| 31 | `parts/05-games-and-lines/05-bookmaker-names.js` 🔒 | 123 | ihAutoLoadedText, ihAutoLinesStatus, ihWarmSportyList, ihBookmakerDice, ihBookmakerCover, ihBookmakerNameScore2, ihBookmakerLeagueBoost, ihHalfLine and 13 more | 12, 15, 28, 29, 33, 36, 37, 41, 89, 227 | open |
| 32 | `parts/05-games-and-lines/06-auto-resolve-sporty-event.js` 🔒 | 74 | ihALNormCbEventId, ihALStashKey, ihAutoResolveSportyEvent, now, superseded, verify, d, direct and 11 more | 15, 25, 26, 28, 29, 30, 34, 36, 37, 120 | open |
| 33 | `parts/05-games-and-lines/07-line-entry.js` 🔒 | 58 | ihAutoInventory, ihAutoFieldShown, ihLineEntry, IH_LINES_MAX_AGE_MS, IH_AUTO_FIELD_MARKET_IDS, ids, k, IH_AUTO_MANUAL_ONLY and 5 more | 28, 29, 31, 32, 34, 35, 36, 37, 161, 163 | open |
| 34 | `parts/05-games-and-lines/08-auto-apply-event.js` 🔒 | 97 | ihAutoApplyEvent, out, data, readAt, put, el, had, parsed and 10 more | 7, 9, 28, 32, 33, 36, 37, 49, 227, 236 | open |
| 35 | `parts/05-games-and-lines/09-auto-parse-diag.js` 🔒 | 62 | ihAutoMissingLabels, ihAutoNotInFeed, ihAutoParseDiag, ihAutoLinesShowTag, L, rows, need, ms and 1 more | 28, 29, 33, 36, 227 | open |
| 36 | `parts/05-games-and-lines/10-auto-fetch-lines.js` 🔒 | 181 | ihAutoFetchLines, ihSportyQxSanity, fs, opt, gen, engA, startMs, srId and 19 more | 1, 5, 7, 8, 29, 30, 31, 32, 34, 35 | open |
| 37 | `parts/05-games-and-lines/11-bookmaker-match-event.js` 🔒 | 340 | ihBookmakerMatchEvent, wrongLeagueGender, scoreAll, ihBookmakerOutcomeIds, ihBookmakerOutcomeSide, ihBookmakerSideIds, ihMainRow, ihMarketOpen and 11 more | 15, 28, 29, 31, 32, 33, 34, 149, 161, 227 | open |
| 38 | `parts/05-games-and-lines/12-parse-market-range-meta.js` | 163 | openSection, closeSection, lockSection, unlockSection, accordionOpen, lockFrom, parseMarketLine, parseMarketRangeMeta | 12, 18, 19, 25, 41, 55, 62, 68, 111, 229 | open |
| 39 | `parts/05-games-and-lines/13-get-current-fixture-meta.js` | 135 | ihAutoMetaOfNow, getCurrentFixtureMeta, m, both, typed | 8, 12, 26, 27, 43, 45, 56, 60, 66, 69 | open |
| 40 | `parts/05-games-and-lines/14-load-fixtures.js` 🔒 | 324 | loadFixtures, fetchMatchData, getFixtureSideRole, ihIsNeutralFixture, ihSideWord, applyVenueRoleVisibility, __ihFixtureDay | 8, 11, 12, 18, 19, 21, 25, 26, 29, 41 | open |
| 41 | `parts/05-games-and-lines/15-pick-fixture.js` 🔒 | 159 | ihVisibleWipe, onFixtureSelect, pickFixture, ihOnlyShown, ihShowPredicted, ihRunFresh, ihRequestRun, g_ihLoading and 8 more | 8, 11, 12, 19, 38, 62, 64, 69, 78, 182 | open |

## 06. Last matches (form) and head to head

| No. | File | Lines | What stands in it | Works with | Audit |
|---|---|---|---|---|---|
| 42 | `parts/06-form-and-meetings/01-last5-h2h.js` | 94 | ihLast5GateMeetingPool, ihLast5RegGoals, ihLast5PeriodPair, ihLast5H2H, ihLast5H2HMargins, ihLast5H2HQualification | 21, 47, 48, 49, 66, 226, 235 | open |
| 43 | `parts/06-form-and-meetings/02-extract-h2h-from-events.js` 🔒 | 102 | ihLiveFetchHockeyEvents, extractH2HFromEvents, stashSeriesDates, _seriesDateCacheKey, __h2hEntryCache, __h2hGateRows, __seriesDateCache | 8, 11, 22, 26, 36, 39, 48, 49, 60, 172 | open |
| 44 | `parts/06-form-and-meetings/03-validate-last5-series-inputs.js` | 238 | last5SeriesFieldIds, isVenueSplitLast5Field, describeLast5Field, countLast5Values, validateLast5SeriesInputs, applyLast5SeriesAlert, bindLast5SeriesGuards, LAST5_MAX_GAMES and 1 more | 12, 41, 47, 61, 62, 64, 67, 68, 235 | open |
| 45 | `parts/06-form-and-meetings/04-filter-events-as-of.js` | 48 | filterEventsAsOf, d, __IH_ASOF_INVALID | 39, 66, 172, 241 | open |
| 46 | `parts/06-form-and-meetings/05-l5-ui.js` | 46 | parseCount, badCount, ensureSpans, updateLabels, updateAll, ihUpdateSampleCountLabels | 5, 60, 67, 180, 226, 231, 232 | open |

## 08. The engine: the numbers behind a prediction

| No. | File | Lines | What stands in it | Works with | Audit |
|---|---|---|---|---|---|
| 47 | `parts/08-engine/01-strict-finite.js` | 124 | ihStrictFinite, _ihTrySwReload, __ihSwUpdatePending | 29, 42, 44, 48, 49, 55, 56, 60, 76, 186 | open |
| 48 | `parts/08-engine/02-last5-form-rows.js` | 111 | ihH2HHides, ihLast5FormRows, ihLast5FormValues, ihLast5FormCheck, ihLast5MarginFormCheck, ihLast5H2HRequiredHits, ihLast5Value, ihLast5Valid and 4 more | 11, 21, 42, 43, 47, 49, 52, 66, 111, 227 | open |
| 49 | `parts/08-engine/03-last5-apply-gate.js` | 149 | ihLast5MarginQualification, ihLast5EvaluateMargin, ihLast5Check, ihLast5Shown, ihGateFailed, ihLast5ApplyGate, ihPricePass, byIdOf and 3 more | 11, 12, 21, 29, 34, 42, 48, 56, 69, 227 | open |
| 50 | `parts/08-engine/04-merge-t6-into-integrity.js` | 85 | forcePickNoPlayWithNote, ihMergeT6IntoIntegrity | 49, 56, 69, 149 | open |
| 51 | `parts/08-engine/05-record-margin-reason.js` | 120 | ihRecordMarginReason | 29 | open |
| 52 | `parts/08-engine/06-resolve-prediction-as-of.js` | 237 | resolvePredictionAsOf, getConfidenceClass | 11, 48, 56, 66, 103 | open |
| 53 | `parts/08-engine/07-get-league-market-eligibility.js` | 125 | getLeagueMarketEligibility, getAllowedMarketsForLeague, withErrorBoundary, ihLabelEligible, ihLabelCapture, IH_LABEL_FORM_SEL, filterEventsAsOf | 12, 16, 19, 29, 41, 49, 67, 93, 94, 227 | open |
| 54 | `parts/08-engine/08-ratings.js` | 64 | ihRatingsInstall, pull, ready, find, rows, honest, ownRows, ihRatings and 1 more | 21, 28, 29, 55, 69, 111, 148, 160, 169, 227 | open |
| 55 | `parts/08-engine/09-run-model.js` 🔒 | 265 | ihLearnerPlayMin, ihOmegaCalibrated, gradeWithMin, totalPick, missingLinePick, handicapPick, ihAdvStore, ihAdvSave and 11 more | 8, 11, 21, 28, 29, 54, 69, 130, 137, 227 | open |
| 56 | `parts/08-engine/10-build-unified-full-market-simulation.js` | 257 | ihLockOldChoose, ihLockRankChoose, renderResults, shortWhy, ihUnifiedSeedOf, ihUnifiedRng, ihUnifiedGamma, ihUnifiedNormal and 6 more | 12, 29, 34, 39, 47, 49, 69, 169, 227, 243 | open |

## 09. Predict page: from the numbers to the pick

| No. | File | Lines | What stands in it | Works with | Audit |
|---|---|---|---|---|---|
| 57 | `parts/09-predict/01-page-league-section.html` | 131 | #leagueSection, #leagueSelect, #hockeyCatalogStatus, #espnSection, #fixtureToolbar, #fixturesTodayBtn, #fixturesTomorrowBtn, #fixtureSelectLabel and 47 more | 12, 36, 111, 151, 227 | open |
| 58 | `parts/09-predict/02-page-a-qx-section.html` | 149 | #aQxSection, #aQ1ScoredLabel, #aQ1Scored, #aQ1Allowed, #aQ1ScoredHome, #aQ1AllowedHome, #aQ2ScoredLabel, #aQ2Scored and 53 more | 36, 111 | open |
| 59 | `parts/09-predict/03-page-h2h-section.html` | 190 | #bFTScoredHome, #bFTAllowedHome, #bQ1ScoredHome, #bQ1AllowedHome, #bQ2ScoredHome, #bQ2AllowedHome, #bQ3ScoredHome, #bQ3AllowedHome and 35 more | 36, 111, 235 | open |
| 60 | `parts/09-predict/04-update-team-ui-from-stats.js` | 219 | ihShowGames, ihNoteGames, updateTeamUIFromStats, fillVenueBoxesByRole, show, setBox, WORKER_BASE_URL, IH_CONFIG and 1 more | 8, 9, 11, 17, 23, 26, 28, 29, 172, 226 | open |
| 61 | `parts/09-predict/05-validate-fetch-section.js` | 129 | getSelectedFixtureOption, validateFetchSection, logDebug, escapeHtml, safeText, normalizeTeamName | 8, 11, 12, 16, 18, 19, 26, 94, 174, 182 | open |
| 62 | `parts/09-predict/06-set-manual-source.js` | 67 | normalizeDashes, resetResultsTable, invalidateFetchedAudit, setStatusText, setStatusHTML, unlockFetchBtn, setManualSource | 8, 12, 18, 19, 26, 38, 41, 67, 68, 69 | open |
| 63 | `parts/09-predict/07-venue-skip-notice.js` | 124 | setFieldValues, setDisplayValues, hideInjuryBox, ihVenueSkipNotice, FIELD_GROUPS | 18, 19, 26, 29, 64, 67, 68 | open |
| 64 | `parts/09-predict/08-clear-side-fields.js` | 71 | clearSideFields, clearH2HFields, __ihFixtureNeutral | 8, 11, 18, 41, 44, 49, 63, 67 | open |
| 65 | `parts/09-predict/09-make-sections-collapsible.js` | 47 | makeSectionsCollapsible | 12, 243 | open |
| 66 | `parts/09-predict/10-fill-venue-market-inputs.js` | 104 | fillVenueMarketInputs, ihParseEventTimeMs, ihEventStrictlyBeforeCutoff, normalizeAsOfCutoff, ihResolvePredictionCutoffMs | 23, 34, 39, 40, 42, 45, 48, 52, 60, 92 | open |
| 67 | `parts/09-predict/11-wipe-match-state.js` | 89 | ihLabelRestore, ihWipeMatchState, __ihMatchGen, __ihGamesUsed, __espnCoreFetchGen, __ihRunSeq, __engineRunInProgress, __ihPickedFixtureTeams and 10 more | 8, 11, 18, 19, 27, 40, 62, 64, 78, 175 | open |
| 68 | `parts/09-predict/12-clear-all.js` | 88 | clearAll, __seriesDateCache, __lastRunParsed, __lastRunFinalLines, __lastRunFixtureMeta, __lastEventsA, __lastEventsB, __ihGamesUsed and 2 more | 8, 11, 12, 18, 29, 38, 41, 44, 62, 63 | open |
| 69 | `parts/09-predict/13-run-engine.js` | 109 | runEngine, warm, carry, seed, __engineRunInProgress, __ihUnifiedMarketSimulation, __lastRunParsed, __lastRunFinalPicks and 4 more | 25, 29, 41, 49, 50, 55, 56, 62, 130, 163 | open |

## 10. Tracked Picks page

| No. | File | Lines | What stands in it | Works with | Audit |
|---|---|---|---|---|---|
| 70 | `parts/10-tracked-picks/01-page-tracker-analytics-panel.html` | 128 | #trackerSummary, #trackedPicksWrap, #trackerAnalyticsPanel, #trackerEmpty, #trackedPicksTable, #trackedPicksBody, #waitingGamesBody, #trackerDeleteConfirm and 17 more | 111, 232, 261 | open |
| 71 | `parts/10-tracked-picks/02-get-tracker-user-key.js` | 169 | getTrackerUserKey, getTrackerLocalStateStableKey, getTrackerLocalStateBuildKey, getTrackerLocalStateCandidateKeys, getTrackerStateLocalScore, isBetterTrackerStateCandidate, unionDeletedSignaturesAcrossCandidates, stripDeletedFromCandidate and 1 more | 9, 10, 29, 72, 75, 83, 84, 88, 151, 175 | open |
| 72 | `parts/10-tracked-picks/03-load-tracker-state-from-local.js` | 289 | loadTrackerStateFromLocal, ihTrackerHash53, ihTrackerJoinOtherTab, ihTrackerText, _saveTrackerStateToLocalUnsafe, saveTrackerStateToLocal, getTrackerHeaders, defaultTrackerDerivedState and 18 more | 9, 11, 71, 74, 82, 83, 84, 85, 88, 180 | open |
| 73 | `parts/10-tracked-picks/04-get-canonical-tracked-picks-pool.js` | 146 | ihLrCompute, ihLrScheduleRefresh, ihRenderLearnerPage, ihRenderLearnerSection, getCanonicalTrackedPicksPool, getAllTrackedPicksForReport, ihTrackerPickOutcome, ihTrackerRecord and 5 more | 11, 74, 81, 90, 94, 95, 96, 151, 153, 170 | open |
| 74 | `parts/10-tracked-picks/05-rd-build-tracker-derived-state-from.js` | 297 | finalizeDerivedBucket, collectDerivedSignals, applyResultToDerivedBucket, upsertDerivedBucket, derivedMapToObject, buildFallbackProfileKey, buildFallbackEnvironmentKey, buildTrackerDerivedStateFromPicks and 14 more | 11, 16, 47, 72, 73, 85, 88, 96, 114, 243 | open |
| 75 | `parts/10-tracked-picks/06-perma-deleted-picks.js` | 74 | g_deletedSigLock, IH_PERMA_DELETED_PICK_IDS | 71, 76, 82, 84, 90, 95, 181 | open |
| 76 | `parts/10-tracked-picks/07-is-perma-deleted-pick.js` | 66 | ihIsPermaDeletedPick, isTrackerPicksView, isTrackerReportView, isTrackerDebugView, isTrackerConfigsView, g_trackerIgnoreBackdropUntil, g_trackerDeleteConfirmResolver, g_trackerDeleteInFlight and 14 more | 11, 12, 78, 82, 83, 85, 100, 173, 175, 176 | open |
| 77 | `parts/10-tracked-picks/08-tracker-panel-copy-text.js` | 59 | _flashTrackerCopyBtn, _trackerPanelCopyText, copyTrackerData, copyConfigsData | 12, 72, 171, 176 | open |
| 78 | `parts/10-tracked-picks/09-tracker-views.js` | 117 | syncTrackerModalView, setTrackerModalView, toggleTrackerDebugView, toggleTrackerConfigsView, toggleTrackerHealthView, renderHeaderErrorState, setFetchInputErrors, setFetchAuditIssues and 4 more | 11, 12, 18, 19, 26, 41, 67, 76, 96, 175 | open |
| 79 | `parts/10-tracked-picks/10-format-pick-line.js` | 147 | parseGames, ihModelCompetitionId, displayLine, ihTableText, formatPickLine, formatTrackedDate, makeTrackedMatchupKey, computeClv and 1 more | 11, 21, 47, 49, 94, 97, 99, 138, 171, 243 | open |
| 80 | `parts/10-tracked-picks/11-ensure-tracked-pick-keys.js` | 233 | ensureTrackedPickKeys, getConfidenceRank, ihTrackedEdgeGoalsText, getTrackedPickEdgeAbsPoints, getEdgeBucketSortRank, labelFromKeyMap, getTrackedPickEdgeBucketLabel, getTrackerImpactKeyFromPickLike and 7 more | 47, 73, 79, 89, 96, 97, 99, 103, 106, 154 | open |
| 81 | `parts/10-tracked-picks/12-rebuild-tracker-stats.js` | 91 | rebuildTrackerStats, ihStoredScoreImplausible, _settledSorted, g_winRateAlertFired | 11, 29, 47, 72, 73, 82, 83, 91, 92, 243 | open |
| 82 | `parts/10-tracked-picks/13-push-tracker-state-to-server.js` | 272 | normalizeTrackerState, ensureFreshBuild, isTrackerStateMeaningfullyEmpty, pushTrackerStateToServer, _flushTrackerSaveUnsafe | 12, 72, 75, 76, 83, 84, 104, 172, 173, 177 | open |
| 83 | `parts/10-tracked-picks/14-repair-missing-tracker-coverage.js` | 242 | flushTrackerSave, scheduleTrackerSave, getPersistedTrackerCoverageKeys, repairMissingTrackerCoverage, forceTrackerSaveNow, withTrackerCacheBust, fetchTrackerJson, g_ihRdSaveHold | 8, 9, 72, 76, 82, 85, 88, 106, 152, 175 | open |
| 84 | `parts/10-tracked-picks/15-tk3-load-missing-snapshots.js` | 401 | ihPersistMark, ihPersistSectionHtml, ihTk3Day, ihTk3IsSettled, ihTk3Key, ihTk3CacheKey, ihTk3Stable, ihTk3HashStr and 44 more | 8, 9, 11, 29, 72, 82, 88, 95, 177, 181 | open |
| 85 | `parts/10-tracked-picks/16-refresh-tracker-in-background.js` | 115 | primeTrackerStateForRun, clearTrackerFollowupRefresh, queueTrackerFollowupRefresh, throttledRefreshBackground, refreshTrackerInBackground, _liveClockPollTimer, __ihRefreshStartedAt, __ihRefreshRunId | 5, 11, 72, 74, 76, 83, 87, 88, 93, 243 | open |
| 86 | `parts/10-tracked-picks/17-live-remember.js` | 87 | parseClockToSeconds, secondsToClock, ihLiveRemember, ihLeagueDisplayName, ihLiveEffectivePeriod, ihLiveTeamAIsAway, ihLiveNormalizeInfo, ihLiveOvertimeLabel and 7 more | 16, 28, 87, 93, 94, 104, 112, 170, 177, 227 | open |
| 87 | `parts/10-tracked-picks/18-poll-live-game-clocks-impl.js` | 325 | ihLivePeriodRowLabel, ihLivePeriodTag, ihLiveClockText, _tickLiveClocks, startLiveClockTicker, stopLiveClockTicker, isCompetitionLive, pendingTrackedEventIdsByLeague and 10 more | 12, 76, 85, 86, 93, 94, 108, 110, 111, 175 | open |
| 88 | `parts/10-tracked-picks/19-hydrate-tracked-picks.js` | 255 | hydrateTrackedPicks, createEmptyTrackerState, getPendingActivePickCount, getTrackerActivePickCount, getTrackerArchivedPickCount, getTrackerPickStamp, trackedLineSegment, makeTrackerActiveMergeKey and 2 more | 72, 74, 83, 84, 85, 91, 92, 151, 152, 175 | open |
| 89 | `parts/10-tracked-picks/20-mid-line-copy.js` | 61 | ihSameBetSlot, ihSameBetDedupe, ihMidLineCopy, ihMidLineOnly, ihMidLineCheck, getPickStateWeight, g_ihMidFix | 29, 31, 47, 49, 69, 80, 90, 91, 101, 151 | open |
| 90 | `parts/10-tracked-picks/21-merge-tracker-states.js` | 223 | resolveTrackedPick, ihResolveTrackedPickCore, collectTrackedPickKeys, findTrackedPickBySignature, eventStillHasPendingPicks, isPeriodAutoSettleMarket, lockDeletedPickKeys, ihKeyTwins and 4 more | 11, 47, 73, 89, 91, 100, 106, 108, 112, 151 | open |
| 91 | `parts/10-tracked-picks/22-reconcile-tracker-bucket-conflicts.js` | 269 | mergeTrackerActivePicks, mergeTrackerArchivedPicks, isTrackedPickSettled, choosePreferredBucketPick, reconcileTrackerBucketConflicts, archiveExpiredTrackedPicks, key | 8, 11, 12, 72, 88, 89, 90, 106, 151, 175 | open |
| 92 | `parts/10-tracked-picks/23-sort-tracked-picks-by-status-and.js` | 101 | safeParseDate, makeTrackedSignature, getTrackedPickTimeMs, isTrackedPickLiveOnPage, getTrackedPickListGroup, ihScheduledFixtureStartMs, ihSortTrackedPicksByStatusAndStartTime, isTrackedPickVisibleOnPage | 66, 76, 81, 87, 88, 89, 90, 94, 151, 243 | open |
| 93 | `parts/10-tracked-picks/24-one-pick.js` | 195 | lockPageBehindTracker, unlockPageBehindTracker, startTrackerHousekeepingTicker, stopTrackerHousekeepingTicker, openTrackerModal, closeTrackerModal, isRetainedMarketKey, ihLeagueNameMap and 22 more | 12, 29, 85, 87, 94, 163, 170, 182, 227, 229 | open |
| 94 | `parts/10-tracked-picks/25-render-tracked-picks.js` | 287 | renderTrackedPicks, ihKeepFocus, ihReportViewKey, el, sel, g_lastRenderedTrackerVersion, hash, __trackerRenderLimit | 29, 79, 86, 87, 92, 93, 96, 100, 151, 243 | open |
| 95 | `parts/10-tracked-picks/26-render-tracker-summary-header.js` | 63 | ihSyncRetryIfNeeded, ihTrackerLook, ihTrackerSummarySnapshot, ihRenderTrackerSummaryHeader, g_ihLookMemo | 11, 12, 72, 73, 75, 76, 84, 94, 177, 243 | open |
| 96 | `parts/10-tracked-picks/27-render-tracker-analytics-1-build-grouped-rows.js` | 348 | renderTrackerAnalytics, marketLabel, formatPct, buildRecord, buildGroupedRows, statusFromTeamRow, getReviewStatusClass, makeReviewItem and 3 more | 72, 73, 74, 78, 80, 94, 97, 177, 227, 229 | open |
| 97 | `parts/10-tracked-picks/28-render-tracker-analytics-2-report-body-html.js` | 494 | _geSig | 29, 47, 61, 73, 79, 80, 92, 96, 100, 243 | open |
| 98 | `parts/10-tracked-picks/29-render-tracker-analytics-3-g-last-rendered-tracker-version.js` | 56 |  | 11, 61, 94, 96, 175, 176, 177 | open |
| 99 | `parts/10-tracked-picks/30-margin-pick-text.js` | 82 | getPickSideFromText, formatMarginPickForDisplay, ihMarginPickText, formatTotalsPickWithLine, ihTidyLine | 40, 79, 80, 100, 111, 121, 138, 161, 170, 227 | open |
| 100 | `parts/10-tracked-picks/31-handle-tracked-picks-action-click.js` | 292 | hideTrackerDeleteConfirm, showTrackerDeleteConfirm, applyTrackedPickDeletion, deleteTrackedPickBySignature, ihSigEncode, ihSigDecode, handleTrackedPicksActionClick, ihCompetitionNotPlayed and 7 more | 12, 29, 76, 90, 94, 97, 106, 108, 110, 227 | open |
| 101 | `parts/10-tracked-picks/32-add-tracked-picks.js` | 143 | loadTrackedPicks, saveTrackedPicks, addTrackedPicks, ihCoerceSeasonType | 11, 39, 47, 69, 72, 89, 90, 93, 94, 229 | open |
| 102 | `parts/10-tracked-picks/33-tracker-fullscreen.js` | 148 | cs, alphaOf, isOpenStyle, stillOpen, sheetOf, opaque, isFullOverlay, lockedY and 16 more | 118, 138, 151, 231, 232, 261 | open |

## 11. Settling picks: win, loss, push

| No. | File | Lines | What stands in it | Works with | Audit |
|---|---|---|---|---|---|
| 103 | `parts/11-settle-picks/01-parse-final-score.js` | 62 | ihNormalizeGradeLabel, parseFinalScore, actualForMarket | 34, 52, 80, 94, 96, 105, 106, 113, 120, 170 | open |
| 104 | `parts/11-settle-picks/02-restore-wrongly-repaired-picks.js` | 58 | ihRestoreWronglyRepairedPicks, getLeagueRegulationPeriods, ihRepairImplausibleSettledPicks | 19, 53, 81, 82, 86, 87, 94, 100, 108, 151 | open |
| 105 | `parts/11-settle-picks/03-prompt-manual-settle-value.js` | 253 | isTrackerSupportedLeague, isWinnerMarketKey, manualSettlePlaceholder, manualSettleMarketLabel, combineManualTeamScores, normalizeManualSettleValue, ihSetManualSettlementViewportLock, promptManualSettleValue and 2 more | 16, 29, 47, 103, 106, 107, 108, 111, 112, 227 | open |
| 106 | `parts/11-settle-picks/04-settle-tracked-pick-manual-full.js` | 281 | settleTrackedPick, settleTrackedPickManualFull, applyManualSettlementToTrackedPick, _line, _side | 8, 29, 76, 83, 90, 91, 100, 105, 151, 227 | open |
| 107 | `parts/11-settle-picks/05-early-wrong.js` | 70 | ihEarlyWrong, ihFinalSettled, ihFinalToCheck, ihEarlySettled, ihCheckWithFinal, c, IH_RECHECK_MS, ihInRecheck and 5 more | 29, 87, 90, 94, 100, 105, 108, 109, 110, 225 | open |
| 108 | `parts/11-settle-picks/06-settle-pending-picks-from-competition.js` | 242 | ihEarlyToCheck, isPickPeriodComplete, ihIsCommitSafeSettlementStatus, applyAutoSettleStatus, queueSettleSave, ihCompetitionMatchesTrackedPick, settlePendingPicksFromCompetition, ihSettleNum and 6 more | 29, 87, 90, 100, 107, 109, 110, 111, 112, 123 | open |
| 109 | `parts/11-settle-picks/07-regulation-goals.js` | 60 | ihRegulationGoals, ihPeriodGoalsFromCompetition, ihSettleIsH1Market, ihTwoSides, ihWholeScore, ihSettleFtPlausible, ihNotPlayedKind, l and 3 more | 47, 100, 107, 108, 110, 111, 122, 123, 221 | open |
| 110 | `parts/11-settle-picks/08-period-scoreline-for-pick.js` | 149 | ihSettleExplicitVoid, ihSettleGate, settleTrackedPickFromCompetition, ihScNorm, ihScNameMatch, ihPeriodScorelineForPick, ihFinalWord, ihIsCompetitionFinalStatus and 3 more | 29, 32, 87, 100, 107, 108, 109, 111, 112, 227 | open |
| 111 | `parts/11-settle-picks/09-settle-tracked-pick-from-competition-core.js` | 279 | _settleTrackedPickFromCompetitionCore, ihTrackerResultDue, market, marketLine, said, isOver, isUnder, IH_GAME_CAN_END_MS and 1 more | 29, 87, 99, 108, 109, 110, 112, 149, 227, 243 | open |
| 112 | `parts/11-settle-picks/10-refresh-tracked-pick-results.js` | 296 | refreshTrackedPickResults | 9, 16, 29, 76, 90, 108, 110, 111, 151, 175 | open |

## 12. Learner

| No. | File | Lines | What stands in it | Works with | Audit |
|---|---|---|---|---|---|
| 113 | `parts/12-learner/01-is-pick-eligible-for-learning.js` | 84 | isPickEligibleForLearning, getLearningTrackedPicks | 9, 11, 34, 47, 72, 74, 90, 96, 103, 151 | open |
| 114 | `parts/12-learner/02-get-bucket-reliability-score.js` | 59 | getBucketReliabilityScore, getBucketReliabilityTier, getStabilizedBucketWinRate, getBucketSignalStrength, getBucketSignalDirection, getBucketActionability | 47, 74 | open |
| 115 | `parts/12-learner/03-render-team-memory-section.js` | 46 | ihRenderTeamMemorySection | 97 | open |
| 116 | `parts/12-learner/04-collapse-picks-to-event-observations.js` | 101 | ihCollapsePicksToEventObservations, ihMeanEventWinFraction, ihEventMeanStandardError, noId, eventKey | 16, 66, 73, 169, 178, 227 | open |
| 117 | `parts/12-learner/05-line-score.js` | 7 | ihLineScore, IH_MIN_WIN_RATE | 29, 123, 129, 131, 132, 145, 148, 231 | open |
| 118 | `parts/12-learner/06-learner-1-al-reopen.js` | 262 | installIHAutonomousLearner, ihALStores, ihALNowIso, ihALYieldToBrowser, ihALInvalidateCaches, ihALMarkSizeEstimateDirty, ihALNum, ihALDateMs and 22 more | 119, 120, 121, 122, 123, 124, 125, 126, 130, 131 | open |
| 119 | `parts/12-learner/07-learner-2-al-init.js` | 298 | ihALPutBatch, ihALSaveBatch, ihALRecomputeBatch, ihALDeleteBatches, ihALPurgeUnsettled, ihALEstimateBatchBytes, ihALRefreshSizeEstimate, ihALUpdateBatchSizeEstimate and 7 more | 29, 118, 120, 121, 123, 126, 127, 130, 131, 179 | open |
| 120 | `parts/12-learner/08-learner-3-al-import-legacy-tracker-pick.js` | 218 | ihALMergeMeta, ihALAddBatch, ihALImportsSaved, ihALGetLegacyTrackerState, ihALLegacyMarketKey, ihALLegacyRoleA, ihALLegacyTeamARole, ihALLeagueTournament and 4 more | 11, 29, 32, 103, 118, 119, 121, 122, 126, 227 | open |
| 121 | `parts/12-learner/09-learner-4-al-try-legacy-migration.js` | 232 | ihALImportLegacyShadow, ihALTryLegacyMigration, ihALForceLegacyMigration, ihALScheduleLegacyMigration, ihALReadInputNames, ihALInferSide, ihALReason, ihALGateClass and 2 more | 11, 21, 29, 34, 47, 118, 119, 120, 122, 227 | open |
| 122 | `parts/12-learner/10-learner-5-al-capture-prediction-batch.js` | 237 | ihALCapturePredictionBatch, ihALResolveTeamARole, ihALSides, ihALCompetitionScores, list, home | 11, 29, 34, 39, 40, 118, 120, 121, 123, 227 | open |
| 123 | `parts/12-learner/11-learner-6-al-settle-from-competition.js` | 259 | ihALActualForMarket, ihALScoreResult, ihALEarlyActual, ihALSettleFromCompetition, ihALRecordPregameEligible, ihALHasLine, ihALLatestByEventMarket, ihALAllMarketRows and 10 more | 29, 100, 108, 118, 119, 122, 124, 125, 130, 227 | open |
| 124 | `parts/12-learner/12-learner-7-al-fit-bias.js` | 218 | ihALAnalyzeThresholdBucket, ihALTeamKeys, ihALPairKey, ihALClamp, ihALMean, ihALFitBias, ihALEstimateCorrection, ihALFitBiasWithValidation and 8 more | 29, 40, 54, 55, 111, 118, 123, 125, 130, 227 | open |
| 125 | `parts/12-learner/13-learner-8-al-train-all.js` | 249 | ihALBuildInsights, ihALBatchCompetitionId, ihALScheduleTraining, ihALTrainAll, ihALCheckCanaries, ihALExportBuildPart, ihALExport, ihALTunHash and 6 more | 5, 29, 118, 123, 124, 126, 129, 130, 151, 227 | open |
| 126 | `parts/12-learner/14-learner-9-rl-pull.js` | 274 | ihALMergeIncoming, ihALApplyLearner, ihALAfterMerge, ihALImportFile, ihProbeWorker, ihWorkerCaps, ihRLUser, ihRLEligible and 16 more | 29, 36, 60, 71, 104, 118, 119, 120, 125, 127 | open |
| 127 | `parts/12-learner/15-al-render-page-1-form-window-audit-html.js` | 75 | ihALBuildCodeSnippet, ihALRenderStatusPill, ihALRenderPage, recentRows, resultClass, ihRemoteLearner | 29, 47, 79, 118, 119, 126, 128, 129, 151, 227 | open |
| 128 | `parts/12-learner/16-al-render-page-2-ih-engine-section.js` | 34 |  | 29, 72, 80, 111, 118, 126, 127, 130, 137, 145 | open |
| 129 | `parts/12-learner/17-learner-13-iho-backtest.js` | 280 | ihALForceTrain, ihRenderLearnerPage, ihRenderLearnerSection, ihALOpenConfigPage, ihALSetMode, ihoCdf, ihoGroup, ihoRows and 18 more | 14, 29, 54, 78, 111, 117, 118, 125, 127, 130 | open |
| 130 | `parts/12-learner/18-learner-14-iho-readiness-html.js` | 167 | ihoFunnel, ihoHash, ihoLedgerRead, ihoLedgerOk, ihoLedgerCycle, ihoReadinessHtml, ihoNorm, ihoBase0 and 25 more | 29, 55, 69, 118, 119, 123, 124, 129, 131, 227 | open |
| 131 | `parts/12-learner/19-learner-15-br-run.js` | 164 | ihBrRun, ihBrRender, ihBrRepairLegacyActuals, ihBrCapAudit, ihBrTick, sig, ihBrain, __ihLegacyLedgerRenderCache and 3 more | 5, 18, 29, 78, 111, 117, 118, 119, 130, 144 | open |
| 132 | `parts/12-learner/20-omega-1-hist-event-row.js` | 190 | installIHOmega, erf, lgamma, betacf, betaCdf, cyrb53, ihOmegaLookAlpha, bootCI and 25 more | 29, 117, 133, 136, 137, 138, 139, 141, 143, 179 | open |
| 133 | `parts/12-learner/21-omega-2-recover-historical-ledger.js` | 178 | recoverHistoricalLedger, alReady, checkEra, allRowsRaw, ownRowsRaw, latestPerEventMarket, settledAnyCount, labRows and 1 more | 29, 130, 132, 135, 136, 137, 139, 141, 142, 143 | open |
| 134 | `parts/12-learner/22-omega-3-loss-forensics.js` | 289 | ihLossForensics, ihMatchupProfiles, ihEdgeMining, ihRestFatigue, lg, _pair, roleA | 29, 47, 111, 132, 142, 145, 149, 157, 227, 229 | open |
| 135 | `parts/12-learner/23-omega-4-build-facts.js` 🔒 | 202 | ihStartFinishTendency, factLeague, loadFacts, buildFacts, canonToks, canonIndex, resolveTeam, leagueBase and 2 more | 16, 29, 47, 121, 130, 132, 133, 136, 143, 227 | open |
| 136 | `parts/12-learner/24-omega-5-run-lab.js` | 188 | teamSide, memPredict, playRows, segKeys, thetaGrid, evalTheta, budgetYield, runLab and 9 more | 29, 54, 132, 133, 135, 137, 139, 143, 158, 227 | open |
| 137 | `parts/12-learner/25-omega-6-catch-up-settle.js` | 218 | calibRows, refitCalibration, calibrate, fetchCompetitionFor, pendingLedgerEvents, catchUpSettle, storageGuard, ihWaitingGamesSave and 10 more | 6, 29, 55, 132, 133, 136, 138, 139, 143, 227 | open |
| 138 | `parts/12-learner/26-omega-7-watchdog.js` | 186 | ihRenderWaitingGames, changepoints, watchdog | 1, 6, 7, 20, 29, 79, 132, 137, 151, 169 | open |
| 139 | `parts/12-learner/27-omega-8-css.js` | 199 | ihLearnerChangeReport, hardcodePack, onCapture, noteError, jobSig, runJob, tick, L and 6 more | 5, 8, 21, 29, 132, 133, 136, 137, 142, 143 | open |
| 140 | `parts/12-learner/28-omega-9-info.js` | 99 | showInfo, closeInfo, __ihOmegaInfoKeysInstalled | 20, 29, 87, 111, 118, 119, 142, 143, 169, 182 | open |
| 141 | `parts/12-learner/29-omega-10-learning-hub-html.js` | 96 | rejectedLab, learningHubHtml, sig | 29, 47, 111, 118, 130, 131, 132, 133, 135, 227 | open |
| 142 | `parts/12-learner/30-omega-11-render.js` | 101 | render, decisionBody, __ihEdgeLabLearnerCache | 29, 36, 133, 134, 139, 140, 144, 151, 180, 227 | open |
| 143 | `parts/12-learner/31-omega-12-ensure-learner-info-buttons.js` | 146 | refreshUi, captureDetailsState, restoreDetailsState, ensureLearnerInfoButtons, boot, key, renderConfigsPanel, ihOmega and 1 more | 29, 55, 132, 133, 135, 136, 137, 139, 140, 180 | open |
| 144 | `parts/12-learner/32-learner-suite.js` | 133 | setSuiteStatus, sleep, fallbackCopy, ihCopyControlText, __ihLearningSuiteStatusText, ihCopyEntireLearningPage, __ihCopyPageBusy, ihDownloadEntireLearningPage and 2 more | 12, 29, 87, 131, 142, 180 | open |
| 145 | `parts/12-learner/33-god-supervisor-1-scan-and-research.js` | 131 | installIHGODSupervisor, save, pushError, stateAL, stateOmega, compId, pregameVerified, validSettled and 13 more | 16, 29, 34, 36, 54, 117, 130, 146, 148, 227 | open |
| 146 | `parts/12-learner/34-god-supervisor-2-render.js` | 77 | rejectedReview, rejectedSummary, codePack, render, runCycle, ihGODGetState, ihGODScan, ihGODRender and 7 more | 29, 55, 80, 87, 111, 125, 130, 141, 142, 145 | open |
| 147 | `parts/12-learner/35-learner-start.js` | 11 |  | 129, 143 | open |
| 148 | `parts/12-learner/36-edge-lab-1-ledger-rows.js` | 236 | ihEdgeLabModule, ihTrackerHistoryMeta, num, lc, esc, pct, fx, sgn and 29 more | 29, 54, 145, 149, 150, 151, 152, 157, 160, 227 | open |
| 149 | `parts/12-learner/37-edge-lab-2-calibration.js` | 211 | trials, pauseFor, applyGate, calibration, pickSide, sideDir, parseLines, loadEvent and 20 more | 1, 28, 29, 37, 111, 148, 150, 151, 160, 227 | open |
| 150 | `parts/12-learner/38-edge-lab-3-render-pause.js` | 169 | renderClv, recRow, topGroups, groupBy, renderRecords, renderCal, renderPause, render and 6 more | 5, 29, 69, 93, 111, 118, 148, 149, 151, 227 | open |
| 151 | `parts/12-learner/39-edge-lab-two-1-w.js` | 202 | ihEdgeLab2Module, $, ago, loadS, saveS, fail, send, start and 30 more | 1, 29, 71, 73, 87, 94, 148, 149, 152, 161 | open |
| 152 | `parts/12-learner/40-edge-lab-two-2-render-tools.js` | 134 | renderLines, wrap, fnv, fingerprint, syncState, syncNow, csvCell, toCsv and 13 more | 5, 11, 29, 72, 73, 83, 88, 148, 151, 243 | open |
| 153 | `parts/12-learner/41-glance-ui.js` | 61 | esc, startMs, glanceHtml, mount, renderConfigsPanel, ihLearnGlance | 54, 73, 76, 93, 111, 130, 137, 151, 155, 170 | open |

## 13. Brain that works in the background

| No. | File | Lines | What stands in it | Works with | Audit |
|---|---|---|---|---|---|
| 154 | `parts/13-background-brain/01-build-best-pick-only-shadow-experiment.js` | 55 | getBestPickShadowSortScore, buildBestPickOnlyShadowExperiment, eventKey | 47, 80, 96, 227, 243 | open |
| 155 | `parts/13-background-brain/02-evidence-promotions-adapter.js` | 36 | state, __ihEvPromotionsAdapterInstalled, ihEvPromotions | 129, 130, 153, 160 | open |
| 156 | `parts/13-background-brain/03-point-in-time-window.js` | 252 | num, isMs, lower, normName, mean, sd, round, clamp and 17 more | 29, 111, 118, 132, 137, 138, 157, 158, 159, 227 | open |
| 157 | `parts/13-background-brain/04-flatten.js` | 247 | eventKeyOf, competitionOf, resultOf, sideOf, pairClean, seriesOf, seriesDepth, classifyRecord and 7 more | 1, 12, 21, 29, 118, 148, 156, 158, 159, 227 | open |
| 158 | `parts/13-background-brain/05-threshold-experiment.js` | 234 | sideOutcome, lineScore, policyStats, thresholdExperiment, relRows, thresholdMultExperiment, calibrationLab, categorizeReason and 6 more | 21, 28, 29, 80, 111, 136, 156, 157, 159, 160 | open |
| 159 | `parts/13-background-brain/06-run-all.js` | 229 | evaluatePromotion, canaryMonitor, hash32, canaryArm, rowReturn, rowReturnRel, scopeRows, freshDiffs and 5 more | 80, 111, 148, 149, 156, 157, 158, 160, 227, 241 | open |
| 160 | `parts/13-background-brain/07-evidence-runner.js` | 230 | ihEvidenceRunnerInstall, esc, pct, whole, trim, batches, engineSource, runInWorker and 15 more | 5, 28, 54, 130, 148, 149, 158, 159, 180, 227 | open |

## 14. Auto Parlay

| No. | File | Lines | What stands in it | Works with | Audit |
|---|---|---|---|---|---|
| 161 | `parts/14-auto-parlay/01-load.js` | 276 | $, sleep, esc, fin, clampInt, waitFor, withTimeout, dayKeyOf and 25 more | 29, 37, 151, 162, 163, 164, 165, 167, 170, 227 | open |
| 162 | `parts/14-auto-parlay/02-draw-leagues-all.js` | 292 | digitsId, legOf, apAttachSportyBook, bestOfGame, dirOfCand, leagueTier, candKey, pickLabel and 23 more | 8, 12, 25, 161, 163, 164, 165, 167, 170, 227 | open |
| 163 | `parts/14-auto-parlay/03-predict-one-now.js` | 216 | savedResultFor, noLines, predictOne, predictOneNow, apFinishGame, apTrackedPicksFor, apMoved, fillReady and 10 more | 11, 12, 29, 69, 93, 161, 162, 164, 167, 229 | open |
| 164 | `parts/14-auto-parlay/04-render-all-games.js` | 305 | sigChanged, recheckSaved, runLoop, pauseRun, counts, render, markSeg, lineOf and 10 more | 5, 23, 29, 151, 161, 162, 163, 165, 166, 167 | open |
| 165 | `parts/14-auto-parlay/05-book-slip-now.js` 🔒 | 258 | slipSnapshotKey, slipSel, renderBook, slipStats, parlayText, ihLinesAt, ihBookRows, ihBookmakerValidateLiveSelection and 22 more | 29, 161, 162, 164, 166, 167, 227, 229, 241, 243 | open |
| 166 | `parts/14-auto-parlay/06-run-split.js` | 200 | bkLoad, codesLostHtml, bkSave, bkKeep, bkCut, bkAdd, bkReset, openGames and 23 more | 29, 130, 160, 161, 162, 164, 165, 167, 229, 235 | open |
| 167 | `parts/14-auto-parlay/07-bind.js` | 275 | bindMulti, copyText, fallback, openLeagues, closeLeagues, drawLeagues, setLeague, openPanel and 16 more | 9, 29, 118, 151, 161, 162, 163, 164, 165, 166 | open |
| 168 | `parts/14-auto-parlay/08-page-ap-modal.html` | 166 | #apModal, #apHead, #apClose, #apToolbar, #apLegsMinus, #apLegs, #apLegsPlus, #apDayWrap and 52 more | 36, 162, 227 | open |
| 169 | `parts/14-auto-parlay/09-lock-rank.js` | 151 | gradeRank, outcome, prob, newStats, slot, addRow, buildStats, score and 8 more | 1, 21, 29, 49, 54, 56, 60, 138, 140, 227 | open |

## 15. Results by match and reports

| No. | File | Lines | What stands in it | Works with | Audit |
|---|---|---|---|---|---|
| 170 | `parts/15-results-and-reports/01-results-by-match.js` | 215 | gradeScore, winOf, cmpPick, dayKey, dayLabel, badge, install, allRows and 17 more | 29, 73, 86, 93, 99, 103, 161, 162, 227, 243 | open |

## 16. Debug

| No. | File | Lines | What stands in it | Works with | Audit |
|---|---|---|---|---|---|
| 171 | `parts/16-debug/01-early-debug.js` | 86 | earlyEngineDebug, replay, ihToDate12, ihFmt12Time, ihFmt12DateTime, IH_MON_SHORT, __IH_EARLY_DEBUG_QUEUE__, engineDebug | 11, 29, 77, 79, 84, 112, 128, 130, 140, 141 | open |
| 172 | `parts/16-debug/02-usage-refresh.js` 🔒 | 120 | reportSoftFailure, bumpIgnoredTransport, ihUsageFmt, ihUsageBadgeHtml, ihUsageRefresh, hockeyIsEvent, hockeyFinalGoals, APP_BUILD_VERSION and 9 more | 7, 9, 19, 21, 22, 23, 43, 60, 82, 174 | open |
| 173 | `parts/16-debug/03-tracker-debug.js` | 70 | isTrackerHealthView, trackerDebug, renderTrackerDebugPanel, ENGINE_DEBUG_LIMIT, g_engineDebugLog, g_trackerSaveFailureCount, g_fetchInputErrors | 11, 12, 29, 68, 76, 78, 82, 84, 175, 176 | open |
| 174 | `parts/16-debug/04-debug-panel.js` | 402 | renderEngineDebugPanel, esc, log, clear, toggleFilter, copy, _render, open and 3 more | 8, 9, 11, 25, 29, 40, 61, 76, 172, 175 | open |
| 175 | `parts/16-debug/05-trigger-tracker-military-raid.js` | 273 | openEngineErrorDebug, applyGlobalEngineAlertState, triggerGlobalEngineAlert, ownAlarmText, ownAlarm, storageAlarmSolved, acknowledgeGlobalEngineAlert, ihRdLimiter and 8 more | 11, 67, 71, 72, 76, 78, 83, 87, 112, 174 | open |
| 176 | `parts/16-debug/06-is-ignored-engine-watch-line.js` | 153 | isIgnoredEngineWatchLine, getTrackerStateDebugScore, updateTrackerInsightsButton, copyTextToClipboard, __IH_GLOBAL_REJECTION_LISTENER__ | 11, 12, 29, 32, 36, 71, 76, 77, 78, 173 | open |
| 177 | `parts/16-debug/07-render-health-dashboard-panel.js` | 263 | getEngineHealthSnapshot, renderHealthDashboardPanel, ihSetTrackerSyncError, ihScheduleSyncRetry, g_lastRenderedTrackerView, dated, recentDebugLines, g_ihTrackerSyncError and 3 more | 11, 20, 29, 47, 61, 82, 84, 95, 96, 181 | open |
| 178 | `parts/16-debug/08-compute-model-health-from-picks.js` | 58 | ihComputeModelHealthFromPicks, checkModelHealth | 16, 73, 113, 116, 177, 227 | open |

## 17. Phone app: messages, storage, refresh, cloud copy

| No. | File | Lines | What stands in it | Works with | Audit |
|---|---|---|---|---|---|
| 179 | `parts/17-phone-app/01-durable-storage-1-hydrate.js` | 321 | ihDurableInstall, tombs, setTombs, addTomb, pendingDeletes, savePendingDeletes, skipKey, lsGet and 29 more | 1, 4, 6, 29, 72, 119, 132, 180, 229, 235 | open |
| 180 | `parts/17-phone-app/02-durable-storage-2-restore-from-input.js` | 285 | syncLedger, trackerNow, trackerWait, trackerBack, collectLs, buildBackup, setLastBackup, ledgerFollowUp and 21 more | 4, 29, 72, 119, 142, 143, 160, 179, 203, 235 | open |
| 181 | `parts/17-phone-app/03-tk3-push-delta.js` | 147 | ihTk3ApplyAccepted, ihTk3PushDelta, day, c | 5, 72, 75, 76, 82, 83, 84, 90, 160, 177 | open |
| 182 | `parts/17-phone-app/04-fast-install.js` | 136 | ihFastInstall, fieldEls, jclone, teamId, trimEvents, countList, startMsOf, norm and 13 more | 8, 22, 26, 41, 61, 69, 93, 140, 226, 227 | open |
| 183 | `parts/17-phone-app/05-refresh-fab.js` | 94 | clamp, vw, vh, place, saved, save, wait, refreshToNewest and 2 more | 18, 29, 151, 180, 232, 235 | open |
| 184 | `parts/17-phone-app/06-app-notify.js` | 172 | cfg, saveCfg, txt, perm, swReg, show, api, keyBytes and 19 more | 11, 29, 72, 94, 111, 118, 151, 152, 229, 241 | open |
| 185 | `parts/17-phone-app/07-app-fullbleed.js` | 33 | solid, bgOf, overlayAt, check, soon, start | 5, 232 | open |
| 186 | `parts/17-phone-app/08-refresh-on-open.js` | 116 | touched, busy, held, offer, typing, reloadOnce, askWorker, check and 1 more | 29, 47, 76, 119, 130, 131, 138, 151, 231, 261 | open |

## 18. Look: colours, sizes, places

| No. | File | Lines | What stands in it | Works with | Audit |
|---|---|---|---|---|---|
| 187 | `parts/18-look/01-critical-lock.css` | 11 |  | 29 | open |
| 188 | `parts/18-look/02-engine-1-ffffff-dark-mode.css` | 337 |  | 18, 29, 118, 151, 162, 227, 243 | open |
| 189 | `parts/18-look/03-engine-2-dark-mode-section.css` | 338 |  | 151, 227, 229, 232, 243 | open |
| 190 | `parts/18-look/04-engine-3-tracked-picks-table-dark-mode.css` | 337 |  | 151, 232, 241, 261 | open |
| 191 | `parts/18-look/05-engine-4-engine-alert-manual-settle-card.css` | 337 |  | 29, 111, 151, 232, 241 | open |
| 192 | `parts/18-look/06-engine-5-tracker-analytics-table-tracker-gods-eye.css` | 340 |  | 29, 162, 241 | open |
| 193 | `parts/18-look/07-engine-6-tracked-picks-table-tracker-panel.css` | 350 |  | 162, 241 | open |
| 194 | `parts/18-look/08-theme.js` | 17 |  | 231, 243 | open |
| 195 | `parts/18-look/09-edge-lab.css` | 61 |  | 150, 162 | open |
| 196 | `parts/18-look/10-league-picker.css` | 37 |  | 241 | open |
| 197 | `parts/18-look/11-auto-parlay.css` | 358 |  | 151, 156, 162, 241 | open |
| 198 | `parts/18-look/12-glance.css` | 11 |  | 153, 162, 241 | open |
| 199 | `parts/18-look/13-copy-confirm.js` | 12 |  |  | open |
| 200 | `parts/18-look/14-tracker-fullscreen.css` | 30 |  | 118, 227 | open |
| 201 | `parts/18-look/15-touch-area.css` | 27 |  | 118, 231 | open |

## 19. Server

| No. | File | Lines | What stands in it | Works with | Audit |
|---|---|---|---|---|---|
| 202 | `parts/ORDER-new-worker.js` | 19 |  | 145, 232 | open |
| 203 | `parts/19-server/01-sb-settle-batch-candidate.js` | 166 | sbSettleNewState, sbSettleGame, sbSettleWholeScore, sbSettleSameGame, sbSettleStillOpen, sbSettleListRecent, sbSettlePickScanIds, sbSettleRetryLater and 47 more | 29, 111, 157, 180, 204, 205, 206, 213, 227, 229 | open |
| 204 | `parts/19-server/02-ice-hockey-gate-1-repair-tick.js` | 344 | IceHockeyGate | 29, 145, 157, 169, 180, 203, 206, 213, 214, 215 | open |
| 205 | `parts/19-server/03-ice-hockey-gate-2-settle-scan-step.js` | 278 |  | 29, 151, 157, 164, 169, 180, 203, 213, 214, 227 | open |
| 206 | `parts/19-server/04-sb-shared-gate-fetch.js` 🔒 | 271 | sbRepNewState, sbRepNormLg, sbRepTeamKey, sbRepShardAddGame, sbRepAddBatchGames, sbRepRecomputeForm, sbRepDelta, sbRepRepairBatch and 15 more | 21, 24, 29, 203, 204, 207, 208, 217, 220, 227 | open |
| 207 | `parts/19-server/05-sporty-book-route.js` | 161 | sbCacheHeaders, sbTimingHeaders, bbSportyJson, bbBookJson, bbBookReason, bbBookField, bbSportyBookRoute, bbSportyBookingRoute and 4 more | 29, 30, 118, 180, 203, 206, 208, 209, 210, 218 | open |
| 208 | `parts/19-server/06-cache-status.js` | 69 | sbDiag, sbCacheStatusRoute | 29, 30, 206, 207, 210 | open |
| 209 | `parts/19-server/07-book-games.js` | 81 | ihBookAsk, ihGames, ihGameEvent, ihGamesList, ihPageMarkets, ihSportyGame, ihGameLines, ihLinesOne and 4 more | 28, 29, 30, 36, 118, 207, 210, 216, 217, 218 | open |
| 210 | `parts/19-server/08-events-batch-route.js` 🔒 | 250 | liveJson, bbSportyRoute, tk3Key, tk3RealDay, tk3Day, tk3IsSettled, tk3PickKey, tk3Stamp and 27 more | 151, 207, 209, 211, 212, 213, 214, 215, 216, 220 | open |
| 211 | `parts/19-server/09-tk3-handle-get.js` | 305 | makeTrackedSignature, ensureTrackedPickKeys, getTrackerPickStamp, getTrackerStateUpdatedAtMs, isBetterLineForSide, makeTrackerActiveMergeKey, choosePreferredActivePick, mergeTrackerActivePicks and 21 more | 151, 161, 180, 182, 210, 212, 213, 214, 220, 227 | open |
| 212 | `parts/19-server/10-tk3-delta-attempt.js` | 306 | tk3DeltaAttempt, tk3LegacyGet | 29, 179, 180, 182, 210, 211, 220, 229 | open |
| 213 | `parts/19-server/11-learn-route.js` 🔒 | 300 | sbSrGetCacheKey, getAllowedProxyConfig, ihAdvNum, ihAdvSlim, ihAdvRetireTick, ihRatingsRoute, ihAdvRoute, learnJson and 26 more | 29, 30, 34, 203, 204, 205, 210, 214, 220, 227 | open |
| 214 | `parts/19-server/12-evidence-route.js` | 254 | bbEvidenceRoute, bbMaintTimingSafeEq, bbAdminTokenOk, bbAdminAuth, bbMaintParseFlagText, bbMaintRead, bbMaintBlockedPayload, bbMaintBlockedResponse and 13 more | 29, 34, 151, 157, 204, 205, 210, 213, 215, 220 | open |
| 215 | `parts/19-server/13-inventory-route.js` | 232 | bbInventoryRoute, bbLegacyTrackerKey, bbIsLegacyTracker, bbPurgePrefixes, bbPurgeListAll, bbLockSha256Hex, bbLockHmacHex, bbLockSameHex and 30 more | 29, 30, 36, 145, 204, 210, 214, 216, 220, 229 | open |
| 216 | `parts/19-server/14-lock-route.js` 🔒 | 220 | ihFastRoute, shortText, bbLockRoute, bbPurgeV1Route, ihsListPath, ihsBlocked, ihsNum, ihsMarket and 8 more | 28, 29, 118, 209, 210, 214, 215, 217, 220, 229 | open |
| 217 | `parts/19-server/15-ihs-refresh.js` 🔒 | 231 | ihsMerge, ihsMergeSoon, ihsNextPage, ihsOldest, ihsDue, ihsBucket, ihsFiles, ihsRefresh and 15 more | 28, 29, 149, 162, 179, 206, 209, 216, 218, 220 | open |
| 218 | `parts/19-server/16-book-translated.js` 🔒 | 110 | sridCompact, sridDay, sridResolve, srIdNum, sridMapLoad, sridMapGet, ihBookTranslated, ihsReadAt and 5 more | 118, 203, 206, 207, 209, 210, 213, 215, 217, 229 | open |
| 219 | `parts/19-server/17-own-pages.js` | 9 | ihOwnPagesOnly, IH_OWN_PAGE_RE | 220, 229 | open |
| 220 | `parts/19-server/18-worker-v3-default.js` | 247 | appMirrorRoute, pushBucket, pushB64u, pushUnb64u, pushCat, pushHmac, pushLoad, pushChange and 10 more | 29, 206, 210, 211, 213, 214, 215, 216, 217, 221 | open |
| 221 | `parts/19-server/19-push-route.js` | 227 | pushPairOk, pushPairWorks, pushVapid, pushJwt, pushEncrypt, pushSendOne, pushSendAll, pushSettledMessage and 10 more | 29, 32, 36, 109, 179, 180, 220, 241 | open |

## 20. Files that all six engines share

| No. | File | Lines | What stands in it | Works with | Audit |
|---|---|---|---|---|---|
| 222 | `shared/absences.js` | 38 | pull, ready, id, find, ABSENCES_CFG, engineAbsences | 1, 29, 54, 69, 148, 229, 235 | open |
| 223 | `shared/brain-watch.js` | 36 | pull, rows, BRAIN_WATCH_CFG, engineBrain | 1, 29, 118, 136, 228, 229 | open |
| 224 | `shared/data-quality.js` | 25 | make, count, pack, level, why, html, DataQuality | 69, 151, 161, 164 | open |
| 225 | `shared/decided.js` | 65 | num, grade, sure, forget, again, wait, game, Decided | 29, 87, 100, 107, 111, 227, 241 | open |
| 226 | `shared/games-used.js` | 51 | day, last, apart, rest, playedSince, season, recent, label and 7 more | 21, 23, 25, 26, 42, 46, 60, 118, 182, 227 | open |
| 227 | `shared/ih-formula.js` | 175 | mean, pmf, convolve, overUnder, one, league, add, pulled and 16 more | 21, 55, 56, 254, 255, 273, 275, 283, 286, 287 | open |
| 228 | `shared/learner-honest.js` | 22 | last, lines, html, brain, LearnerHonest | 153, 223 | open |
| 229 | `shared/line-watch.js` | 209 | hard, half, noWhole, judge, open, stand, text, firstOf and 31 more | 2, 29, 93, 94, 96, 101, 118, 179, 235, 241 | open |
| 230 | `shared/look.css` | 87 |  | 18, 29, 118, 151, 162, 241 | open |
| 231 | `shared/look.js` | 253 | $, esc, get, put, chosen, phoneDark, isDark, mark and 42 more | 1, 19, 20, 29, 38, 41, 170, 186, 232, 261 | open |
| 232 | `shared/match-list.js` | 60 | games, head, loading, known, row, draw, settle, choose and 4 more | 1, 7, 12, 20, 26, 41, 46, 49, 67, 231 | open |
| 233 | `shared/match-open.js` | 64 | name, link, say, wait, open, choose, dayOf, start and 1 more | 12, 29, 94, 118, 164, 167, 227, 229, 231 | open |
| 234 | `shared/one-rule.js` | 58 | num, need, count, form, agree, reach, hard, paint and 2 more | 48, 49, 89, 93, 111, 118, 142, 161, 162, 227 | open |
| 235 | `shared/phone-room.js` | 169 | open, rows, missing, noted, read, newest, mark, write and 11 more | 1, 23, 27, 29, 41, 42, 44, 179, 180, 229 | open |
| 236 | `shared/price-receipt.js` | 50 | num, price, text, has, book, scope, side, why and 12 more | 1, 29, 34, 36, 49, 69, 90, 95, 111, 135 | open |
| 237 | `shared/price-rule.js` | 30 | price, shut, least, stops, key, list, of, PriceRule | 29, 34, 49, 69, 111, 122, 151, 161, 163, 165 | open |
| 238 | `shared/push-all.js` | 51 | get, put, bytes, pathOf, own, awake, note, ask and 4 more | 151, 184, 229, 231 | open |
| 239 | `shared/raid.js` | 75 | watch, end, say, wait, run, each, fetch, __fetchLimit and 1 more | 29, 118, 175, 243 | open |
| 240 | `shared/slip-bangbet.js` | 76 | id, bare, lines, find, ask, pool, rowsForBook, keyOf and 2 more | 29, 151, 165, 229, 241, 243 | open |
| 241 | `shared/slip-book.js` | 159 | refused, no, say, why, noAnswer, keyOf, idOf, lineIn and 13 more | 20, 29, 45, 106, 110, 111, 118, 165, 184, 229 | open |
| 242 | `shared/slip-mix.js` | 54 | num, ev, allows, worth, pick, table, take, said and 5 more | 36, 111, 137, 161, 164, 167, 227, 229, 231 | open |
| 243 | `shared/table-view.js` | 88 | shown, num, edge, hcp, team, hcpPick, side, margin and 15 more | 56, 73, 74, 79, 81, 85, 92, 94, 95, 170 | open |

## 21. Server: its other files

| No. | File | Lines | What stands in it | Works with | Audit |
|---|---|---|---|---|---|
| 244 | `worker/aim.js` 🔒 | 29 | soonAnswer, soonTell, H, SOON, hoursOf, soonPath, soonMay, soonNext and 2 more | 269 | open |
| 245 | `worker/book-lines.js` | 61 | sportyCopy, mainKey, market, joinLines, joinGames, TIE_MS, boxOf, group and 1 more | 247, 248 | open |
| 246 | `worker/book-log.js` | 23 | bookEntry, bookNote, bookTell, KEEP, text | 290 | open |
| 247 | `worker/books-sport.js` | 15 | OU, PREFIX, AHEAD_H, MARKETS, NAMES, SPORT_NAME, FULL, SUPER and 1 more | 245, 248, 265 | open |
| 248 | `worker/books.js` | 221 | keep, bangbetPrices, bangbetGames, superbetPrices, superbetGames, ask, nextGames, round and 29 more | 245, 247, 266, 267, 273 | open |
| 249 | `worker/lines-sport.js` | 15 | PREFIX, BLOCKED, SPORTY, SIDED, ENDED, OLD | 250, 266, 267, 273, 289, 293, 298 | open |
| 250 | `worker/lines.js` | 21 | linesPage, linesBooks, JSON_TYPE, piece, whole, BOOK_SRC | 249 | open |

## 22. App: service worker and small pages

| No. | File | Lines | What stands in it | Works with | Audit |
|---|---|---|---|---|---|
| 251 | `sw-app.js` | 143 | mine, relPath, keyOf, timed, savedCopy, isHome, sameBytes, roomLeft and 15 more |  | open |

## 23. Jobs and tools that run on GitHub

| No. | File | Lines | What stands in it | Works with | Audit |
|---|---|---|---|---|---|
| 252 | `tools/again.mjs` | 35 | again, known, load, RULE, FIXED_AT_MS, MARKETS | 266, 298 | open |
| 253 | `tools/audit.mjs` | 70 | files, links, paths, map, front, at, SUBJECTS, PATHS and 4 more | 257 | open |
| 254 | `tools/backtest-core.mjs` | 67 | judge, calls, inputs, replay, MARKETS, LONG, WAYS, K and 2 more | 227, 255, 275, 278, 282, 283, 284, 285, 286, 287 | open |
| 255 | `tools/backtest-job.mjs` | 38 | beats, run, r4 | 227, 254, 281, 283, 292, 294, 300 | open |
| 256 | `tools/brain-open.mjs` | 44 | ROOT, odd, store, me, key, ssh, there, closed and 1 more | 281, 301, 302 | open |
| 257 | `tools/build.mjs` | 38 | pieces, lost, where, ROOT, read, targets, bodyOf, build | 253, 300, 301, 302, 303, 304, 305, 306 | open |
| 258 | `tools/cf-guard.py` | 33 |  | 306 | open |
| 259 | `tools/clock-jobs.mjs` | 4 | HOUR, JOBS | 260, 300 | open |
| 260 | `tools/clock.mjs` | 23 | late, main | 259, 302, 306 | open |
| 261 | `tools/engine-lock.client.js` | 173 | load, tok, save, clearTok, until, newer, open, css and 24 more | 1, 2, 18, 22, 43, 70, 100, 186, 229, 231 | open |
| 262 | `tools/ev-lab.mjs` | 62 | fairOf, bothPrices, measure, sum, lab, tellLab, LEVELS, BOOK_MARKS and 5 more | 273 | open |
| 263 | `tools/every-ten.mjs` | 19 | loop, EVERY_S, nextAt, run | 306 | open |
| 264 | `tools/honest-core.mjs` | 61 | honestAt, solve, walk, mean, score, report, table, RULE and 7 more | 273 | open |
| 265 | `tools/lines-check.mjs` | 39 | unpacked, gameOf, table, run, num, eventsIn | 247, 300 | open |
| 266 | `tools/lines-core.mjs` | 158 | sportyRow, sportyMarkets, packSporty, packBook, packScores, fairLine, look, turn and 20 more | 248, 249, 252, 267 | open |
| 267 | `tools/lines-job.mjs` | 52 | trouble, readScores, main, HOUR, scoreDays | 248, 249, 266, 269, 281, 300, 302 | open |
| 268 | `tools/lines-lab.mjs` | 29 | trust, measure, lg, fair, cell, tell | 275 | open |
| 269 | `tools/lines-names.mjs` | 7 | sportyHealth | 244, 267 | open |
| 270 | `tools/lock-inputs.mjs` 🔒 | 30 | read, lockedFiles, unread, check, root, sha, skip |  | open |
| 271 | `tools/locked-notes.mjs` | 62 | check, markdown, ROOT, at, load, bare, bareOf |  | open |
| 272 | `tools/money-core.mjs` | 46 | priceAt, moneyOf, priceRule, readDays, MONEY_DAYS, BOOK_MARKS, dayOf, paidFor and 3 more | 273 | open |
| 273 | `tools/own-job.mjs` | 58 | chanceOf, betsOf, late, shadowOf, run, MK, num, firstWon and 1 more | 227, 248, 249, 262, 264, 272, 281, 283, 286, 288 | open |
| 274 | `tools/past-lines-ask.mjs` | 7 | source | 275, 278 | open |
| 275 | `tools/past-lines-job.mjs` | 33 | betsAt, games, run, NHL, totals, won, clean | 227, 254, 268, 274, 276, 281, 283, 294, 296, 300 | open |
| 276 | `tools/past-lines.mjs` | 60 | side, rowOf, readLines, listed, readGames, joinGames, CORE, num and 8 more | 275, 278, 280, 296 | open |
| 277 | `tools/players-core.mjs` | 56 | squad, missing, absences, fit, judge, tonight, plays, marked and 6 more | 278 | open |
| 278 | `tools/players-job.mjs` | 36 | run, r4, looksOf | 254, 274, 276, 277, 279, 280, 281, 300, 302 | open |
| 279 | `tools/players-read.mjs` | 19 | minutes, readBox, readOut, readBoxes, SITE, column | 278, 280 | open |
| 280 | `tools/players-sport.mjs` | 14 | misses, STEP, LEAGUES, readTeam, appRows | 276, 278, 279, 283, 294 | open |
| 281 | `tools/r2-store.mjs` | 26 | openStore | 255, 256, 267, 273, 275, 278, 282, 284, 285, 286 | open |
| 282 | `tools/ratings-bench.mjs` | 32 | bench, run, all, TRY, HOW, cfg | 254, 281, 283, 294, 300 | open |
| 283 | `tools/ratings-core.mjs` | 77 | prepare, track, blend, trackParts, follow, TOTAL, SPORT, LEVEL and 3 more | 227, 254, 255, 273, 275, 280, 282, 284, 285, 286 | open |
| 284 | `tools/ratings-facts.mjs` | 42 | addRow, addFit, solve, collect, run, FACTS, newFit, missOf | 254, 281, 283, 294, 300 | open |
| 285 | `tools/ratings-fit.mjs` | 63 | rowsOf, scoreOf, lossOf, table, run, W, goals, pois and 1 more | 254, 281, 283, 294, 300 | open |
| 286 | `tools/ratings-job.mjs` | 53 | rateSince, rateNext, run, beside, ID, DAY, ready, rowOf and 2 more | 227, 254, 273, 281, 283, 292, 294, 300 | open |
| 287 | `tools/ratings-shape.mjs` | 38 | shape, run, M, lg, split, KAPPA, join | 227, 254, 281, 283, 294, 300 | open |
| 288 | `tools/record-core.mjs` | 36 | betOf, wonAt, oddsAt, newest, sum, KINDS, num, pct and 1 more | 273, 289 | open |
| 289 | `tools/record-job.mjs` | 32 | readPicks, readGames, run, user | 249, 273, 281, 288, 300 | open |
| 290 | `tools/room.mjs` | 26 | folderOf, folders, requests, run, DAY | 246, 281, 300 | open |
| 291 | `tools/run-end.js` | 25 | runFault, endRun, watchOwn, FEW | 298 | open |
| 292 | `tools/scoreboard.mjs` | 38 | addCells, scoreboard, readCells, call, z, newCells, STEPS, newCalls and 2 more | 254, 255, 286 | open |
| 293 | `tools/season-fill.mjs` | 50 | onDay, daysToAsk, toRead, runFill, maxOf, minutesOf, arg | 249, 281, 294, 300 | open |
| 294 | `tools/season-store.mjs` | 92 | packGame, packNext, source, readSeason, rivals, olderSeasons, fill, SS_PREFIX and 2 more | 255, 273, 275, 280, 282, 284, 285, 286, 287, 293 | open |
| 295 | `tools/settings-core.mjs` | 160 | solve, fit, miss2, walk, row, sums, choose, holds and 29 more | 297 | open |
| 296 | `tools/settings-job.mjs` | 20 | bring, pair, load, plan | 254, 275, 276, 283, 294, 297, 300 | open |
| 297 | `tools/settings-run.mjs` | 24 | thread, main | 281, 295, 296 | open |
| 298 | `tools/shadow-run.js` | 253 | dryOf, serve, http, fetch, numberOf, ROOT, HORIZON_H, untilOf and 9 more | 249, 252, 281, 291, 305, 306 | open |
| 299 | `tools/slate-report.mjs` | 35 | reasonOf, summary, tell, FAULT, day, list | 306 | open |

## 24. Timers on GitHub

| No. | File | Lines | What stands in it | Works with | Audit |
|---|---|---|---|---|---|
| 300 | `.github/workflows/backtest.yml` | 100 |  | 255, 257, 259, 265, 267, 273, 275, 278, 282, 284 | open |
| 301 | `.github/workflows/brain.yml` | 38 |  | 256, 257 | open |
| 302 | `.github/workflows/clock.yml` | 83 |  | 256, 257, 260, 267, 278 | open |
| 303 | `.github/workflows/deploy-worker.yml` | 160 |  | 257 | open |
| 304 | `.github/workflows/locked-inputs.yml` | 19 |  | 257 | open |
| 305 | `.github/workflows/page-tests.yml` | 208 |  | 257, 298 | open |
| 306 | `.github/workflows/shadow-run.yml` | 95 |  | 257, 258, 260, 263, 298, 299 | open |

## The paths between the files

Checked after all files are finished: follow one real game through every step.

| Path | From where to where | Subjects | Audit |
|---|---|---|---|
| path-1 | Open the page, unlock, change the sport | 01, 17, 20 | open |
| path-2 | League to the games of the day | 03, 04, 05 | open |
| path-3 | Chosen game to form, meetings, injuries and lines | 04, 05, 06, 08 | open |
| path-4 | Numbers to prediction and its reason | 06, 08, 09 | open |
| path-5 | Prediction to tracked pick, to the server and back | 09, 10, 19, 21 | open |
| path-6 | Finished game to settled pick and Results | 04, 10, 11, 15 | open |
| path-7 | Settled picks to the learner to the next prediction | 08, 11, 12 | open |
| path-8 | Background brain to picks and messages | 08, 13, 17, 19, 21 | open |
| path-9 | Auto Parlay to slip to booking | 05, 09, 14, 20 | open |
| path-10 | Phone storage, cloud copy and bringing it back | 01, 10, 17, 19, 21 | open |
| path-11 | Debug says the truth about every step | 04, 08, 11, 16 | open |
| path-12 | Timers, jobs and what they save on the server | 19, 21, 23, 24 | open |
