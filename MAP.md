# Map of this engine

Written by `node tools/audit.mjs --write`. Do not change it by hand.

The audit goes from number 1 to the last number. A file is finished after two clean audits in a row. When the file is changed, it opens again by itself.

624 files, 0 finished.

- **Works with**: the numbers of the files it shares names with, the closest first. Look at them when a fault leaves the file.
- 🔒: it holds a LOCKED INPUT part, which is changed only when the owner asks for it.

The big files `index.html`, `new-worker.js` are joined from the parts by `node tools/build.mjs`; they are not in this list.

## 01. Start of the page: first safety, addresses, storage, buttons

| No. | File | Lines | What stands in it | Works with | Audit |
|---|---|---|---|---|---|
| 1 | `parts/ORDER-index.html` | 839 | #time-limit-v1, #phone-room-v1, #line-watch-v1, #slip-book-v1, #ih-ios-no-focus-zoom-v1, #engine-one-rule-v1, #look-css, #look-js and 32 more | 42, 63, 67, 75, 123, 247, 316, 337, 340, 574 | open |
| 2 | `parts/01-start/01-addresses.js` | 6 | ENGINE_LOCK_CFG | 247, 533, 574 | open |
| 3 | `parts/01-start/02-ios-no-focus-zoom.js` | 9 |  |  | open |
| 4 | `parts/01-start/03-move-old-storage-02.js` | 101 | openDb, listDbNames, readStore, done, copyDb, openWithSchema, copyRecords | 5, 65, 420 | open |
| 5 | `parts/01-start/03-move-old-storage-03.js` | 19 | __ihNamespaceMigration | 4, 6, 12, 67, 262, 299, 365, 419 | open |
| 6 | `parts/01-start/03-move-old-storage.js` | 61 | v2Target, migrateLocalStorage, __ihNamespaceMigrationStatus | 5, 67 | open |
| 7 | `parts/01-start/04-one-heavy-job-at-a-time.js` | 56 | ihQuiet, ihTouched, from, free, turn, breath, ihHeavy, ihIdle and 4 more | 75, 100, 150, 184, 281, 296, 297, 318, 338, 343 | open |
| 8 | `parts/01-start/05-free-storage.js` | 64 | ihLsChars, ihFreeStorage, done, readJ, writeJ, tailArr, trimTeamStore | 258, 313, 316, 417, 422 | open |
| 9 | `parts/01-start/06-boot-errors-02.js` | 80 | whenLoaded, __BETCEO_PAGE_LOADED, __IH_GLOBAL_REJECTION_LISTENER__, fetch | 10, 67, 73, 75, 145, 316, 536 | open |
| 10 | `parts/01-start/06-boot-errors.js` | 74 | spawnFatalTerminal, __betceoWatchdogError, __betceoWatchdogRejection, __BETCEO_WATCHDOG_LOADED, __BETCEO_ENGINE_BOOT_SEEN, __BETCEO_FATAL_SHOWN | 9, 67, 258, 399 | open |
| 11 | `parts/01-start/07-init-database-02.js` | 100 | defaultMassacreFetchContext, ihKeepActive, g_fetchMeta, g_injA, g_injB, g_massacreFetchContext, TRACKED_PICKS_LIMIT, TRACKER_ARCHIVED_LIMIT and 8 more | 12, 13, 18, 36, 37, 56, 90, 130, 142, 143 | open |
| 12 | `parts/01-start/07-init-database-03.js` | 73 | _ihResetDb, initIHDatabase | 5, 11, 16, 65, 75 | open |
| 13 | `parts/01-start/07-init-database.js` | 92 | defaultInjuryMeta, _schedCache, _summaryCache, _fixtureCache, _teamCatalogCache, g_activeFetchController, _fixtureLoadToken, activeDropTeam and 4 more | 20, 34, 36, 37, 56, 90, 142, 143, 403, 427 | open |
| 14 | `parts/01-start/08-write-async-storage-02.js` | 101 | ihLeanTrackerJson, writeAsyncStorage | 16, 67, 73, 151, 153, 388, 399 | open |
| 15 | `parts/01-start/08-write-async-storage-03.js` | 71 | purgeLineMemoryTTL, TRACKER_USER_KEY_STORAGE, TRACKER_LOCAL_STATE_PREFIX, TRACKER_SAVE_DEBOUNCE_MS, TRACKER_NETWORK_TIMEOUT_MS, TRACKER_FIXED_USER_KEY, ENGINE_MODEL_VERSION, TRACKER_LEARNING_ENABLED and 4 more | 131, 149, 152, 176, 177, 234, 240, 248, 249, 252 | open |
| 16 | `parts/01-start/08-write-async-storage.js` | 101 | _ihIdbTx, ihNewerTrackerCopy, readAsyncStorage, IH_TRACKER_HEAVY_FIELDS | 11, 12, 14, 17, 49, 65, 75, 150, 151, 178 | open |
| 17 | `parts/01-start/09-purge-zombie-tracker-storage-keys.js` | 47 | purgeZombieTrackerStorageKeys | 16, 65, 67, 149, 153, 406 | open |
| 18 | `parts/01-start/10-app-state-02.js` | 94 |  | 11, 20, 151, 154, 158, 161, 400 | open |
| 19 | `parts/01-start/10-app-state-03.js` | 51 | engineDebug | 67, 397, 400, 405, 407, 409, 410, 411 | open |
| 20 | `parts/01-start/10-app-state.js` | 87 | g_fetchAuditIssues, g_engineAlertNeedsReview, g_engineAlertLastLine, AppState | 11, 13, 18, 23, 36, 37, 56, 134, 161, 400 | open |
| 21 | `parts/01-start/11-page-is-ready-1-02.js` | 94 | resumeLiveTrackerNow, fixtureSelect, __ihMatchGen | 22, 34, 37, 54, 55, 56, 67, 83, 87, 92 | open |
| 22 | `parts/01-start/11-page-is-ready-1-03.js` | 97 |  | 13, 21, 36, 98, 105, 135, 151, 171, 181, 189 | open |
| 23 | `parts/01-start/11-page-is-ready-1-04.js` | 93 | __IH_GLOBAL_REJECTION_LISTENER__ | 11, 20, 36, 67, 98, 134, 135, 164, 352 | open |
| 24 | `parts/01-start/11-page-is-ready-1-05.js` | 22 |  | 247, 410 | open |
| 25 | `parts/01-start/11-page-is-ready-1.js` | 101 |  | 38, 113, 139, 161, 162, 164, 174, 202, 220, 223 | open |
| 26 | `parts/01-start/12-page-is-ready-2.js` | 28 | updateLeagueDropdownIndicators | 41, 67 | open |

## 03. Leagues and teams

| No. | File | Lines | What stands in it | Works with | Audit |
|---|---|---|---|---|---|
| 27 | `parts/03-leagues-and-teams/01-ih-league-group.js` | 80 | IH_LEAGUE_GROUP | 76, 293, 531 | open |
| 28 | `parts/03-leagues-and-teams/02-strict-team-name-match.js` | 80 | ihNormTeam, ihNameScore, ihStrictTeamNameMatch, IH_TEAM_ALIASES, IH_TEAM_PHRASES, A, hit, women | 70, 71, 79, 81 | open |
| 29 | `parts/03-leagues-and-teams/03-normalize-league-key-02.js` | 16 | normalizeLeagueKey, _k | 38, 114, 156, 185, 191, 232, 238, 251, 255, 307 | open |
| 30 | `parts/03-leagues-and-teams/03-normalize-league-key.js` | 99 | isAutoFetchLeague | 34, 38, 59, 134, 232, 531 | open |
| 31 | `parts/03-leagues-and-teams/04-set-team-input-integrity-tag-02.js` | 30 | setTeamInputIntegrityTag, id, el | 130 | open |
| 32 | `parts/03-leagues-and-teams/04-set-team-input-integrity-tag.js` | 101 |  |  | open |
| 33 | `parts/03-leagues-and-teams/05-on-team-input-02.js` 🔒 | 60 | dateStringToLocalKey, fetchLeagueTeamCatalog, highlight, closeDrop, selectTeam, text | 13, 34, 35, 38, 54, 87, 90, 133, 134, 142 | open |
| 34 | `parts/03-leagues-and-teams/05-on-team-input-03.js` | 84 | onTeamInput | 13, 21, 30, 33, 36, 134, 135, 164, 258, 531 | open |
| 35 | `parts/03-leagues-and-teams/05-on-team-input-04.js` | 29 |  | 13, 33, 342 | open |
| 36 | `parts/03-leagues-and-teams/05-on-team-input.js` | 89 | clearAutoFill, updateSectionLocks, getDateKeyLocal, getLocalDateKey, setFixtureDay | 11, 13, 20, 22, 23, 34, 37, 83, 135, 138 | open |
| 37 | `parts/03-leagues-and-teams/06-on-league-change-02.js` | 85 | applySystemTheme, applySavedTheme, __ihPickedFixtureTeams, __ihLabelLeague | 11, 13, 20, 21, 36, 83, 87, 92, 113, 137 | open |
| 38 | `parts/03-leagues-and-teams/06-on-league-change.js` | 92 | onLeagueChange, __ihLabelInit | 13, 25, 29, 30, 33, 39, 92, 135, 137, 142 | open |
| 39 | `parts/03-leagues-and-teams/07-league-picker-02.js` | 44 | letterAtY, go, ihLeaguePicker | 38, 50, 51, 531, 535, 536 | open |
| 40 | `parts/03-leagues-and-teams/07-league-picker.js` | 98 | init, opts, letterOf, label, render, measure, jump, startLabelPolling and 2 more | 52, 258, 316, 321, 414, 531, 533, 535, 544 | open |
| 41 | `parts/03-leagues-and-teams/08-ih-scope.js` | 102 | scope, lineSane, verified, ev, priceGate, basis, voidStatus, IHBatch1 | 26, 50, 56, 63, 100, 105, 106, 114, 117, 531 | open |
| 42 | `parts/03-leagues-and-teams/08-league-base.js` 🔒 | 72 | series, leagueBase, buildModel | 1, 46, 58, 87, 93, 104, 106, 117, 123, 531 | open |

## 04. Where games, results and statistics come from

| No. | File | Lines | What stands in it | Works with | Audit |
|---|---|---|---|---|---|
| 43 | `parts/04-data-sources/01-sr-get-02.js` | 61 | srHockeyStatusText, srHockeyNotPlayed, srHockeyIsEnded, __ihSportradarRequestState | 44, 45, 46, 65, 67, 75, 188, 427 | open |
| 44 | `parts/04-data-sources/01-sr-get-03.js` 🔒 | 66 | srMatchToHockeyEvent | 43, 45, 51, 52, 55, 63, 65, 427 | open |
| 45 | `parts/04-data-sources/01-sr-get-04.js` 🔒 | 83 | hockeyEventToCompetition, srHasPeriods, srPeriodsFromCard, fetchHockeyCompetitionForEvent | 43, 44, 46, 65, 95, 188, 251, 315, 398 | open |
| 46 | `parts/04-data-sources/01-sr-get.js` 🔒 | 101 | hockeyPeriodGoals, srGismoErrorMessage, srGet, SR_GISMO_BASE, SR_HOCKEY_SPORT_ID, _srCache, _srInflight, SR_CACHE_MAX and 1 more | 42, 43, 45, 48, 49, 50, 51, 67, 68, 75 | open |
| 47 | `parts/04-data-sources/02-hockey-process-team-events-core-02.js` | 69 |  | 188, 427, 530, 539 | open |
| 48 | `parts/04-data-sources/02-hockey-process-team-events-core.js` 🔒 | 101 | hockeyEventTournamentId, hockeyProcessTeamEvents, hockeyProcessTeamEventsCore | 46, 56, 132, 141, 376, 398, 427 | open |
| 49 | `parts/04-data-sources/03-fetch-t.js` 🔒 | 46 | ihFetchT, _timeoutError, _timedBodyReader, ctrl, timeoutMs, t, o, te and 1 more | 16, 46, 64, 176, 367, 370, 379, 482 | open |
| 50 | `parts/04-data-sources/04-load-league-options-02.js` 🔒 | 101 | fetchCatalogFromFeed, getCatalog, sortRows, catalogStatusText, renderLeagueOptions, loadLeagueOptions, __ihHockeyCatalogDiag | 39, 41, 46, 51, 52, 53, 57, 63, 65, 67 | open |
| 51 | `parts/04-data-sources/04-load-league-options-03.js` 🔒 | 84 | localDateOf, dayInfo, readDay, __ihHockeyCatalogState, __ihHockeyCatalogRetries, loadIceHockeyLeagueOptions | 39, 44, 46, 50, 52, 58, 63, 67, 83, 87 | open |
| 52 | `parts/04-data-sources/04-load-league-options-04.js` 🔒 | 80 | renderDayLeagues, localDateKeyFromTimestamp, displayDate, gismoMatches, seasonEvents, __ihLeagueNote, __ihHockeyCatalogState, ihRenderDayLeagues and 2 more | 40, 44, 50, 51, 54, 55, 56, 58, 63, 67 | open |
| 53 | `parts/04-data-sources/04-load-league-options.js` 🔒 | 84 | seasonIdValue, currentSeasonId, collectTournaments, readCache, writeCache, isIceHockeyLeague, getSelectedIceHockeyLeagueMeta | 50, 54, 56, 58, 63, 68, 71, 90, 145, 187 | open |
| 54 | `parts/04-data-sources/05-fetch-ice-hockey-team-stats-02.js` 🔒 | 50 | leagueTeams, ihLoadDayFixtures, srHockeyTeamsForLeague | 13, 21, 33, 52, 53, 55, 67, 87, 531 | open |
| 55 | `parts/04-data-sources/05-fetch-ice-hockey-team-stats-03.js` 🔒 | 62 | resolveTeamId, fetchTeamMatches, mergeEvents | 21, 44, 52, 54, 56, 398, 427 | open |
| 56 | `parts/04-data-sources/05-fetch-ice-hockey-team-stats-04.js` 🔒 | 101 | fetchIceHockeyTeamStats, __abortSignal, __fixtureTournamentId, __ihFixtureNeutral, __lastEventsA, __lastEventsB | 11, 13, 20, 21, 52, 53, 55, 132, 135, 427 | open |
| 57 | `parts/04-data-sources/05-fetch-ice-hockey-team-stats-05.js` | 21 | boot, __abortSignal | 13, 50, 67, 135, 531, 536 | open |
| 58 | `parts/04-data-sources/05-fetch-ice-hockey-team-stats.js` 🔒 | 74 | srHockeySeasonEvents, loadFixturesIceHockey, __ihPendingFixture | 13, 21, 36, 42, 51, 52, 53, 67, 71, 87 | open |

## 05. Games of the day and betting lines

| No. | File | Lines | What stands in it | Works with | Audit |
|---|---|---|---|---|---|
| 59 | `parts/05-games-and-lines/01-fixture-start-ms-02.js` | 95 | relabel, ihCurLeague, ihFixtureStartMs, a, ihRelabelH2H | 21, 30, 76, 81, 85, 142, 539 | open |
| 60 | `parts/05-games-and-lines/01-fixture-start-ms-03.js` | 27 | __ihSeasonInfo, __ihH2HInfo |  | open |
| 61 | `parts/05-games-and-lines/01-fixture-start-ms.js` | 80 | ihPickSide | 335, 366 | open |
| 62 | `parts/05-games-and-lines/02-sporty-flatten-events-02.js` | 41 | ihSpListStore, ihSpEventStore, _bbSpPersist, _keys, _oldKey | 63, 65, 68 | open |
| 63 | `parts/05-games-and-lines/02-sporty-flatten-events.js` 🔒 | 88 | ihWorkerBase, ihSportyIsEstimatedMarket, ihBookmakerCompactOutcomes, ihTodayTomorrow, ihYounger, ihSportyFlattenEvents, ihSpListQuality, IH_SPORTY_BET_FIELDS and 17 more | 1, 62, 65, 66, 70, 71, 73, 79, 145, 335 | open |
| 64 | `parts/05-games-and-lines/03-sporty-json-02.js` 🔒 | 101 | ihSportyJson, _url, _isMarketRoute, _routeKind, _callSite, tries, _quiet, lastErr and 16 more | 49, 65, 66, 67, 68, 75, 258, 343, 344, 365 | open |
| 65 | `parts/05-games-and-lines/03-sporty-json-03.js` 🔒 | 93 | ihSportyGetList, ihListedEvent, _mine, startedAt, ask, take, readAt, rows and 11 more | 4, 12, 63, 64, 67, 71, 297, 335, 472, 531 | open |
| 66 | `parts/05-games-and-lines/03-sporty-json-04.js` 🔒 | 43 | ihSportyPageEvent, d, age, markets | 63, 64, 65, 67, 68, 69, 71, 72, 335, 366 | open |
| 67 | `parts/05-games-and-lines/03-sporty-json.js` 🔒 | 95 | ihSportyFindPayload, ihSportyResponseDiagnostic, ihLinesLog, ihSportyEventFlags, ihSportySelectionSnapshot, ihSportySelectionStillCurrent, ihSportyTimingStart, ihSportyTimingFinish and 17 more | 21, 64, 65, 66, 68, 71, 178, 420, 504, 519 | open |
| 68 | `parts/05-games-and-lines/04-sporty-fetch-event.js` 🔒 | 64 | ihSportyFetchEvent, base, eventKey, _fresh, cached, _order, envelope, _evFlags and 8 more | 46, 50, 53, 62, 63, 64, 65, 66, 67, 75 | open |
| 69 | `parts/05-games-and-lines/05-bookmaker-names-02.js` | 34 | ihWholeLinePick, ihOffMidLine, ihBufferLadderOf, line, mid, mainM, key, seen and 2 more | 63, 66, 70, 72, 117, 193, 247, 258 | open |
| 70 | `parts/05-games-and-lines/05-bookmaker-names.js` 🔒 | 90 | ihAutoLoadedText, ihAutoLinesStatus, ihWarmSportyList, ihBookmakerDice, ihBookmakerCover, ihBookmakerNameScore2, ihBookmakerLeagueBoost, ihHalfLine and 3 more | 21, 28, 63, 65, 69, 75, 76, 79, 81, 531 | open |
| 71 | `parts/05-games-and-lines/06-auto-resolve-sporty-event.js` 🔒 | 74 | ihALNormCbEventId, ihALStashKey, ihAutoResolveSportyEvent, now, superseded, verify, d, direct and 11 more | 28, 53, 58, 63, 65, 66, 67, 73, 76, 79 | open |
| 72 | `parts/05-games-and-lines/07-line-entry.js` 🔒 | 58 | ihAutoInventory, ihAutoFieldShown, ihLineEntry, IH_LINES_MAX_AGE_MS, IH_AUTO_FIELD_MARKET_IDS, ids, k, IH_AUTO_MANUAL_ONLY and 5 more | 63, 66, 69, 71, 73, 74, 76, 78, 366, 374 | open |
| 73 | `parts/05-games-and-lines/08-auto-apply-event.js` 🔒 | 99 | ihAutoApplyEvent, out, data, readAt, put, el, had, parsed and 10 more | 9, 63, 71, 72, 75, 76, 80, 105, 531, 540 | open |
| 74 | `parts/05-games-and-lines/09-auto-parse-diag.js` 🔒 | 62 | ihAutoMissingLabels, ihAutoNotInFeed, ihAutoParseDiag, ihAutoLinesShowTag, L, rows, need, ms and 1 more | 63, 66, 72, 75, 76, 531 | open |
| 75 | `parts/05-games-and-lines/10-auto-fetch-lines-02.js` 🔒 | 81 | ihSportyQxSanity, say, absent, res, again, timer, timeout | 1, 7, 9, 12, 68, 70, 73, 74, 76, 145 | open |
| 76 | `parts/05-games-and-lines/10-auto-fetch-lines.js` 🔒 | 101 | ihAutoFetchLines, fs, opt, gen, engA, startMs, srId, _autoTimedOut and 12 more | 21, 27, 59, 66, 70, 71, 72, 73, 74, 75 | open |
| 77 | `parts/05-games-and-lines/11-bookmaker-match-event-02.js` 🔒 | 72 | ihBookmakerOutcomeSide, ihBookmakerSideIds, ihMainRow, ihMarketOpen, ihBookmakerPickLine, ihBookmakerFieldAllowedForLeague, ihBookmakerNameIn | 66, 73, 78, 79, 81, 247, 258, 335, 531 | open |
| 78 | `parts/05-games-and-lines/11-bookmaker-match-event-03.js` 🔒 | 76 | ihBookmakerDescMatch, ihBookmakerHandicapLadder, ihBookmakerResolveHandicapLine | 66, 72, 73, 77, 79, 335, 531 | open |
| 79 | `parts/05-games-and-lines/11-bookmaker-match-event-04.js` 🔒 | 72 | ihBookmakerResolveField, ihBookmakerParseEvent, ihBookmakerEngineSidesReversed, ihBookmakerSwapTeamField | 28, 63, 66, 70, 71, 73, 75, 77, 335, 366 | open |
| 80 | `parts/05-games-and-lines/11-bookmaker-match-event-05.js` 🔒 | 35 | ihBookmakerSwapParsedTeamFields | 73, 79, 366 | open |
| 81 | `parts/05-games-and-lines/11-bookmaker-match-event.js` 🔒 | 89 | ihBookmakerMatchEvent, wrongLeagueGender, scoreAll, ihBookmakerOutcomeIds | 28, 59, 63, 65, 70, 77, 369, 379, 531 | open |
| 82 | `parts/05-games-and-lines/12-parse-market-range-meta-02.js` | 87 | parseMarketRangeMeta | 83, 135, 247 | open |
| 83 | `parts/05-games-and-lines/12-parse-market-range-meta.js` | 77 | openSection, closeSection, lockSection, unlockSection, accordionOpen, lockFrom, parseMarketLine | 21, 36, 37, 51, 82, 90, 92, 117, 143, 533 | open |
| 84 | `parts/05-games-and-lines/13-get-current-fixture-meta-02.js` | 37 |  | 13, 163, 224 | open |
| 85 | `parts/05-games-and-lines/13-get-current-fixture-meta.js` | 99 | ihAutoMetaOfNow, getCurrentFixtureMeta, m, both, typed | 13, 21, 56, 59, 94, 95, 99, 122, 130, 140 | open |
| 86 | `parts/05-games-and-lines/14-load-fixtures-02.js` | 94 |  |  | open |
| 87 | `parts/05-games-and-lines/14-load-fixtures-03.js` 🔒 | 91 | loadFixtures, fetchMatchData, getFixtureSideRole, ihIsNeutralFixture, __ihFixtureDay | 13, 20, 21, 33, 36, 37, 42, 51, 52, 54 | open |
| 88 | `parts/05-games-and-lines/14-load-fixtures-04.js` | 42 | ihSideWord, applyVenueRoleVisibility | 66, 87, 141, 219 | open |
| 89 | `parts/05-games-and-lines/14-load-fixtures.js` | 100 |  |  | open |
| 90 | `parts/05-games-and-lines/15-pick-fixture-02.js` 🔒 | 94 | pickFixture, ihOnlyShown, ihShowPredicted, ihRunFresh, g_ihLoading, IH_RUN_WAIT_MS, g_ihShown, g_ihRunFor and 3 more | 11, 13, 20, 21, 91, 92, 135, 138, 145, 426 | open |
| 91 | `parts/05-games-and-lines/15-pick-fixture-03.js` | 14 | ihRequestRun | 21, 90, 135 | open |
| 92 | `parts/05-games-and-lines/15-pick-fixture.js` 🔒 | 53 | ihVisibleWipe, onFixtureSelect, __ihPendingFixture, __ihFixtureNeutral | 21, 37, 38, 58, 83, 90, 97, 135, 142, 164 | open |

## 06. Last matches (form) and head to head

| No. | File | Lines | What stands in it | Works with | Audit |
|---|---|---|---|---|---|
| 93 | `parts/06-form-and-meetings/01-last5-h2h.js` | 94 | ihLast5GateMeetingPool, ihLast5RegGoals, ihLast5PeriodPair, ihLast5H2H, ihLast5H2HMargins, ihLast5H2HQualification | 42, 102, 103, 104, 105, 106, 141, 530, 539 | open |
| 94 | `parts/06-form-and-meetings/02-extract-h2h-from-events-02.js` | 13 | _seriesDateCacheKey | 20, 85, 95, 531 | open |
| 95 | `parts/06-form-and-meetings/02-extract-h2h-from-events.js` 🔒 | 90 | ihLiveFetchHockeyEvents, extractH2HFromEvents, stashSeriesDates, __h2hEntryCache, __h2hGateRows, __seriesDateCache | 13, 45, 46, 56, 76, 85, 94, 104, 105, 398 | open |
| 96 | `parts/06-form-and-meetings/03-validate-last5-series-inputs-02.js` | 93 | isVenueSplitLast5Field, describeLast5Field, countLast5Values, validateLast5SeriesInputs, LAST5_MAX_GAMES | 97, 98, 102, 539 | open |
| 97 | `parts/06-form-and-meetings/03-validate-last5-series-inputs-03.js` | 48 | applyLast5SeriesAlert, bindLast5SeriesGuards, __last5SeriesGuardsBound | 21, 92, 96, 98, 134, 135, 138, 142, 143 | open |
| 98 | `parts/06-form-and-meetings/03-validate-last5-series-inputs.js` | 99 | last5SeriesFieldIds | 22, 23, 96, 97 | open |
| 99 | `parts/06-form-and-meetings/04-filter-events-as-of.js` | 48 | filterEventsAsOf, d, __IH_ASOF_INVALID | 85, 141, 399, 544 | open |
| 100 | `parts/06-form-and-meetings/05-l5-ui.js` | 46 | parseCount, badCount, ensureSpans, updateLabels, updateAll, ihUpdateSampleCountLabels | 7, 41, 132, 142, 421, 530, 535, 536 | open |

## 08. The engine: the numbers behind a prediction

| No. | File | Lines | What stands in it | Works with | Audit |
|---|---|---|---|---|---|
| 101 | `parts/08-engine/01-strict-finite-02.js` | 75 | _ihTrySwReload, __ihSwUpdatePending | 67, 161, 432, 433 | open |
| 102 | `parts/08-engine/01-strict-finite.js` | 50 | ihStrictFinite | 93, 96, 104, 106, 117, 121, 130, 159, 165, 167 | open |
| 103 | `parts/08-engine/02-last5-form-rows-02.js` | 17 | ihLast5CutoffMs, ihLast5LeagueKey | 20, 93, 104, 106, 112, 140, 531 | open |
| 104 | `parts/08-engine/02-last5-form-rows.js` | 95 | ihH2HHides, ihLast5FormRows, ihLast5FormValues, ihLast5FormCheck, ihLast5MarginFormCheck, ihLast5H2HRequiredHits, ihLast5Value, ihLast5Valid and 2 more | 20, 42, 93, 95, 102, 103, 105, 106, 141, 531 | open |
| 105 | `parts/08-engine/03-last5-apply-gate-02.js` | 98 | ihPricePass, byIdOf, IH_H2H_Q_IDS, ihLast5 | 21, 22, 41, 73, 93, 95, 104, 106, 107, 123 | open |
| 106 | `parts/08-engine/03-last5-apply-gate.js` | 99 | ihLast5MarginQualification, ihLast5EvaluateMargin, ihLast5Check, ihLast5Shown, ihGateFailed, ihLast5ApplyGate, IH_PRICE_FIELD | 20, 41, 42, 67, 93, 103, 104, 105, 121, 531 | open |
| 107 | `parts/08-engine/04-merge-t6-into-integrity.js` | 85 | forcePickNoPlayWithNote, ihMergeT6IntoIntegrity | 105, 106, 121, 145, 337 | open |
| 108 | `parts/08-engine/05-record-margin-reason-02.js` | 57 | ihRecordMarginReason | 65 | open |
| 109 | `parts/08-engine/05-record-margin-reason.js` | 64 |  |  | open |
| 110 | `parts/08-engine/06-resolve-prediction-as-of-02.js` | 101 | getConfidenceClass | 122, 228 | open |
| 111 | `parts/08-engine/06-resolve-prediction-as-of-03.js` | 37 |  |  | open |
| 112 | `parts/08-engine/06-resolve-prediction-as-of.js` | 101 | resolvePredictionAsOf | 20, 103, 140 | open |
| 113 | `parts/08-engine/07-get-league-market-eligibility-02.js` | 74 | withErrorBoundary, ihLabelEligible, ihLabelCapture, IH_LABEL_FORM_SEL, filterEventsAsOf | 21, 25, 37, 38, 67, 90, 142, 409, 426 | open |
| 114 | `parts/08-engine/07-get-league-market-eligibility.js` | 61 | getLeagueMarketEligibility, getAllowedMarketsForLeague | 29, 41, 65, 66, 106, 145, 202, 206, 222, 531 | open |
| 115 | `parts/08-engine/08-ratings.js` | 64 | ihRatingsInstall, pull, ready, find, rows, honest, ownRows, ihRatings and 1 more | 42, 63, 65, 66, 67, 117, 123, 145, 247, 531 | open |
| 116 | `parts/08-engine/09-run-model-02.js` 🔒 | 91 | ihAdvStore, ihAdvSave, ihAdvRowsFor, ihAdvLoad, ihAdvRead, ihAdvTeamGames, ihAdvProjection, side | 20, 63, 67, 117, 144, 145, 273, 278, 502, 546 | open |
| 117 | `parts/08-engine/09-run-model-03.js` | 106 | honestPick, runModel, handicapLineOf, readInputs, ihLockHistory, __ihLastModel | 41, 42, 65, 69, 115, 118, 123, 145, 294, 531 | open |
| 118 | `parts/08-engine/09-run-model.js` | 79 | ihLearnerPlayMin, ihOmegaCalibrated, gradeWithMin, totalPick, missingLinePick, handicapPick | 11, 41, 117, 166, 247, 315, 324, 330, 531, 535 | open |
| 119 | `parts/08-engine/10-build-unified-full-market-simulation-02.js` | 60 | ihUnifiedSeedOf, ihUnifiedRng, ihUnifiedGamma, ihUnifiedNormal, ihUnifiedPoisson, ihUnifiedSimSummary, ihUnifiedSimMarginSummary | 120, 121 | open |
| 120 | `parts/08-engine/10-build-unified-full-market-simulation-03.js` | 67 | ihBuildUnifiedFullMarketSimulation | 66, 119, 145, 247, 531 | open |
| 121 | `parts/08-engine/10-build-unified-full-market-simulation-04.js` | 75 | ihApplyUnifiedSimulationToPick, applyIHMarketGate | 73, 102, 106, 107, 119, 145, 247, 258, 388, 531 | open |
| 122 | `parts/08-engine/10-build-unified-full-market-simulation.js` | 58 | ihLockOldChoose, ihLockRankChoose, renderResults, shortWhy | 21, 65, 85, 110, 117, 145, 201, 391, 531, 546 | open |
| 123 | `parts/08-engine/11-ih-intervals.js` | 164 | formula, gradeOf, effectiveN, fallbackSigma, chanceAt, whyLabel, setGrade, apply and 5 more | 1, 42, 66, 105, 115, 117, 145, 247, 273, 531 | open |

## 09. Predict page: from the numbers to the pick

| No. | File | Lines | What stands in it | Works with | Audit |
|---|---|---|---|---|---|
| 124 | `parts/09-predict/01-page-league-section-02.html` | 40 | #marketSection, #mAutoTag, #marketAutoStatus, #marketCoreGrid, #ftMarketCell, #ftMarketLabel, #ftMarket, #handicapMarketSection and 28 more | 76, 247 | open |
| 125 | `parts/09-predict/01-page-league-section.html` | 92 | #leagueSection, #leagueSelect, #hockeyCatalogStatus, #espnSection, #fixtureToolbar, #fixturesTodayBtn, #fixturesTomorrowBtn, #fixtureSelectLabel and 11 more | 21, 342, 531 | open |
| 126 | `parts/09-predict/02-page-a-qx-section-02.html` | 83 | #teamBSection, #bAutoTag, #bIntegrityTag, #bFTScoredLabel, #bFTScored, #bFTAllowedLabel, #bFTAllowed, #bFTScoredAway and 22 more | 76, 247 | open |
| 127 | `parts/09-predict/02-page-a-qx-section.html` | 67 | #aQxSection, #aQ1ScoredLabel, #aQ1Scored, #aQ1Allowed, #aQ1ScoredHome, #aQ1AllowedHome, #aQ2ScoredLabel, #aQ2Scored and 23 more | 247 | open |
| 128 | `parts/09-predict/03-page-h2h-section-02.html` | 98 | #results, #trackerModal, #trackerHeadTitle, #trackerStatusLabel, #trackerAutoParlayBtn, #trackerMilitaryRaidBtn, #trackerConfigBtn, #trackerCopyDataBtn and 4 more |  | open |
| 129 | `parts/09-predict/03-page-h2h-section.html` | 93 | #bFTScoredHome, #bFTAllowedHome, #bQ1ScoredHome, #bQ1AllowedHome, #bQ2ScoredHome, #bQ2AllowedHome, #bQ3ScoredHome, #bQ3AllowedHome and 23 more | 76, 247, 539 | open |
| 130 | `parts/09-predict/04-update-team-ui-from-stats-02.js` | 93 | WORKER_BASE_URL | 11, 20, 31, 63, 85, 87, 95, 102, 287, 379 | open |
| 131 | `parts/09-predict/04-update-team-ui-from-stats-03.js` | 31 | IH_CONFIG | 11, 15, 198 | open |
| 132 | `parts/09-predict/04-update-team-ui-from-stats.js` | 97 | ihShowGames, ihNoteGames, updateTeamUIFromStats, fillVenueBoxesByRole, show, setBox, __ihGamesUsed | 20, 48, 56, 67, 87, 100, 141, 142, 143, 530 | open |
| 133 | `parts/09-predict/05-validate-fetch-section-02.js` | 33 | escapeHtml, safeText, normalizeTeamName | 33, 182, 203, 204, 212, 213, 214, 215, 216, 405 | open |
| 134 | `parts/09-predict/05-validate-fetch-section.js` | 97 | getSelectedFixtureOption, validateFetchSection, logDebug | 13, 20, 21, 23, 30, 33, 34, 36, 37, 427 | open |
| 135 | `parts/09-predict/06-set-manual-source.js` | 67 | normalizeDashes, resetResultsTable, invalidateFetchedAudit, setStatusText, setStatusHTML, unlockFetchBtn, setManualSource | 34, 36, 38, 56, 57, 90, 92, 142, 143, 145 | open |
| 136 | `parts/09-predict/07-venue-skip-notice-02.js` | 28 | ihVenueSkipNotice | 138 | open |
| 137 | `parts/09-predict/07-venue-skip-notice.js` | 97 | setFieldValues, setDisplayValues, hideInjuryBox, FIELD_GROUPS | 36, 37, 38, 56, 66, 138, 142, 143 | open |
| 138 | `parts/09-predict/08-clear-side-fields.js` | 71 | clearSideFields, clearH2HFields, __ihFixtureNeutral | 13, 20, 36, 90, 97, 105, 136, 137, 142 | open |
| 139 | `parts/09-predict/09-make-sections-collapsible.js` | 47 | makeSectionsCollapsible | 25, 546 | open |
| 140 | `parts/09-predict/10-fill-venue-market-inputs-02.js` | 21 | ihResolvePredictionCutoffMs | 85, 103, 112, 141 | open |
| 141 | `parts/09-predict/10-fill-venue-market-inputs.js` | 84 | fillVenueMarketInputs, ihParseEventTimeMs, ihEventStrictlyBeforeCutoff, normalizeAsOfCutoff | 48, 73, 85, 88, 93, 99, 104, 132, 140, 200 | open |
| 142 | `parts/09-predict/11-wipe-match-state.js` | 89 | ihLabelRestore, ihWipeMatchState, __ihMatchGen, __ihGamesUsed, __espnCoreFetchGen, __ihRunSeq, __engineRunInProgress, __ihPickedFixtureTeams and 10 more | 11, 13, 20, 33, 37, 38, 135, 138, 164, 409 | open |
| 143 | `parts/09-predict/12-clear-all.js` | 88 | clearAll, __seriesDateCache, __lastRunParsed, __lastRunFinalLines, __lastRunFixtureMeta, __lastEventsA, __lastEventsB, __ihGamesUsed and 2 more | 11, 13, 20, 21, 33, 36, 66, 83, 135, 137 | open |
| 144 | `parts/09-predict/13-run-engine-02.js` | 10 | seed, iceHockeyModel | 42, 90, 116, 117, 193, 201, 258, 427, 531 | open |
| 145 | `parts/09-predict/13-run-engine.js` | 124 | runEngine, warm, carry, __engineRunInProgress, __ihUnifiedMarketSimulation, __lastRunParsed, __lastRunFinalPicks, __lastRunFinalLines and 2 more | 53, 63, 75, 90, 107, 116, 117, 121, 123, 135 | open |

## 10. Tracked Picks page

| No. | File | Lines | What stands in it | Works with | Audit |
|---|---|---|---|---|---|
| 146 | `parts/10-tracked-picks/01-page-tracker-analytics-panel-02.html` | 62 | #manualSettleOverlay, #manualSettleTitle, #manualSettleMatch, #manualSettleMarket, #manualSettleLabelA, #manualSettleInputA, #manualSettleLabelB, #manualSettleInputB and 6 more | 247, 536, 574 | open |
| 147 | `parts/10-tracked-picks/01-page-tracker-analytics-panel.html` | 67 | #trackerSummary, #trackedPicksWrap, #trackerAnalyticsPanel, #trackerEmpty, #trackedPicksTable, #trackedPicksBody, #waitingGamesBody, #trackerDeleteConfirm and 3 more |  | open |
| 148 | `parts/10-tracked-picks/02-get-tracker-user-key-02.js` | 96 | getTrackerStateLocalScore, isBetterTrackerStateCandidate, unionDeletedSignaturesAcrossCandidates, stripDeletedFromCandidate | 153, 160, 194, 342, 376, 411 | open |
| 149 | `parts/10-tracked-picks/02-get-tracker-user-key.js` | 74 | getTrackerUserKey, getTrackerLocalStateStableKey, getTrackerLocalStateBuildKey, getTrackerLocalStateCandidateKeys, g_trackerFallbackUserKey | 15, 17, 67, 145, 150, 151, 153, 176, 178, 180 | open |
| 150 | `parts/10-tracked-picks/03-load-tracker-state-from-local-02.js` | 54 | ihTrackerHash53, ihTrackerJoinOtherTab, ihTrackerText, _saveTrackerStateToLocalUnsafe, g_ihTrackerSavedBody, g_trackerDiskSeen, ihTrackerDiskMark, key and 7 more | 7, 16, 20, 149, 151, 153, 158, 207, 418, 425 | open |
| 151 | `parts/10-tracked-picks/03-load-tracker-state-from-local-03.js` | 101 | saveTrackerStateToLocal, getTrackerHeaders, reconciled, g_trackerLocalSaveQueued, g_trackerState | 14, 16, 150, 175, 181, 190, 192, 225, 409, 423 | open |
| 152 | `parts/10-tracked-picks/03-load-tracker-state-from-local-04.js` | 36 | defaultTrackerDerivedState, ihPickModelVersion, normalizeModelVersion, getCurrentModelVersion | 15, 154, 158, 211, 252 | open |
| 153 | `parts/10-tracked-picks/03-load-tracker-state-from-local.js` | 101 | loadTrackerStateFromLocal, g_zombiePurgeRanThisSession | 14, 16, 17, 67, 73, 148, 149, 150, 184, 192 | open |
| 154 | `parts/10-tracked-picks/04-get-canonical-tracked-picks-pool-02.js` | 50 | ihTrackerRecord, makeDerivedBucket, g_trackerDerivedState, g_ihDerivedStale | 18, 65, 152, 155, 156, 168, 170, 207, 211, 546 | open |
| 155 | `parts/10-tracked-picks/04-get-canonical-tracked-picks-pool.js` | 97 | ihLrCompute, ihLrScheduleRefresh, ihRenderLearnerPage, ihRenderLearnerSection, getCanonicalTrackedPicksPool, getAllTrackedPicksForReport, ihTrackerPickOutcome, g_ihLr and 1 more | 20, 68, 117, 154, 156, 170, 206, 207, 342, 345 | open |
| 156 | `parts/10-tracked-picks/05-rd-build-tracker-derived-state-from-02.js` | 95 | applyResultToDerivedBucket, upsertDerivedBucket, derivedMapToObject, buildFallbackProfileKey, buildFallbackEnvironmentKey, buildTrackerDerivedStateFromPicks, idOf, eventId and 1 more | 29, 154, 155, 157, 158, 159, 211, 342, 352, 546 | open |
| 157 | `parts/10-tracked-picks/05-rd-build-tracker-derived-state-from-03.js` | 97 | _ihRdBuildTrackerDerivedStateFromPicks, buildTrackerDerivedState | 155, 156, 158, 159, 252, 531, 546 | open |
| 158 | `parts/10-tracked-picks/05-rd-build-tracker-derived-state-from-04.js` | 40 | buildTrackerVersionStates, rebuildTrackerDerivedState, g_lastDerivedUpdatedAt, rows, currentUpdatedAt, g_trackerHydratePromise, g_trackerServerArchiveStripped, g_trackerFollowupTimer and 1 more | 18, 20, 150, 152, 155, 156, 157, 184, 190, 211 | open |
| 159 | `parts/10-tracked-picks/05-rd-build-tracker-derived-state-from.js` | 68 | finalizeDerivedBucket, collectDerivedSignals | 102, 156, 157, 253, 352 | open |
| 160 | `parts/10-tracked-picks/06-perma-deleted-picks.js` | 74 | g_deletedSigLock, IH_PERMA_DELETED_PICK_IDS | 148, 161, 172, 174, 181, 194, 195, 207, 425 | open |
| 161 | `parts/10-tracked-picks/07-is-perma-deleted-pick.js` | 66 | ihIsPermaDeletedPick, isTrackerPicksView, isTrackerReportView, isTrackerDebugView, isTrackerConfigsView, g_trackerIgnoreBackdropUntil, g_trackerDeleteConfirmResolver, g_trackerDeleteInFlight and 14 more | 20, 25, 101, 164, 171, 172, 183, 400, 406, 410 | open |
| 162 | `parts/10-tracked-picks/08-tracker-panel-copy-text.js` | 59 | _flashTrackerCopyBtn, _trackerPanelCopyText, copyTrackerData, copyConfigsData | 25, 151, 397, 410 | open |
| 163 | `parts/10-tracked-picks/09-tracker-views-02.js` | 37 | extractSourceEventTimestamp, day, d, n | 84, 85, 376 | open |
| 164 | `parts/10-tracked-picks/09-tracker-views.js` | 81 | syncTrackerModalView, setTrackerModalView, toggleTrackerDebugView, toggleTrackerConfigsView, toggleTrackerHealthView, renderHeaderErrorState, setFetchInputErrors, setFetchAuditIssues | 20, 23, 25, 34, 36, 92, 142, 161, 211, 409 | open |
| 165 | `parts/10-tracked-picks/10-format-pick-line-02.js` | 78 | displayLine, ihTableText, formatPickLine, formatTrackedDate, makeTrackedMatchupKey, computeClv, fits | 102, 106, 169, 204, 216, 219, 236, 316, 397, 546 | open |
| 166 | `parts/10-tracked-picks/10-format-pick-line.js` | 70 | parseGames, ihModelCompetitionId | 20, 42, 118, 273, 539 | open |
| 167 | `parts/10-tracked-picks/11-ensure-tracked-pick-keys-02.js` | 94 | getConfidenceRank, ihTrackedEdgeGoalsText, getTrackedPickEdgeAbsPoints, getEdgeBucketSortRank, labelFromKeyMap, getTrackedPickEdgeBucketLabel, getTrackerImpactKeyFromPickLike, getTrackerImpactLabel and 4 more | 102, 168, 169, 193, 208, 216, 228, 236, 247, 346 | open |
| 168 | `parts/10-tracked-picks/11-ensure-tracked-pick-keys-03.js` | 44 | getTrackedPickLineMoveProxy, buildSettledPickRecord | 102, 154, 167, 208, 219, 346 | open |
| 169 | `parts/10-tracked-picks/11-ensure-tracked-pick-keys.js` | 97 | ensureTrackedPickKeys | 102, 165, 167, 228, 342, 366, 427 | open |
| 170 | `parts/10-tracked-picks/12-rebuild-tracker-stats.js` | 91 | rebuildTrackerStats, ihStoredScoreImplausible, _settledSorted, g_winRateAlertFired | 20, 65, 67, 102, 151, 154, 155, 173, 174, 546 | open |
| 171 | `parts/10-tracked-picks/13-push-tracker-state-to-server-02.js` | 63 | pushTrackerStateToServer | 22, 158, 161, 172, 173, 179, 180, 181, 182, 413 | open |
| 172 | `parts/10-tracked-picks/13-push-tracker-state-to-server-03.js` | 81 |  | 11, 67, 75, 151, 160, 161, 171, 182, 400, 413 | open |
| 173 | `parts/10-tracked-picks/13-push-tracker-state-to-server-04.js` | 33 | _flushTrackerSaveUnsafe | 20, 67, 151, 170, 171, 177, 181, 400 | open |
| 174 | `parts/10-tracked-picks/13-push-tracker-state-to-server.js` | 98 | normalizeTrackerState, ensureFreshBuild, isTrackerStateMeaningfullyEmpty | 20, 25, 67, 102, 151, 160, 170, 193, 229, 399 | open |
| 175 | `parts/10-tracked-picks/14-repair-missing-tracker-coverage-02.js` | 87 | forceTrackerSaveNow, g_ihRdSaveHold | 11, 20, 67, 151, 158, 161, 170, 177, 183, 406 | open |
| 176 | `parts/10-tracked-picks/14-repair-missing-tracker-coverage-03.js` | 70 | withTrackerCacheBust, fetchTrackerJson | 15, 49, 149, 172, 179, 181, 192, 399, 425 | open |
| 177 | `parts/10-tracked-picks/14-repair-missing-tracker-coverage.js` | 87 | flushTrackerSave, scheduleTrackerSave, getPersistedTrackerCoverageKeys, repairMissingTrackerCoverage | 15, 151, 158, 161, 172, 173, 175, 193, 235, 344 | open |
| 178 | `parts/10-tracked-picks/15-tk3-load-missing-snapshots-02.js` | 95 | ihTk3LeanForUpload, ihTk3PickHash, ihTk3IsTomb, ihTk3Budget, ihTk3CacheRead, ihTk3CacheWrite, ihTk3SnapCacheRead, ihTk3SnapCacheWrite and 4 more | 16, 67, 149, 179, 180, 181, 182, 194, 400, 425 | open |
| 179 | `parts/10-tracked-picks/15-tk3-load-missing-snapshots-03.js` | 58 | ihTk3CachedStateFrom, ihTk3GetManifest, ihTk3DetectMode, ihTk3FetchChunks | 67, 151, 161, 171, 176, 178, 180, 182, 424 | open |
| 180 | `parts/10-tracked-picks/15-tk3-load-missing-snapshots-04.js` | 65 | ihTk3FetchServerState, ihTk3SeedFromCacheIfEmpty, st, key | 20, 67, 149, 171, 178, 179, 181, 182, 191, 192 | open |
| 181 | `parts/10-tracked-picks/15-tk3-load-missing-snapshots-05.js` | 99 | ihTk3LoadMissingSnapshots, ihTk3DeleteQueueKey, ihTk3ReadDeleteQueue, ihTk3WriteDeleteQueue, ihTk3QueueDelete, ihTk3ServerIndex | 20, 22, 67, 149, 151, 160, 178, 182, 424, 425 | open |
| 182 | `parts/10-tracked-picks/15-tk3-load-missing-snapshots.js` | 88 | ihPersistMark, ihPersistSectionHtml, ihTk3Day, ihTk3IsSettled, ihTk3Key, ihTk3CacheKey, ihTk3Stable, ihTk3HashStr and 18 more | 11, 171, 172, 178, 179, 180, 181, 413, 424, 425 | open |
| 183 | `parts/10-tracked-picks/16-refresh-tracker-in-background-02.js` | 53 | refreshTrackerInBackground, _liveClockPollTimer, __ihRefreshStartedAt, __ihRefreshRunId | 21, 22, 151, 161, 175, 184, 186, 192, 202, 546 | open |
| 184 | `parts/10-tracked-picks/16-refresh-tracker-in-background.js` | 63 | primeTrackerStateForRun, clearTrackerFollowupRefresh, queueTrackerFollowupRefresh, throttledRefreshBackground | 7, 20, 67, 151, 153, 158, 161, 175, 183, 202 | open |
| 185 | `parts/10-tracked-picks/17-live-remember.js` | 87 | parseClockToSeconds, secondsToClock, ihLiveRemember, ihLeagueDisplayName, ihLiveEffectivePeriod, ihLiveTeamAIsAway, ihLiveNormalizeInfo, ihLiveOvertimeLabel and 7 more | 29, 63, 188, 189, 201, 203, 204, 229, 249, 395 | open |
| 186 | `parts/10-tracked-picks/18-poll-live-game-clocks-impl-02.js` | 97 | isCompetitionLive, pendingTrackedEventIdsByLeague, ihLivePollDelayMs, scheduleLiveClockPoll, _liveClockPollInFlight, _liveClockPollAbort, _liveClockPollPromise | 22, 151, 161, 183, 187, 188, 200, 202, 222, 342 | open |
| 187 | `parts/10-tracked-picks/18-poll-live-game-clocks-impl-03.js` | 48 | pollLiveGameClocks, freshLiveGameClocks, _pollLiveGameClocksImpl | 53, 95, 161, 186, 188, 206, 406, 531 | open |
| 188 | `parts/10-tracked-picks/18-poll-live-game-clocks-impl-04.js` | 91 | completed, _pHome | 43, 45, 47, 56, 67, 105, 161, 185, 186, 242 | open |
| 189 | `parts/10-tracked-picks/18-poll-live-game-clocks-impl.js` | 92 | ihLivePeriodRowLabel, ihLivePeriodTag, ihLiveClockText, _tickLiveClocks, startLiveClockTicker, stopLiveClockTicker | 22, 161, 183, 185, 202, 203, 204, 229, 531 | open |
| 190 | `parts/10-tracked-picks/19-hydrate-tracked-picks-02.js` | 94 |  | 20, 67, 151, 158, 171, 191, 192, 198, 199, 342 | open |
| 191 | `parts/10-tracked-picks/19-hydrate-tracked-picks-03.js` | 62 | createEmptyTrackerState, getPendingActivePickCount, getTrackerActivePickCount, getTrackerArchivedPickCount, getTrackerPickStamp, trackedLineSegment, makeTrackerActiveMergeKey | 29, 102, 180, 184, 190, 192, 193, 200, 342, 399 | open |
| 192 | `parts/10-tracked-picks/19-hydrate-tracked-picks.js` | 101 | hydrateTrackedPicks, g_ihHydrateGood, g_ihHydrateMiss | 11, 20, 151, 180, 183, 190, 191, 342, 343, 406 | open |
| 193 | `parts/10-tracked-picks/20-mid-line-copy.js` | 61 | ihSameBetSlot, ihSameBetDedupe, ihMidLineCopy, ihMidLineOnly, ihMidLineCheck, getPickStateWeight, g_ihMidFix | 65, 69, 70, 102, 105, 144, 167, 174, 177, 342 | open |
| 194 | `parts/10-tracked-picks/21-merge-tracker-states-02.js` | 58 | eventStillHasPendingPicks, isPeriodAutoSettleMarket, lockDeletedPickKeys, ihKeyTwins, isPickDeleted, s | 20, 148, 155, 160, 161, 174, 177, 223, 249, 342 | open |
| 195 | `parts/10-tracked-picks/21-merge-tracker-states-03.js` | 67 | mergeTrackerStates | 102, 151, 160, 200, 247, 540 | open |
| 196 | `parts/10-tracked-picks/21-merge-tracker-states.js` | 100 | resolveTrackedPick, ihResolveTrackedPickCore, collectTrackedPickKeys, findTrackedPickBySignature, ihResolveReady | 20, 151, 155, 193, 194, 199, 200, 201, 220, 234 | open |
| 197 | `parts/10-tracked-picks/22-reconcile-tracker-bucket-conflicts-02.js` | 98 | choosePreferredBucketPick, reconcileTrackerBucketConflicts | 11, 151, 174, 193, 199, 200, 234, 258, 342, 406 | open |
| 198 | `parts/10-tracked-picks/22-reconcile-tracker-bucket-conflicts-03.js` | 83 | archiveExpiredTrackedPicks | 11, 20, 21, 131, 151, 161, 170, 190, 200, 206 | open |
| 199 | `parts/10-tracked-picks/22-reconcile-tracker-bucket-conflicts.js` | 90 | mergeTrackerActivePicks, mergeTrackerArchivedPicks, isTrackedPickSettled, key | 11, 65, 190, 193, 194, 196, 197, 200, 258, 342 | open |
| 200 | `parts/10-tracked-picks/23-sort-tracked-picks-by-status-and.js` | 101 | safeParseDate, makeTrackedSignature, getTrackedPickTimeMs, isTrackedPickLiveOnPage, getTrackedPickListGroup, ihScheduledFixtureStartMs, ihSortTrackedPicksByStatusAndStartTime, isTrackedPickVisibleOnPage | 141, 161, 170, 186, 191, 193, 195, 206, 342, 546 | open |
| 201 | `parts/10-tracked-picks/24-one-pick-02.js` | 97 | ihLeagueNameMap, ihLeagueNameFallback, ihTrackerLeagueLabel, ihIsAutoPick, ihTrkSrcOk, ihSrcFilterHtml, textAt, gradeOf and 9 more | 52, 63, 65, 122, 204, 206, 372, 395, 531, 533 | open |
| 202 | `parts/10-tracked-picks/24-one-pick.js` | 99 | lockPageBehindTracker, unlockPageBehindTracker, startTrackerHousekeepingTicker, stopTrackerHousekeepingTicker, openTrackerModal, closeTrackerModal, isRetainedMarketKey, g_trackerScrollLockY and 5 more | 25, 67, 114, 161, 164, 183, 184, 186, 189, 206 | open |
| 203 | `parts/10-tracked-picks/25-render-tracked-picks-02.js` | 73 |  | 133, 161, 185, 189, 200, 201, 202, 205, 220, 228 | open |
| 204 | `parts/10-tracked-picks/25-render-tracked-picks-03.js` | 95 |  | 65, 102, 133, 165, 185, 189, 201, 220, 237, 546 | open |
| 205 | `parts/10-tracked-picks/25-render-tracked-picks-04.js` | 25 | ihKeepFocus, ihReportViewKey, el, sel, g_lastRenderedTrackerVersion, hash | 20, 151, 203, 206, 211, 218 | open |
| 206 | `parts/10-tracked-picks/25-render-tracked-picks.js` | 97 | renderTrackedPicks, __trackerRenderLimit | 20, 21, 67, 155, 200, 201, 202, 207, 342, 546 | open |
| 207 | `parts/10-tracked-picks/26-render-tracker-summary-header.js` | 63 | ihSyncRetryIfNeeded, ihTrackerLook, ihTrackerSummarySnapshot, ihRenderTrackerSummaryHeader, g_ihLookMemo | 20, 22, 150, 154, 155, 160, 161, 206, 413, 546 | open |
| 208 | `parts/10-tracked-picks/27-render-tracker-analytics-1-build-grouped-rows-02.js` | 88 | statusFromTeamRow, getReviewStatusClass, makeReviewItem, clvPicks | 102, 167, 168, 209, 210, 211, 214, 215, 217, 228 | open |
| 209 | `parts/10-tracked-picks/27-render-tracker-analytics-1-build-grouped-rows-03.js` | 96 | clvPositive | 155, 201, 208, 211, 214, 247, 258, 329, 334, 346 | open |
| 210 | `parts/10-tracked-picks/27-render-tracker-analytics-1-build-grouped-rows-04.js` | 68 |  | 164, 208, 211, 258, 329, 395, 531, 533, 546 | open |
| 211 | `parts/10-tracked-picks/27-render-tracker-analytics-1-build-grouped-rows.js` | 99 | renderTrackerAnalytics, marketLabel, formatPct, buildRecord, buildGroupedRows, allReportPicks | 158, 164, 205, 208, 209, 210, 212, 213, 214, 215 | open |
| 212 | `parts/10-tracked-picks/28-render-tracker-analytics-2-report-body-html-02.js` | 86 |  | 133, 211, 352, 395 | open |
| 213 | `parts/10-tracked-picks/28-render-tracker-analytics-2-report-body-html-03.js` | 96 |  | 133, 211, 395 | open |
| 214 | `parts/10-tracked-picks/28-render-tracker-analytics-2-report-body-html-04.js` | 91 |  | 66, 133, 208, 209, 211, 247, 395, 531 | open |
| 215 | `parts/10-tracked-picks/28-render-tracker-analytics-2-report-body-html-05.js` | 101 |  | 65, 133, 155, 200, 208, 211, 254, 342 | open |
| 216 | `parts/10-tracked-picks/28-render-tracker-analytics-2-report-body-html-06.js` | 32 | _geSig | 133, 165, 167, 211, 220, 236, 366, 427, 546 | open |
| 217 | `parts/10-tracked-picks/28-render-tracker-analytics-2-report-body-html.js` | 93 |  | 67, 102, 133, 208, 211, 247, 258, 395 | open |
| 218 | `parts/10-tracked-picks/29-render-tracker-analytics-3-g-last-rendered-tracker-version.js` | 56 |  | 20, 133, 205, 211, 407, 410, 414 | open |
| 219 | `parts/10-tracked-picks/30-margin-pick-text.js` | 82 | getPickSideFromText, formatMarginPickForDisplay, ihMarginPickText, formatTotalsPickWithLine, ihTidyLine | 88, 165, 168, 222, 244, 246, 268, 317, 366, 395 | open |
| 220 | `parts/10-tracked-picks/31-handle-tracked-picks-action-click-02.js` | 97 | deleteTrackedPickBySignature, ihSigEncode, ihSigDecode, handleTrackedPicksActionClick, __ihTrackerOpenSettle | 20, 25, 161, 175, 196, 203, 204, 206, 216, 223 | open |
| 221 | `parts/10-tracked-picks/31-handle-tracked-picks-action-click-03.js` | 47 |  | 65, 67, 161, 220, 236, 400, 427, 536 | open |
| 222 | `parts/10-tracked-picks/31-handle-tracked-picks-action-click-04.js` | 78 | ihCompetitionNotPlayed, ihEarlySure, ihLiveGame, ihCountNow, ihTotalSide, ihSettleDecided, IH_EARLY_GAP_MS | 65, 114, 186, 219, 237, 238, 240, 242, 529, 531 | open |
| 223 | `parts/10-tracked-picks/31-handle-tracked-picks-action-click.js` | 73 | hideTrackerDeleteConfirm, showTrackerDeleteConfirm, applyTrackedPickDeletion | 20, 25, 65, 161, 170, 181, 193, 194, 196, 220 | open |
| 224 | `parts/10-tracked-picks/32-add-tracked-picks-02.js` | 48 | ihCoerceSeasonType | 84, 193, 201, 206, 225, 247, 418, 533 | open |
| 225 | `parts/10-tracked-picks/32-add-tracked-picks.js` | 96 | loadTrackedPicks, saveTrackedPicks, addTrackedPicks | 20, 102, 145, 151, 193, 196, 206, 224, 247, 427 | open |
| 226 | `parts/10-tracked-picks/33-tracker-fullscreen-02.js` | 48 | check, consider, queue, install, __v4Fullscreen | 227, 258, 316, 342, 535, 536 | open |
| 227 | `parts/10-tracked-picks/33-tracker-fullscreen.js` | 101 | cs, alphaOf, isOpenStyle, stillOpen, sheetOf, opaque, isFullOverlay, lockedY and 11 more | 226, 342, 535, 574 | open |

## 11. Settling picks: win, loss, push

| No. | File | Lines | What stands in it | Works with | Audit |
|---|---|---|---|---|---|
| 228 | `parts/11-settle-picks/01-parse-final-score.js` | 62 | ihNormalizeGradeLabel, parseFinalScore, actualForMarket | 73, 110, 167, 169, 203, 208, 231, 233, 252, 395 | open |
| 229 | `parts/11-settle-picks/02-restore-wrongly-repaired-picks.js` | 58 | ihRestoreWronglyRepairedPicks, getLeagueRegulationPeriods, ihRepairImplausibleSettledPicks | 38, 114, 170, 174, 185, 189, 203, 222, 238, 342 | open |
| 230 | `parts/11-settle-picks/03-prompt-manual-settle-value-02.js` | 95 | promptManualSettleValue | 232, 236, 531, 574 | open |
| 231 | `parts/11-settle-picks/03-prompt-manual-settle-value-03.js` | 89 | ihValidateManualSettlementScore | 41, 65, 67, 102, 228, 232, 234, 236, 247, 531 | open |
| 232 | `parts/11-settle-picks/03-prompt-manual-settle-value.js` | 86 | isTrackerSupportedLeague, isWinnerMarketKey, manualSettlePlaceholder, manualSettleMarketLabel, combineManualTeamScores, normalizeManualSettleValue, ihSetManualSettlementViewportLock, u | 29, 30, 230, 231, 237, 240, 251, 366, 531, 533 | open |
| 233 | `parts/11-settle-picks/04-settle-tracked-pick-manual-full-02.js` | 60 | _line, _side | 102, 196, 228, 234, 342, 427, 531, 544 | open |
| 234 | `parts/11-settle-picks/04-settle-tracked-pick-manual-full-03.js` | 100 | applyManualSettlementToTrackedPick | 11, 15, 20, 65, 67, 151, 170, 196, 197, 342 | open |
| 235 | `parts/11-settle-picks/04-settle-tracked-pick-manual-full-04.js` | 34 |  | 11, 65, 67, 158, 161, 177, 184, 206, 247, 352 | open |
| 236 | `parts/11-settle-picks/04-settle-tracked-pick-manual-full.js` | 90 | settleTrackedPick, settleTrackedPickManualFull | 20, 65, 67, 165, 167, 196, 216, 220, 221, 230 | open |
| 237 | `parts/11-settle-picks/05-early-wrong.js` | 70 | ihEarlyWrong, ihFinalSettled, ihFinalToCheck, ihEarlySettled, ihCheckWithFinal, c, IH_RECHECK_MS, ihInRecheck and 5 more | 65, 186, 194, 204, 222, 232, 238, 240, 241, 529 | open |
| 238 | `parts/11-settle-picks/06-settle-pending-picks-from-competition-02.js` | 93 | ihCompetitionMatchesTrackedPick, settlePendingPicksFromCompetition | 29, 65, 151, 186, 188, 222, 237, 240, 243, 342 | open |
| 239 | `parts/11-settle-picks/06-settle-pending-picks-from-competition-03.js` | 68 | ihSettleNum, ihSettleScoresFromCompetition, ihPeriodMarketKey, ihPeriodTotalsFromLinescores, IH_SETTLE_POSTPONE_VOID_MS | 65, 102, 114, 151, 170, 175, 188, 241, 242, 243 | open |
| 240 | `parts/11-settle-picks/06-settle-pending-picks-from-competition.js` | 83 | ihEarlyToCheck, isPickPeriodComplete, ihIsCommitSafeSettlementStatus, applyAutoSettleStatus, queueSettleSave, g_settleSaveTimer, g_settleSavePicks | 15, 65, 67, 161, 175, 222, 237, 238, 247, 249 | open |
| 241 | `parts/11-settle-picks/07-regulation-goals.js` | 60 | ihRegulationGoals, ihPeriodGoalsFromCompetition, ihSettleIsH1Market, ihTwoSides, ihWholeScore, ihSettleFtPlausible, ihNotPlayedKind, l and 3 more | 102, 222, 237, 238, 239, 242, 243, 244, 245, 247 | open |
| 242 | `parts/11-settle-picks/08-period-scoreline-for-pick-02.js` | 61 | ihPeriodScorelineForPick, ihFinalWord, ihIsCompetitionFinalStatus, val | 71, 186, 188, 222, 237, 238, 239, 241, 243, 247 | open |
| 243 | `parts/11-settle-picks/08-period-scoreline-for-pick.js` | 92 | ihSettleExplicitVoid, ihSettleGate, settleTrackedPickFromCompetition, ihScNorm, ihScNameMatch, kind, raw | 66, 102, 114, 238, 239, 241, 242, 247, 248, 531 | open |
| 244 | `parts/11-settle-picks/09-settle-tracked-pick-from-competition-core-02.js` | 100 | marketLine | 102, 188, 219, 241, 243, 245, 246, 247, 342 | open |
| 245 | `parts/11-settle-picks/09-settle-tracked-pick-from-competition-core-03.js` | 99 |  | 188, 229, 239, 241, 243, 244, 247, 337, 342, 531 | open |
| 246 | `parts/11-settle-picks/09-settle-tracked-pick-from-competition-core-04.js` | 35 | ihTrackerResultDue, said, isOver, isUnder, IH_GAME_CAN_END_MS, g_ihResultAskedAt | 65, 200, 219, 244, 251, 337, 342, 406 | open |
| 247 | `parts/11-settle-picks/09-settle-tracked-pick-from-competition-core.js` | 48 | _settleTrackedPickFromCompetitionCore, market | 1, 2, 22, 24, 41, 67, 240, 241, 243, 531 | open |
| 248 | `parts/11-settle-picks/10-refresh-tracked-pick-results-02.js` | 85 |  | 15, 65, 161, 194, 240, 242, 243, 247, 342, 397 | open |
| 249 | `parts/11-settle-picks/10-refresh-tracked-pick-results-03.js` | 100 |  | 15, 65, 161, 185, 186, 194, 222, 229, 240, 243 | open |
| 250 | `parts/11-settle-picks/10-refresh-tracked-pick-results-04.js` | 24 |  | 151, 161, 170, 175, 198, 206, 533 | open |
| 251 | `parts/11-settle-picks/10-refresh-tracked-pick-results.js` | 90 | refreshTrackedPickResults | 29, 45, 53, 67, 151, 183, 206, 246, 342, 406 | open |

## 12. Learner

| No. | File | Lines | What stands in it | Works with | Audit |
|---|---|---|---|---|---|
| 252 | `parts/12-learner/01-is-pick-eligible-for-learning.js` | 84 | isPickEligibleForLearning, getLearningTrackedPicks | 15, 20, 73, 102, 152, 157, 196, 211, 228, 342 | open |
| 253 | `parts/12-learner/02-get-bucket-reliability-score.js` | 59 | getBucketReliabilityScore, getBucketReliabilityTier, getStabilizedBucketWinRate, getBucketSignalStrength, getBucketSignalDirection, getBucketActionability | 102, 159 | open |
| 254 | `parts/12-learner/03-render-team-memory-section.js` | 46 | ihRenderTeamMemorySection | 215 | open |
| 255 | `parts/12-learner/04-collapse-picks-to-event-observations.js` | 101 | ihCollapsePicksToEventObservations, ihMeanEventWinFraction, ihEventMeanStandardError, noId, eventKey | 29, 141, 155, 392, 415, 531 | open |
| 256 | `parts/12-learner/05-line-score.js` | 7 | ihLineScore, IH_MIN_WIN_RATE | 65, 275, 290, 291, 297, 299, 329, 334, 535 | open |
| 257 | `parts/12-learner/06-learner-1-al-reopen-02.js` | 61 | ihALInvalidateCaches, ihALMarkSizeEstimateDirty, ihALNum, ihALDateMs, ihALNormalizeName, ihALEscape, ihALSafeClone, ihALCanonicalJson and 1 more | 258, 262, 263, 264, 266, 267, 270, 271, 273, 297 | open |
| 258 | `parts/12-learner/06-learner-1-al-reopen-03.js` | 85 | ihALHash, ihALBucket, ihALActiveMultiplier, ihALConfigInventory, ihALSaveMeta, ihALMetaObject, ihALFlushFallbackBatchWrites, out and 2 more | 257, 259, 268, 270, 271, 274, 286, 293, 294, 295 | open |
| 259 | `parts/12-learner/06-learner-1-al-reopen-04.js` | 31 | ihALGoneSave, ihALDropped, ihALReopen, byId | 65, 258, 260, 262, 264, 363, 388, 533 | open |
| 260 | `parts/12-learner/06-learner-1-al-reopen.js` | 88 | installIHAutonomousLearner, ihALStores, ihALNowIso, ihALYieldToBrowser, IH_AL_DB_VERSION, store, __ihAutonomousLearnerInstalled | 259, 262, 266, 268, 270, 274, 278, 279, 281, 282 | open |
| 261 | `parts/12-learner/07-learner-2-al-init-02.js` | 93 | ihALPurgeUnsettled, ihALEstimateBatchBytes, ihALRefreshSizeEstimate, ihALUpdateBatchSizeEstimate, ihALNotify, ihALNotRead, units, estimate and 1 more | 65, 66, 161, 247, 257, 258, 260, 262, 263, 264 | open |
| 262 | `parts/12-learner/07-learner-2-al-init-03.js` | 84 | ihALInit | 5, 65, 67, 257, 258, 259, 260, 261, 264, 267 | open |
| 263 | `parts/12-learner/07-learner-2-al-init-04.js` | 33 |  | 65, 257, 258, 260, 261, 264, 267, 363, 422, 423 | open |
| 264 | `parts/12-learner/07-learner-2-al-init.js` | 91 | ihALPutBatch, ihALSaveBatch, ihALRecomputeBatch, ihALDeleteBatches, key | 257, 259, 261, 267, 270, 274, 285, 287, 288, 294 | open |
| 265 | `parts/12-learner/08-learner-3-al-import-legacy-tracker-pick-02.js` | 55 | ihALLegacyActualValue, ihALLegacyResult | 65, 71, 228, 257, 260, 266, 267, 296, 392, 531 | open |
| 266 | `parts/12-learner/08-learner-3-al-import-legacy-tracker-pick-03.js` | 68 | ihALImportLegacyTrackerPick | 65, 66, 71, 228, 247, 257, 258, 260, 265, 267 | open |
| 267 | `parts/12-learner/08-learner-3-al-import-legacy-tracker-pick.js` | 97 | ihALMergeMeta, ihALAddBatch, ihALImportsSaved, ihALGetLegacyTrackerState, ihALLegacyMarketKey, ihALLegacyRoleA, ihALLegacyTeamARole, ihALLeagueTournament and 1 more | 20, 65, 66, 76, 257, 264, 266, 270, 286, 531 | open |
| 268 | `parts/12-learner/09-learner-4-al-try-legacy-migration-02.js` | 97 | ihALForceLegacyMigration, ihALScheduleLegacyMigration, ihALReadInputNames, ihALInferSide, ihALReason, ihALGateClass | 67, 188, 219, 247, 257, 258, 260, 261, 270, 273 | open |
| 269 | `parts/12-learner/09-learner-4-al-try-legacy-migration-03.js` | 37 | ihALCaptureVisibleInputs, ihRestAndStart | 20, 42, 102, 247, 260, 271, 273, 531 | open |
| 270 | `parts/12-learner/09-learner-4-al-try-legacy-migration.js` | 100 | ihALImportLegacyShadow, ihALTryLegacyMigration | 41, 65, 66, 73, 257, 258, 260, 264, 267, 268 | open |
| 271 | `parts/12-learner/10-learner-5-al-capture-prediction-batch-02.js` | 98 | ihALResolveTeamARole, ihALSides, list, home | 20, 66, 67, 73, 241, 243, 257, 258, 260, 272 | open |
| 272 | `parts/12-learner/10-learner-5-al-capture-prediction-batch-03.js` | 40 | ihALCompetitionScores | 260, 271, 274 | open |
| 273 | `parts/12-learner/10-learner-5-al-capture-prediction-batch.js` | 101 | ihALCapturePredictionBatch | 20, 65, 85, 87, 114, 116, 123, 257, 268, 531 | open |
| 274 | `parts/12-learner/11-learner-6-al-settle-from-competition-02.js` | 94 | ihALSettleFromCompetition, ihALRecordPregameEligible, ihALHasLine | 65, 66, 67, 258, 260, 264, 275, 277, 284, 531 | open |
| 275 | `parts/12-learner/11-learner-6-al-settle-from-competition-03.js` | 97 | ihALLatestByEventMarket, ihALAllMarketRows, ihALAllTrainingRows, ihALGateAllowedForThreshold, ihALGetThresholdEvents, ihALScoreEventAtMultiplier, ihALBootCi, game and 1 more | 65, 66, 115, 247, 274, 278, 280, 282, 284, 294 | open |
| 276 | `parts/12-learner/11-learner-6-al-settle-from-competition-04.js` | 12 | ihALEvaluateMultiplier | 260, 275, 280, 282, 342 | open |
| 277 | `parts/12-learner/11-learner-6-al-settle-from-competition.js` | 59 | ihALActualForMarket, ihALScoreResult, ihALEarlyActual, n, ihALRecheckable | 65, 222, 229, 237, 240, 257, 260, 270, 274, 531 | open |
| 278 | `parts/12-learner/12-learner-7-al-fit-bias-02.js` | 82 | ihALEstimateCorrection, ihALFitBiasWithValidation, ihALAdvRows, ihALAdvGain, ihALAdvValidate, cut, sameStart, train | 41, 65, 115, 116, 123, 260, 275, 279, 280, 531 | open |
| 279 | `parts/12-learner/12-learner-7-al-fit-bias-03.js` | 37 | ihALAdvTrainAll, ihALBuildSampleFromPick | 87, 123, 260, 275, 278, 281, 294, 531 | open |
| 280 | `parts/12-learner/12-learner-7-al-fit-bias.js` | 101 | ihALAnalyzeThresholdBucket, ihALTeamKeys, ihALPairKey, ihALClamp, ihALMean, ihALFitBias | 247, 257, 260, 275, 276, 278, 281, 294, 352, 531 | open |
| 281 | `parts/12-learner/13-learner-8-al-train-all-02.js` | 75 | ihALTrainAll, uniqueKeys | 7, 41, 65, 67, 247, 257, 258, 260, 284, 531 | open |
| 282 | `parts/12-learner/13-learner-8-al-train-all-03.js` | 75 | ihALCheckCanaries, ihALExportBuildPart, ihALExport, evs | 67, 257, 258, 260, 275, 276, 281, 342, 352, 363 | open |
| 283 | `parts/12-learner/13-learner-8-al-train-all-04.js` | 53 | ihALTunHash, ihALInternTunables, ihALInternAll, ihALStreamBatches, buf | 67, 258, 260, 287, 363 | open |
| 284 | `parts/12-learner/13-learner-8-al-train-all.js` | 49 | ihALBuildInsights, ihALBatchCompetitionId, ihALScheduleTraining | 65, 66, 67, 258, 260, 267, 274, 275, 281, 293 | open |
| 285 | `parts/12-learner/14-learner-9-rl-pull-02.js` | 100 | ihRLReq, ihRLSeen, ihRLSeenSave, ihRLQueue, ihRLPrep, ihRLFlush, ihRLDrain, ihRLPull | 66, 67, 229, 260, 261, 264, 286, 287, 288, 363 | open |
| 286 | `parts/12-learner/14-learner-9-rl-pull-03.js` | 75 | ihRLTomb, ihRLStart, ihLBRank, ihLBBetter, ihLBSelect, ihLearnerBase | 65, 66, 257, 258, 260, 264, 267, 274, 285, 287 | open |
| 287 | `parts/12-learner/14-learner-9-rl-pull.js` | 101 | ihALMergeIncoming, ihALApplyLearner, ihALAfterMerge, ihALImportFile, ihProbeWorker, ihWorkerCaps, ihRLUser, ihRLEligible and 2 more | 65, 66, 67, 76, 257, 260, 264, 283, 285, 286 | open |
| 288 | `parts/12-learner/15-al-render-page-1-form-window-audit-html.js` | 75 | ihALBuildCodeSnippet, ihALRenderStatusPill, ihALRenderPage, recentRows, resultClass, ihRemoteLearner | 41, 65, 66, 102, 264, 285, 289, 293, 342, 531 | open |
| 289 | `parts/12-learner/16-al-render-page-2-ih-engine-section.js` | 34 |  | 41, 65, 66, 151, 167, 247, 257, 258, 287, 288 | open |
| 290 | `parts/12-learner/17-learner-13-iho-backtest-02.js` | 66 | ihoEstimate, ihoSnapshotEstimator, ihoVerdict | 256, 260, 291, 293, 295, 531 | open |
| 291 | `parts/12-learner/17-learner-13-iho-backtest-03.js` | 91 | ihoBacktest, ihoCells, ihoBinomP, ihoFdr, k | 256, 260, 290, 292, 293, 295, 315, 531 | open |
| 292 | `parts/12-learner/17-learner-13-iho-backtest-04.js` | 25 | ihoNull, ihoWhy | 247, 260, 284, 291, 295 | open |
| 293 | `parts/12-learner/17-learner-13-iho-backtest.js` | 101 | ihALForceTrain, ihRenderLearnerPage, ihRenderLearnerSection, ihALOpenConfigPage, ihALSetMode, ihoCdf, ihoGroup, ihoRows and 8 more | 27, 65, 66, 67, 115, 164, 258, 284, 288, 295 | open |
| 294 | `parts/12-learner/18-learner-14-iho-readiness-html-02.js` | 85 | ihBrSave, ihBrLog, ihBrWilson, ihBrEngineFp, ihBrCheckEra, ihBrRows, ihBrSegKeys, ihALGetState and 9 more | 117, 145, 257, 258, 264, 275, 296, 297, 300, 330 | open |
| 295 | `parts/12-learner/18-learner-14-iho-readiness-html.js` | 83 | ihoFunnel, ihoHash, ihoLedgerRead, ihoLedgerOk, ihoLedgerCycle, ihoReadinessHtml, ihoNorm, ihoBase0 and 8 more | 65, 66, 67, 257, 258, 260, 291, 292, 293, 531 | open |
| 296 | `parts/12-learner/19-learner-15-br-run-02.js` | 82 | ihBrRepairLegacyActuals, ihBrCapAudit, ihBrTick, sig, ihBrain, __ihLegacyLedgerRenderCache, ihLegacyLedgerEnsureLoaded, renderConfigsPanel and 1 more | 7, 33, 65, 66, 67, 164, 247, 264, 294, 297 | open |
| 297 | `parts/12-learner/19-learner-15-br-run.js` | 83 | ihBrRun, ihBrRender | 7, 41, 65, 66, 67, 247, 257, 260, 294, 296 | open |
| 298 | `parts/12-learner/20-omega-1-hist-event-row-02.js` | 99 | histRecoverySummary, histFixtureMeta, histCompetition, histStoreRead, histStoreWrite, histStoreWriteRaw, histEventRow | 41, 65, 66, 299, 300, 301, 302, 312, 324, 417 | open |
| 299 | `parts/12-learner/20-omega-1-hist-event-row.js` | 92 | installIHOmega, erf, lgamma, betacf, betaCdf, cyrb53, ihOmegaLookAlpha, bootCI and 18 more | 256, 298, 300, 302, 310, 312, 315, 316, 322, 324 | open |
| 300 | `parts/12-learner/21-omega-2-recover-historical-ledger-02.js` | 85 | alReady, checkEra, allRowsRaw, ownRowsRaw, latestPerEventMarket, settledAnyCount, __ihOmegaHistoricalRecoveryState | 41, 294, 298, 299, 301, 312, 315, 318, 322, 324 | open |
| 301 | `parts/12-learner/21-omega-2-recover-historical-ledger-03.js` | 27 | labRows | 65, 298, 299, 300, 318, 323, 324, 531 | open |
| 302 | `parts/12-learner/21-omega-2-recover-historical-ledger.js` | 68 | recoverHistoricalLedger | 65, 66, 102, 298, 299, 307, 318, 324, 342, 363 | open |
| 303 | `parts/12-learner/22-omega-3-loss-forensics-02.js` | 79 | ihMatchupProfiles, lg, _pair | 65, 102, 247, 299, 323, 337, 531 | open |
| 304 | `parts/12-learner/22-omega-3-loss-forensics-03.js` | 63 | ihEdgeMining | 65, 102, 299, 323, 337, 531 | open |
| 305 | `parts/12-learner/22-omega-3-loss-forensics-04.js` | 65 | ihRestFatigue, roleA | 65, 102, 299, 323, 337, 352, 531 | open |
| 306 | `parts/12-learner/22-omega-3-loss-forensics.js` | 85 | ihLossForensics | 65, 102, 299, 323, 329, 531, 533 | open |
| 307 | `parts/12-learner/23-omega-4-build-facts-02.js` | 86 | factLeague, loadFacts, buildFacts | 29, 66, 294, 299, 300, 302, 308, 310, 312, 318 | open |
| 308 | `parts/12-learner/23-omega-4-build-facts-03.js` 🔒 | 57 | canonToks, canonIndex, resolveTeam, leagueBase, fixtureUt, ihOmegaRefreshFacts | 67, 268, 299, 307, 310, 312, 324, 531, 540 | open |
| 309 | `parts/12-learner/23-omega-4-build-facts.js` | 61 | ihStartFinishTendency | 65, 102, 299, 323, 337, 352, 531, 536 | open |
| 310 | `parts/12-learner/24-omega-5-run-lab-02.js` | 98 | thetaGrid, evalTheta, budgetYield, runLab, applyLabResult, sig, ci | 66, 299, 307, 308, 312, 315, 318, 324, 392, 531 | open |
| 311 | `parts/12-learner/24-omega-5-run-lab-03.js` | 30 | captureSeries, eceOf, logLoss, fitPlattLite, wholeSeries, parseSeries | 115, 299, 315, 320, 355, 527, 531 | open |
| 312 | `parts/12-learner/24-omega-5-run-lab.js` | 62 | teamSide, memPredict, playRows, segKeys | 65, 298, 299, 300, 307, 308, 310, 324, 531 | open |
| 313 | `parts/12-learner/25-omega-6-catch-up-settle-02.js` | 97 | storageGuard, ihWaitingGamesSave, ihWaitingGamesLoad, ihWaitingGamesCapture, lim, snap, ihWaitingGamesRecapture, ihWaitingGamesClear | 8, 65, 66, 67, 299, 300, 316, 317, 318, 324 | open |
| 314 | `parts/12-learner/25-omega-6-catch-up-settle-03.js` | 22 | ihWaitingGamesMarketLabel, labels | 299, 316, 531 | open |
| 315 | `parts/12-learner/25-omega-6-catch-up-settle.js` | 101 | calibRows, refitCalibration, calibrate, fetchCompetitionFor, pendingLedgerEvents, catchUpSettle, p0, tested | 45, 53, 65, 66, 299, 300, 311, 316, 324, 531 | open |
| 316 | `parts/12-learner/26-omega-7-watchdog-02.js` | 92 | changepoints, watchdog, ihRenderWaitingGames | 1, 8, 9, 40, 165, 299, 313, 315, 342, 392 | open |
| 317 | `parts/12-learner/26-omega-7-watchdog.js` | 95 | ihRenderWaitingGames | 65, 66, 201, 219, 228, 299, 313, 342, 363, 531 | open |
| 318 | `parts/12-learner/27-omega-8-css-02.js` | 101 | jobSig, runJob, tick | 7, 65, 67, 299, 300, 301, 302, 307, 310, 313 | open |
| 319 | `parts/12-learner/27-omega-8-css-03.js` | 16 | pc | 102, 299, 574 | open |
| 320 | `parts/12-learner/27-omega-8-css.js` | 84 | ihLearnerChangeReport, hardcodePack, onCapture, noteError, L, bar, sec2, er and 2 more | 11, 42, 67, 123, 247, 258, 271, 299, 323, 324 | open |
| 321 | `parts/12-learner/28-omega-9-info.js` | 99 | showInfo, closeInfo, __ihOmegaInfoKeysInstalled | 40, 41, 65, 66, 67, 323, 324, 391, 392, 427 | open |
| 322 | `parts/12-learner/29-omega-10-learning-hub-html.js` | 96 | rejectedLab, learningHubHtml, sig | 41, 65, 102, 123, 247, 258, 294, 299, 300, 531 | open |
| 323 | `parts/12-learner/30-omega-11-render.js` | 101 | render, decisionBody, __ihEdgeLabLearnerCache | 65, 66, 67, 76, 320, 321, 327, 342, 422, 531 | open |
| 324 | `parts/12-learner/31-omega-12-ensure-learner-info-buttons-02.js` | 64 | boot, renderConfigsPanel, ihOmega, __ihOmegaHistoricalRecoveryState | 298, 299, 300, 308, 310, 312, 315, 320, 321, 325 | open |
| 325 | `parts/12-learner/31-omega-12-ensure-learner-info-buttons.js` | 83 | refreshUi, captureDetailsState, restoreDetailsState, ensureLearnerInfoButtons, key | 299, 300, 315, 318, 321, 324, 362, 574 | open |
| 326 | `parts/12-learner/32-learner-suite-02.js` | 62 | __ihCopyPageBusy, ihDownloadEntireLearningPage, ihRunCompleteLearningSuite, __ihCompleteLearningSuiteState | 67, 188, 297, 323, 327, 420 | open |
| 327 | `parts/12-learner/32-learner-suite.js` | 72 | setSuiteStatus, sleep, fallbackCopy, ihCopyControlText, __ihLearningSuiteStatusText, ihCopyEntireLearningPage, __ihCopyPageBusy | 25, 67, 296, 297, 323, 326, 420 | open |
| 328 | `parts/12-learner/33-god-supervisor-1-scan-and-research-02.js` | 37 | scanAndResearch | 294, 315, 329, 330, 333, 342, 574 | open |
| 329 | `parts/12-learner/33-god-supervisor-1-scan-and-research.js` | 95 | installIHGODSupervisor, save, pushError, stateAL, stateOmega, compId, pregameVerified, validSettled and 12 more | 29, 65, 66, 67, 73, 75, 256, 328, 330, 531 | open |
| 330 | `parts/12-learner/34-god-supervisor-2-render.js` | 77 | rejectedReview, rejectedSummary, codePack, render, runCycle, ihGODGetState, ihGODScan, ihGODRender and 7 more | 41, 65, 66, 118, 167, 188, 247, 284, 294, 329 | open |
| 331 | `parts/12-learner/35-learner-start.js` | 11 |  | 293, 324 | open |
| 332 | `parts/12-learner/36-edge-lab-1-ledger-rows-02.js` | 101 | ownRows, winReset, winPush, triggerFromState, triggerCheck, recoverCheck, replayScope, computeScopes and 4 more | 65, 115, 123, 247, 333, 334, 337, 338, 342, 531 | open |
| 333 | `parts/12-learner/36-edge-lab-1-ledger-rows-03.js` | 51 | scopeSig, scopeSigNow, releaseAll, scopes, trialOf, s | 65, 66, 322, 323, 328, 332, 334, 337, 338, 363 | open |
| 334 | `parts/12-learner/36-edge-lab-1-ledger-rows.js` | 86 | ihEdgeLabModule, ihTrackerHistoryMeta, num, lc, esc, pct, fx, sgn and 11 more | 20, 65, 66, 332, 333, 337, 338, 339, 344, 531 | open |
| 335 | `parts/12-learner/37-edge-lab-2-calibration-02.js` | 101 | sideDir, parseLines, loadEvent, captureClosing, clvData, split, rec, closeLine | 20, 61, 63, 65, 66, 67, 79, 338, 340, 531 | open |
| 336 | `parts/12-learner/37-edge-lab-2-calibration-03.js` | 11 | registerTab, buildTabs, table, cls | 334, 338, 343 | open |
| 337 | `parts/12-learner/37-edge-lab-2-calibration.js` | 101 | trials, pauseFor, applyGate, calibration, pickSide, mk, st, also and 8 more | 1, 65, 105, 107, 332, 333, 334, 338, 339, 363 | open |
| 338 | `parts/12-learner/38-edge-lab-3-render-pause-02.js` | 71 | render, ensureOverlay, open, close, ihEdgeLab, ihApplyAutoPauseGate, ihEdgeLabReleaseAll | 7, 67, 145, 332, 333, 334, 335, 336, 337, 339 | open |
| 339 | `parts/12-learner/38-edge-lab-3-render-pause.js` | 99 | renderClv, recRow, topGroups, groupBy, renderRecords, renderCal, renderPause | 65, 66, 123, 201, 247, 258, 334, 337, 338, 531 | open |
| 340 | `parts/12-learner/39-edge-lab-two-1-w-02.js` | 101 | matchLabel, lineOf, dq, dqOfPick, renderQuality, rec, notifPerm, notify and 11 more | 1, 65, 67, 73, 145, 204, 335, 342, 343, 344 | open |
| 341 | `parts/12-learner/39-edge-lab-two-1-w-03.js` | 2 |  | 342 | open |
| 342 | `parts/12-learner/39-edge-lab-two-1-w.js` | 101 | ihEdgeLab2Module, $, ago, loadS, saveS, fail, send, start and 11 more | 148, 155, 186, 190, 191, 192, 193, 194, 332, 340 | open |
| 343 | `parts/12-learner/40-edge-lab-two-2-render-tools-02.js` | 35 | afterTools, on, msg, init | 7, 64, 67, 171, 192, 333, 336, 340, 342, 344 | open |
| 344 | `parts/12-learner/40-edge-lab-two-2-render-tools.js` | 100 | renderLines, wrap, fnv, fingerprint, syncState, syncNow, csvCell, toCsv and 9 more | 20, 64, 65, 67, 177, 334, 340, 342, 343, 546 | open |
| 345 | `parts/12-learner/41-glance-ui.js` | 61 | esc, startMs, glanceHtml, mount, renderConfigsPanel, ihLearnGlance | 115, 154, 155, 161, 201, 247, 294, 315, 342, 347 | open |

## 13. Brain that works in the background

| No. | File | Lines | What stands in it | Works with | Audit |
|---|---|---|---|---|---|
| 346 | `parts/13-background-brain/01-build-best-pick-only-shadow-experiment.js` | 55 | getBestPickShadowSortScore, buildBestPickOnlyShadowExperiment, eventKey | 102, 167, 168, 209, 531, 546 | open |
| 347 | `parts/13-background-brain/02-evidence-promotions-adapter.js` | 36 | state, __ihEvPromotionsAdapterInstalled, ihEvPromotions | 293, 294, 345, 361, 363 | open |
| 348 | `parts/13-background-brain/03-point-in-time-window-02.js` | 97 | wilson, shrink, holm, benjaminiHochberg, binomLowerTail, binomUpperTail, normCdf, tCdf and 2 more | 299, 315, 316, 318, 350, 355, 357, 359, 360, 396 | open |
| 349 | `parts/13-background-brain/03-point-in-time-window-03.js` | 59 | asMs, finalAvailableAt, pointInTimeWindow | 359 | open |
| 350 | `parts/13-background-brain/03-point-in-time-window.js` | 98 | num, isMs, lower, normName, mean, sd, round, clamp and 4 more | 41, 65, 247, 258, 333, 348, 351, 354, 359, 531 | open |
| 351 | `parts/13-background-brain/04-flatten-02.js` | 73 | flatten | 1, 42, 65, 66, 123, 167, 247, 334, 350, 354 | open |
| 352 | `parts/13-background-brain/04-flatten-03.js` | 101 | tierOf, coverageMatrix, bucket, chronoSplit, perEvent | 1, 22, 23, 41, 65, 135, 154, 156, 258, 359 | open |
| 353 | `parts/13-background-brain/04-flatten-04.js` | 3 | rowWin | 65, 355 | open |
| 354 | `parts/13-background-brain/04-flatten.js` | 73 | eventKeyOf, competitionOf, resultOf, sideOf, pairClean, seriesOf, seriesDepth, classifyRecord | 42, 65, 167, 201, 350, 351, 352, 356, 359, 531 | open |
| 355 | `parts/13-background-brain/05-threshold-experiment-02.js` | 99 | calibrationLab, categorizeReason, noPlayLab, residualProfile, teamMarketMemory | 63, 247, 311, 348, 352, 353, 357, 359, 361, 363 | open |
| 356 | `parts/13-background-brain/05-threshold-experiment-03.js` | 55 | shadowVetoLab, slimFeatures, slimBatch | 42, 65, 66, 123, 354, 359, 363, 531 | open |
| 357 | `parts/13-background-brain/05-threshold-experiment.js` | 82 | sideOutcome, lineScore, policyStats, thresholdExperiment, relRows, thresholdMultExperiment | 167, 247, 334, 348, 352, 355, 358, 359, 427, 535 | open |
| 358 | `parts/13-background-brain/06-run-all-02.js` | 91 | hash32, canaryArm, rowReturn, rowReturnRel, scopeRows, freshDiffs, promotionExplain, advancePromotions and 2 more | 167, 247, 352, 357, 359, 360, 363, 531, 544 | open |
| 359 | `parts/13-background-brain/06-run-all-03.js` | 91 | runAll | 348, 349, 352, 354, 355, 356, 357, 358, 360, 363 | open |
| 360 | `parts/13-background-brain/06-run-all.js` | 49 | evaluatePromotion, canaryMonitor | 167, 337, 348, 358, 359, 574 | open |
| 361 | `parts/13-background-brain/07-evidence-runner-02.js` | 98 | current, statusPill, liveChangesHtml, pastHtml, cardHtml, render | 41, 63, 67, 115, 123, 167, 247, 333, 334, 337 | open |
| 362 | `parts/13-background-brain/07-evidence-runner-03.js` | 33 | prevRender, renderConfigsPanel, ihEvidence | 324, 325, 361, 363 | open |
| 363 | `parts/13-background-brain/07-evidence-runner.js` | 101 | ihEvidenceRunnerInstall, esc, pct, whole, trim, batches, engineSource, runInWorker and 6 more | 7, 63, 67, 75, 115, 333, 337, 359, 362, 420 | open |

## 14. Auto Parlay

| No. | File | Lines | What stands in it | Works with | Audit |
|---|---|---|---|---|---|
| 364 | `parts/14-auto-parlay/01-load-02.js` | 57 | freshCfg, load, apWaitAgain, apForMode | 76, 258, 342, 367, 370, 372, 374, 385, 396, 535 | open |
| 365 | `parts/14-auto-parlay/01-load-03.js` | 100 | idbOpen, idbPut, idbGet, idbFlush, save, hydrateFromIdb, gradeRank, usedLine and 4 more | 5, 64, 65, 102, 209, 228, 321, 371, 372, 387 | open |
| 366 | `parts/14-auto-parlay/01-load-04.js` | 50 | marketName, pickText, candFromPick, linesOfGame | 61, 63, 65, 66, 71, 72, 79, 371, 372, 531 | open |
| 367 | `parts/14-auto-parlay/01-load.js` | 72 | $, sleep, esc, fin, clampInt, waitFor, withTimeout, dayKeyOf and 5 more | 36, 49, 64, 141, 364, 370, 372, 374, 378, 381 | open |
| 368 | `parts/14-auto-parlay/02-draw-leagues-all-02.js` | 59 | pickLabel, marketLabel, sameSelection, fmtPct, trail | 21, 247, 374, 381, 531 | open |
| 369 | `parts/14-auto-parlay/02-draw-leagues-all-03.js` | 99 | dayOf, loadDay, leagueOptions, allSearchText, allPrefetch, updateLeagueCount, apLetter, readyCounts and 5 more | 21, 52, 63, 67, 370, 372, 374, 378, 385, 387 | open |
| 370 | `parts/14-auto-parlay/02-draw-leagues-all-04.js` | 54 | ensureFixtures, apToDay, discover, setErr, pullSaved, __ihParlaySuppressAutoload | 13, 49, 52, 87, 367, 369, 372, 374, 378, 387 | open |
| 371 | `parts/14-auto-parlay/02-draw-leagues-all.js` | 83 | digitsId, legOf, apAttachSportyBook, bestOfGame, dirOfCand, leagueTier, candKey | 73, 247, 365, 366, 372, 376, 379, 381, 387, 392 | open |
| 372 | `parts/14-auto-parlay/03-predict-one-now-02.js` | 100 | apFinishGame, apTrackedPicksFor, apMoved, fillReady, fillSoon, pendingFor, scopeGames | 201, 364, 365, 366, 367, 369, 370, 371, 374, 378 | open |
| 373 | `parts/14-auto-parlay/03-predict-one-now-03.js` | 18 | acquireWake, releaseWake, sigOfLines | 372, 378, 387 | open |
| 374 | `parts/14-auto-parlay/03-predict-one-now.js` | 100 | savedResultFor, noLines, predictOne, predictOneNow, __ihFixtureFetchP, __lastRunFinalPicks, __lastRunFixtureMeta, __ihAutoParlayRun | 21, 65, 72, 106, 145, 367, 369, 370, 372, 387 | open |
| 375 | `parts/14-auto-parlay/04-render-all-games-02.js` | 88 | render, markSeg, lineOf | 64, 342, 367, 376, 381, 545 | open |
| 376 | `parts/14-auto-parlay/04-render-all-games-03.js` | 83 | renderAllGames, _moved, apStoredHasH2HFail, candidates, addCandidate | 48, 53, 104, 123, 145, 148, 153, 163, 371, 372 | open |
| 377 | `parts/14-auto-parlay/04-render-all-games-04.js` | 68 | liveStatusRows, isLocked, row, makeSlipSnapshot | 66, 247, 342, 367, 369, 376, 380, 381, 382, 387 | open |
| 378 | `parts/14-auto-parlay/04-render-all-games.js` | 69 | sigChanged, recheckSaved, runLoop, pauseRun, counts, __ihAutoParlayRunning | 7, 63, 64, 342, 367, 369, 370, 372, 373, 387 | open |
| 379 | `parts/14-auto-parlay/05-book-slip-now-02.js` 🔒 | 98 | ihLinesAt, ihBookRows, ihBookmakerValidateLiveSelection, bookBaseUrl, legName, usedAlready, bookIdOf, movedHtmlOf and 8 more | 49, 65, 66, 67, 380, 382, 383, 384, 387, 544 | open |
| 380 | `parts/14-auto-parlay/05-book-slip-now-03.js` | 74 | splitIsCorrect, legLine, bindCopyBox, bookSlip, bookSlipNow, bkClean, BK | 67, 258, 367, 376, 377, 379, 381, 382, 383, 384 | open |
| 381 | `parts/14-auto-parlay/05-book-slip-now.js` | 78 | slipSnapshotKey, slipSel, renderBook, slipStats, parlayText | 247, 367, 368, 369, 371, 372, 377, 380, 382, 387 | open |
| 382 | `parts/14-auto-parlay/06-run-split-02.js` | 86 | rndLoad, rndSave, rndReset, multiKey, multiN, askGone, setMultiN, updateMultiHint and 11 more | 295, 369, 376, 377, 379, 380, 381, 383, 384, 388 | open |
| 383 | `parts/14-auto-parlay/06-run-split-03.js` | 62 | runSplit, runRandom | 67, 367, 376, 379, 380, 382, 384, 388, 533, 544 | open |
| 384 | `parts/14-auto-parlay/06-run-split.js` | 51 | bkLoad, codesLostHtml, bkSave, bkKeep, bkCut, bkAdd, bkReset, openGames and 2 more | 363, 369, 379, 380, 382, 383, 388, 539 | open |
| 385 | `parts/14-auto-parlay/07-bind-02.js` | 67 | openLeagues, closeLeagues, drawLeagues, setLeague, openPanel, apRefill, closePanel, clearAll and 2 more | 64, 67, 76, 206, 342, 364, 367, 369, 386, 387 | open |
| 386 | `parts/14-auto-parlay/07-bind-03.js` | 69 | bind, setLegs, setDay, seg | 367, 369, 372, 385, 545, 546 | open |
| 387 | `parts/14-auto-parlay/07-bind-04.js` | 93 | bindLeagueAZ, jump, go, init, __ihApShowAllRows, __ihParlaySuppressAutoload, IHAutoParlay | 342, 365, 369, 370, 371, 372, 378, 379, 381, 385 | open |
| 388 | `parts/14-auto-parlay/07-bind.js` | 49 | bindMulti, copyText, fallback | 14, 16, 42, 46, 121, 123, 167, 382, 383, 384 | open |
| 389 | `parts/14-auto-parlay/08-page-ap-modal-02.html` | 79 | #apMultiPanel, #apMultiTitle, #apMultiX, #apMultiLbl, #apMultiMinus, #apMultiN, #apMultiPlus, #apMultiGo and 23 more | 369, 531 | open |
| 390 | `parts/14-auto-parlay/08-page-ap-modal.html` | 88 | #apModal, #apHead, #apClose, #apToolbar, #apLegsMinus, #apLegs, #apLegsPlus, #apDayWrap and 21 more | 76 | open |
| 391 | `parts/14-auto-parlay/09-lock-rank-02.js` | 51 | tally, decide, choose, describe, LockRankV1 | 106, 115, 122, 132, 247, 321, 392, 531, 538 | open |
| 392 | `parts/14-auto-parlay/09-lock-rank.js` | 101 | gradeRank, outcome, prob, newStats, slot, addRow, buildStats, score and 3 more | 1, 42, 65, 105, 115, 121, 316, 321, 391, 531 | open |

## 15. Results by match and reports

| No. | File | Lines | What stands in it | Works with | Audit |
|---|---|---|---|---|---|
| 393 | `parts/15-results-and-reports/01-results-by-match-02.js` | 53 | allRows, oneEach, build, put, render | 329, 342, 369, 394, 396, 531, 535, 540, 546 | open |
| 394 | `parts/15-results-and-reports/01-results-by-match-03.js` | 54 | save, open, close, addButton, __rvRepaint, ResultsView, installResultsView | 65, 207, 342, 369, 393, 395, 396, 531, 535, 546 | open |
| 395 | `parts/15-results-and-reports/01-results-by-match-04.js` | 55 | niceLeague, margin, actualText, pickText, winPct, rows | 154, 155, 161, 165, 185, 201, 219, 228, 531, 546 | open |
| 396 | `parts/15-results-and-reports/01-results-by-match.js` | 56 | gradeScore, winOf, cmpPick, dayKey, dayLabel, badge, install | 67, 342, 348, 364, 369, 370, 372, 374, 393, 394 | open |

## 16. Debug

| No. | File | Lines | What stands in it | Works with | Audit |
|---|---|---|---|---|---|
| 397 | `parts/16-debug/01-early-debug.js` | 86 | earlyEngineDebug, replay, ihToDate12, ihFmt12Time, ihFmt12DateTime, IH_MON_SHORT, __IH_EARLY_DEBUG_QUEUE__, engineDebug | 19, 67, 162, 165, 182, 248, 249, 289, 295, 321 | open |
| 398 | `parts/16-debug/02-usage-refresh-02.js` 🔒 | 22 | hockeyIsEvent, hockeyFinalGoals | 42, 45, 48, 55, 58, 63, 95, 132, 376 | open |
| 399 | `parts/16-debug/02-usage-refresh.js` | 99 | reportSoftFailure, bumpIgnoredTransport, ihUsageFmt, ihUsageBadgeHtml, ihUsageRefresh, APP_BUILD_VERSION, STANDALONE_BUILD_MARKER, WORKER_URL and 7 more | 10, 14, 37, 67, 75, 99, 130, 143, 174, 402 | open |
| 400 | `parts/16-debug/03-tracker-debug.js` | 70 | isTrackerHealthView, trackerDebug, renderTrackerDebugPanel, ENGINE_DEBUG_LIMIT, g_engineDebugLog, g_trackerSaveFailureCount, g_fetchInputErrors | 18, 19, 20, 21, 67, 143, 161, 164, 172, 410 | open |
| 401 | `parts/16-debug/04-debug-panel-02.js` | 100 | clear, toggleFilter, copy | 397, 402, 404, 410 | open |
| 402 | `parts/16-debug/04-debug-panel-03.js` | 100 | _render, open, close | 348, 369, 387, 399, 401, 403, 406, 409, 429 | open |
| 403 | `parts/16-debug/04-debug-panel-04.js` | 97 | runTestFetch | 13, 15, 53, 67, 87, 151, 342, 397, 402, 404 | open |
| 404 | `parts/16-debug/04-debug-panel-05.js` | 17 |  | 401, 403 | open |
| 405 | `parts/16-debug/04-debug-panel.js` | 92 | renderEngineDebugPanel, esc, log, AFDB | 19, 133, 143, 161, 211 | open |
| 406 | `parts/16-debug/05-trigger-tracker-military-raid-02.js` | 84 | ihRdLimiter, raidLog, triggerTrackerMilitaryRaid, IH_RD_FETCH_POOL | 17, 20, 25, 75, 161, 175, 187, 192, 251, 342 | open |
| 407 | `parts/16-debug/05-trigger-tracker-military-raid-03.js` | 91 | getDebugSeverity, getDebugSeverityClass, prioritizeDebugLines | 19, 41, 71, 218, 342, 388, 400, 414, 536, 544 | open |
| 408 | `parts/16-debug/05-trigger-tracker-military-raid-04.js` | 13 |  | 73 | open |
| 409 | `parts/16-debug/05-trigger-tracker-military-raid.js` | 88 | openEngineErrorDebug, applyGlobalEngineAlertState, triggerGlobalEngineAlert, ownAlarmText, ownAlarm, storageAlarmSolved, acknowledgeGlobalEngineAlert, AFDB and 1 more | 1, 19, 20, 71, 90, 113, 134, 142, 151, 164 | open |
| 410 | `parts/16-debug/06-is-ignored-engine-watch-line-02.js` | 78 | updateTrackerInsightsButton, copyTextToClipboard | 19, 24, 161, 162, 164, 202, 218, 400, 401, 409 | open |
| 411 | `parts/16-debug/06-is-ignored-engine-watch-line.js` | 76 | isIgnoredEngineWatchLine, getTrackerStateDebugScore, __IH_GLOBAL_REJECTION_LISTENER__ | 19, 67, 71, 75, 148, 192, 316, 388, 399, 400 | open |
| 412 | `parts/16-debug/07-render-health-dashboard-panel-02.js` | 91 | renderHealthDashboardPanel | 102, 133, 164, 185, 211, 337, 413, 414, 531 | open |
| 413 | `parts/16-debug/07-render-health-dashboard-panel-03.js` | 96 | ihSetTrackerSyncError, ihScheduleSyncRetry, g_ihTrackerSyncError, g_ihSyncRetryNeeded, g_ihSyncRetryAttempt, g_ihSyncRetryTimer | 133, 171, 172, 177, 182, 207, 258, 337, 397, 424 | open |
| 414 | `parts/16-debug/07-render-health-dashboard-panel.js` | 78 | getEngineHealthSnapshot, g_lastRenderedTrackerView, dated, recentDebugLines | 20, 40, 67, 102, 151, 211, 218, 323, 337, 342 | open |
| 415 | `parts/16-debug/08-compute-model-health-from-picks.js` | 58 | ihComputeModelHealthFromPicks, checkModelHealth | 29, 155, 252, 255, 414, 531 | open |

## 17. Phone app: messages, storage, refresh, cloud copy

| No. | File | Lines | What stands in it | Works with | Audit |
|---|---|---|---|---|---|
| 416 | `parts/17-phone-app/01-durable-storage-1-hydrate-02.js` | 93 | note, currentVal, flushDirty, flushDirtyNow, parse, mergeStores, trimmedCopy, scheduleBigWrites and 1 more | 417, 419, 421, 422, 533 | open |
| 417 | `parts/17-phone-app/01-durable-storage-1-hydrate-03.js` | 90 | writeBigLs, deleteBig, getBig, setBig, hydrate | 1, 8, 65, 67, 298, 416, 419, 421, 422, 423 | open |
| 418 | `parts/17-phone-app/01-durable-storage-1-hydrate-04.js` | 57 | askPersist, mirrorBatch, mirrorMeta, flushLedger, flushLedgerNow, deleteBatches, countLedger, written | 150, 151, 224, 258, 262, 264, 294, 419, 422, 423 | open |
| 419 | `parts/17-phone-app/01-durable-storage-1-hydrate.js` | 84 | ihDurableInstall, tombs, setTombs, addTomb, pendingDeletes, savePendingDeletes, skipKey, lsGet and 7 more | 5, 65, 416, 417, 418, 420, 421, 422, 423, 533 | open |
| 420 | `parts/17-phone-app/02-durable-storage-2-restore-from-input-02.js` | 85 | kvFile, exportIdbStores, importIdbStores, backupGo, dl, drainMainLedger, brokenPart, out and 5 more | 4, 46, 56, 65, 66, 67, 363, 421, 423, 525 | open |
| 421 | `parts/17-phone-app/02-durable-storage-2-restore-from-input-03.js` | 77 | restoreFromInput, broken, nLs | 65, 67, 100, 294, 324, 416, 417, 419, 420, 539 | open |
| 422 | `parts/17-phone-app/02-durable-storage-2-restore-from-input-04.js` | 27 | fmt, panelHtml, ihDurable | 8, 258, 263, 264, 323, 416, 417, 418, 419, 423 | open |
| 423 | `parts/17-phone-app/02-durable-storage-2-restore-from-input.js` | 99 | syncLedger, trackerNow, trackerWait, trackerBack, collectLs, buildBackup, setLastBackup, ledgerFollowUp and 2 more | 65, 67, 151, 158, 263, 417, 418, 419, 420, 422 | open |
| 424 | `parts/17-phone-app/03-tk3-push-delta-02.js` | 52 |  | 178, 179, 181, 182, 363, 400, 413, 425, 427 | open |
| 425 | `parts/17-phone-app/03-tk3-push-delta.js` | 96 | ihTk3ApplyAccepted, ihTk3PushDelta, day, c | 7, 150, 151, 160, 161, 171, 176, 178, 181, 182 | open |
| 426 | `parts/17-phone-app/04-fast-install-02.js` | 36 | tryApplyForSelectedFixture, savedPicks, current, __ihFastVerifySnap, ihFastRepredict | 87, 90, 113, 123, 134, 135, 145, 201, 374, 427 | open |
| 427 | `parts/17-phone-app/04-fast-install.js` | 101 | ihFastInstall, fieldEls, jclone, teamId, trimEvents, countList, startMsOf, norm and 8 more | 1, 11, 13, 20, 56, 134, 321, 426, 530, 531 | open |
| 428 | `parts/17-phone-app/05-refresh-fab.js` | 94 | clamp, vw, vh, place, saved, save, wait, refreshToNewest and 2 more | 33, 67, 342, 421, 536, 539 | open |
| 429 | `parts/17-phone-app/06-app-notify-02.js` | 72 | recipe, watchItem, sendWatch, panel, appNotifyPanel | 342, 344, 402, 430, 531, 535, 542 | open |
| 430 | `parts/17-phone-app/06-app-notify.js` | 101 | cfg, saveCfg, txt, perm, swReg, show, api, keyBytes and 14 more | 20, 65, 67, 151, 206, 247, 258, 429, 533, 544 | open |
| 431 | `parts/17-phone-app/07-app-fullbleed.js` | 33 | solid, bgOf, overlayAt, check, soon, start | 7, 536 | open |
| 432 | `parts/17-phone-app/08-refresh-on-open-02.js` | 17 | __refreshOnOpen | 67, 101, 433, 533 | open |
| 433 | `parts/17-phone-app/08-refresh-on-open.js` | 100 | touched, busy, held, offer, typing, reloadOnce, askWorker, check | 67, 101, 161, 261, 295, 296, 316, 342, 535, 574 | open |

## 18. Look: colours, sizes, places

| No. | File | Lines | What stands in it | Works with | Audit |
|---|---|---|---|---|---|
| 434 | `parts/18-look/01-critical-lock.css` | 11 |  | 67 | open |
| 435 | `parts/18-look/02-engine-1-ffffff-dark-mode-02.css` | 96 |  | 33, 531, 546 | open |
| 436 | `parts/18-look/02-engine-1-ffffff-dark-mode-03.css` | 77 |  | 67, 258, 369 | open |
| 437 | `parts/18-look/02-engine-1-ffffff-dark-mode-04.css` | 101 |  | 67, 342, 369, 546 | open |
| 438 | `parts/18-look/02-engine-1-ffffff-dark-mode.css` | 66 |  | 546 | open |
| 439 | `parts/18-look/03-engine-2-dark-mode-section-02.css` | 98 |  | 531 | open |
| 440 | `parts/18-look/03-engine-2-dark-mode-section-03.css` | 100 |  | 342, 536 | open |
| 441 | `parts/18-look/03-engine-2-dark-mode-section-04.css` | 46 |  |  | open |
| 442 | `parts/18-look/03-engine-2-dark-mode-section.css` | 97 |  | 531, 533, 546 | open |
| 443 | `parts/18-look/04-engine-3-tracked-picks-table-dark-mode-02.css` | 97 |  | 342, 544 | open |
| 444 | `parts/18-look/04-engine-3-tracked-picks-table-dark-mode-03.css` | 89 |  | 342 | open |
| 445 | `parts/18-look/04-engine-3-tracked-picks-table-dark-mode-04.css` | 56 |  | 536, 574 | open |
| 446 | `parts/18-look/04-engine-3-tracked-picks-table-dark-mode.css` | 98 |  |  | open |
| 447 | `parts/18-look/05-engine-4-engine-alert-manual-settle-card-02.css` | 89 |  | 67, 342 | open |
| 448 | `parts/18-look/05-engine-4-engine-alert-manual-settle-card-03.css` | 95 |  |  | open |
| 449 | `parts/18-look/05-engine-4-engine-alert-manual-settle-card-04.css` | 65 |  | 342 | open |
| 450 | `parts/18-look/05-engine-4-engine-alert-manual-settle-card.css` | 91 |  | 247, 536, 544 | open |
| 451 | `parts/18-look/06-engine-5-tracker-analytics-table-tracker-gods-eye-02.css` | 100 |  | 369, 544 | open |
| 452 | `parts/18-look/06-engine-5-tracker-analytics-table-tracker-gods-eye-03.css` | 97 |  | 65 | open |
| 453 | `parts/18-look/06-engine-5-tracker-analytics-table-tracker-gods-eye-04.css` | 55 |  | 369 | open |
| 454 | `parts/18-look/06-engine-5-tracker-analytics-table-tracker-gods-eye.css` | 91 |  | 369 | open |
| 455 | `parts/18-look/07-engine-6-tracked-picks-table-tracker-panel-02.css` | 97 |  | 369 | open |
| 456 | `parts/18-look/07-engine-6-tracked-picks-table-tracker-panel-03.css` | 67 |  | 369, 544 | open |
| 457 | `parts/18-look/07-engine-6-tracked-picks-table-tracker-panel-04.css` | 94 |  | 544 | open |
| 458 | `parts/18-look/07-engine-6-tracked-picks-table-tracker-panel.css` | 95 |  | 369 | open |
| 459 | `parts/18-look/08-theme.js` | 17 |  | 535, 546 | open |
| 460 | `parts/18-look/09-edge-lab.css` | 61 |  | 338, 369 | open |
| 461 | `parts/18-look/10-league-picker.css` | 37 |  | 544 | open |
| 462 | `parts/18-look/11-auto-parlay-02.css` | 99 |  | 342, 348, 369 | open |
| 463 | `parts/18-look/11-auto-parlay-03.css` | 97 |  |  | open |
| 464 | `parts/18-look/11-auto-parlay-04.css` | 77 |  | 342, 348, 369, 544 | open |
| 465 | `parts/18-look/11-auto-parlay.css` | 88 |  | 342, 348, 369 | open |
| 466 | `parts/18-look/12-glance.css` | 11 |  | 345, 369, 544 | open |
| 467 | `parts/18-look/13-copy-confirm.js` | 12 |  |  | open |
| 468 | `parts/18-look/14-tracker-fullscreen.css` | 30 |  | 258, 531 | open |
| 469 | `parts/18-look/15-touch-area.css` | 27 |  | 258, 535 | open |

## 19. Server

| No. | File | Lines | What stands in it | Works with | Audit |
|---|---|---|---|---|---|
| 470 | `parts/ORDER-new-worker.js` | 55 |  | 329, 536 | open |
| 471 | `parts/19-server/01-sb-settle-batch-candidate-02.js` | 72 | sbSettleListRecent, sbSettlePickScanIds, sbSettleRetryLater, sbSoundState, sbRepSoundState, sbSettleSoundState, sbSettleBatchCandidate, sbClassifyUpstream | 65, 66, 352, 421, 472, 474, 477, 478, 479, 480 | open |
| 472 | `parts/19-server/01-sb-settle-batch-candidate.js` | 95 | sbSettleNewState, sbSettleGame, sbSettleWholeScore, sbSettleSameGame, sbSettleStillOpen, SB_GATE_NAME, SB_USER_MAX_WAIT_MS, SB_REPAIR_VERSION and 39 more | 65, 471, 473, 474, 475, 477, 478, 479, 480, 481 | open |
| 473 | `parts/19-server/02-ice-hockey-gate-1-repair-tick-02.js` | 101 |  | 65, 472, 476, 483, 536 | open |
| 474 | `parts/19-server/02-ice-hockey-gate-1-repair-tick-03.js` | 101 |  | 65, 66, 352, 392, 471, 472, 481, 483, 499, 503 | open |
| 475 | `parts/19-server/02-ice-hockey-gate-1-repair-tick-04.js` | 44 |  | 67, 352, 392, 421, 472, 476, 499 | open |
| 476 | `parts/19-server/02-ice-hockey-gate-1-repair-tick.js` | 101 | IceHockeyGate | 67, 329, 472, 473, 474, 475, 477, 478, 479, 506 | open |
| 477 | `parts/19-server/03-ice-hockey-gate-2-settle-scan-step-02.js` | 59 |  | 352, 376, 471, 472, 476, 499 | open |
| 478 | `parts/19-server/03-ice-hockey-gate-2-settle-scan-step-03.js` | 92 |  | 65, 67, 352, 420, 471, 472, 476, 499, 531, 536 | open |
| 479 | `parts/19-server/03-ice-hockey-gate-2-settle-scan-step-04.js` | 59 |  | 67, 342, 392, 471, 472, 476, 503, 536 | open |
| 480 | `parts/19-server/03-ice-hockey-gate-2-settle-scan-step.js` | 71 |  | 65, 471, 472, 476, 499, 533, 536 | open |
| 481 | `parts/19-server/04-sb-shared-gate-fetch-02.js` 🔒 | 91 | sbRepRepairBatch, sbRepListIds, sbGateStub, sbGateCall, SB_SHARED_PLACE | 42, 66, 67, 352, 420, 472, 474, 482, 483, 531 | open |
| 482 | `parts/19-server/04-sb-shared-gate-fetch-03.js` 🔒 | 88 | sbSharedGateFetch, sbSharedGateStatus, sbGateFetch, SB_SHARED_BASE, BB_SPORTY_CORS, SB_UP_TIMEOUT_MS, SB_BOOK_TIMEOUT_MS, SB_LIST_FRESH_MS and 3 more | 49, 67, 75, 471, 472, 481, 484, 486, 513, 521 | open |
| 483 | `parts/19-server/04-sb-shared-gate-fetch.js` | 94 | sbRepNewState, sbRepNormLg, sbRepTeamKey, sbRepShardAddGame, sbRepAddBatchGames, sbRepRecomputeForm, sbRepDelta | 65, 66, 427, 472, 473, 474, 481, 531 | open |
| 484 | `parts/19-server/05-sporty-book-route-02.js` | 85 | bbSportyBookRoute, bbSportyBookingRoute, sbReqId, SB_BOOKING_URL | 67, 420, 472, 482, 485, 486, 490, 516 | open |
| 485 | `parts/19-server/05-sporty-book-route.js` | 77 | sbCacheHeaders, sbTimingHeaders, bbSportyJson, bbBookJson, bbBookReason, bbBookField, SB_BOOK_URL, MAX_BOOK_SELECTIONS | 65, 67, 68, 258, 482, 484, 486, 487, 490, 516 | open |
| 486 | `parts/19-server/06-cache-status.js` | 69 | sbDiag, sbCacheStatusRoute | 67, 68, 482, 484, 485, 490 | open |
| 487 | `parts/19-server/07-book-games.js` | 81 | ihBookAsk, ihGames, ihGameEvent, ihGamesList, ihPageMarkets, ihSportyGame, ihGameLines, ihLinesOne and 4 more | 63, 66, 68, 75, 258, 485, 490, 511, 516, 517 | open |
| 488 | `parts/19-server/08-events-batch-route-02.js` | 97 | tk3ChunkMeta, tk3StatsFromManifest, tk3EmptyManifest, tk3Lean, r2KvAdapter, TK3_FIRST_WRITE_WILDCARD, TRACKER_STATE_PREFIX, CORS_HEADERS and 3 more | 342, 489, 492, 496, 498, 499, 500, 505, 510, 519 | open |
| 489 | `parts/19-server/08-events-batch-route-03.js` | 61 | jsonResponse, textResponse, cloneDefaultTrackerState, sanitizeTrackerUser, getTrackerStateKey, normalizeTeamName, trackedLine, normalizeModelVersion and 1 more | 488, 492, 494, 496, 499, 500, 508, 510, 519, 521 | open |
| 490 | `parts/19-server/08-events-batch-route.js` 🔒 | 94 | liveJson, bbSportyRoute, tk3Key, tk3RealDay, tk3Day, tk3IsSettled, tk3PickKey, tk3Stamp and 7 more | 342, 427, 482, 484, 485, 487, 492, 495, 498, 521 | open |
| 491 | `parts/19-server/09-tk3-handle-get-02.js` | 82 | mergeTrackerArchivedPicks, rebuildTrackerStatsForState, normalizeTrackerState, mergeTrackerStates, isTrackerStateMeaningfullyEmpty | 342, 427, 494, 539 | open |
| 492 | `parts/19-server/09-tk3-handle-get-03.js` | 98 | writeTrackerState, tk3Text, tk3Err, tk3HasV2, tk3IdList, tk3Whole, tk3HandleGet, TK3_RMW_ATTEMPTS and 7 more | 421, 488, 489, 490, 493, 494, 495, 496, 498, 521 | open |
| 493 | `parts/19-server/09-tk3-handle-get-04.js` | 30 | tk3HandleDelta | 490, 492, 498, 521 | open |
| 494 | `parts/19-server/09-tk3-handle-get.js` | 98 | makeTrackedSignature, ensureTrackedPickKeys, getTrackerPickStamp, getTrackerStateUpdatedAtMs, isBetterLineForSide, makeTrackerActiveMergeKey, choosePreferredActivePick, mergeTrackerActivePicks | 342, 366, 427, 489, 491, 492, 531 | open |
| 495 | `parts/19-server/10-tk3-delta-attempt-02.js` | 100 |  | 488, 490, 492, 533 | open |
| 496 | `parts/19-server/10-tk3-delta-attempt-03.js` | 101 | tk3LegacyGet | 67, 488, 489, 490, 492, 519 | open |
| 497 | `parts/19-server/10-tk3-delta-attempt-04.js` | 7 |  | 492 | open |
| 498 | `parts/19-server/10-tk3-delta-attempt.js` | 101 | tk3DeltaAttempt | 418, 421, 427, 488, 490, 492, 493 | open |
| 499 | `parts/19-server/11-learn-route-02.js` 🔒 | 54 | ihRatingsRoute, ihAdvRoute, learnJson, LEARN_V1_PREFIX, LEARN_BATCH_ID_RE, LEARN_POST_MAX_BYTES | 68, 75, 352, 474, 477, 488, 500, 501, 502, 521 | open |
| 500 | `parts/19-server/11-learn-route-03.js` | 92 | learnParseJsonCap, learnTombsLoad, learnTombsAdd, readSlip, bytesOf, learnListBatchIds, learnFetchRows, ihEvidenceBaseRoute and 6 more | 247, 258, 369, 488, 489, 499, 501, 503, 505, 516 | open |
| 501 | `parts/19-server/11-learn-route-04.js` | 84 | ihShadowAsks, ihLearnShadow, ihLearnRoute | 66, 247, 363, 488, 489, 492, 499, 500, 503, 521 | open |
| 502 | `parts/19-server/11-learn-route.js` 🔒 | 73 | sbSrGetCacheKey, getAllowedProxyConfig, ihAdvNum, ihAdvSlim, ihAdvRetireTick, SB_SRGET_TTL_MS, SB_SRGET_HISTORY_TTL_MS, SB_SRGET_KEY_PREFIX and 3 more | 73, 116, 352, 418, 499, 519, 521, 531 | open |
| 503 | `parts/19-server/12-evidence-route-02.js` | 87 | bbMaintTimingSafeEq, bbAdminTokenOk, bbAdminAuth, bbMaintParseFlagText, bbMaintRead, bbMaintBlockedPayload, bbMaintBlockedResponse, bbMaintGate and 4 more | 41, 67, 73, 352, 474, 479, 504, 505, 508, 525 | open |
| 504 | `parts/19-server/12-evidence-route-03.js` | 95 | bbMaintRoute, bbInventoryNamespaceOf, bbRedactKeyForViewer, bbInventoryClassify, bbInventorySummarize, bbInventoryListAll | 67, 342, 352, 363, 489, 503, 508, 521 | open |
| 505 | `parts/19-server/12-evidence-route.js` | 74 | bbEvidenceRoute, BB_EVIDENCE_PREFIX, BB_EVIDENCE_MAX_BYTES | 488, 489, 492, 499, 500, 503, 521, 539 | open |
| 506 | `parts/19-server/13-inventory-route-02.js` | 99 | bbLegacyTrackerKey, bbIsLegacyTracker, bbPurgePrefixes, bbPurgeListAll, bbLockSha256Hex, bbLockHmacHex, bbLockSameHex, ihLockSecret and 15 more | 352, 476, 507, 508, 509, 510, 512, 533, 574 | open |
| 507 | `parts/19-server/13-inventory-route-03.js` | 85 | ihLockGate, ihFastPicks, ihFastFormula, ihFastValid, ihFastPrune, ihFastKey, ihReadJson, ihFastGet and 6 more | 41, 67, 68, 75, 123, 418, 506, 512, 521, 533 | open |
| 508 | `parts/19-server/13-inventory-route.js` | 50 | bbInventoryRoute | 67, 329, 352, 481, 489, 503, 504, 506, 521, 536 | open |
| 509 | `parts/19-server/14-lock-route-02.js` | 63 | bbLockRoute | 258, 489, 506, 512, 521, 533, 535, 574 | open |
| 510 | `parts/19-server/14-lock-route-03.js` | 49 | bbPurgeV1Route | 67, 488, 489, 503, 506, 521 | open |
| 511 | `parts/19-server/14-lock-route-04.js` 🔒 | 58 | ihsListPath, ihsBlocked, ihsNum, ihsMarket, ihsFlagMain, ihsEvent, ihsTours, ihsRawCount and 4 more | 63, 66, 487, 513, 515, 525 | open |
| 512 | `parts/19-server/14-lock-route.js` | 53 | ihFastRoute, shortText | 258, 488, 489, 506, 507, 509, 521, 531, 533, 539 | open |
| 513 | `parts/19-server/15-ihs-refresh-02.js` 🔒 | 68 | ihsRefresh, ihsRead, ihsStatusRoute, SRM_STOP | 64, 67, 418, 421, 482, 485, 487, 511, 515, 521 | open |
| 514 | `parts/19-server/15-ihs-refresh-03.js` 🔒 | 100 | srmNorm, srmWomen, srmYouth, srmReserve, srmToks, srmSim, srmLike, srmTeamScore and 4 more | 369, 421, 513, 517, 519, 531 | open |
| 515 | `parts/19-server/15-ihs-refresh.js` 🔒 | 65 | ihsMerge, ihsMergeSoon, ihsNextPage, ihsOldest, ihsDue, ihsBucket, ihsFiles | 63, 66, 337, 487, 511, 513 | open |
| 516 | `parts/19-server/16-book-translated-02.js` 🔒 | 39 | ihBookTranslated, ihsReadAt | 258, 482, 484, 485, 487, 490, 500, 517, 533 | open |
| 517 | `parts/19-server/16-book-translated.js` 🔒 | 70 | sridCompact, sridDay, sridResolve, srIdNum, sridMapLoad, sridMapGet, SRID_PREFIX, SRID_SPORT and 3 more | 472, 487, 507, 514, 516 | open |
| 518 | `parts/19-server/17-own-pages.js` | 9 | ihOwnPagesOnly, IH_OWN_PAGE_RE | 521, 533 | open |
| 519 | `parts/19-server/18-worker-v3-default-02.js` | 92 | APP_MIRROR_ORIGIN | 67, 75, 488, 489, 490, 492, 496, 502, 503, 514 | open |
| 520 | `parts/19-server/18-worker-v3-default-03.js` | 61 | appMirrorRoute, pushBucket, pushB64u, pushUnb64u, pushCat, pushHmac, pushLoad, pushChange and 8 more | 75, 258, 340, 519, 521, 522, 523, 524 | open |
| 521 | `parts/19-server/18-worker-v3-default.js` | 98 | worker_v3_default | 482, 489, 490, 492, 499, 507, 513, 522, 523, 525 | open |
| 522 | `parts/19-server/19-push-route-02.js` | 87 | pushVerdict, pushWatchTick, pushCleanSub, pushRenew | 65, 67, 241, 418, 520, 521, 523, 524 | open |
| 523 | `parts/19-server/19-push-route-03.js` | 43 | pushRoute, IH_PUSH_CFG | 520, 521, 522, 524, 544 | open |
| 524 | `parts/19-server/19-push-route.js` | 99 | pushPairOk, pushPairWorks, pushVapid, pushJwt, pushEncrypt, pushSendOne, pushSendAll, pushSettledMessage and 4 more | 71, 75, 418, 421, 520, 522, 523 | open |
| 525 | `parts/19-server/20-evidence2-route.js` | 55 | ihEvidence2Route, ihEvidence2SportyInput, ihEvidence2Tick | 67, 258, 420, 489, 500, 503, 511, 513, 521, 531 | open |

## 20. Files that all six engines share

| No. | File | Lines | What stands in it | Works with | Audit |
|---|---|---|---|---|---|
| 526 | `shared/absences.js` | 38 | pull, ready, id, find, ABSENCES_CFG, engineAbsences | 1, 67, 115, 145, 334, 533, 539 | open |
| 527 | `shared/brain-watch.js` | 36 | pull, rows, BRAIN_WATCH_CFG, engineBrain | 1, 67, 258, 311, 532, 533 | open |
| 528 | `shared/data-quality.js` | 25 | make, count, pack, level, why, html, DataQuality | 145, 340, 366, 377 | open |
| 529 | `shared/decided.js` | 65 | num, grade, sure, forget, again, wait, game, Decided | 65, 145, 186, 222, 237, 247, 531, 544 | open |
| 530 | `shared/games-used.js` | 51 | day, last, apart, rest, playedSince, season, recent, label and 7 more | 42, 47, 50, 52, 56, 58, 100, 132, 427, 531 | open |
| 531 | `shared/ih-formula.js` | 175 | mean, pmf, convolve, overUnder, one, league, add, pulled and 16 more | 42, 106, 123, 567, 568, 588, 590, 598, 601, 602 | open |
| 532 | `shared/learner-honest.js` | 22 | last, lines, html, brain, LearnerHonest | 345, 527 | open |
| 533 | `shared/line-watch.js` | 209 | hard, half, noWhole, judge, open, stand, text, firstOf and 31 more | 2, 201, 224, 372, 430, 472, 507, 509, 539, 544 | open |
| 534 | `shared/look.css` | 87 |  | 33, 67, 258, 342, 369, 544 | open |
| 535 | `shared/look.js` | 253 | $, esc, get, put, chosen, phoneDark, isDark, mark and 42 more | 1, 37, 39, 40, 67, 83, 90, 433, 536, 574 | open |
| 536 | `shared/match-list.js` | 60 | games, head, loading, known, row, draw, settle, choose and 4 more | 1, 9, 21, 39, 56, 57, 90, 100, 106, 535 | open |
| 537 | `shared/match-open.js` | 64 | name, link, say, wait, open, choose, dayOf, start and 1 more | 21, 67, 204, 258, 377, 387, 531, 533, 535 | open |
| 538 | `shared/one-rule.js` | 58 | num, need, count, form, agree, reach, hard, paint and 2 more | 104, 106, 193, 201, 247, 258, 323, 364, 366, 531 | open |
| 539 | `shared/phone-room.js` | 169 | open, rows, missing, noted, read, newest, mark, write and 11 more | 1, 47, 59, 65, 67, 90, 93, 96, 421, 533 | open |
| 540 | `shared/price-receipt.js` | 50 | num, price, text, has, book, scope, side, why and 12 more | 1, 65, 66, 73, 76, 105, 145, 195, 207, 247 | open |
| 541 | `shared/price-rule.js` | 30 | price, shut, least, stops, key, list, of, PriceRule | 66, 73, 105, 123, 145, 247, 273, 342, 366, 374 | open |
| 542 | `shared/push-all.js` | 51 | get, put, bytes, pathOf, own, awake, note, ask and 4 more | 342, 429, 430, 533, 535 | open |
| 543 | `shared/raid.js` | 75 | watch, end, say, wait, run, each, fetch, __fetchLimit and 1 more | 67, 258, 406, 546 | open |
| 544 | `shared/slip-book.js` | 159 | refused, no, say, why, noAnswer, keyOf, idOf, lineIn and 13 more | 40, 64, 66, 67, 99, 233, 234, 379, 430, 533 | open |
| 545 | `shared/slip-mix.js` | 54 | num, ev, allows, worth, pick, table, take, said and 5 more | 76, 247, 315, 364, 375, 376, 377, 386, 531, 533 | open |
| 546 | `shared/table-view.js` | 88 | shown, num, edge, hcp, team, hcpPick, side, margin and 15 more | 122, 154, 156, 157, 165, 170, 183, 200, 204, 207 | open |

## 21. Server: its other files

| No. | File | Lines | What stands in it | Works with | Audit |
|---|---|---|---|---|---|
| 547 | `worker/aim.js` 🔒 | 29 | soonAnswer, soonTell, H, SOON, hoursOf, soonPath, soonMay, soonNext and 2 more | 584 | open |
| 548 | `worker/book-lines.js` | 76 | lineSane, sportyCopy, mainKey, market, joinLines, joinGames, TIE_MS, BOUNDS and 4 more | 552, 553, 554 | open |
| 549 | `worker/books-01.js` | 97 | keep, bangbetPrices, bangbetGames, superbetPrices, superbetGames, ask, nextGames, MIN and 14 more | 550, 551, 552, 553 | open |
| 550 | `worker/books-02.js` | 103 | round, store, booksMeta, booksNow, booksTick, booksLast, booksRead, booksHealth and 4 more | 549, 551, 552, 553 | open |
| 551 | `worker/books-03.js` | 29 | shadowPrice, shadowPrices, shadowTell | 549, 550, 552, 553 | open |
| 552 | `worker/books-sport.js` | 15 | OU, PREFIX, AHEAD_H, MARKETS, NAMES, SPORT_NAME, FULL, SUPER and 1 more | 548, 549, 550, 551, 578 | open |
| 553 | `worker/books.js` | 5 |  | 548, 549, 550, 551, 580, 582, 588 | open |
| 554 | `worker/closing.js` | 91 | slotFor, closingRowsFor, closeOf, closingCounts, CLOSING_SLOTS, PLAYED, price, missedRow | 548, 555, 557, 563 | open |
| 555 | `worker/evidence-01.js` | 139 | fieldInventory, mergeInventory, coverageCounters, mergeCounters, seasonDropReason, seasonDropCounters, MARKET_KEY, blankBook and 4 more | 554, 558, 563 | open |
| 556 | `worker/evidence-02.js` | 144 | validateReceipt, predictionEvidenceRow, replayEvidence, dailyCoverageReport, retentionPlan, driftCheck, rollbackState, numOrNull and 3 more | 558, 563 | open |
| 557 | `worker/evidence-pass.js` | 188 | getJson, updateJson, appendEvidenceRows, registryStep, pruneStep, evidencePass, evidenceReport, recordPredictionEvidence and 3 more | 554, 558, 563 | open |
| 558 | `worker/evidence.js` | 5 |  | 555, 556, 557, 609 | open |
| 559 | `worker/lines-sport.js` | 15 | PREFIX, BLOCKED, SPORTY, SIDED, ENDED, OLD | 560, 579, 580, 582, 588, 604, 608, 615 | open |
| 560 | `worker/lines.js` | 21 | linesPage, linesBooks, JSON_TYPE, piece, whole, BOOK_SRC | 559 | open |
| 561 | `worker/registry-01.js` | 76 | hashOf, buildIdentityRegistry, identityCounts, EVIDENCE_FLAGS, EVIDENCE_RETENTION_DAYS, nameKey, srTeamId, teamPidOf | 562, 563 | open |
| 562 | `worker/registry-02.js` | 92 | scopeOf, buildTournamentRegistry, tournamentCounts, SCOPE, SCOPE_GROUPS, BLOCKED, edition | 561, 563 | open |
| 563 | `worker/registry.js` | 4 |  | 554, 555, 556, 557, 561, 562 | open |

## 22. App: service worker and small pages

| No. | File | Lines | What stands in it | Works with | Audit |
|---|---|---|---|---|---|
| 564 | `sw-app.js` | 143 | mine, relPath, keyOf, timed, savedCopy, isHome, sameBytes, roomLeft and 15 more |  | open |

## 23. Jobs and tools that run on GitHub

| No. | File | Lines | What stands in it | Works with | Audit |
|---|---|---|---|---|---|
| 565 | `tools/again.mjs` | 35 | again, known, load, RULE, FIXED_AT_MS, MARKETS | 581, 615 | open |
| 566 | `tools/audit.mjs` | 70 | files, links, paths, map, front, at, SUBJECTS, PATHS and 4 more | 570 | open |
| 567 | `tools/backtest-core.mjs` | 67 | judge, calls, inputs, replay, MARKETS, LONG, WAYS, K and 2 more | 531, 568, 590, 593, 597, 598, 599, 600, 601, 602 | open |
| 568 | `tools/backtest-job.mjs` | 38 | beats, run, r4 | 531, 567, 596, 598, 607, 609, 618 | open |
| 569 | `tools/brain-open.mjs` | 44 | ROOT, odd, store, me, key, ssh, there, closed and 1 more | 596, 619, 620 | open |
| 570 | `tools/build.mjs` | 38 | pieces, lost, where, ROOT, read, targets, bodyOf, build | 566, 618, 619, 620, 621, 622, 623, 624 | open |
| 571 | `tools/cf-guard.py` | 33 |  | 624 | open |
| 572 | `tools/clock-jobs.mjs` | 4 | HOUR, JOBS | 573, 618 | open |
| 573 | `tools/clock.mjs` | 23 | late, main | 572, 620, 624 | open |
| 574 | `tools/engine-lock.client.js` | 173 | load, tok, save, clearTok, until, newer, open, css and 24 more | 1, 2, 34, 46, 95, 146, 223, 433, 533, 535 | open |
| 575 | `tools/ev-lab.mjs` | 62 | fairOf, bothPrices, measure, sum, lab, tellLab, LEVELS, BOOK_MARKS and 5 more | 588 | open |
| 576 | `tools/every-ten.mjs` | 19 | loop, EVERY_S, nextAt, run | 624 | open |
| 577 | `tools/honest-core.mjs` | 61 | honestAt, solve, walk, mean, score, report, table, RULE and 7 more | 588 | open |
| 578 | `tools/lines-check.mjs` | 39 | unpacked, gameOf, table, run, num, eventsIn | 552, 618 | open |
| 579 | `tools/lines-core-01.mjs` | 101 | sportyRow, sportyMarkets, packSporty, packBook, packScores, fairLine, look, turn and 12 more | 559, 580, 581 | open |
| 580 | `tools/lines-core-02.mjs` | 62 | loadDay, gameAt, addLines, foldPiece, coverage, pieceCount, countPiece, ENDED | 553, 559, 579, 581 | open |
| 581 | `tools/lines-core.mjs` | 4 |  | 565, 579, 580, 582 | open |
| 582 | `tools/lines-job.mjs` | 52 | trouble, readScores, main, HOUR, scoreDays | 553, 559, 581, 584, 596, 618, 620 | open |
| 583 | `tools/lines-lab.mjs` | 29 | trust, measure, lg, fair, cell, tell | 590 | open |
| 584 | `tools/lines-names.mjs` | 7 | sportyHealth | 547, 582 | open |
| 585 | `tools/lock-inputs.mjs` 🔒 | 30 | read, lockedFiles, unread, check, root, sha, skip |  | open |
| 586 | `tools/locked-notes.mjs` | 63 | check, markdown, ROOT, at, load, bare, bareOf | 617 | open |
| 587 | `tools/money-core.mjs` | 46 | priceAt, moneyOf, priceRule, readDays, MONEY_DAYS, BOOK_MARKS, dayOf, paidFor and 3 more | 588 | open |
| 588 | `tools/own-job.mjs` | 58 | chanceOf, betsOf, late, shadowOf, run, MK, num, firstWon and 1 more | 531, 553, 559, 575, 577, 587, 596, 598, 601, 603 | open |
| 589 | `tools/past-lines-ask.mjs` | 7 | source | 590, 593 | open |
| 590 | `tools/past-lines-job.mjs` | 33 | betsAt, games, run, NHL, totals, won, clean | 531, 567, 583, 589, 591, 596, 598, 609, 613, 618 | open |
| 591 | `tools/past-lines.mjs` | 60 | side, rowOf, readLines, listed, readGames, joinGames, CORE, num and 8 more | 590, 593, 595, 613 | open |
| 592 | `tools/players-core.mjs` | 56 | squad, missing, absences, fit, judge, tonight, plays, marked and 6 more | 593 | open |
| 593 | `tools/players-job.mjs` | 36 | run, r4, looksOf | 567, 589, 591, 592, 594, 595, 596, 618, 620 | open |
| 594 | `tools/players-read.mjs` | 19 | minutes, readBox, readOut, readBoxes, SITE, column | 593, 595 | open |
| 595 | `tools/players-sport.mjs` | 14 | misses, STEP, LEAGUES, readTeam, appRows | 591, 593, 594, 598, 609 | open |
| 596 | `tools/r2-store.mjs` | 26 | openStore | 568, 569, 582, 588, 590, 593, 597, 599, 600, 601 | open |
| 597 | `tools/ratings-bench.mjs` | 32 | bench, run, all, TRY, HOW, cfg | 567, 596, 598, 609, 618 | open |
| 598 | `tools/ratings-core.mjs` | 84 | prepare, track, blend, trackParts, follow, TOTAL, SPORT, LEVEL and 3 more | 531, 567, 568, 588, 590, 595, 597, 599, 600, 601 | open |
| 599 | `tools/ratings-facts.mjs` | 42 | addRow, addFit, solve, collect, run, FACTS, newFit, missOf | 567, 596, 598, 609, 618 | open |
| 600 | `tools/ratings-fit.mjs` | 63 | rowsOf, scoreOf, lossOf, table, run, W, goals, pois and 1 more | 567, 596, 598, 609, 618 | open |
| 601 | `tools/ratings-job.mjs` | 53 | rateSince, rateNext, run, beside, ID, DAY, ready, rowOf and 2 more | 531, 567, 588, 596, 598, 607, 609, 618 | open |
| 602 | `tools/ratings-shape.mjs` | 38 | shape, run, M, lg, split, KAPPA, join | 531, 567, 596, 598, 609, 618 | open |
| 603 | `tools/record-core.mjs` | 36 | betOf, wonAt, oddsAt, newest, sum, KINDS, num, pct and 1 more | 588, 604 | open |
| 604 | `tools/record-job.mjs` | 32 | readPicks, readGames, run, user | 559, 588, 596, 603, 618 | open |
| 605 | `tools/room.mjs` | 25 | folderOf, folders, requests, run, DAY | 596, 618 | open |
| 606 | `tools/run-end.js` | 25 | runFault, endRun, watchOwn, FEW | 615 | open |
| 607 | `tools/scoreboard.mjs` | 38 | addCells, scoreboard, readCells, call, z, newCells, STEPS, newCalls and 2 more | 567, 568, 601 | open |
| 608 | `tools/season-fill.mjs` | 50 | onDay, daysToAsk, toRead, runFill, maxOf, minutesOf, arg | 559, 596, 609, 618 | open |
| 609 | `tools/season-store.mjs` | 93 | packGame, packNext, source, readSeason, rivals, olderSeasons, fill, SS_PREFIX and 2 more | 558, 568, 588, 590, 595, 597, 599, 600, 601, 602 | open |
| 610 | `tools/settings-core-01.mjs` | 101 | solve, fit, miss2, walk, row, sums, choose, holds and 17 more | 611, 612 | open |
| 611 | `tools/settings-core-02.mjs` | 61 | rules, prove, shut, addTo, tellSettings, tellChoice, tellProof, tellRules and 4 more | 610, 612 | open |
| 612 | `tools/settings-core.mjs` | 4 |  | 610, 611, 614 | open |
| 613 | `tools/settings-job.mjs` | 20 | bring, pair, load, plan | 567, 590, 591, 598, 609, 614, 618 | open |
| 614 | `tools/settings-run.mjs` | 24 | thread, main | 596, 612, 613 | open |
| 615 | `tools/shadow-run.js` | 253 | dryOf, serve, http, fetch, numberOf, ROOT, HORIZON_H, untilOf and 9 more | 559, 565, 596, 606, 623, 624 | open |
| 616 | `tools/slate-report.mjs` | 35 | reasonOf, summary, tell, FAULT, day, list | 624 | open |
| 617 | `tools/split-text.mjs` | 26 | readSplit, ROOT | 586 | open |

## 24. Timers on GitHub

| No. | File | Lines | What stands in it | Works with | Audit |
|---|---|---|---|---|---|
| 618 | `.github/workflows/backtest.yml` | 100 |  | 568, 570, 572, 578, 582, 588, 590, 593, 597, 599 | open |
| 619 | `.github/workflows/brain.yml` | 38 |  | 569, 570 | open |
| 620 | `.github/workflows/clock.yml` | 83 |  | 569, 570, 573, 582, 593 | open |
| 621 | `.github/workflows/deploy-worker.yml` | 160 |  | 570 | open |
| 622 | `.github/workflows/locked-inputs.yml` | 19 |  | 570 | open |
| 623 | `.github/workflows/page-tests.yml` | 208 |  | 570, 615 | open |
| 624 | `.github/workflows/shadow-run.yml` | 95 |  | 570, 571, 573, 576, 615, 616 | open |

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
