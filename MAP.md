# Map of this engine

Written by `node tools/audit.mjs --write`. Do not change it by hand.

The audit goes from number 1 to the last number. A file is finished after two clean audits in a row. When the file is changed, it opens again by itself.

613 files, 0 finished.

- **Works with**: the numbers of the files it shares names with, the closest first. Look at them when a fault leaves the file.
- 🔒: it holds a LOCKED INPUT part, which is changed only when the owner asks for it.

The big files `index.html`, `new-worker.js` are joined from the parts by `node tools/build.mjs`; they are not in this list.

## 01. Start of the page: first safety, addresses, storage, buttons

| No. | File | Lines | What stands in it | Works with | Audit |
|---|---|---|---|---|---|
| 1 | `parts/ORDER-index.html` | 837 | #time-limit-v1, #phone-room-v1, #line-watch-v1, #slip-book-v1, #ih-ios-no-focus-zoom-v1, #engine-one-rule-v1, #look-css, #look-js and 32 more | 41, 62, 66, 74, 245, 314, 335, 338, 340, 563 | open |
| 2 | `parts/01-start/01-addresses.js` | 6 | ENGINE_LOCK_CFG | 245, 530, 563 | open |
| 3 | `parts/01-start/02-ios-no-focus-zoom.js` | 9 |  |  | open |
| 4 | `parts/01-start/03-move-old-storage-02.js` | 101 | openDb, listDbNames, readStore, done, copyDb, openWithSchema, copyRecords | 5, 64, 418 | open |
| 5 | `parts/01-start/03-move-old-storage-03.js` | 19 | __ihNamespaceMigration | 4, 6, 12, 66, 260, 297, 363, 417 | open |
| 6 | `parts/01-start/03-move-old-storage.js` | 61 | v2Target, migrateLocalStorage, __ihNamespaceMigrationStatus | 5, 66 | open |
| 7 | `parts/01-start/04-one-heavy-job-at-a-time.js` | 56 | ihQuiet, ihTouched, from, free, turn, breath, ihHeavy, ihIdle and 4 more | 74, 99, 148, 182, 279, 294, 295, 316, 336, 341 | open |
| 8 | `parts/01-start/05-free-storage.js` | 64 | ihLsChars, ihFreeStorage, done, readJ, writeJ, tailArr, trimTeamStore | 256, 311, 314, 415, 420 | open |
| 9 | `parts/01-start/06-boot-errors-02.js` | 80 | whenLoaded, __BETCEO_PAGE_LOADED, __IH_GLOBAL_REJECTION_LISTENER__, fetch | 10, 66, 72, 74, 143, 314, 533 | open |
| 10 | `parts/01-start/06-boot-errors.js` | 74 | spawnFatalTerminal, __betceoWatchdogError, __betceoWatchdogRejection, __BETCEO_WATCHDOG_LOADED, __BETCEO_ENGINE_BOOT_SEEN, __BETCEO_FATAL_SHOWN | 9, 66, 256, 397 | open |
| 11 | `parts/01-start/07-init-database-02.js` | 100 | defaultMassacreFetchContext, ihKeepActive, g_fetchMeta, g_injA, g_injB, g_massacreFetchContext, TRACKED_PICKS_LIMIT, TRACKER_ARCHIVED_LIMIT and 8 more | 12, 13, 18, 36, 37, 55, 89, 128, 140, 141 | open |
| 12 | `parts/01-start/07-init-database-03.js` | 73 | _ihResetDb, initIHDatabase | 5, 11, 16, 64, 74 | open |
| 13 | `parts/01-start/07-init-database.js` | 92 | defaultInjuryMeta, _schedCache, _summaryCache, _fixtureCache, _teamCatalogCache, g_activeFetchController, _fixtureLoadToken, activeDropTeam and 4 more | 20, 34, 36, 37, 55, 89, 140, 141, 401, 425 | open |
| 14 | `parts/01-start/08-write-async-storage-02.js` | 101 | ihLeanTrackerJson, writeAsyncStorage | 16, 66, 72, 149, 151, 386, 397 | open |
| 15 | `parts/01-start/08-write-async-storage-03.js` | 71 | purgeLineMemoryTTL, TRACKER_USER_KEY_STORAGE, TRACKER_LOCAL_STATE_PREFIX, TRACKER_SAVE_DEBOUNCE_MS, TRACKER_NETWORK_TIMEOUT_MS, TRACKER_FIXED_USER_KEY, ENGINE_MODEL_VERSION, TRACKER_LEARNING_ENABLED and 4 more | 129, 147, 150, 174, 175, 232, 238, 246, 247, 250 | open |
| 16 | `parts/01-start/08-write-async-storage.js` | 101 | _ihIdbTx, ihNewerTrackerCopy, readAsyncStorage, IH_TRACKER_HEAVY_FIELDS | 11, 12, 14, 17, 48, 64, 74, 148, 149, 176 | open |
| 17 | `parts/01-start/09-purge-zombie-tracker-storage-keys.js` | 47 | purgeZombieTrackerStorageKeys | 16, 64, 66, 147, 151, 404 | open |
| 18 | `parts/01-start/10-app-state-02.js` | 94 |  | 11, 20, 149, 152, 156, 159, 398 | open |
| 19 | `parts/01-start/10-app-state-03.js` | 51 | engineDebug | 66, 395, 398, 403, 405, 407, 408, 409 | open |
| 20 | `parts/01-start/10-app-state.js` | 87 | g_fetchAuditIssues, g_engineAlertNeedsReview, g_engineAlertLastLine, AppState | 11, 13, 18, 23, 36, 37, 55, 132, 159, 398 | open |
| 21 | `parts/01-start/11-page-is-ready-1-02.js` | 94 | resumeLiveTrackerNow, fixtureSelect, __ihMatchGen | 22, 34, 37, 53, 54, 55, 66, 82, 86, 91 | open |
| 22 | `parts/01-start/11-page-is-ready-1-03.js` | 97 |  | 13, 21, 36, 97, 104, 133, 149, 169, 179, 187 | open |
| 23 | `parts/01-start/11-page-is-ready-1-04.js` | 93 | __IH_GLOBAL_REJECTION_LISTENER__ | 11, 20, 36, 66, 97, 132, 133, 162, 350 | open |
| 24 | `parts/01-start/11-page-is-ready-1-05.js` | 22 |  | 245, 408 | open |
| 25 | `parts/01-start/11-page-is-ready-1.js` | 101 |  | 38, 112, 137, 159, 160, 162, 172, 200, 218, 221 | open |
| 26 | `parts/01-start/12-page-is-ready-2.js` | 28 | updateLeagueDropdownIndicators | 66 | open |

## 03. Leagues and teams

| No. | File | Lines | What stands in it | Works with | Audit |
|---|---|---|---|---|---|
| 27 | `parts/03-leagues-and-teams/01-ih-league-group.js` | 66 | IH_LEAGUE_GROUP | 291 | open |
| 28 | `parts/03-leagues-and-teams/02-strict-team-name-match.js` | 80 | ihNormTeam, ihNameScore, ihStrictTeamNameMatch, IH_TEAM_ALIASES, IH_TEAM_PHRASES, A, hit, women | 69, 70, 78, 80 | open |
| 29 | `parts/03-leagues-and-teams/03-normalize-league-key-02.js` | 16 | normalizeLeagueKey, _k | 38, 113, 154, 183, 189, 230, 236, 249, 253, 305 | open |
| 30 | `parts/03-leagues-and-teams/03-normalize-league-key.js` | 99 | isAutoFetchLeague | 34, 38, 58, 132, 230, 528 | open |
| 31 | `parts/03-leagues-and-teams/04-set-team-input-integrity-tag-02.js` | 30 | setTeamInputIntegrityTag, id, el | 128 | open |
| 32 | `parts/03-leagues-and-teams/04-set-team-input-integrity-tag.js` | 101 |  |  | open |
| 33 | `parts/03-leagues-and-teams/05-on-team-input-02.js` 🔒 | 60 | dateStringToLocalKey, fetchLeagueTeamCatalog, highlight, closeDrop, selectTeam, text | 13, 34, 35, 38, 53, 86, 89, 131, 132, 140 | open |
| 34 | `parts/03-leagues-and-teams/05-on-team-input-03.js` | 84 | onTeamInput | 13, 21, 30, 33, 36, 132, 133, 162, 256, 528 | open |
| 35 | `parts/03-leagues-and-teams/05-on-team-input-04.js` | 29 |  | 13, 33, 340 | open |
| 36 | `parts/03-leagues-and-teams/05-on-team-input.js` | 89 | clearAutoFill, updateSectionLocks, getDateKeyLocal, getLocalDateKey, setFixtureDay | 11, 13, 20, 22, 23, 34, 37, 82, 133, 136 | open |
| 37 | `parts/03-leagues-and-teams/06-on-league-change-02.js` | 85 | applySystemTheme, applySavedTheme, __ihPickedFixtureTeams, __ihLabelLeague | 11, 13, 20, 21, 36, 82, 86, 91, 112, 135 | open |
| 38 | `parts/03-leagues-and-teams/06-on-league-change.js` | 92 | onLeagueChange, __ihLabelInit | 13, 25, 29, 30, 33, 39, 91, 133, 135, 140 | open |
| 39 | `parts/03-leagues-and-teams/07-league-picker-02.js` | 44 | letterAtY, go, ihLeaguePicker | 38, 49, 50, 528, 532, 533 | open |
| 40 | `parts/03-leagues-and-teams/07-league-picker.js` | 98 | init, opts, letterOf, label, render, measure, jump, startLabelPolling and 2 more | 51, 256, 314, 319, 412, 528, 530, 532, 541 | open |
| 41 | `parts/03-leagues-and-teams/08-league-base.js` 🔒 | 54 | series, leagueBase, buildModel | 1, 45, 57, 86, 92, 103, 105, 114, 116, 528 | open |

## 04. Where games, results and statistics come from

| No. | File | Lines | What stands in it | Works with | Audit |
|---|---|---|---|---|---|
| 42 | `parts/04-data-sources/01-sr-get-02.js` | 61 | srHockeyStatusText, srHockeyNotPlayed, srHockeyIsEnded, __ihSportradarRequestState | 43, 44, 45, 64, 66, 74, 186, 425 | open |
| 43 | `parts/04-data-sources/01-sr-get-03.js` 🔒 | 66 | srMatchToHockeyEvent | 42, 44, 50, 51, 54, 62, 64, 425 | open |
| 44 | `parts/04-data-sources/01-sr-get-04.js` 🔒 | 83 | hockeyEventToCompetition, srHasPeriods, srPeriodsFromCard, fetchHockeyCompetitionForEvent | 42, 43, 45, 64, 94, 186, 249, 313, 396 | open |
| 45 | `parts/04-data-sources/01-sr-get.js` 🔒 | 101 | hockeyPeriodGoals, srGismoErrorMessage, srGet, SR_GISMO_BASE, SR_HOCKEY_SPORT_ID, _srCache, _srInflight, SR_CACHE_MAX and 1 more | 41, 42, 44, 47, 48, 49, 50, 66, 67, 74 | open |
| 46 | `parts/04-data-sources/02-hockey-process-team-events-core-02.js` | 69 |  | 186, 425, 527, 536 | open |
| 47 | `parts/04-data-sources/02-hockey-process-team-events-core.js` 🔒 | 101 | hockeyEventTournamentId, hockeyProcessTeamEvents, hockeyProcessTeamEventsCore | 45, 55, 130, 139, 374, 396, 425 | open |
| 48 | `parts/04-data-sources/03-fetch-t.js` 🔒 | 46 | ihFetchT, _timeoutError, _timedBodyReader, ctrl, timeoutMs, t, o, te and 1 more | 16, 45, 63, 174, 365, 368, 377, 480 | open |
| 49 | `parts/04-data-sources/04-load-league-options-02.js` 🔒 | 101 | fetchCatalogFromFeed, getCatalog, sortRows, catalogStatusText, renderLeagueOptions, loadLeagueOptions, __ihHockeyCatalogDiag | 39, 45, 50, 51, 52, 56, 62, 64, 66, 67 | open |
| 50 | `parts/04-data-sources/04-load-league-options-03.js` 🔒 | 84 | localDateOf, dayInfo, readDay, __ihHockeyCatalogState, __ihHockeyCatalogRetries, loadIceHockeyLeagueOptions | 39, 43, 45, 49, 51, 57, 62, 66, 82, 86 | open |
| 51 | `parts/04-data-sources/04-load-league-options-04.js` 🔒 | 80 | renderDayLeagues, localDateKeyFromTimestamp, displayDate, gismoMatches, seasonEvents, __ihLeagueNote, __ihHockeyCatalogState, ihRenderDayLeagues and 2 more | 40, 43, 49, 50, 53, 54, 55, 57, 62, 66 | open |
| 52 | `parts/04-data-sources/04-load-league-options.js` 🔒 | 84 | seasonIdValue, currentSeasonId, collectTournaments, readCache, writeCache, isIceHockeyLeague, getSelectedIceHockeyLeagueMeta | 49, 53, 55, 57, 62, 67, 70, 89, 143, 185 | open |
| 53 | `parts/04-data-sources/05-fetch-ice-hockey-team-stats-02.js` 🔒 | 50 | leagueTeams, ihLoadDayFixtures, srHockeyTeamsForLeague | 13, 21, 33, 51, 52, 54, 66, 86, 528 | open |
| 54 | `parts/04-data-sources/05-fetch-ice-hockey-team-stats-03.js` 🔒 | 62 | resolveTeamId, fetchTeamMatches, mergeEvents | 21, 43, 51, 53, 55, 396, 425 | open |
| 55 | `parts/04-data-sources/05-fetch-ice-hockey-team-stats-04.js` 🔒 | 101 | fetchIceHockeyTeamStats, __abortSignal, __fixtureTournamentId, __ihFixtureNeutral, __lastEventsA, __lastEventsB | 11, 13, 20, 21, 51, 52, 54, 130, 133, 425 | open |
| 56 | `parts/04-data-sources/05-fetch-ice-hockey-team-stats-05.js` | 21 | boot, __abortSignal | 13, 49, 66, 133, 528, 533 | open |
| 57 | `parts/04-data-sources/05-fetch-ice-hockey-team-stats.js` 🔒 | 74 | srHockeySeasonEvents, loadFixturesIceHockey, __ihPendingFixture | 13, 21, 36, 41, 50, 51, 52, 66, 70, 86 | open |

## 05. Games of the day and betting lines

| No. | File | Lines | What stands in it | Works with | Audit |
|---|---|---|---|---|---|
| 58 | `parts/05-games-and-lines/01-fixture-start-ms-02.js` | 95 | relabel, ihCurLeague, ihFixtureStartMs, a, ihRelabelH2H | 21, 30, 75, 80, 84, 140, 536 | open |
| 59 | `parts/05-games-and-lines/01-fixture-start-ms-03.js` | 27 | __ihSeasonInfo, __ihH2HInfo |  | open |
| 60 | `parts/05-games-and-lines/01-fixture-start-ms.js` | 80 | ihPickSide | 333, 364 | open |
| 61 | `parts/05-games-and-lines/02-sporty-flatten-events-02.js` | 41 | ihSpListStore, ihSpEventStore, _bbSpPersist, _keys, _oldKey | 62, 64, 67 | open |
| 62 | `parts/05-games-and-lines/02-sporty-flatten-events.js` 🔒 | 88 | ihWorkerBase, ihSportyIsEstimatedMarket, ihBookmakerCompactOutcomes, ihTodayTomorrow, ihYounger, ihSportyFlattenEvents, ihSpListQuality, IH_SPORTY_BET_FIELDS and 17 more | 1, 43, 61, 64, 65, 69, 70, 72, 78, 333 | open |
| 63 | `parts/05-games-and-lines/03-sporty-json-02.js` 🔒 | 101 | ihSportyJson, _url, _isMarketRoute, _routeKind, _callSite, tries, _quiet, lastErr and 16 more | 48, 64, 65, 66, 67, 74, 256, 341, 342, 363 | open |
| 64 | `parts/05-games-and-lines/03-sporty-json-03.js` 🔒 | 93 | ihSportyGetList, ihListedEvent, _mine, startedAt, ask, take, readAt, rows and 11 more | 4, 12, 62, 63, 66, 70, 295, 333, 470, 528 | open |
| 65 | `parts/05-games-and-lines/03-sporty-json-04.js` 🔒 | 43 | ihSportyPageEvent, d, age, markets | 62, 63, 64, 66, 67, 68, 70, 71, 333, 364 | open |
| 66 | `parts/05-games-and-lines/03-sporty-json.js` 🔒 | 95 | ihSportyFindPayload, ihSportyResponseDiagnostic, ihLinesLog, ihSportyEventFlags, ihSportySelectionSnapshot, ihSportySelectionStillCurrent, ihSportyTimingStart, ihSportyTimingFinish and 17 more | 21, 63, 64, 65, 67, 70, 176, 418, 502, 517 | open |
| 67 | `parts/05-games-and-lines/04-sporty-fetch-event.js` 🔒 | 64 | ihSportyFetchEvent, base, eventKey, _fresh, cached, _order, envelope, _evFlags and 8 more | 45, 49, 52, 61, 62, 63, 64, 65, 66, 74 | open |
| 68 | `parts/05-games-and-lines/05-bookmaker-names-02.js` | 34 | ihWholeLinePick, ihOffMidLine, ihBufferLadderOf, line, mid, mainM, key, seen and 2 more | 62, 65, 69, 71, 116, 191, 245, 256 | open |
| 69 | `parts/05-games-and-lines/05-bookmaker-names.js` 🔒 | 90 | ihAutoLoadedText, ihAutoLinesStatus, ihWarmSportyList, ihBookmakerDice, ihBookmakerCover, ihBookmakerNameScore2, ihBookmakerLeagueBoost, ihHalfLine and 3 more | 21, 28, 62, 64, 68, 74, 75, 78, 80, 528 | open |
| 70 | `parts/05-games-and-lines/06-auto-resolve-sporty-event.js` 🔒 | 74 | ihALNormCbEventId, ihALStashKey, ihAutoResolveSportyEvent, now, superseded, verify, d, direct and 11 more | 28, 52, 57, 62, 64, 65, 66, 72, 75, 78 | open |
| 71 | `parts/05-games-and-lines/07-line-entry.js` 🔒 | 58 | ihAutoInventory, ihAutoFieldShown, ihLineEntry, IH_LINES_MAX_AGE_MS, IH_AUTO_FIELD_MARKET_IDS, ids, k, IH_AUTO_MANUAL_ONLY and 5 more | 62, 65, 68, 70, 72, 73, 75, 77, 364, 372 | open |
| 72 | `parts/05-games-and-lines/08-auto-apply-event.js` 🔒 | 97 | ihAutoApplyEvent, out, data, readAt, put, el, had, parsed and 10 more | 9, 62, 70, 71, 74, 75, 79, 104, 528, 537 | open |
| 73 | `parts/05-games-and-lines/09-auto-parse-diag.js` 🔒 | 62 | ihAutoMissingLabels, ihAutoNotInFeed, ihAutoParseDiag, ihAutoLinesShowTag, L, rows, need, ms and 1 more | 62, 65, 71, 74, 75, 528 | open |
| 74 | `parts/05-games-and-lines/10-auto-fetch-lines-02.js` 🔒 | 81 | ihSportyQxSanity, say, absent, res, again, timer, timeout | 1, 7, 9, 12, 16, 67, 69, 72, 73, 75 | open |
| 75 | `parts/05-games-and-lines/10-auto-fetch-lines.js` 🔒 | 101 | ihAutoFetchLines, fs, opt, gen, engA, startMs, srId, _autoTimedOut and 12 more | 21, 58, 65, 69, 70, 71, 72, 73, 74, 89 | open |
| 76 | `parts/05-games-and-lines/11-bookmaker-match-event-02.js` 🔒 | 72 | ihBookmakerOutcomeSide, ihBookmakerSideIds, ihMainRow, ihMarketOpen, ihBookmakerPickLine, ihBookmakerFieldAllowedForLeague, ihBookmakerNameIn | 65, 72, 77, 78, 80, 245, 256, 333, 528 | open |
| 77 | `parts/05-games-and-lines/11-bookmaker-match-event-03.js` 🔒 | 76 | ihBookmakerDescMatch, ihBookmakerHandicapLadder, ihBookmakerResolveHandicapLine | 65, 71, 72, 76, 78, 333, 528 | open |
| 78 | `parts/05-games-and-lines/11-bookmaker-match-event-04.js` 🔒 | 72 | ihBookmakerResolveField, ihBookmakerParseEvent, ihBookmakerEngineSidesReversed, ihBookmakerSwapTeamField | 28, 62, 65, 69, 70, 72, 74, 76, 333, 364 | open |
| 79 | `parts/05-games-and-lines/11-bookmaker-match-event-05.js` 🔒 | 35 | ihBookmakerSwapParsedTeamFields | 72, 78, 364 | open |
| 80 | `parts/05-games-and-lines/11-bookmaker-match-event.js` 🔒 | 89 | ihBookmakerMatchEvent, wrongLeagueGender, scoreAll, ihBookmakerOutcomeIds | 28, 58, 62, 64, 69, 76, 367, 377, 528 | open |
| 81 | `parts/05-games-and-lines/12-parse-market-range-meta-02.js` | 87 | parseMarketRangeMeta | 82, 133, 245 | open |
| 82 | `parts/05-games-and-lines/12-parse-market-range-meta.js` | 77 | openSection, closeSection, lockSection, unlockSection, accordionOpen, lockFrom, parseMarketLine | 21, 36, 37, 50, 81, 89, 91, 116, 141, 530 | open |
| 83 | `parts/05-games-and-lines/13-get-current-fixture-meta-02.js` | 37 |  | 13, 161, 222 | open |
| 84 | `parts/05-games-and-lines/13-get-current-fixture-meta.js` | 99 | ihAutoMetaOfNow, getCurrentFixtureMeta, m, both, typed | 13, 21, 55, 58, 93, 94, 98, 121, 128, 138 | open |
| 85 | `parts/05-games-and-lines/14-load-fixtures-02.js` | 94 |  |  | open |
| 86 | `parts/05-games-and-lines/14-load-fixtures-03.js` 🔒 | 91 | loadFixtures, fetchMatchData, getFixtureSideRole, ihIsNeutralFixture, __ihFixtureDay | 13, 20, 21, 33, 36, 37, 41, 50, 51, 53 | open |
| 87 | `parts/05-games-and-lines/14-load-fixtures-04.js` | 42 | ihSideWord, applyVenueRoleVisibility | 65, 86, 139, 217 | open |
| 88 | `parts/05-games-and-lines/14-load-fixtures.js` | 100 |  |  | open |
| 89 | `parts/05-games-and-lines/15-pick-fixture-02.js` 🔒 | 94 | pickFixture, ihOnlyShown, ihShowPredicted, ihRunFresh, g_ihLoading, IH_RUN_WAIT_MS, g_ihShown, g_ihRunFor and 3 more | 11, 13, 20, 21, 90, 91, 133, 136, 143, 424 | open |
| 90 | `parts/05-games-and-lines/15-pick-fixture-03.js` | 14 | ihRequestRun | 21, 89, 133 | open |
| 91 | `parts/05-games-and-lines/15-pick-fixture.js` 🔒 | 53 | ihVisibleWipe, onFixtureSelect, __ihPendingFixture, __ihFixtureNeutral | 21, 37, 38, 57, 82, 89, 96, 133, 140, 162 | open |

## 06. Last matches (form) and head to head

| No. | File | Lines | What stands in it | Works with | Audit |
|---|---|---|---|---|---|
| 92 | `parts/06-form-and-meetings/01-last5-h2h.js` | 94 | ihLast5GateMeetingPool, ihLast5RegGoals, ihLast5PeriodPair, ihLast5H2H, ihLast5H2HMargins, ihLast5H2HQualification | 41, 101, 102, 103, 104, 105, 139, 527, 536 | open |
| 93 | `parts/06-form-and-meetings/02-extract-h2h-from-events-02.js` | 13 | _seriesDateCacheKey | 20, 84, 94, 528 | open |
| 94 | `parts/06-form-and-meetings/02-extract-h2h-from-events.js` 🔒 | 90 | ihLiveFetchHockeyEvents, extractH2HFromEvents, stashSeriesDates, __h2hEntryCache, __h2hGateRows, __seriesDateCache | 13, 44, 45, 55, 75, 84, 93, 103, 104, 396 | open |
| 95 | `parts/06-form-and-meetings/03-validate-last5-series-inputs-02.js` | 93 | isVenueSplitLast5Field, describeLast5Field, countLast5Values, validateLast5SeriesInputs, LAST5_MAX_GAMES | 96, 97, 101, 536 | open |
| 96 | `parts/06-form-and-meetings/03-validate-last5-series-inputs-03.js` | 48 | applyLast5SeriesAlert, bindLast5SeriesGuards, __last5SeriesGuardsBound | 21, 91, 95, 97, 132, 133, 136, 140, 141 | open |
| 97 | `parts/06-form-and-meetings/03-validate-last5-series-inputs.js` | 99 | last5SeriesFieldIds | 22, 23, 95, 96 | open |
| 98 | `parts/06-form-and-meetings/04-filter-events-as-of.js` | 48 | filterEventsAsOf, d, __IH_ASOF_INVALID | 84, 139, 397, 541 | open |
| 99 | `parts/06-form-and-meetings/05-l5-ui.js` | 46 | parseCount, badCount, ensureSpans, updateLabels, updateAll, ihUpdateSampleCountLabels | 7, 130, 140, 419, 527, 532, 533 | open |

## 08. The engine: the numbers behind a prediction

| No. | File | Lines | What stands in it | Works with | Audit |
|---|---|---|---|---|---|
| 100 | `parts/08-engine/01-strict-finite-02.js` | 75 | _ihTrySwReload, __ihSwUpdatePending | 66, 159, 430, 431 | open |
| 101 | `parts/08-engine/01-strict-finite.js` | 50 | ihStrictFinite | 92, 95, 103, 105, 116, 120, 128, 157, 163, 165 | open |
| 102 | `parts/08-engine/02-last5-form-rows-02.js` | 17 | ihLast5CutoffMs, ihLast5LeagueKey | 20, 92, 103, 105, 111, 138, 528 | open |
| 103 | `parts/08-engine/02-last5-form-rows.js` | 95 | ihH2HHides, ihLast5FormRows, ihLast5FormValues, ihLast5FormCheck, ihLast5MarginFormCheck, ihLast5H2HRequiredHits, ihLast5Value, ihLast5Valid and 2 more | 20, 41, 92, 94, 101, 102, 104, 105, 139, 528 | open |
| 104 | `parts/08-engine/03-last5-apply-gate-02.js` | 51 | ihPricePass, byIdOf, IH_H2H_Q_IDS, ihLast5 | 21, 22, 72, 92, 94, 103, 105, 106, 136, 143 | open |
| 105 | `parts/08-engine/03-last5-apply-gate.js` | 99 | ihLast5MarginQualification, ihLast5EvaluateMargin, ihLast5Check, ihLast5Shown, ihGateFailed, ihLast5ApplyGate, IH_PRICE_FIELD | 20, 41, 66, 86, 92, 102, 103, 104, 120, 528 | open |
| 106 | `parts/08-engine/04-merge-t6-into-integrity.js` | 85 | forcePickNoPlayWithNote, ihMergeT6IntoIntegrity | 104, 105, 120, 143, 335 | open |
| 107 | `parts/08-engine/05-record-margin-reason-02.js` | 57 | ihRecordMarginReason | 64 | open |
| 108 | `parts/08-engine/05-record-margin-reason.js` | 64 |  |  | open |
| 109 | `parts/08-engine/06-resolve-prediction-as-of-02.js` | 101 | getConfidenceClass | 121, 226 | open |
| 110 | `parts/08-engine/06-resolve-prediction-as-of-03.js` | 37 |  |  | open |
| 111 | `parts/08-engine/06-resolve-prediction-as-of.js` | 101 | resolvePredictionAsOf | 20, 102, 138 | open |
| 112 | `parts/08-engine/07-get-league-market-eligibility-02.js` | 74 | withErrorBoundary, ihLabelEligible, ihLabelCapture, IH_LABEL_FORM_SEL, filterEventsAsOf | 21, 25, 37, 38, 66, 89, 140, 407, 424 | open |
| 113 | `parts/08-engine/07-get-league-market-eligibility.js` | 52 | getLeagueMarketEligibility, getAllowedMarketsForLeague | 29, 64, 65, 105, 200, 204, 220, 227, 237, 528 | open |
| 114 | `parts/08-engine/08-ratings.js` | 64 | ihRatingsInstall, pull, ready, find, rows, honest, ownRows, ihRatings and 1 more | 41, 62, 64, 65, 66, 116, 143, 245, 256, 528 | open |
| 115 | `parts/08-engine/09-run-model-02.js` 🔒 | 91 | ihAdvStore, ihAdvSave, ihAdvRowsFor, ihAdvLoad, ihAdvRead, ihAdvTeamGames, ihAdvProjection, side | 20, 62, 66, 116, 142, 143, 271, 276, 500, 543 | open |
| 116 | `parts/08-engine/09-run-model-03.js` | 97 | honestPick, runModel, handicapLineOf, readInputs, ihLockHistory | 41, 64, 68, 82, 101, 114, 117, 143, 292, 528 | open |
| 117 | `parts/08-engine/09-run-model.js` | 79 | ihLearnerPlayMin, ihOmegaCalibrated, gradeWithMin, totalPick, missingLinePick, handicapPick | 11, 116, 164, 245, 313, 322, 328, 528, 532 | open |
| 118 | `parts/08-engine/10-build-unified-full-market-simulation-02.js` | 60 | ihUnifiedSeedOf, ihUnifiedRng, ihUnifiedGamma, ihUnifiedNormal, ihUnifiedPoisson, ihUnifiedSimSummary, ihUnifiedSimMarginSummary | 119, 120 | open |
| 119 | `parts/08-engine/10-build-unified-full-market-simulation-03.js` | 67 | ihBuildUnifiedFullMarketSimulation | 65, 118, 143, 245, 528 | open |
| 120 | `parts/08-engine/10-build-unified-full-market-simulation-04.js` | 75 | ihApplyUnifiedSimulationToPick, applyIHMarketGate | 72, 101, 105, 106, 118, 143, 245, 256, 386, 528 | open |
| 121 | `parts/08-engine/10-build-unified-full-market-simulation.js` | 58 | ihLockOldChoose, ihLockRankChoose, renderResults, shortWhy | 21, 64, 84, 109, 116, 143, 199, 389, 528, 543 | open |

## 09. Predict page: from the numbers to the pick

| No. | File | Lines | What stands in it | Works with | Audit |
|---|---|---|---|---|---|
| 122 | `parts/09-predict/01-page-league-section-02.html` | 40 | #marketSection, #mAutoTag, #marketAutoStatus, #marketCoreGrid, #ftMarketCell, #ftMarketLabel, #ftMarket, #handicapMarketSection and 28 more | 75, 245 | open |
| 123 | `parts/09-predict/01-page-league-section.html` | 92 | #leagueSection, #leagueSelect, #hockeyCatalogStatus, #espnSection, #fixtureToolbar, #fixturesTodayBtn, #fixturesTomorrowBtn, #fixtureSelectLabel and 11 more | 21, 340, 528 | open |
| 124 | `parts/09-predict/02-page-a-qx-section-02.html` | 83 | #teamBSection, #bAutoTag, #bIntegrityTag, #bFTScoredLabel, #bFTScored, #bFTAllowedLabel, #bFTAllowed, #bFTScoredAway and 22 more | 75, 245 | open |
| 125 | `parts/09-predict/02-page-a-qx-section.html` | 67 | #aQxSection, #aQ1ScoredLabel, #aQ1Scored, #aQ1Allowed, #aQ1ScoredHome, #aQ1AllowedHome, #aQ2ScoredLabel, #aQ2Scored and 23 more | 245 | open |
| 126 | `parts/09-predict/03-page-h2h-section-02.html` | 98 | #results, #trackerModal, #trackerHeadTitle, #trackerStatusLabel, #trackerAutoParlayBtn, #trackerMilitaryRaidBtn, #trackerConfigBtn, #trackerCopyDataBtn and 4 more |  | open |
| 127 | `parts/09-predict/03-page-h2h-section.html` | 93 | #bFTScoredHome, #bFTAllowedHome, #bQ1ScoredHome, #bQ1AllowedHome, #bQ2ScoredHome, #bQ2AllowedHome, #bQ3ScoredHome, #bQ3AllowedHome and 23 more | 75, 245, 536 | open |
| 128 | `parts/09-predict/04-update-team-ui-from-stats-02.js` | 93 | WORKER_BASE_URL | 11, 20, 31, 62, 84, 86, 94, 101, 285, 377 | open |
| 129 | `parts/09-predict/04-update-team-ui-from-stats-03.js` | 31 | IH_CONFIG | 11, 15, 196 | open |
| 130 | `parts/09-predict/04-update-team-ui-from-stats.js` | 97 | ihShowGames, ihNoteGames, updateTeamUIFromStats, fillVenueBoxesByRole, show, setBox, __ihGamesUsed | 20, 47, 55, 66, 86, 99, 139, 140, 141, 527 | open |
| 131 | `parts/09-predict/05-validate-fetch-section-02.js` | 33 | escapeHtml, safeText, normalizeTeamName | 33, 180, 201, 202, 210, 211, 212, 213, 214, 403 | open |
| 132 | `parts/09-predict/05-validate-fetch-section.js` | 97 | getSelectedFixtureOption, validateFetchSection, logDebug | 13, 20, 21, 23, 30, 33, 34, 36, 37, 425 | open |
| 133 | `parts/09-predict/06-set-manual-source.js` | 67 | normalizeDashes, resetResultsTable, invalidateFetchedAudit, setStatusText, setStatusHTML, unlockFetchBtn, setManualSource | 34, 36, 38, 55, 56, 89, 91, 140, 141, 143 | open |
| 134 | `parts/09-predict/07-venue-skip-notice-02.js` | 28 | ihVenueSkipNotice | 136 | open |
| 135 | `parts/09-predict/07-venue-skip-notice.js` | 97 | setFieldValues, setDisplayValues, hideInjuryBox, FIELD_GROUPS | 36, 37, 38, 55, 65, 136, 140, 141 | open |
| 136 | `parts/09-predict/08-clear-side-fields.js` | 71 | clearSideFields, clearH2HFields, __ihFixtureNeutral | 13, 20, 36, 89, 96, 104, 134, 135, 140 | open |
| 137 | `parts/09-predict/09-make-sections-collapsible.js` | 47 | makeSectionsCollapsible | 25, 543 | open |
| 138 | `parts/09-predict/10-fill-venue-market-inputs-02.js` | 21 | ihResolvePredictionCutoffMs | 84, 102, 111, 139 | open |
| 139 | `parts/09-predict/10-fill-venue-market-inputs.js` | 84 | fillVenueMarketInputs, ihParseEventTimeMs, ihEventStrictlyBeforeCutoff, normalizeAsOfCutoff | 47, 72, 84, 87, 92, 98, 103, 130, 138, 198 | open |
| 140 | `parts/09-predict/11-wipe-match-state.js` | 89 | ihLabelRestore, ihWipeMatchState, __ihMatchGen, __ihGamesUsed, __espnCoreFetchGen, __ihRunSeq, __engineRunInProgress, __ihPickedFixtureTeams and 10 more | 11, 13, 20, 33, 37, 38, 133, 136, 162, 407 | open |
| 141 | `parts/09-predict/12-clear-all.js` | 88 | clearAll, __seriesDateCache, __lastRunParsed, __lastRunFinalLines, __lastRunFixtureMeta, __lastEventsA, __lastEventsB, __ihGamesUsed and 2 more | 11, 13, 20, 21, 33, 36, 65, 82, 133, 135 | open |
| 142 | `parts/09-predict/13-run-engine-02.js` | 10 | seed, iceHockeyModel | 41, 89, 115, 116, 191, 199, 256, 425, 528 | open |
| 143 | `parts/09-predict/13-run-engine.js` | 100 | runEngine, warm, carry, __engineRunInProgress, __ihUnifiedMarketSimulation, __lastRunParsed, __lastRunFinalPicks, __lastRunFinalLines and 2 more | 9, 52, 89, 106, 115, 116, 120, 133, 292, 372 | open |

## 10. Tracked Picks page

| No. | File | Lines | What stands in it | Works with | Audit |
|---|---|---|---|---|---|
| 144 | `parts/10-tracked-picks/01-page-tracker-analytics-panel-02.html` | 62 | #manualSettleOverlay, #manualSettleTitle, #manualSettleMatch, #manualSettleMarket, #manualSettleLabelA, #manualSettleInputA, #manualSettleLabelB, #manualSettleInputB and 6 more | 245, 533, 563 | open |
| 145 | `parts/10-tracked-picks/01-page-tracker-analytics-panel.html` | 67 | #trackerSummary, #trackedPicksWrap, #trackerAnalyticsPanel, #trackerEmpty, #trackedPicksTable, #trackedPicksBody, #waitingGamesBody, #trackerDeleteConfirm and 3 more |  | open |
| 146 | `parts/10-tracked-picks/02-get-tracker-user-key-02.js` | 96 | getTrackerStateLocalScore, isBetterTrackerStateCandidate, unionDeletedSignaturesAcrossCandidates, stripDeletedFromCandidate | 151, 158, 192, 340, 374, 409 | open |
| 147 | `parts/10-tracked-picks/02-get-tracker-user-key.js` | 74 | getTrackerUserKey, getTrackerLocalStateStableKey, getTrackerLocalStateBuildKey, getTrackerLocalStateCandidateKeys, g_trackerFallbackUserKey | 15, 17, 66, 148, 149, 151, 174, 176, 178, 179 | open |
| 148 | `parts/10-tracked-picks/03-load-tracker-state-from-local-02.js` | 54 | ihTrackerHash53, ihTrackerJoinOtherTab, ihTrackerText, _saveTrackerStateToLocalUnsafe, g_ihTrackerSavedBody, g_trackerDiskSeen, ihTrackerDiskMark, key and 7 more | 7, 16, 20, 147, 149, 151, 156, 205, 416, 423 | open |
| 149 | `parts/10-tracked-picks/03-load-tracker-state-from-local-03.js` | 101 | saveTrackerStateToLocal, getTrackerHeaders, reconciled, g_trackerLocalSaveQueued, g_trackerState | 14, 16, 148, 173, 179, 188, 190, 223, 407, 421 | open |
| 150 | `parts/10-tracked-picks/03-load-tracker-state-from-local-04.js` | 36 | defaultTrackerDerivedState, ihPickModelVersion, normalizeModelVersion, getCurrentModelVersion | 15, 152, 156, 209, 250 | open |
| 151 | `parts/10-tracked-picks/03-load-tracker-state-from-local.js` | 101 | loadTrackerStateFromLocal, g_zombiePurgeRanThisSession | 14, 16, 17, 66, 72, 146, 147, 148, 182, 190 | open |
| 152 | `parts/10-tracked-picks/04-get-canonical-tracked-picks-pool-02.js` | 50 | ihTrackerRecord, makeDerivedBucket, g_trackerDerivedState, g_ihDerivedStale | 18, 64, 150, 153, 154, 166, 168, 205, 209, 543 | open |
| 153 | `parts/10-tracked-picks/04-get-canonical-tracked-picks-pool.js` | 97 | ihLrCompute, ihLrScheduleRefresh, ihRenderLearnerPage, ihRenderLearnerSection, getCanonicalTrackedPicksPool, getAllTrackedPicksForReport, ihTrackerPickOutcome, g_ihLr and 1 more | 20, 67, 116, 152, 154, 168, 204, 205, 340, 343 | open |
| 154 | `parts/10-tracked-picks/05-rd-build-tracker-derived-state-from-02.js` | 95 | applyResultToDerivedBucket, upsertDerivedBucket, derivedMapToObject, buildFallbackProfileKey, buildFallbackEnvironmentKey, buildTrackerDerivedStateFromPicks, idOf, eventId and 1 more | 29, 152, 153, 155, 156, 157, 209, 340, 350, 543 | open |
| 155 | `parts/10-tracked-picks/05-rd-build-tracker-derived-state-from-03.js` | 97 | _ihRdBuildTrackerDerivedStateFromPicks, buildTrackerDerivedState | 153, 154, 156, 157, 250, 528, 543 | open |
| 156 | `parts/10-tracked-picks/05-rd-build-tracker-derived-state-from-04.js` | 40 | buildTrackerVersionStates, rebuildTrackerDerivedState, g_lastDerivedUpdatedAt, rows, currentUpdatedAt, g_trackerHydratePromise, g_trackerServerArchiveStripped, g_trackerFollowupTimer and 1 more | 18, 20, 148, 150, 153, 154, 155, 182, 188, 209 | open |
| 157 | `parts/10-tracked-picks/05-rd-build-tracker-derived-state-from.js` | 68 | finalizeDerivedBucket, collectDerivedSignals | 101, 154, 155, 251, 350 | open |
| 158 | `parts/10-tracked-picks/06-perma-deleted-picks.js` | 74 | g_deletedSigLock, IH_PERMA_DELETED_PICK_IDS | 146, 159, 170, 172, 179, 192, 193, 205, 423 | open |
| 159 | `parts/10-tracked-picks/07-is-perma-deleted-pick.js` | 66 | ihIsPermaDeletedPick, isTrackerPicksView, isTrackerReportView, isTrackerDebugView, isTrackerConfigsView, g_trackerIgnoreBackdropUntil, g_trackerDeleteConfirmResolver, g_trackerDeleteInFlight and 14 more | 20, 25, 100, 162, 169, 170, 181, 398, 404, 408 | open |
| 160 | `parts/10-tracked-picks/08-tracker-panel-copy-text.js` | 59 | _flashTrackerCopyBtn, _trackerPanelCopyText, copyTrackerData, copyConfigsData | 25, 149, 395, 408 | open |
| 161 | `parts/10-tracked-picks/09-tracker-views-02.js` | 37 | extractSourceEventTimestamp, day, d, n | 83, 84, 374 | open |
| 162 | `parts/10-tracked-picks/09-tracker-views.js` | 81 | syncTrackerModalView, setTrackerModalView, toggleTrackerDebugView, toggleTrackerConfigsView, toggleTrackerHealthView, renderHeaderErrorState, setFetchInputErrors, setFetchAuditIssues | 20, 23, 25, 34, 36, 91, 140, 159, 209, 407 | open |
| 163 | `parts/10-tracked-picks/10-format-pick-line-02.js` | 78 | displayLine, ihTableText, formatPickLine, formatTrackedDate, makeTrackedMatchupKey, computeClv, fits | 101, 105, 167, 202, 214, 217, 234, 314, 395, 543 | open |
| 164 | `parts/10-tracked-picks/10-format-pick-line.js` | 70 | parseGames, ihModelCompetitionId | 20, 41, 117, 271, 536 | open |
| 165 | `parts/10-tracked-picks/11-ensure-tracked-pick-keys-02.js` | 94 | getConfidenceRank, ihTrackedEdgeGoalsText, getTrackedPickEdgeAbsPoints, getEdgeBucketSortRank, labelFromKeyMap, getTrackedPickEdgeBucketLabel, getTrackerImpactKeyFromPickLike, getTrackerImpactLabel and 4 more | 101, 166, 167, 191, 206, 214, 226, 234, 245, 344 | open |
| 166 | `parts/10-tracked-picks/11-ensure-tracked-pick-keys-03.js` | 44 | getTrackedPickLineMoveProxy, buildSettledPickRecord | 101, 152, 165, 206, 217, 344 | open |
| 167 | `parts/10-tracked-picks/11-ensure-tracked-pick-keys.js` | 97 | ensureTrackedPickKeys | 101, 163, 165, 226, 340, 364, 425 | open |
| 168 | `parts/10-tracked-picks/12-rebuild-tracker-stats.js` | 91 | rebuildTrackerStats, ihStoredScoreImplausible, _settledSorted, g_winRateAlertFired | 20, 64, 66, 101, 149, 152, 153, 171, 172, 543 | open |
| 169 | `parts/10-tracked-picks/13-push-tracker-state-to-server-02.js` | 63 | pushTrackerStateToServer | 22, 156, 159, 170, 171, 177, 178, 179, 180, 411 | open |
| 170 | `parts/10-tracked-picks/13-push-tracker-state-to-server-03.js` | 81 |  | 11, 66, 74, 149, 158, 159, 169, 180, 398, 411 | open |
| 171 | `parts/10-tracked-picks/13-push-tracker-state-to-server-04.js` | 33 | _flushTrackerSaveUnsafe | 20, 66, 149, 168, 169, 175, 179, 398 | open |
| 172 | `parts/10-tracked-picks/13-push-tracker-state-to-server.js` | 98 | normalizeTrackerState, ensureFreshBuild, isTrackerStateMeaningfullyEmpty | 20, 25, 66, 101, 149, 158, 168, 191, 227, 397 | open |
| 173 | `parts/10-tracked-picks/14-repair-missing-tracker-coverage-02.js` | 87 | forceTrackerSaveNow, g_ihRdSaveHold | 11, 20, 66, 149, 156, 159, 168, 175, 181, 404 | open |
| 174 | `parts/10-tracked-picks/14-repair-missing-tracker-coverage-03.js` | 70 | withTrackerCacheBust, fetchTrackerJson | 15, 48, 147, 170, 177, 179, 190, 397, 423 | open |
| 175 | `parts/10-tracked-picks/14-repair-missing-tracker-coverage.js` | 87 | flushTrackerSave, scheduleTrackerSave, getPersistedTrackerCoverageKeys, repairMissingTrackerCoverage | 15, 149, 156, 159, 170, 171, 173, 191, 233, 342 | open |
| 176 | `parts/10-tracked-picks/15-tk3-load-missing-snapshots-02.js` | 95 | ihTk3LeanForUpload, ihTk3PickHash, ihTk3IsTomb, ihTk3Budget, ihTk3CacheRead, ihTk3CacheWrite, ihTk3SnapCacheRead, ihTk3SnapCacheWrite and 4 more | 16, 66, 147, 177, 178, 179, 180, 192, 398, 423 | open |
| 177 | `parts/10-tracked-picks/15-tk3-load-missing-snapshots-03.js` | 58 | ihTk3CachedStateFrom, ihTk3GetManifest, ihTk3DetectMode, ihTk3FetchChunks | 66, 149, 159, 169, 174, 176, 178, 180, 422 | open |
| 178 | `parts/10-tracked-picks/15-tk3-load-missing-snapshots-04.js` | 65 | ihTk3FetchServerState, ihTk3SeedFromCacheIfEmpty, st, key | 20, 66, 147, 169, 176, 177, 179, 180, 189, 190 | open |
| 179 | `parts/10-tracked-picks/15-tk3-load-missing-snapshots-05.js` | 99 | ihTk3LoadMissingSnapshots, ihTk3DeleteQueueKey, ihTk3ReadDeleteQueue, ihTk3WriteDeleteQueue, ihTk3QueueDelete, ihTk3ServerIndex | 20, 22, 66, 147, 149, 158, 176, 180, 422, 423 | open |
| 180 | `parts/10-tracked-picks/15-tk3-load-missing-snapshots.js` | 88 | ihPersistMark, ihPersistSectionHtml, ihTk3Day, ihTk3IsSettled, ihTk3Key, ihTk3CacheKey, ihTk3Stable, ihTk3HashStr and 18 more | 11, 169, 170, 176, 177, 178, 179, 411, 422, 423 | open |
| 181 | `parts/10-tracked-picks/16-refresh-tracker-in-background-02.js` | 53 | refreshTrackerInBackground, _liveClockPollTimer, __ihRefreshStartedAt, __ihRefreshRunId | 21, 22, 149, 159, 173, 182, 184, 190, 200, 543 | open |
| 182 | `parts/10-tracked-picks/16-refresh-tracker-in-background.js` | 63 | primeTrackerStateForRun, clearTrackerFollowupRefresh, queueTrackerFollowupRefresh, throttledRefreshBackground | 7, 20, 66, 149, 151, 156, 159, 173, 181, 200 | open |
| 183 | `parts/10-tracked-picks/17-live-remember.js` | 87 | parseClockToSeconds, secondsToClock, ihLiveRemember, ihLeagueDisplayName, ihLiveEffectivePeriod, ihLiveTeamAIsAway, ihLiveNormalizeInfo, ihLiveOvertimeLabel and 7 more | 29, 62, 186, 187, 199, 201, 202, 227, 247, 393 | open |
| 184 | `parts/10-tracked-picks/18-poll-live-game-clocks-impl-02.js` | 97 | isCompetitionLive, pendingTrackedEventIdsByLeague, ihLivePollDelayMs, scheduleLiveClockPoll, _liveClockPollInFlight, _liveClockPollAbort, _liveClockPollPromise | 22, 149, 159, 181, 185, 186, 198, 200, 220, 340 | open |
| 185 | `parts/10-tracked-picks/18-poll-live-game-clocks-impl-03.js` | 48 | pollLiveGameClocks, freshLiveGameClocks, _pollLiveGameClocksImpl | 52, 94, 159, 184, 186, 204, 404, 528 | open |
| 186 | `parts/10-tracked-picks/18-poll-live-game-clocks-impl-04.js` | 91 | completed, _pHome | 42, 44, 46, 55, 66, 159, 183, 184, 185, 240 | open |
| 187 | `parts/10-tracked-picks/18-poll-live-game-clocks-impl.js` | 92 | ihLivePeriodRowLabel, ihLivePeriodTag, ihLiveClockText, _tickLiveClocks, startLiveClockTicker, stopLiveClockTicker | 22, 159, 181, 183, 200, 201, 202, 227, 528 | open |
| 188 | `parts/10-tracked-picks/19-hydrate-tracked-picks-02.js` | 94 |  | 20, 66, 149, 156, 169, 189, 190, 196, 197, 340 | open |
| 189 | `parts/10-tracked-picks/19-hydrate-tracked-picks-03.js` | 62 | createEmptyTrackerState, getPendingActivePickCount, getTrackerActivePickCount, getTrackerArchivedPickCount, getTrackerPickStamp, trackedLineSegment, makeTrackerActiveMergeKey | 29, 101, 178, 182, 188, 190, 191, 198, 340, 397 | open |
| 190 | `parts/10-tracked-picks/19-hydrate-tracked-picks.js` | 101 | hydrateTrackedPicks, g_ihHydrateGood, g_ihHydrateMiss | 11, 20, 149, 178, 181, 188, 189, 340, 341, 404 | open |
| 191 | `parts/10-tracked-picks/20-mid-line-copy.js` | 61 | ihSameBetSlot, ihSameBetDedupe, ihMidLineCopy, ihMidLineOnly, ihMidLineCheck, getPickStateWeight, g_ihMidFix | 64, 68, 69, 101, 104, 142, 165, 172, 175, 340 | open |
| 192 | `parts/10-tracked-picks/21-merge-tracker-states-02.js` | 58 | eventStillHasPendingPicks, isPeriodAutoSettleMarket, lockDeletedPickKeys, ihKeyTwins, isPickDeleted, s | 20, 146, 153, 158, 159, 172, 175, 221, 247, 340 | open |
| 193 | `parts/10-tracked-picks/21-merge-tracker-states-03.js` | 67 | mergeTrackerStates | 101, 149, 158, 198, 245, 537 | open |
| 194 | `parts/10-tracked-picks/21-merge-tracker-states.js` | 100 | resolveTrackedPick, ihResolveTrackedPickCore, collectTrackedPickKeys, findTrackedPickBySignature, ihResolveReady | 20, 149, 153, 191, 192, 197, 198, 199, 218, 232 | open |
| 195 | `parts/10-tracked-picks/22-reconcile-tracker-bucket-conflicts-02.js` | 98 | choosePreferredBucketPick, reconcileTrackerBucketConflicts | 11, 149, 172, 191, 197, 198, 232, 256, 340, 404 | open |
| 196 | `parts/10-tracked-picks/22-reconcile-tracker-bucket-conflicts-03.js` | 83 | archiveExpiredTrackedPicks | 11, 20, 21, 129, 149, 159, 168, 188, 198, 204 | open |
| 197 | `parts/10-tracked-picks/22-reconcile-tracker-bucket-conflicts.js` | 90 | mergeTrackerActivePicks, mergeTrackerArchivedPicks, isTrackedPickSettled, key | 11, 64, 188, 191, 192, 194, 195, 198, 256, 340 | open |
| 198 | `parts/10-tracked-picks/23-sort-tracked-picks-by-status-and.js` | 101 | safeParseDate, makeTrackedSignature, getTrackedPickTimeMs, isTrackedPickLiveOnPage, getTrackedPickListGroup, ihScheduledFixtureStartMs, ihSortTrackedPicksByStatusAndStartTime, isTrackedPickVisibleOnPage | 139, 159, 168, 184, 189, 191, 193, 204, 340, 543 | open |
| 199 | `parts/10-tracked-picks/24-one-pick-02.js` | 97 | ihLeagueNameMap, ihLeagueNameFallback, ihTrackerLeagueLabel, ihIsAutoPick, ihTrkSrcOk, ihSrcFilterHtml, textAt, gradeOf and 9 more | 51, 62, 64, 121, 202, 204, 370, 393, 528, 530 | open |
| 200 | `parts/10-tracked-picks/24-one-pick.js` | 99 | lockPageBehindTracker, unlockPageBehindTracker, startTrackerHousekeepingTicker, stopTrackerHousekeepingTicker, openTrackerModal, closeTrackerModal, isRetainedMarketKey, g_trackerScrollLockY and 5 more | 25, 66, 113, 159, 162, 181, 182, 184, 187, 204 | open |
| 201 | `parts/10-tracked-picks/25-render-tracked-picks-02.js` | 73 |  | 131, 159, 183, 187, 198, 199, 200, 203, 218, 226 | open |
| 202 | `parts/10-tracked-picks/25-render-tracked-picks-03.js` | 95 |  | 64, 101, 131, 163, 183, 187, 199, 218, 235, 543 | open |
| 203 | `parts/10-tracked-picks/25-render-tracked-picks-04.js` | 25 | ihKeepFocus, ihReportViewKey, el, sel, g_lastRenderedTrackerVersion, hash | 20, 149, 201, 204, 209, 216 | open |
| 204 | `parts/10-tracked-picks/25-render-tracked-picks.js` | 97 | renderTrackedPicks, __trackerRenderLimit | 20, 21, 66, 153, 198, 199, 200, 205, 340, 543 | open |
| 205 | `parts/10-tracked-picks/26-render-tracker-summary-header.js` | 63 | ihSyncRetryIfNeeded, ihTrackerLook, ihTrackerSummarySnapshot, ihRenderTrackerSummaryHeader, g_ihLookMemo | 20, 22, 148, 152, 153, 158, 159, 204, 411, 543 | open |
| 206 | `parts/10-tracked-picks/27-render-tracker-analytics-1-build-grouped-rows-02.js` | 88 | statusFromTeamRow, getReviewStatusClass, makeReviewItem, clvPicks | 101, 165, 166, 207, 208, 209, 212, 213, 215, 226 | open |
| 207 | `parts/10-tracked-picks/27-render-tracker-analytics-1-build-grouped-rows-03.js` | 96 | clvPositive | 153, 199, 206, 209, 212, 245, 256, 327, 332, 344 | open |
| 208 | `parts/10-tracked-picks/27-render-tracker-analytics-1-build-grouped-rows-04.js` | 68 |  | 162, 206, 209, 256, 327, 393, 528, 530, 543 | open |
| 209 | `parts/10-tracked-picks/27-render-tracker-analytics-1-build-grouped-rows.js` | 99 | renderTrackerAnalytics, marketLabel, formatPct, buildRecord, buildGroupedRows, allReportPicks | 156, 162, 203, 206, 207, 208, 210, 211, 212, 213 | open |
| 210 | `parts/10-tracked-picks/28-render-tracker-analytics-2-report-body-html-02.js` | 86 |  | 131, 209, 350, 393 | open |
| 211 | `parts/10-tracked-picks/28-render-tracker-analytics-2-report-body-html-03.js` | 96 |  | 131, 209, 393 | open |
| 212 | `parts/10-tracked-picks/28-render-tracker-analytics-2-report-body-html-04.js` | 91 |  | 65, 131, 206, 207, 209, 245, 393, 528 | open |
| 213 | `parts/10-tracked-picks/28-render-tracker-analytics-2-report-body-html-05.js` | 101 |  | 64, 131, 153, 198, 206, 209, 252, 340 | open |
| 214 | `parts/10-tracked-picks/28-render-tracker-analytics-2-report-body-html-06.js` | 32 | _geSig | 131, 163, 165, 209, 218, 234, 364, 425, 543 | open |
| 215 | `parts/10-tracked-picks/28-render-tracker-analytics-2-report-body-html.js` | 93 |  | 66, 101, 131, 206, 209, 245, 256, 393 | open |
| 216 | `parts/10-tracked-picks/29-render-tracker-analytics-3-g-last-rendered-tracker-version.js` | 56 |  | 20, 131, 203, 209, 405, 408, 412 | open |
| 217 | `parts/10-tracked-picks/30-margin-pick-text.js` | 82 | getPickSideFromText, formatMarginPickForDisplay, ihMarginPickText, formatTotalsPickWithLine, ihTidyLine | 87, 163, 166, 220, 242, 244, 266, 315, 364, 393 | open |
| 218 | `parts/10-tracked-picks/31-handle-tracked-picks-action-click-02.js` | 97 | deleteTrackedPickBySignature, ihSigEncode, ihSigDecode, handleTrackedPicksActionClick, __ihTrackerOpenSettle | 20, 25, 159, 173, 194, 201, 202, 204, 214, 221 | open |
| 219 | `parts/10-tracked-picks/31-handle-tracked-picks-action-click-03.js` | 47 |  | 64, 66, 159, 218, 234, 398, 425, 533 | open |
| 220 | `parts/10-tracked-picks/31-handle-tracked-picks-action-click-04.js` | 78 | ihCompetitionNotPlayed, ihEarlySure, ihLiveGame, ihCountNow, ihTotalSide, ihSettleDecided, IH_EARLY_GAP_MS | 64, 113, 184, 217, 235, 236, 238, 240, 526, 528 | open |
| 221 | `parts/10-tracked-picks/31-handle-tracked-picks-action-click.js` | 73 | hideTrackerDeleteConfirm, showTrackerDeleteConfirm, applyTrackedPickDeletion | 20, 25, 64, 159, 168, 179, 191, 192, 194, 218 | open |
| 222 | `parts/10-tracked-picks/32-add-tracked-picks-02.js` | 48 | ihCoerceSeasonType | 83, 191, 199, 204, 223, 245, 416, 530 | open |
| 223 | `parts/10-tracked-picks/32-add-tracked-picks.js` | 96 | loadTrackedPicks, saveTrackedPicks, addTrackedPicks | 20, 101, 143, 149, 191, 194, 204, 222, 245, 425 | open |
| 224 | `parts/10-tracked-picks/33-tracker-fullscreen-02.js` | 48 | check, consider, queue, install, __v4Fullscreen | 225, 256, 314, 340, 532, 533 | open |
| 225 | `parts/10-tracked-picks/33-tracker-fullscreen.js` | 101 | cs, alphaOf, isOpenStyle, stillOpen, sheetOf, opaque, isFullOverlay, lockedY and 11 more | 224, 340, 532, 563 | open |

## 11. Settling picks: win, loss, push

| No. | File | Lines | What stands in it | Works with | Audit |
|---|---|---|---|---|---|
| 226 | `parts/11-settle-picks/01-parse-final-score.js` | 62 | ihNormalizeGradeLabel, parseFinalScore, actualForMarket | 72, 109, 165, 167, 201, 206, 229, 231, 250, 393 | open |
| 227 | `parts/11-settle-picks/02-restore-wrongly-repaired-picks.js` | 58 | ihRestoreWronglyRepairedPicks, getLeagueRegulationPeriods, ihRepairImplausibleSettledPicks | 38, 113, 168, 172, 183, 187, 201, 220, 236, 340 | open |
| 228 | `parts/11-settle-picks/03-prompt-manual-settle-value-02.js` | 95 | promptManualSettleValue | 230, 234, 528, 563 | open |
| 229 | `parts/11-settle-picks/03-prompt-manual-settle-value-03.js` | 74 | ihValidateManualSettlementScore | 66, 101, 226, 230, 232, 234, 245, 528, 563 | open |
| 230 | `parts/11-settle-picks/03-prompt-manual-settle-value.js` | 86 | isTrackerSupportedLeague, isWinnerMarketKey, manualSettlePlaceholder, manualSettleMarketLabel, combineManualTeamScores, normalizeManualSettleValue, ihSetManualSettlementViewportLock, u | 29, 30, 228, 229, 235, 238, 249, 364, 528, 530 | open |
| 231 | `parts/11-settle-picks/04-settle-tracked-pick-manual-full-02.js` | 60 | _line, _side | 101, 194, 226, 232, 340, 425, 528, 541 | open |
| 232 | `parts/11-settle-picks/04-settle-tracked-pick-manual-full-03.js` | 100 | applyManualSettlementToTrackedPick | 11, 15, 20, 64, 66, 149, 168, 194, 195, 340 | open |
| 233 | `parts/11-settle-picks/04-settle-tracked-pick-manual-full-04.js` | 34 |  | 11, 64, 66, 156, 159, 175, 182, 204, 245, 350 | open |
| 234 | `parts/11-settle-picks/04-settle-tracked-pick-manual-full.js` | 90 | settleTrackedPick, settleTrackedPickManualFull | 20, 64, 66, 163, 165, 194, 214, 218, 219, 228 | open |
| 235 | `parts/11-settle-picks/05-early-wrong.js` | 70 | ihEarlyWrong, ihFinalSettled, ihFinalToCheck, ihEarlySettled, ihCheckWithFinal, c, IH_RECHECK_MS, ihInRecheck and 5 more | 64, 184, 192, 202, 220, 230, 236, 238, 239, 526 | open |
| 236 | `parts/11-settle-picks/06-settle-pending-picks-from-competition-02.js` | 93 | ihCompetitionMatchesTrackedPick, settlePendingPicksFromCompetition | 29, 64, 149, 184, 186, 220, 235, 238, 241, 340 | open |
| 237 | `parts/11-settle-picks/06-settle-pending-picks-from-competition-03.js` | 68 | ihSettleNum, ihSettleScoresFromCompetition, ihPeriodMarketKey, ihPeriodTotalsFromLinescores, IH_SETTLE_POSTPONE_VOID_MS | 64, 101, 113, 149, 168, 173, 186, 239, 240, 241 | open |
| 238 | `parts/11-settle-picks/06-settle-pending-picks-from-competition.js` | 83 | ihEarlyToCheck, isPickPeriodComplete, ihIsCommitSafeSettlementStatus, applyAutoSettleStatus, queueSettleSave, g_settleSaveTimer, g_settleSavePicks | 15, 64, 66, 159, 173, 220, 235, 236, 245, 247 | open |
| 239 | `parts/11-settle-picks/07-regulation-goals.js` | 60 | ihRegulationGoals, ihPeriodGoalsFromCompetition, ihSettleIsH1Market, ihTwoSides, ihWholeScore, ihSettleFtPlausible, ihNotPlayedKind, l and 3 more | 101, 220, 235, 236, 237, 240, 241, 242, 243, 245 | open |
| 240 | `parts/11-settle-picks/08-period-scoreline-for-pick-02.js` | 61 | ihPeriodScorelineForPick, ihFinalWord, ihIsCompetitionFinalStatus, val | 70, 184, 186, 220, 235, 236, 237, 239, 241, 245 | open |
| 241 | `parts/11-settle-picks/08-period-scoreline-for-pick.js` | 89 | ihSettleExplicitVoid, ihSettleGate, settleTrackedPickFromCompetition, ihScNorm, ihScNameMatch, kind, raw | 65, 101, 113, 236, 237, 239, 240, 245, 246, 528 | open |
| 242 | `parts/11-settle-picks/09-settle-tracked-pick-from-competition-core-02.js` | 100 | marketLine | 101, 186, 217, 239, 241, 243, 244, 245, 340 | open |
| 243 | `parts/11-settle-picks/09-settle-tracked-pick-from-competition-core-03.js` | 99 |  | 186, 227, 237, 239, 241, 242, 245, 335, 340, 528 | open |
| 244 | `parts/11-settle-picks/09-settle-tracked-pick-from-competition-core-04.js` | 35 | ihTrackerResultDue, said, isOver, isUnder, IH_GAME_CAN_END_MS, g_ihResultAskedAt | 64, 198, 217, 242, 249, 335, 340, 404 | open |
| 245 | `parts/11-settle-picks/09-settle-tracked-pick-from-competition-core.js` | 48 | _settleTrackedPickFromCompetitionCore, market | 1, 2, 22, 24, 66, 68, 238, 239, 241, 528 | open |
| 246 | `parts/11-settle-picks/10-refresh-tracked-pick-results-02.js` | 85 |  | 15, 64, 159, 192, 238, 240, 241, 245, 340, 395 | open |
| 247 | `parts/11-settle-picks/10-refresh-tracked-pick-results-03.js` | 100 |  | 15, 64, 159, 183, 184, 192, 220, 227, 238, 241 | open |
| 248 | `parts/11-settle-picks/10-refresh-tracked-pick-results-04.js` | 24 |  | 149, 159, 168, 173, 196, 204, 530 | open |
| 249 | `parts/11-settle-picks/10-refresh-tracked-pick-results.js` | 90 | refreshTrackedPickResults | 29, 44, 52, 66, 149, 181, 204, 244, 340, 404 | open |

## 12. Learner

| No. | File | Lines | What stands in it | Works with | Audit |
|---|---|---|---|---|---|
| 250 | `parts/12-learner/01-is-pick-eligible-for-learning.js` | 84 | isPickEligibleForLearning, getLearningTrackedPicks | 15, 20, 72, 101, 150, 155, 194, 209, 226, 340 | open |
| 251 | `parts/12-learner/02-get-bucket-reliability-score.js` | 59 | getBucketReliabilityScore, getBucketReliabilityTier, getStabilizedBucketWinRate, getBucketSignalStrength, getBucketSignalDirection, getBucketActionability | 101, 157 | open |
| 252 | `parts/12-learner/03-render-team-memory-section.js` | 46 | ihRenderTeamMemorySection | 213 | open |
| 253 | `parts/12-learner/04-collapse-picks-to-event-observations.js` | 101 | ihCollapsePicksToEventObservations, ihMeanEventWinFraction, ihEventMeanStandardError, noId, eventKey | 29, 139, 153, 390, 413, 528 | open |
| 254 | `parts/12-learner/05-line-score.js` | 7 | ihLineScore, IH_MIN_WIN_RATE | 64, 273, 288, 289, 295, 297, 327, 332, 532 | open |
| 255 | `parts/12-learner/06-learner-1-al-reopen-02.js` | 61 | ihALInvalidateCaches, ihALMarkSizeEstimateDirty, ihALNum, ihALDateMs, ihALNormalizeName, ihALEscape, ihALSafeClone, ihALCanonicalJson and 1 more | 256, 260, 261, 262, 264, 265, 268, 269, 271, 295 | open |
| 256 | `parts/12-learner/06-learner-1-al-reopen-03.js` | 85 | ihALHash, ihALBucket, ihALActiveMultiplier, ihALConfigInventory, ihALSaveMeta, ihALMetaObject, ihALFlushFallbackBatchWrites, out and 2 more | 255, 257, 266, 268, 269, 272, 284, 291, 292, 293 | open |
| 257 | `parts/12-learner/06-learner-1-al-reopen-04.js` | 31 | ihALGoneSave, ihALDropped, ihALReopen, byId | 64, 256, 258, 260, 262, 361, 386, 530 | open |
| 258 | `parts/12-learner/06-learner-1-al-reopen.js` | 88 | installIHAutonomousLearner, ihALStores, ihALNowIso, ihALYieldToBrowser, IH_AL_DB_VERSION, store, __ihAutonomousLearnerInstalled | 257, 260, 264, 266, 268, 272, 276, 277, 279, 280 | open |
| 259 | `parts/12-learner/07-learner-2-al-init-02.js` | 93 | ihALPurgeUnsettled, ihALEstimateBatchBytes, ihALRefreshSizeEstimate, ihALUpdateBatchSizeEstimate, ihALNotify, ihALNotRead, units, estimate and 1 more | 64, 65, 159, 245, 255, 256, 258, 260, 261, 262 | open |
| 260 | `parts/12-learner/07-learner-2-al-init-03.js` | 84 | ihALInit | 5, 64, 66, 255, 256, 257, 258, 259, 262, 265 | open |
| 261 | `parts/12-learner/07-learner-2-al-init-04.js` | 33 |  | 64, 255, 256, 258, 259, 262, 265, 361, 420, 421 | open |
| 262 | `parts/12-learner/07-learner-2-al-init.js` | 91 | ihALPutBatch, ihALSaveBatch, ihALRecomputeBatch, ihALDeleteBatches, key | 255, 257, 259, 265, 268, 272, 283, 285, 286, 292 | open |
| 263 | `parts/12-learner/08-learner-3-al-import-legacy-tracker-pick-02.js` | 55 | ihALLegacyActualValue, ihALLegacyResult | 64, 70, 226, 255, 258, 264, 265, 294, 390, 528 | open |
| 264 | `parts/12-learner/08-learner-3-al-import-legacy-tracker-pick-03.js` | 68 | ihALImportLegacyTrackerPick | 64, 65, 70, 226, 245, 255, 256, 258, 263, 265 | open |
| 265 | `parts/12-learner/08-learner-3-al-import-legacy-tracker-pick.js` | 97 | ihALMergeMeta, ihALAddBatch, ihALImportsSaved, ihALGetLegacyTrackerState, ihALLegacyMarketKey, ihALLegacyRoleA, ihALLegacyTeamARole, ihALLeagueTournament and 1 more | 20, 64, 65, 75, 255, 262, 264, 268, 284, 528 | open |
| 266 | `parts/12-learner/09-learner-4-al-try-legacy-migration-02.js` | 97 | ihALForceLegacyMigration, ihALScheduleLegacyMigration, ihALReadInputNames, ihALInferSide, ihALReason, ihALGateClass | 66, 186, 217, 245, 255, 256, 258, 259, 268, 271 | open |
| 267 | `parts/12-learner/09-learner-4-al-try-legacy-migration-03.js` | 37 | ihALCaptureVisibleInputs, ihRestAndStart | 20, 41, 101, 245, 258, 269, 271, 528 | open |
| 268 | `parts/12-learner/09-learner-4-al-try-legacy-migration.js` | 100 | ihALImportLegacyShadow, ihALTryLegacyMigration | 64, 65, 72, 255, 256, 258, 262, 264, 265, 266 | open |
| 269 | `parts/12-learner/10-learner-5-al-capture-prediction-batch-02.js` | 98 | ihALResolveTeamARole, ihALSides, list, home | 20, 65, 66, 72, 239, 241, 255, 256, 258, 270 | open |
| 270 | `parts/12-learner/10-learner-5-al-capture-prediction-batch-03.js` | 40 | ihALCompetitionScores | 258, 269, 272 | open |
| 271 | `parts/12-learner/10-learner-5-al-capture-prediction-batch.js` | 101 | ihALCapturePredictionBatch | 20, 64, 84, 86, 113, 115, 164, 255, 266, 528 | open |
| 272 | `parts/12-learner/11-learner-6-al-settle-from-competition-02.js` | 94 | ihALSettleFromCompetition, ihALRecordPregameEligible, ihALHasLine | 64, 65, 66, 256, 258, 262, 273, 275, 282, 528 | open |
| 273 | `parts/12-learner/11-learner-6-al-settle-from-competition-03.js` | 97 | ihALLatestByEventMarket, ihALAllMarketRows, ihALAllTrainingRows, ihALGateAllowedForThreshold, ihALGetThresholdEvents, ihALScoreEventAtMultiplier, ihALBootCi, game and 1 more | 64, 65, 114, 245, 272, 276, 278, 280, 282, 292 | open |
| 274 | `parts/12-learner/11-learner-6-al-settle-from-competition-04.js` | 12 | ihALEvaluateMultiplier | 258, 273, 278, 280, 340 | open |
| 275 | `parts/12-learner/11-learner-6-al-settle-from-competition.js` | 59 | ihALActualForMarket, ihALScoreResult, ihALEarlyActual, n, ihALRecheckable | 64, 220, 227, 235, 238, 255, 258, 268, 272, 528 | open |
| 276 | `parts/12-learner/12-learner-7-al-fit-bias-02.js` | 82 | ihALEstimateCorrection, ihALFitBiasWithValidation, ihALAdvRows, ihALAdvGain, ihALAdvValidate, cut, sameStart, train | 64, 114, 115, 245, 255, 258, 273, 277, 278, 528 | open |
| 277 | `parts/12-learner/12-learner-7-al-fit-bias-03.js` | 37 | ihALAdvTrainAll, ihALBuildSampleFromPick | 86, 258, 273, 276, 279, 292, 528 | open |
| 278 | `parts/12-learner/12-learner-7-al-fit-bias.js` | 101 | ihALAnalyzeThresholdBucket, ihALTeamKeys, ihALPairKey, ihALClamp, ihALMean, ihALFitBias | 245, 255, 258, 273, 274, 276, 279, 292, 350, 528 | open |
| 279 | `parts/12-learner/13-learner-8-al-train-all-02.js` | 75 | ihALTrainAll, uniqueKeys | 7, 64, 66, 245, 255, 256, 258, 259, 282, 528 | open |
| 280 | `parts/12-learner/13-learner-8-al-train-all-03.js` | 75 | ihALCheckCanaries, ihALExportBuildPart, ihALExport, evs | 66, 255, 256, 258, 273, 274, 279, 340, 350, 361 | open |
| 281 | `parts/12-learner/13-learner-8-al-train-all-04.js` | 53 | ihALTunHash, ihALInternTunables, ihALInternAll, ihALStreamBatches, buf | 66, 256, 258, 285, 361 | open |
| 282 | `parts/12-learner/13-learner-8-al-train-all.js` | 49 | ihALBuildInsights, ihALBatchCompetitionId, ihALScheduleTraining | 64, 65, 66, 256, 258, 265, 272, 273, 279, 291 | open |
| 283 | `parts/12-learner/14-learner-9-rl-pull-02.js` | 100 | ihRLReq, ihRLSeen, ihRLSeenSave, ihRLQueue, ihRLPrep, ihRLFlush, ihRLDrain, ihRLPull | 65, 66, 227, 258, 259, 262, 284, 285, 286, 361 | open |
| 284 | `parts/12-learner/14-learner-9-rl-pull-03.js` | 75 | ihRLTomb, ihRLStart, ihLBRank, ihLBBetter, ihLBSelect, ihLearnerBase | 64, 65, 255, 256, 258, 262, 265, 272, 283, 285 | open |
| 285 | `parts/12-learner/14-learner-9-rl-pull.js` | 101 | ihALMergeIncoming, ihALApplyLearner, ihALAfterMerge, ihALImportFile, ihProbeWorker, ihWorkerCaps, ihRLUser, ihRLEligible and 2 more | 64, 65, 66, 75, 255, 258, 262, 281, 283, 284 | open |
| 286 | `parts/12-learner/15-al-render-page-1-form-window-audit-html.js` | 75 | ihALBuildCodeSnippet, ihALRenderStatusPill, ihALRenderPage, recentRows, resultClass, ihRemoteLearner | 64, 65, 101, 163, 262, 283, 287, 291, 340, 528 | open |
| 287 | `parts/12-learner/16-al-render-page-2-ih-engine-section.js` | 34 |  | 64, 65, 149, 165, 245, 255, 256, 285, 286, 293 | open |
| 288 | `parts/12-learner/17-learner-13-iho-backtest-02.js` | 66 | ihoEstimate, ihoSnapshotEstimator, ihoVerdict | 254, 258, 289, 291, 293, 528 | open |
| 289 | `parts/12-learner/17-learner-13-iho-backtest-03.js` | 91 | ihoBacktest, ihoCells, ihoBinomP, ihoFdr, k | 254, 258, 288, 290, 291, 293, 313, 528 | open |
| 290 | `parts/12-learner/17-learner-13-iho-backtest-04.js` | 25 | ihoNull, ihoWhy | 245, 258, 282, 289, 293 | open |
| 291 | `parts/12-learner/17-learner-13-iho-backtest.js` | 101 | ihALForceTrain, ihRenderLearnerPage, ihRenderLearnerSection, ihALOpenConfigPage, ihALSetMode, ihoCdf, ihoGroup, ihoRows and 8 more | 27, 64, 65, 66, 114, 162, 256, 282, 286, 293 | open |
| 292 | `parts/12-learner/18-learner-14-iho-readiness-html-02.js` | 85 | ihBrSave, ihBrLog, ihBrWilson, ihBrEngineFp, ihBrCheckEra, ihBrRows, ihBrSegKeys, ihALGetState and 9 more | 116, 143, 255, 256, 262, 273, 294, 295, 298, 328 | open |
| 293 | `parts/12-learner/18-learner-14-iho-readiness-html.js` | 83 | ihoFunnel, ihoHash, ihoLedgerRead, ihoLedgerOk, ihoLedgerCycle, ihoReadinessHtml, ihoNorm, ihoBase0 and 8 more | 64, 65, 66, 255, 256, 258, 289, 290, 291, 528 | open |
| 294 | `parts/12-learner/19-learner-15-br-run-02.js` | 82 | ihBrRepairLegacyActuals, ihBrCapAudit, ihBrTick, sig, ihBrain, __ihLegacyLedgerRenderCache, ihLegacyLedgerEnsureLoaded, renderConfigsPanel and 1 more | 7, 33, 64, 65, 66, 162, 245, 262, 292, 295 | open |
| 295 | `parts/12-learner/19-learner-15-br-run.js` | 83 | ihBrRun, ihBrRender | 7, 64, 65, 66, 245, 254, 255, 258, 292, 294 | open |
| 296 | `parts/12-learner/20-omega-1-hist-event-row-02.js` | 99 | histRecoverySummary, histFixtureMeta, histCompetition, histStoreRead, histStoreWrite, histStoreWriteRaw, histEventRow | 64, 65, 297, 298, 299, 300, 310, 320, 322, 415 | open |
| 297 | `parts/12-learner/20-omega-1-hist-event-row.js` | 92 | installIHOmega, erf, lgamma, betacf, betaCdf, cyrb53, ihOmegaLookAlpha, bootCI and 18 more | 254, 296, 298, 300, 308, 310, 313, 314, 320, 322 | open |
| 298 | `parts/12-learner/21-omega-2-recover-historical-ledger-02.js` | 85 | alReady, checkEra, allRowsRaw, ownRowsRaw, latestPerEventMarket, settledAnyCount, __ihOmegaHistoricalRecoveryState | 64, 292, 296, 297, 299, 310, 313, 316, 320, 322 | open |
| 299 | `parts/12-learner/21-omega-2-recover-historical-ledger-03.js` | 27 | labRows | 64, 296, 297, 298, 316, 321, 322, 528 | open |
| 300 | `parts/12-learner/21-omega-2-recover-historical-ledger.js` | 68 | recoverHistoricalLedger | 64, 65, 101, 296, 297, 305, 316, 322, 340, 361 | open |
| 301 | `parts/12-learner/22-omega-3-loss-forensics-02.js` | 79 | ihMatchupProfiles, lg, _pair | 64, 101, 245, 297, 321, 335, 528 | open |
| 302 | `parts/12-learner/22-omega-3-loss-forensics-03.js` | 63 | ihEdgeMining | 64, 101, 297, 321, 335, 528 | open |
| 303 | `parts/12-learner/22-omega-3-loss-forensics-04.js` | 65 | ihRestFatigue, roleA | 64, 101, 297, 321, 335, 350, 528 | open |
| 304 | `parts/12-learner/22-omega-3-loss-forensics.js` | 85 | ihLossForensics | 64, 101, 297, 321, 327, 528, 530 | open |
| 305 | `parts/12-learner/23-omega-4-build-facts-02.js` | 86 | factLeague, loadFacts, buildFacts | 29, 65, 292, 297, 298, 300, 306, 308, 310, 316 | open |
| 306 | `parts/12-learner/23-omega-4-build-facts-03.js` 🔒 | 57 | canonToks, canonIndex, resolveTeam, leagueBase, fixtureUt, ihOmegaRefreshFacts | 66, 266, 297, 305, 308, 310, 322, 528, 537 | open |
| 307 | `parts/12-learner/23-omega-4-build-facts.js` | 61 | ihStartFinishTendency | 64, 101, 297, 321, 335, 350, 528, 533 | open |
| 308 | `parts/12-learner/24-omega-5-run-lab-02.js` | 98 | thetaGrid, evalTheta, budgetYield, runLab, applyLabResult, sig, ci | 65, 297, 305, 306, 310, 313, 316, 322, 390, 528 | open |
| 309 | `parts/12-learner/24-omega-5-run-lab-03.js` | 30 | captureSeries, eceOf, logLoss, fitPlattLite, wholeSeries, parseSeries | 114, 297, 313, 318, 353, 524, 528 | open |
| 310 | `parts/12-learner/24-omega-5-run-lab.js` | 62 | teamSide, memPredict, playRows, segKeys | 64, 296, 297, 298, 305, 306, 308, 322, 528 | open |
| 311 | `parts/12-learner/25-omega-6-catch-up-settle-02.js` | 97 | storageGuard, ihWaitingGamesSave, ihWaitingGamesLoad, ihWaitingGamesCapture, lim, snap, ihWaitingGamesRecapture, ihWaitingGamesClear | 8, 64, 65, 66, 297, 298, 314, 315, 316, 322 | open |
| 312 | `parts/12-learner/25-omega-6-catch-up-settle-03.js` | 22 | ihWaitingGamesMarketLabel, labels | 297, 314, 528 | open |
| 313 | `parts/12-learner/25-omega-6-catch-up-settle.js` | 101 | calibRows, refitCalibration, calibrate, fetchCompetitionFor, pendingLedgerEvents, catchUpSettle, p0, tested | 44, 52, 64, 65, 297, 298, 309, 314, 322, 528 | open |
| 314 | `parts/12-learner/26-omega-7-watchdog-02.js` | 92 | changepoints, watchdog, ihRenderWaitingGames | 1, 8, 9, 40, 163, 297, 311, 313, 340, 390 | open |
| 315 | `parts/12-learner/26-omega-7-watchdog.js` | 95 | ihRenderWaitingGames | 64, 65, 199, 217, 226, 297, 311, 340, 361, 528 | open |
| 316 | `parts/12-learner/27-omega-8-css-02.js` | 101 | jobSig, runJob, tick | 7, 64, 66, 297, 298, 299, 300, 305, 308, 311 | open |
| 317 | `parts/12-learner/27-omega-8-css-03.js` | 16 | pc | 101, 297, 563 | open |
| 318 | `parts/12-learner/27-omega-8-css.js` | 84 | ihLearnerChangeReport, hardcodePack, onCapture, noteError, L, bar, sec2, er and 2 more | 11, 41, 66, 245, 256, 269, 297, 309, 321, 322 | open |
| 319 | `parts/12-learner/28-omega-9-info.js` | 99 | showInfo, closeInfo, __ihOmegaInfoKeysInstalled | 40, 64, 65, 66, 186, 321, 322, 389, 390, 425 | open |
| 320 | `parts/12-learner/29-omega-10-learning-hub-html.js` | 96 | rejectedLab, learningHubHtml, sig | 64, 101, 245, 256, 292, 294, 296, 297, 298, 528 | open |
| 321 | `parts/12-learner/30-omega-11-render.js` | 101 | render, decisionBody, __ihEdgeLabLearnerCache | 64, 65, 66, 75, 318, 319, 325, 340, 420, 528 | open |
| 322 | `parts/12-learner/31-omega-12-ensure-learner-info-buttons-02.js` | 64 | boot, renderConfigsPanel, ihOmega, __ihOmegaHistoricalRecoveryState | 296, 297, 298, 306, 308, 310, 313, 318, 319, 323 | open |
| 323 | `parts/12-learner/31-omega-12-ensure-learner-info-buttons.js` | 83 | refreshUi, captureDetailsState, restoreDetailsState, ensureLearnerInfoButtons, key | 297, 298, 313, 316, 319, 322, 360, 563 | open |
| 324 | `parts/12-learner/32-learner-suite-02.js` | 62 | __ihCopyPageBusy, ihDownloadEntireLearningPage, ihRunCompleteLearningSuite, __ihCompleteLearningSuiteState | 66, 186, 295, 321, 325, 418 | open |
| 325 | `parts/12-learner/32-learner-suite.js` | 72 | setSuiteStatus, sleep, fallbackCopy, ihCopyControlText, __ihLearningSuiteStatusText, ihCopyEntireLearningPage, __ihCopyPageBusy | 25, 66, 294, 295, 321, 324, 418 | open |
| 326 | `parts/12-learner/33-god-supervisor-1-scan-and-research-02.js` | 37 | scanAndResearch | 292, 313, 327, 328, 331, 340, 563 | open |
| 327 | `parts/12-learner/33-god-supervisor-1-scan-and-research.js` | 95 | installIHGODSupervisor, save, pushError, stateAL, stateOmega, compId, pregameVerified, validSettled and 12 more | 29, 64, 65, 66, 72, 74, 254, 326, 328, 528 | open |
| 328 | `parts/12-learner/34-god-supervisor-2-render.js` | 77 | rejectedReview, rejectedSummary, codePack, render, runCycle, ihGODGetState, ihGODScan, ihGODRender and 7 more | 64, 65, 117, 165, 186, 245, 282, 292, 320, 327 | open |
| 329 | `parts/12-learner/35-learner-start.js` | 11 |  | 291, 322 | open |
| 330 | `parts/12-learner/36-edge-lab-1-ledger-rows-02.js` | 101 | ownRows, winReset, winPush, triggerFromState, triggerCheck, recoverCheck, replayScope, computeScopes and 4 more | 64, 114, 245, 331, 332, 335, 336, 340, 528 | open |
| 331 | `parts/12-learner/36-edge-lab-1-ledger-rows-03.js` | 51 | scopeSig, scopeSigNow, releaseAll, scopes, trialOf, s | 64, 65, 320, 321, 326, 330, 332, 335, 336, 361 | open |
| 332 | `parts/12-learner/36-edge-lab-1-ledger-rows.js` | 86 | ihEdgeLabModule, ihTrackerHistoryMeta, num, lc, esc, pct, fx, sgn and 11 more | 20, 64, 65, 330, 331, 335, 336, 337, 342, 528 | open |
| 333 | `parts/12-learner/37-edge-lab-2-calibration-02.js` | 101 | sideDir, parseLines, loadEvent, captureClosing, clvData, split, rec, closeLine | 20, 60, 62, 64, 65, 66, 78, 336, 338, 528 | open |
| 334 | `parts/12-learner/37-edge-lab-2-calibration-03.js` | 11 | registerTab, buildTabs, table, cls | 332, 336, 341 | open |
| 335 | `parts/12-learner/37-edge-lab-2-calibration.js` | 101 | trials, pauseFor, applyGate, calibration, pickSide, mk, st, also and 8 more | 1, 64, 104, 106, 330, 331, 332, 336, 337, 361 | open |
| 336 | `parts/12-learner/38-edge-lab-3-render-pause-02.js` | 71 | render, ensureOverlay, open, close, ihEdgeLab, ihApplyAutoPauseGate, ihEdgeLabReleaseAll | 7, 66, 143, 330, 331, 332, 333, 334, 335, 337 | open |
| 337 | `parts/12-learner/38-edge-lab-3-render-pause.js` | 99 | renderClv, recRow, topGroups, groupBy, renderRecords, renderCal, renderPause | 64, 65, 199, 245, 256, 331, 332, 335, 336, 528 | open |
| 338 | `parts/12-learner/39-edge-lab-two-1-w-02.js` | 101 | matchLabel, lineOf, dq, dqOfPick, renderQuality, rec, notifPerm, notify and 11 more | 1, 64, 66, 72, 143, 202, 333, 340, 341, 342 | open |
| 339 | `parts/12-learner/39-edge-lab-two-1-w-03.js` | 2 |  | 340 | open |
| 340 | `parts/12-learner/39-edge-lab-two-1-w.js` | 101 | ihEdgeLab2Module, $, ago, loadS, saveS, fail, send, start and 11 more | 146, 153, 184, 188, 189, 190, 191, 192, 330, 338 | open |
| 341 | `parts/12-learner/40-edge-lab-two-2-render-tools-02.js` | 35 | afterTools, on, msg, init | 7, 63, 66, 169, 190, 331, 334, 338, 340, 342 | open |
| 342 | `parts/12-learner/40-edge-lab-two-2-render-tools.js` | 100 | renderLines, wrap, fnv, fingerprint, syncState, syncNow, csvCell, toCsv and 9 more | 20, 63, 64, 66, 175, 332, 338, 340, 341, 543 | open |
| 343 | `parts/12-learner/41-glance-ui.js` | 61 | esc, startMs, glanceHtml, mount, renderConfigsPanel, ihLearnGlance | 114, 152, 153, 159, 199, 245, 292, 313, 340, 345 | open |

## 13. Brain that works in the background

| No. | File | Lines | What stands in it | Works with | Audit |
|---|---|---|---|---|---|
| 344 | `parts/13-background-brain/01-build-best-pick-only-shadow-experiment.js` | 55 | getBestPickShadowSortScore, buildBestPickOnlyShadowExperiment, eventKey | 101, 165, 166, 207, 528, 543 | open |
| 345 | `parts/13-background-brain/02-evidence-promotions-adapter.js` | 36 | state, __ihEvPromotionsAdapterInstalled, ihEvPromotions | 291, 292, 343, 359, 361 | open |
| 346 | `parts/13-background-brain/03-point-in-time-window-02.js` | 97 | wilson, shrink, holm, benjaminiHochberg, binomLowerTail, binomUpperTail, normCdf, tCdf and 2 more | 297, 313, 314, 316, 348, 353, 355, 357, 358, 394 | open |
| 347 | `parts/13-background-brain/03-point-in-time-window-03.js` | 59 | asMs, finalAvailableAt, pointInTimeWindow | 357 | open |
| 348 | `parts/13-background-brain/03-point-in-time-window.js` | 98 | num, isMs, lower, normName, mean, sd, round, clamp and 4 more | 64, 245, 256, 331, 346, 349, 352, 357, 361, 528 | open |
| 349 | `parts/13-background-brain/04-flatten-02.js` | 73 | flatten | 1, 41, 64, 65, 165, 245, 332, 348, 352, 357 | open |
| 350 | `parts/13-background-brain/04-flatten-03.js` | 101 | tierOf, coverageMatrix, bucket, chronoSplit, perEvent | 1, 22, 23, 64, 133, 152, 154, 157, 256, 357 | open |
| 351 | `parts/13-background-brain/04-flatten-04.js` | 3 | rowWin | 64, 353 | open |
| 352 | `parts/13-background-brain/04-flatten.js` | 73 | eventKeyOf, competitionOf, resultOf, sideOf, pairClean, seriesOf, seriesDepth, classifyRecord | 41, 64, 165, 199, 348, 349, 350, 354, 357, 528 | open |
| 353 | `parts/13-background-brain/05-threshold-experiment-02.js` | 99 | calibrationLab, categorizeReason, noPlayLab, residualProfile, teamMarketMemory | 62, 245, 309, 346, 350, 351, 355, 357, 359, 361 | open |
| 354 | `parts/13-background-brain/05-threshold-experiment-03.js` | 55 | shadowVetoLab, slimFeatures, slimBatch | 41, 64, 65, 352, 357, 361, 528 | open |
| 355 | `parts/13-background-brain/05-threshold-experiment.js` | 82 | sideOutcome, lineScore, policyStats, thresholdExperiment, relRows, thresholdMultExperiment | 165, 245, 332, 346, 350, 353, 356, 357, 425, 532 | open |
| 356 | `parts/13-background-brain/06-run-all-02.js` | 91 | hash32, canaryArm, rowReturn, rowReturnRel, scopeRows, freshDiffs, promotionExplain, advancePromotions and 2 more | 165, 245, 350, 355, 357, 358, 361, 528, 541 | open |
| 357 | `parts/13-background-brain/06-run-all-03.js` | 91 | runAll | 346, 347, 350, 352, 353, 354, 355, 356, 358, 361 | open |
| 358 | `parts/13-background-brain/06-run-all.js` | 49 | evaluatePromotion, canaryMonitor | 165, 335, 346, 356, 357, 563 | open |
| 359 | `parts/13-background-brain/07-evidence-runner-02.js` | 98 | current, statusPill, liveChangesHtml, pastHtml, cardHtml, render | 62, 66, 114, 165, 245, 331, 332, 335, 345, 353 | open |
| 360 | `parts/13-background-brain/07-evidence-runner-03.js` | 33 | prevRender, renderConfigsPanel, ihEvidence | 322, 323, 359, 361 | open |
| 361 | `parts/13-background-brain/07-evidence-runner.js` | 101 | ihEvidenceRunnerInstall, esc, pct, whole, trim, batches, engineSource, runInWorker and 6 more | 7, 62, 66, 74, 114, 331, 335, 357, 360, 418 | open |

## 14. Auto Parlay

| No. | File | Lines | What stands in it | Works with | Audit |
|---|---|---|---|---|---|
| 362 | `parts/14-auto-parlay/01-load-02.js` | 57 | freshCfg, load, apWaitAgain, apForMode | 75, 256, 340, 365, 368, 370, 372, 383, 394, 532 | open |
| 363 | `parts/14-auto-parlay/01-load-03.js` | 100 | idbOpen, idbPut, idbGet, idbFlush, save, hydrateFromIdb, gradeRank, usedLine and 4 more | 5, 63, 64, 101, 207, 226, 319, 369, 370, 385 | open |
| 364 | `parts/14-auto-parlay/01-load-04.js` | 50 | marketName, pickText, candFromPick, linesOfGame | 60, 62, 64, 65, 70, 71, 78, 369, 370, 528 | open |
| 365 | `parts/14-auto-parlay/01-load.js` | 72 | $, sleep, esc, fin, clampInt, waitFor, withTimeout, dayKeyOf and 5 more | 36, 48, 63, 139, 362, 368, 370, 372, 376, 379 | open |
| 366 | `parts/14-auto-parlay/02-draw-leagues-all-02.js` | 59 | pickLabel, marketLabel, sameSelection, fmtPct, trail | 21, 245, 372, 379, 528 | open |
| 367 | `parts/14-auto-parlay/02-draw-leagues-all-03.js` | 99 | dayOf, loadDay, leagueOptions, allSearchText, allPrefetch, updateLeagueCount, apLetter, readyCounts and 5 more | 21, 51, 62, 66, 368, 370, 372, 376, 383, 385 | open |
| 368 | `parts/14-auto-parlay/02-draw-leagues-all-04.js` | 54 | ensureFixtures, apToDay, discover, setErr, pullSaved, __ihParlaySuppressAutoload | 13, 48, 51, 86, 365, 367, 370, 372, 376, 385 | open |
| 369 | `parts/14-auto-parlay/02-draw-leagues-all.js` | 83 | digitsId, legOf, apAttachSportyBook, bestOfGame, dirOfCand, leagueTier, candKey | 72, 245, 363, 364, 370, 374, 377, 379, 385, 390 | open |
| 370 | `parts/14-auto-parlay/03-predict-one-now-02.js` | 100 | apFinishGame, apTrackedPicksFor, apMoved, fillReady, fillSoon, pendingFor, scopeGames | 199, 362, 363, 364, 365, 367, 368, 369, 372, 376 | open |
| 371 | `parts/14-auto-parlay/03-predict-one-now-03.js` | 18 | acquireWake, releaseWake, sigOfLines | 370, 376, 385 | open |
| 372 | `parts/14-auto-parlay/03-predict-one-now.js` | 100 | savedResultFor, noLines, predictOne, predictOneNow, __ihFixtureFetchP, __lastRunFinalPicks, __lastRunFixtureMeta, __ihAutoParlayRun | 21, 64, 71, 105, 143, 365, 367, 368, 370, 385 | open |
| 373 | `parts/14-auto-parlay/04-render-all-games-02.js` | 88 | render, markSeg, lineOf | 63, 340, 365, 374, 379, 542 | open |
| 374 | `parts/14-auto-parlay/04-render-all-games-03.js` | 83 | renderAllGames, _moved, apStoredHasH2HFail, candidates, addCandidate | 47, 52, 103, 146, 151, 161, 198, 226, 369, 370 | open |
| 375 | `parts/14-auto-parlay/04-render-all-games-04.js` | 68 | liveStatusRows, isLocked, row, makeSlipSnapshot | 65, 245, 340, 365, 367, 374, 378, 379, 380, 385 | open |
| 376 | `parts/14-auto-parlay/04-render-all-games.js` | 69 | sigChanged, recheckSaved, runLoop, pauseRun, counts, __ihAutoParlayRunning | 7, 62, 63, 340, 365, 367, 368, 370, 371, 385 | open |
| 377 | `parts/14-auto-parlay/05-book-slip-now-02.js` 🔒 | 95 | ihLinesAt, ihBookRows, ihBookmakerValidateLiveSelection, bookBaseUrl, legName, usedAlready, bookIdOf, movedHtmlOf and 8 more | 48, 64, 65, 66, 378, 380, 381, 382, 385, 541 | open |
| 378 | `parts/14-auto-parlay/05-book-slip-now-03.js` | 74 | splitIsCorrect, legLine, bindCopyBox, bookSlip, bookSlipNow, bkClean, BK | 66, 256, 365, 374, 375, 377, 379, 380, 381, 382 | open |
| 379 | `parts/14-auto-parlay/05-book-slip-now.js` | 78 | slipSnapshotKey, slipSel, renderBook, slipStats, parlayText | 245, 365, 366, 367, 369, 370, 375, 378, 380, 385 | open |
| 380 | `parts/14-auto-parlay/06-run-split-02.js` | 86 | rndLoad, rndSave, rndReset, multiKey, multiN, askGone, setMultiN, updateMultiHint and 11 more | 293, 367, 374, 375, 377, 378, 379, 381, 382, 386 | open |
| 381 | `parts/14-auto-parlay/06-run-split-03.js` | 62 | runSplit, runRandom | 66, 365, 374, 377, 378, 380, 382, 386, 530, 541 | open |
| 382 | `parts/14-auto-parlay/06-run-split.js` | 51 | bkLoad, codesLostHtml, bkSave, bkKeep, bkCut, bkAdd, bkReset, openGames and 2 more | 361, 367, 377, 378, 380, 381, 386, 536 | open |
| 383 | `parts/14-auto-parlay/07-bind-02.js` | 67 | openLeagues, closeLeagues, drawLeagues, setLeague, openPanel, apRefill, closePanel, clearAll and 2 more | 63, 66, 75, 204, 340, 362, 365, 367, 384, 385 | open |
| 384 | `parts/14-auto-parlay/07-bind-03.js` | 69 | bind, setLegs, setDay, seg | 365, 367, 370, 383, 542, 543 | open |
| 385 | `parts/14-auto-parlay/07-bind-04.js` | 93 | bindLeagueAZ, jump, go, init, __ihApShowAllRows, __ihParlaySuppressAutoload, IHAutoParlay | 340, 363, 367, 368, 369, 370, 376, 377, 379, 383 | open |
| 386 | `parts/14-auto-parlay/07-bind.js` | 49 | bindMulti, copyText, fallback | 14, 16, 45, 120, 165, 257, 260, 380, 381, 382 | open |
| 387 | `parts/14-auto-parlay/08-page-ap-modal-02.html` | 79 | #apMultiPanel, #apMultiTitle, #apMultiX, #apMultiLbl, #apMultiMinus, #apMultiN, #apMultiPlus, #apMultiGo and 23 more | 367, 528 | open |
| 388 | `parts/14-auto-parlay/08-page-ap-modal.html` | 88 | #apModal, #apHead, #apClose, #apToolbar, #apLegsMinus, #apLegs, #apLegsPlus, #apDayWrap and 21 more | 75 | open |
| 389 | `parts/14-auto-parlay/09-lock-rank-02.js` | 51 | tally, decide, choose, describe, LockRankV1 | 105, 114, 121, 130, 245, 319, 390, 528, 535 | open |
| 390 | `parts/14-auto-parlay/09-lock-rank.js` | 101 | gradeRank, outcome, prob, newStats, slot, addRow, buildStats, score and 3 more | 1, 41, 64, 114, 120, 245, 314, 319, 389, 528 | open |

## 15. Results by match and reports

| No. | File | Lines | What stands in it | Works with | Audit |
|---|---|---|---|---|---|
| 391 | `parts/15-results-and-reports/01-results-by-match-02.js` | 53 | allRows, oneEach, build, put, render | 327, 340, 367, 392, 394, 528, 532, 537, 543 | open |
| 392 | `parts/15-results-and-reports/01-results-by-match-03.js` | 54 | save, open, close, addButton, __rvRepaint, ResultsView, installResultsView | 64, 205, 340, 367, 391, 393, 394, 528, 532, 543 | open |
| 393 | `parts/15-results-and-reports/01-results-by-match-04.js` | 55 | niceLeague, margin, actualText, pickText, winPct, rows | 152, 153, 159, 163, 183, 199, 217, 226, 528, 543 | open |
| 394 | `parts/15-results-and-reports/01-results-by-match.js` | 56 | gradeScore, winOf, cmpPick, dayKey, dayLabel, badge, install | 66, 340, 346, 362, 367, 368, 370, 372, 391, 392 | open |

## 16. Debug

| No. | File | Lines | What stands in it | Works with | Audit |
|---|---|---|---|---|---|
| 395 | `parts/16-debug/01-early-debug.js` | 86 | earlyEngineDebug, replay, ihToDate12, ihFmt12Time, ihFmt12DateTime, IH_MON_SHORT, __IH_EARLY_DEBUG_QUEUE__, engineDebug | 19, 66, 160, 163, 180, 246, 247, 287, 293, 319 | open |
| 396 | `parts/16-debug/02-usage-refresh-02.js` 🔒 | 22 | hockeyIsEvent, hockeyFinalGoals | 41, 44, 47, 54, 57, 62, 94, 130, 374 | open |
| 397 | `parts/16-debug/02-usage-refresh.js` | 99 | reportSoftFailure, bumpIgnoredTransport, ihUsageFmt, ihUsageBadgeHtml, ihUsageRefresh, APP_BUILD_VERSION, STANDALONE_BUILD_MARKER, WORKER_URL and 7 more | 10, 14, 37, 66, 74, 98, 128, 141, 172, 400 | open |
| 398 | `parts/16-debug/03-tracker-debug.js` | 70 | isTrackerHealthView, trackerDebug, renderTrackerDebugPanel, ENGINE_DEBUG_LIMIT, g_engineDebugLog, g_trackerSaveFailureCount, g_fetchInputErrors | 18, 19, 20, 21, 66, 141, 159, 162, 170, 408 | open |
| 399 | `parts/16-debug/04-debug-panel-02.js` | 100 | clear, toggleFilter, copy | 395, 400, 402, 408 | open |
| 400 | `parts/16-debug/04-debug-panel-03.js` | 100 | _render, open, close | 346, 367, 385, 397, 399, 401, 404, 407, 427 | open |
| 401 | `parts/16-debug/04-debug-panel-04.js` | 97 | runTestFetch | 13, 15, 52, 66, 86, 149, 340, 395, 400, 402 | open |
| 402 | `parts/16-debug/04-debug-panel-05.js` | 17 |  | 399, 401 | open |
| 403 | `parts/16-debug/04-debug-panel.js` | 92 | renderEngineDebugPanel, esc, log, AFDB | 19, 131, 141, 159, 209 | open |
| 404 | `parts/16-debug/05-trigger-tracker-military-raid-02.js` | 84 | ihRdLimiter, raidLog, triggerTrackerMilitaryRaid, IH_RD_FETCH_POOL | 17, 20, 25, 74, 159, 173, 185, 190, 249, 340 | open |
| 405 | `parts/16-debug/05-trigger-tracker-military-raid-03.js` | 91 | getDebugSeverity, getDebugSeverityClass, prioritizeDebugLines | 19, 70, 216, 340, 386, 398, 412, 533, 541 | open |
| 406 | `parts/16-debug/05-trigger-tracker-military-raid-04.js` | 13 |  | 72 | open |
| 407 | `parts/16-debug/05-trigger-tracker-military-raid.js` | 88 | openEngineErrorDebug, applyGlobalEngineAlertState, triggerGlobalEngineAlert, ownAlarmText, ownAlarm, storageAlarmSolved, acknowledgeGlobalEngineAlert, AFDB and 1 more | 1, 19, 20, 70, 89, 112, 132, 140, 149, 162 | open |
| 408 | `parts/16-debug/06-is-ignored-engine-watch-line-02.js` | 78 | updateTrackerInsightsButton, copyTextToClipboard | 19, 24, 159, 160, 162, 200, 216, 398, 399, 407 | open |
| 409 | `parts/16-debug/06-is-ignored-engine-watch-line.js` | 76 | isIgnoredEngineWatchLine, getTrackerStateDebugScore, __IH_GLOBAL_REJECTION_LISTENER__ | 19, 66, 70, 74, 146, 190, 314, 386, 397, 398 | open |
| 410 | `parts/16-debug/07-render-health-dashboard-panel-02.js` | 91 | renderHealthDashboardPanel | 101, 131, 162, 183, 209, 335, 411, 412, 528 | open |
| 411 | `parts/16-debug/07-render-health-dashboard-panel-03.js` | 96 | ihSetTrackerSyncError, ihScheduleSyncRetry, g_ihTrackerSyncError, g_ihSyncRetryNeeded, g_ihSyncRetryAttempt, g_ihSyncRetryTimer | 131, 169, 170, 175, 180, 205, 256, 335, 395, 422 | open |
| 412 | `parts/16-debug/07-render-health-dashboard-panel.js` | 78 | getEngineHealthSnapshot, g_lastRenderedTrackerView, dated, recentDebugLines | 20, 40, 66, 101, 149, 209, 216, 321, 335, 340 | open |
| 413 | `parts/16-debug/08-compute-model-health-from-picks.js` | 58 | ihComputeModelHealthFromPicks, checkModelHealth | 29, 153, 250, 253, 412, 528 | open |

## 17. Phone app: messages, storage, refresh, cloud copy

| No. | File | Lines | What stands in it | Works with | Audit |
|---|---|---|---|---|---|
| 414 | `parts/17-phone-app/01-durable-storage-1-hydrate-02.js` | 93 | note, currentVal, flushDirty, flushDirtyNow, parse, mergeStores, trimmedCopy, scheduleBigWrites and 1 more | 415, 417, 419, 420, 530 | open |
| 415 | `parts/17-phone-app/01-durable-storage-1-hydrate-03.js` | 90 | writeBigLs, deleteBig, getBig, setBig, hydrate | 1, 8, 64, 66, 296, 414, 417, 419, 420, 421 | open |
| 416 | `parts/17-phone-app/01-durable-storage-1-hydrate-04.js` | 57 | askPersist, mirrorBatch, mirrorMeta, flushLedger, flushLedgerNow, deleteBatches, countLedger, written | 148, 149, 222, 256, 260, 262, 292, 417, 420, 421 | open |
| 417 | `parts/17-phone-app/01-durable-storage-1-hydrate.js` | 84 | ihDurableInstall, tombs, setTombs, addTomb, pendingDeletes, savePendingDeletes, skipKey, lsGet and 7 more | 5, 64, 414, 415, 416, 418, 419, 420, 421, 530 | open |
| 418 | `parts/17-phone-app/02-durable-storage-2-restore-from-input-02.js` | 85 | kvFile, exportIdbStores, importIdbStores, backupGo, dl, drainMainLedger, brokenPart, out and 5 more | 4, 45, 55, 64, 65, 66, 143, 361, 419, 421 | open |
| 419 | `parts/17-phone-app/02-durable-storage-2-restore-from-input-03.js` | 77 | restoreFromInput, broken, nLs | 64, 66, 99, 292, 322, 414, 415, 417, 418, 536 | open |
| 420 | `parts/17-phone-app/02-durable-storage-2-restore-from-input-04.js` | 27 | fmt, panelHtml, ihDurable | 8, 256, 261, 262, 321, 414, 415, 416, 417, 421 | open |
| 421 | `parts/17-phone-app/02-durable-storage-2-restore-from-input.js` | 99 | syncLedger, trackerNow, trackerWait, trackerBack, collectLs, buildBackup, setLastBackup, ledgerFollowUp and 2 more | 64, 66, 149, 156, 261, 415, 416, 417, 418, 420 | open |
| 422 | `parts/17-phone-app/03-tk3-push-delta-02.js` | 52 |  | 176, 177, 179, 180, 361, 398, 411, 423, 425 | open |
| 423 | `parts/17-phone-app/03-tk3-push-delta.js` | 96 | ihTk3ApplyAccepted, ihTk3PushDelta, day, c | 7, 148, 149, 158, 159, 169, 174, 176, 179, 180 | open |
| 424 | `parts/17-phone-app/04-fast-install-02.js` | 36 | tryApplyForSelectedFixture, savedPicks, current, __ihFastVerifySnap, ihFastRepredict | 86, 89, 112, 132, 133, 143, 199, 372, 425, 528 | open |
| 425 | `parts/17-phone-app/04-fast-install.js` | 101 | ihFastInstall, fieldEls, jclone, teamId, trimEvents, countList, startMsOf, norm and 8 more | 1, 11, 13, 20, 55, 132, 319, 424, 527, 528 | open |
| 426 | `parts/17-phone-app/05-refresh-fab.js` | 94 | clamp, vw, vh, place, saved, save, wait, refreshToNewest and 2 more | 33, 66, 340, 419, 533, 536 | open |
| 427 | `parts/17-phone-app/06-app-notify-02.js` | 72 | recipe, watchItem, sendWatch, panel, appNotifyPanel | 340, 342, 400, 428, 528, 532, 539 | open |
| 428 | `parts/17-phone-app/06-app-notify.js` | 101 | cfg, saveCfg, txt, perm, swReg, show, api, keyBytes and 14 more | 20, 64, 66, 149, 204, 245, 256, 427, 530, 541 | open |
| 429 | `parts/17-phone-app/07-app-fullbleed.js` | 33 | solid, bgOf, overlayAt, check, soon, start | 7, 533 | open |
| 430 | `parts/17-phone-app/08-refresh-on-open-02.js` | 17 | __refreshOnOpen | 66, 100, 431, 530 | open |
| 431 | `parts/17-phone-app/08-refresh-on-open.js` | 100 | touched, busy, held, offer, typing, reloadOnce, askWorker, check | 66, 100, 159, 259, 293, 294, 314, 340, 532, 563 | open |

## 18. Look: colours, sizes, places

| No. | File | Lines | What stands in it | Works with | Audit |
|---|---|---|---|---|---|
| 432 | `parts/18-look/01-critical-lock.css` | 11 |  | 66 | open |
| 433 | `parts/18-look/02-engine-1-ffffff-dark-mode-02.css` | 96 |  | 33, 528, 543 | open |
| 434 | `parts/18-look/02-engine-1-ffffff-dark-mode-03.css` | 77 |  | 66, 256, 367 | open |
| 435 | `parts/18-look/02-engine-1-ffffff-dark-mode-04.css` | 101 |  | 66, 340, 367, 543 | open |
| 436 | `parts/18-look/02-engine-1-ffffff-dark-mode.css` | 66 |  | 543 | open |
| 437 | `parts/18-look/03-engine-2-dark-mode-section-02.css` | 98 |  | 528 | open |
| 438 | `parts/18-look/03-engine-2-dark-mode-section-03.css` | 100 |  | 340, 533 | open |
| 439 | `parts/18-look/03-engine-2-dark-mode-section-04.css` | 46 |  |  | open |
| 440 | `parts/18-look/03-engine-2-dark-mode-section.css` | 97 |  | 528, 530, 543 | open |
| 441 | `parts/18-look/04-engine-3-tracked-picks-table-dark-mode-02.css` | 97 |  | 340, 541 | open |
| 442 | `parts/18-look/04-engine-3-tracked-picks-table-dark-mode-03.css` | 89 |  | 340 | open |
| 443 | `parts/18-look/04-engine-3-tracked-picks-table-dark-mode-04.css` | 56 |  | 533, 563 | open |
| 444 | `parts/18-look/04-engine-3-tracked-picks-table-dark-mode.css` | 98 |  |  | open |
| 445 | `parts/18-look/05-engine-4-engine-alert-manual-settle-card-02.css` | 89 |  | 66, 340 | open |
| 446 | `parts/18-look/05-engine-4-engine-alert-manual-settle-card-03.css` | 95 |  |  | open |
| 447 | `parts/18-look/05-engine-4-engine-alert-manual-settle-card-04.css` | 65 |  | 340 | open |
| 448 | `parts/18-look/05-engine-4-engine-alert-manual-settle-card.css` | 91 |  | 245, 533, 541 | open |
| 449 | `parts/18-look/06-engine-5-tracker-analytics-table-tracker-gods-eye-02.css` | 100 |  | 367, 541 | open |
| 450 | `parts/18-look/06-engine-5-tracker-analytics-table-tracker-gods-eye-03.css` | 97 |  | 64 | open |
| 451 | `parts/18-look/06-engine-5-tracker-analytics-table-tracker-gods-eye-04.css` | 55 |  | 367 | open |
| 452 | `parts/18-look/06-engine-5-tracker-analytics-table-tracker-gods-eye.css` | 91 |  | 367 | open |
| 453 | `parts/18-look/07-engine-6-tracked-picks-table-tracker-panel-02.css` | 97 |  | 367 | open |
| 454 | `parts/18-look/07-engine-6-tracked-picks-table-tracker-panel-03.css` | 67 |  | 367, 541 | open |
| 455 | `parts/18-look/07-engine-6-tracked-picks-table-tracker-panel-04.css` | 94 |  | 541 | open |
| 456 | `parts/18-look/07-engine-6-tracked-picks-table-tracker-panel.css` | 95 |  | 367 | open |
| 457 | `parts/18-look/08-theme.js` | 17 |  | 532, 543 | open |
| 458 | `parts/18-look/09-edge-lab.css` | 61 |  | 336, 367 | open |
| 459 | `parts/18-look/10-league-picker.css` | 37 |  | 541 | open |
| 460 | `parts/18-look/11-auto-parlay-02.css` | 99 |  | 340, 346, 367 | open |
| 461 | `parts/18-look/11-auto-parlay-03.css` | 97 |  |  | open |
| 462 | `parts/18-look/11-auto-parlay-04.css` | 77 |  | 340, 346, 367, 541 | open |
| 463 | `parts/18-look/11-auto-parlay.css` | 88 |  | 340, 346, 367 | open |
| 464 | `parts/18-look/12-glance.css` | 11 |  | 343, 367, 541 | open |
| 465 | `parts/18-look/13-copy-confirm.js` | 12 |  |  | open |
| 466 | `parts/18-look/14-tracker-fullscreen.css` | 30 |  | 256, 528 | open |
| 467 | `parts/18-look/15-touch-area.css` | 27 |  | 256, 532 | open |

## 19. Server

| No. | File | Lines | What stands in it | Works with | Audit |
|---|---|---|---|---|---|
| 468 | `parts/ORDER-new-worker.js` | 54 |  | 327, 533 | open |
| 469 | `parts/19-server/01-sb-settle-batch-candidate-02.js` | 72 | sbSettleListRecent, sbSettlePickScanIds, sbSettleRetryLater, sbSoundState, sbRepSoundState, sbSettleSoundState, sbSettleBatchCandidate, sbClassifyUpstream | 64, 65, 350, 419, 470, 472, 475, 476, 477, 478 | open |
| 470 | `parts/19-server/01-sb-settle-batch-candidate.js` | 95 | sbSettleNewState, sbSettleGame, sbSettleWholeScore, sbSettleSameGame, sbSettleStillOpen, SB_GATE_NAME, SB_USER_MAX_WAIT_MS, SB_REPAIR_VERSION and 39 more | 64, 469, 471, 472, 473, 475, 476, 477, 478, 479 | open |
| 471 | `parts/19-server/02-ice-hockey-gate-1-repair-tick-02.js` | 101 |  | 64, 470, 474, 481, 533 | open |
| 472 | `parts/19-server/02-ice-hockey-gate-1-repair-tick-03.js` | 101 |  | 64, 65, 350, 390, 469, 470, 479, 481, 497, 501 | open |
| 473 | `parts/19-server/02-ice-hockey-gate-1-repair-tick-04.js` | 44 |  | 66, 350, 390, 419, 470, 474, 497 | open |
| 474 | `parts/19-server/02-ice-hockey-gate-1-repair-tick.js` | 101 | IceHockeyGate | 66, 327, 470, 471, 472, 473, 475, 476, 477, 504 | open |
| 475 | `parts/19-server/03-ice-hockey-gate-2-settle-scan-step-02.js` | 59 |  | 350, 374, 469, 470, 474, 497 | open |
| 476 | `parts/19-server/03-ice-hockey-gate-2-settle-scan-step-03.js` | 92 |  | 64, 66, 350, 418, 469, 470, 474, 497, 528, 533 | open |
| 477 | `parts/19-server/03-ice-hockey-gate-2-settle-scan-step-04.js` | 59 |  | 66, 340, 390, 469, 470, 474, 501, 533 | open |
| 478 | `parts/19-server/03-ice-hockey-gate-2-settle-scan-step.js` | 71 |  | 64, 469, 470, 474, 497, 530, 533 | open |
| 479 | `parts/19-server/04-sb-shared-gate-fetch-02.js` 🔒 | 91 | sbRepRepairBatch, sbRepListIds, sbGateStub, sbGateCall, SB_SHARED_PLACE | 41, 65, 66, 350, 418, 470, 472, 480, 481, 528 | open |
| 480 | `parts/19-server/04-sb-shared-gate-fetch-03.js` 🔒 | 88 | sbSharedGateFetch, sbSharedGateStatus, sbGateFetch, SB_SHARED_BASE, BB_SPORTY_CORS, SB_UP_TIMEOUT_MS, SB_BOOK_TIMEOUT_MS, SB_LIST_FRESH_MS and 3 more | 48, 66, 74, 469, 470, 479, 482, 484, 511, 519 | open |
| 481 | `parts/19-server/04-sb-shared-gate-fetch.js` | 94 | sbRepNewState, sbRepNormLg, sbRepTeamKey, sbRepShardAddGame, sbRepAddBatchGames, sbRepRecomputeForm, sbRepDelta | 64, 65, 425, 470, 471, 472, 479, 528 | open |
| 482 | `parts/19-server/05-sporty-book-route-02.js` | 85 | bbSportyBookRoute, bbSportyBookingRoute, sbReqId, SB_BOOKING_URL | 66, 418, 470, 480, 483, 484, 488, 514 | open |
| 483 | `parts/19-server/05-sporty-book-route.js` | 77 | sbCacheHeaders, sbTimingHeaders, bbSportyJson, bbBookJson, bbBookReason, bbBookField, SB_BOOK_URL, MAX_BOOK_SELECTIONS | 64, 66, 67, 256, 480, 482, 484, 485, 488, 514 | open |
| 484 | `parts/19-server/06-cache-status.js` | 69 | sbDiag, sbCacheStatusRoute | 66, 67, 480, 482, 483, 488 | open |
| 485 | `parts/19-server/07-book-games.js` | 81 | ihBookAsk, ihGames, ihGameEvent, ihGamesList, ihPageMarkets, ihSportyGame, ihGameLines, ihLinesOne and 4 more | 62, 65, 67, 74, 256, 483, 488, 509, 514, 515 | open |
| 486 | `parts/19-server/08-events-batch-route-02.js` | 97 | tk3ChunkMeta, tk3StatsFromManifest, tk3EmptyManifest, tk3Lean, r2KvAdapter, TK3_FIRST_WRITE_WILDCARD, TRACKER_STATE_PREFIX, CORS_HEADERS and 3 more | 340, 487, 490, 494, 496, 497, 498, 503, 508, 517 | open |
| 487 | `parts/19-server/08-events-batch-route-03.js` | 61 | jsonResponse, textResponse, cloneDefaultTrackerState, sanitizeTrackerUser, getTrackerStateKey, normalizeTeamName, trackedLine, normalizeModelVersion and 1 more | 486, 490, 492, 494, 497, 498, 506, 508, 517, 519 | open |
| 488 | `parts/19-server/08-events-batch-route.js` 🔒 | 94 | liveJson, bbSportyRoute, tk3Key, tk3RealDay, tk3Day, tk3IsSettled, tk3PickKey, tk3Stamp and 7 more | 340, 425, 480, 482, 483, 485, 490, 493, 496, 519 | open |
| 489 | `parts/19-server/09-tk3-handle-get-02.js` | 82 | mergeTrackerArchivedPicks, rebuildTrackerStatsForState, normalizeTrackerState, mergeTrackerStates, isTrackerStateMeaningfullyEmpty | 340, 425, 492, 536 | open |
| 490 | `parts/19-server/09-tk3-handle-get-03.js` | 98 | writeTrackerState, tk3Text, tk3Err, tk3HasV2, tk3IdList, tk3Whole, tk3HandleGet, TK3_RMW_ATTEMPTS and 7 more | 419, 486, 487, 488, 491, 492, 493, 494, 496, 519 | open |
| 491 | `parts/19-server/09-tk3-handle-get-04.js` | 30 | tk3HandleDelta | 488, 490, 496, 519 | open |
| 492 | `parts/19-server/09-tk3-handle-get.js` | 98 | makeTrackedSignature, ensureTrackedPickKeys, getTrackerPickStamp, getTrackerStateUpdatedAtMs, isBetterLineForSide, makeTrackerActiveMergeKey, choosePreferredActivePick, mergeTrackerActivePicks | 340, 364, 425, 487, 489, 490, 528 | open |
| 493 | `parts/19-server/10-tk3-delta-attempt-02.js` | 100 |  | 486, 488, 490, 530 | open |
| 494 | `parts/19-server/10-tk3-delta-attempt-03.js` | 101 | tk3LegacyGet | 66, 486, 487, 488, 490, 517 | open |
| 495 | `parts/19-server/10-tk3-delta-attempt-04.js` | 7 |  | 490 | open |
| 496 | `parts/19-server/10-tk3-delta-attempt.js` | 101 | tk3DeltaAttempt | 416, 419, 425, 486, 488, 490, 491 | open |
| 497 | `parts/19-server/11-learn-route-02.js` 🔒 | 54 | ihRatingsRoute, ihAdvRoute, learnJson, LEARN_V1_PREFIX, LEARN_BATCH_ID_RE, LEARN_POST_MAX_BYTES | 67, 74, 350, 472, 475, 486, 498, 499, 500, 519 | open |
| 498 | `parts/19-server/11-learn-route-03.js` | 92 | learnParseJsonCap, learnTombsLoad, learnTombsAdd, readSlip, bytesOf, learnListBatchIds, learnFetchRows, ihEvidenceBaseRoute and 6 more | 245, 256, 367, 486, 487, 497, 499, 501, 503, 514 | open |
| 499 | `parts/19-server/11-learn-route-04.js` | 84 | ihShadowAsks, ihLearnShadow, ihLearnRoute | 65, 245, 361, 486, 487, 490, 497, 498, 501, 519 | open |
| 500 | `parts/19-server/11-learn-route.js` 🔒 | 73 | sbSrGetCacheKey, getAllowedProxyConfig, ihAdvNum, ihAdvSlim, ihAdvRetireTick, SB_SRGET_TTL_MS, SB_SRGET_HISTORY_TTL_MS, SB_SRGET_KEY_PREFIX and 3 more | 72, 115, 350, 416, 497, 517, 519, 528 | open |
| 501 | `parts/19-server/12-evidence-route-02.js` | 87 | bbMaintTimingSafeEq, bbAdminTokenOk, bbAdminAuth, bbMaintParseFlagText, bbMaintRead, bbMaintBlockedPayload, bbMaintBlockedResponse, bbMaintGate and 4 more | 66, 72, 350, 416, 472, 477, 486, 502, 503, 506 | open |
| 502 | `parts/19-server/12-evidence-route-03.js` | 95 | bbMaintRoute, bbInventoryNamespaceOf, bbRedactKeyForViewer, bbInventoryClassify, bbInventorySummarize, bbInventoryListAll | 66, 340, 350, 361, 487, 501, 506, 519 | open |
| 503 | `parts/19-server/12-evidence-route.js` | 74 | bbEvidenceRoute, BB_EVIDENCE_PREFIX, BB_EVIDENCE_MAX_BYTES | 486, 487, 490, 497, 498, 501, 519, 536 | open |
| 504 | `parts/19-server/13-inventory-route-02.js` | 99 | bbLegacyTrackerKey, bbIsLegacyTracker, bbPurgePrefixes, bbPurgeListAll, bbLockSha256Hex, bbLockHmacHex, bbLockSameHex, ihLockSecret and 15 more | 350, 474, 505, 506, 507, 508, 510, 530, 563 | open |
| 505 | `parts/19-server/13-inventory-route-03.js` | 85 | ihLockGate, ihFastPicks, ihFastFormula, ihFastValid, ihFastPrune, ihFastKey, ihReadJson, ihFastGet and 6 more | 66, 67, 74, 416, 485, 487, 504, 510, 519, 530 | open |
| 506 | `parts/19-server/13-inventory-route.js` | 50 | bbInventoryRoute | 66, 327, 350, 479, 487, 501, 502, 504, 519, 533 | open |
| 507 | `parts/19-server/14-lock-route-02.js` | 63 | bbLockRoute | 256, 487, 504, 510, 519, 530, 532, 563 | open |
| 508 | `parts/19-server/14-lock-route-03.js` | 49 | bbPurgeV1Route | 66, 486, 487, 501, 504, 519 | open |
| 509 | `parts/19-server/14-lock-route-04.js` 🔒 | 58 | ihsListPath, ihsBlocked, ihsNum, ihsMarket, ihsFlagMain, ihsEvent, ihsTours, ihsRawCount and 4 more | 62, 65, 485, 511, 513 | open |
| 510 | `parts/19-server/14-lock-route.js` | 53 | ihFastRoute, shortText | 256, 486, 487, 504, 505, 507, 519, 528, 530, 536 | open |
| 511 | `parts/19-server/15-ihs-refresh-02.js` 🔒 | 68 | ihsRefresh, ihsRead, ihsStatusRoute, SRM_STOP | 63, 66, 416, 419, 480, 483, 485, 509, 513, 519 | open |
| 512 | `parts/19-server/15-ihs-refresh-03.js` 🔒 | 100 | srmNorm, srmWomen, srmYouth, srmReserve, srmToks, srmSim, srmLike, srmTeamScore and 4 more | 367, 419, 511, 515, 517, 528 | open |
| 513 | `parts/19-server/15-ihs-refresh.js` 🔒 | 65 | ihsMerge, ihsMergeSoon, ihsNextPage, ihsOldest, ihsDue, ihsBucket, ihsFiles | 62, 65, 335, 485, 509, 511 | open |
| 514 | `parts/19-server/16-book-translated-02.js` 🔒 | 39 | ihBookTranslated, ihsReadAt | 256, 480, 482, 483, 485, 488, 498, 515, 530 | open |
| 515 | `parts/19-server/16-book-translated.js` 🔒 | 70 | sridCompact, sridDay, sridResolve, srIdNum, sridMapLoad, sridMapGet, SRID_PREFIX, SRID_SPORT and 3 more | 470, 485, 505, 512, 514 | open |
| 516 | `parts/19-server/17-own-pages.js` | 9 | ihOwnPagesOnly, IH_OWN_PAGE_RE | 519, 530 | open |
| 517 | `parts/19-server/18-worker-v3-default-02.js` | 92 | APP_MIRROR_ORIGIN | 66, 74, 486, 487, 488, 490, 494, 500, 501, 512 | open |
| 518 | `parts/19-server/18-worker-v3-default-03.js` | 61 | appMirrorRoute, pushBucket, pushB64u, pushUnb64u, pushCat, pushHmac, pushLoad, pushChange and 8 more | 74, 256, 338, 517, 519, 520, 521, 522 | open |
| 519 | `parts/19-server/18-worker-v3-default.js` | 96 | worker_v3_default | 66, 480, 487, 488, 490, 497, 505, 511, 520, 521 | open |
| 520 | `parts/19-server/19-push-route-02.js` | 87 | pushVerdict, pushWatchTick, pushCleanSub, pushRenew | 64, 66, 239, 416, 518, 519, 521, 522 | open |
| 521 | `parts/19-server/19-push-route-03.js` | 43 | pushRoute, IH_PUSH_CFG | 518, 519, 520, 522, 541 | open |
| 522 | `parts/19-server/19-push-route.js` | 99 | pushPairOk, pushPairWorks, pushVapid, pushJwt, pushEncrypt, pushSendOne, pushSendAll, pushSettledMessage and 4 more | 70, 74, 416, 419, 518, 520, 521 | open |

## 20. Files that all six engines share

| No. | File | Lines | What stands in it | Works with | Audit |
|---|---|---|---|---|---|
| 523 | `shared/absences.js` | 38 | pull, ready, id, find, ABSENCES_CFG, engineAbsences | 1, 66, 114, 143, 332, 530, 536 | open |
| 524 | `shared/brain-watch.js` | 36 | pull, rows, BRAIN_WATCH_CFG, engineBrain | 1, 66, 256, 309, 529, 530 | open |
| 525 | `shared/data-quality.js` | 25 | make, count, pack, level, why, html, DataQuality | 143, 338, 364, 375 | open |
| 526 | `shared/decided.js` | 65 | num, grade, sure, forget, again, wait, game, Decided | 64, 184, 220, 235, 245, 528, 541 | open |
| 527 | `shared/games-used.js` | 51 | day, last, apart, rest, playedSince, season, recent, label and 7 more | 41, 46, 49, 51, 55, 57, 99, 130, 425, 528 | open |
| 528 | `shared/ih-formula.js` | 175 | mean, pmf, convolve, overUnder, one, league, add, pulled and 16 more | 41, 105, 116, 556, 557, 577, 579, 587, 590, 591 | open |
| 529 | `shared/learner-honest.js` | 22 | last, lines, html, brain, LearnerHonest | 343, 524 | open |
| 530 | `shared/line-watch.js` | 209 | hard, half, noWhole, judge, open, stand, text, firstOf and 31 more | 2, 199, 222, 370, 428, 470, 505, 507, 536, 541 | open |
| 531 | `shared/look.css` | 87 |  | 33, 66, 256, 340, 367, 541 | open |
| 532 | `shared/look.js` | 253 | $, esc, get, put, chosen, phoneDark, isDark, mark and 42 more | 1, 37, 39, 40, 66, 82, 89, 431, 533, 563 | open |
| 533 | `shared/match-list.js` | 60 | games, head, loading, known, row, draw, settle, choose and 4 more | 1, 9, 21, 39, 55, 56, 89, 99, 105, 532 | open |
| 534 | `shared/match-open.js` | 64 | name, link, say, wait, open, choose, dayOf, start and 1 more | 21, 66, 202, 256, 375, 385, 528, 530, 532 | open |
| 535 | `shared/one-rule.js` | 58 | num, need, count, form, agree, reach, hard, paint and 2 more | 103, 105, 191, 199, 245, 256, 321, 362, 364, 528 | open |
| 536 | `shared/phone-room.js` | 169 | open, rows, missing, noted, read, newest, mark, write and 11 more | 1, 46, 58, 64, 66, 89, 92, 95, 419, 530 | open |
| 537 | `shared/price-receipt.js` | 50 | num, price, text, has, book, scope, side, why and 12 more | 1, 64, 65, 72, 75, 104, 143, 193, 205, 245 | open |
| 538 | `shared/price-rule.js` | 30 | price, shut, least, stops, key, list, of, PriceRule | 65, 72, 104, 143, 245, 271, 340, 364, 372, 377 | open |
| 539 | `shared/push-all.js` | 51 | get, put, bytes, pathOf, own, awake, note, ask and 4 more | 340, 427, 428, 530, 532 | open |
| 540 | `shared/raid.js` | 75 | watch, end, say, wait, run, each, fetch, __fetchLimit and 1 more | 66, 256, 404, 543 | open |
| 541 | `shared/slip-book.js` | 159 | refused, no, say, why, noAnswer, keyOf, idOf, lineIn and 13 more | 40, 63, 65, 66, 98, 231, 232, 377, 428, 530 | open |
| 542 | `shared/slip-mix.js` | 54 | num, ev, allows, worth, pick, table, take, said and 5 more | 75, 245, 313, 362, 373, 374, 375, 384, 528, 530 | open |
| 543 | `shared/table-view.js` | 88 | shown, num, edge, hcp, team, hcpPick, side, margin and 15 more | 121, 152, 154, 155, 163, 168, 181, 198, 202, 205 | open |

## 21. Server: its other files

| No. | File | Lines | What stands in it | Works with | Audit |
|---|---|---|---|---|---|
| 544 | `worker/aim.js` 🔒 | 29 | soonAnswer, soonTell, H, SOON, hoursOf, soonPath, soonMay, soonNext and 2 more | 573 | open |
| 545 | `worker/book-lines.js` | 61 | sportyCopy, mainKey, market, joinLines, joinGames, TIE_MS, boxOf, group and 1 more | 549, 550 | open |
| 546 | `worker/books-01.js` | 97 | keep, bangbetPrices, bangbetGames, superbetPrices, superbetGames, ask, nextGames, MIN and 14 more | 547, 548, 549, 550 | open |
| 547 | `worker/books-02.js` | 103 | round, store, booksMeta, booksNow, booksTick, booksLast, booksRead, booksHealth and 4 more | 546, 548, 549, 550 | open |
| 548 | `worker/books-03.js` | 29 | shadowPrice, shadowPrices, shadowTell | 546, 547, 549, 550 | open |
| 549 | `worker/books-sport.js` | 15 | OU, PREFIX, AHEAD_H, MARKETS, NAMES, SPORT_NAME, FULL, SUPER and 1 more | 545, 546, 547, 548, 567 | open |
| 550 | `worker/books.js` | 5 |  | 545, 546, 547, 548, 569, 571, 577 | open |
| 551 | `worker/lines-sport.js` | 15 | PREFIX, BLOCKED, SPORTY, SIDED, ENDED, OLD | 552, 568, 569, 571, 577, 593, 597, 604 | open |
| 552 | `worker/lines.js` | 21 | linesPage, linesBooks, JSON_TYPE, piece, whole, BOOK_SRC | 551 | open |

## 22. App: service worker and small pages

| No. | File | Lines | What stands in it | Works with | Audit |
|---|---|---|---|---|---|
| 553 | `sw-app.js` | 143 | mine, relPath, keyOf, timed, savedCopy, isHome, sameBytes, roomLeft and 15 more |  | open |

## 23. Jobs and tools that run on GitHub

| No. | File | Lines | What stands in it | Works with | Audit |
|---|---|---|---|---|---|
| 554 | `tools/again.mjs` | 35 | again, known, load, RULE, FIXED_AT_MS, MARKETS | 570, 604 | open |
| 555 | `tools/audit.mjs` | 70 | files, links, paths, map, front, at, SUBJECTS, PATHS and 4 more | 559 | open |
| 556 | `tools/backtest-core.mjs` | 67 | judge, calls, inputs, replay, MARKETS, LONG, WAYS, K and 2 more | 528, 557, 579, 582, 586, 587, 588, 589, 590, 591 | open |
| 557 | `tools/backtest-job.mjs` | 38 | beats, run, r4 | 528, 556, 585, 587, 596, 598, 607 | open |
| 558 | `tools/brain-open.mjs` | 44 | ROOT, odd, store, me, key, ssh, there, closed and 1 more | 585, 608, 609 | open |
| 559 | `tools/build.mjs` | 38 | pieces, lost, where, ROOT, read, targets, bodyOf, build | 555, 607, 608, 609, 610, 611, 612, 613 | open |
| 560 | `tools/cf-guard.py` | 33 |  | 613 | open |
| 561 | `tools/clock-jobs.mjs` | 4 | HOUR, JOBS | 562, 607 | open |
| 562 | `tools/clock.mjs` | 23 | late, main | 561, 609, 613 | open |
| 563 | `tools/engine-lock.client.js` | 173 | load, tok, save, clearTok, until, newer, open, css and 24 more | 1, 2, 34, 45, 94, 144, 221, 431, 530, 532 | open |
| 564 | `tools/ev-lab.mjs` | 62 | fairOf, bothPrices, measure, sum, lab, tellLab, LEVELS, BOOK_MARKS and 5 more | 577 | open |
| 565 | `tools/every-ten.mjs` | 19 | loop, EVERY_S, nextAt, run | 613 | open |
| 566 | `tools/honest-core.mjs` | 61 | honestAt, solve, walk, mean, score, report, table, RULE and 7 more | 577 | open |
| 567 | `tools/lines-check.mjs` | 39 | unpacked, gameOf, table, run, num, eventsIn | 549, 607 | open |
| 568 | `tools/lines-core-01.mjs` | 101 | sportyRow, sportyMarkets, packSporty, packBook, packScores, fairLine, look, turn and 12 more | 551, 569, 570 | open |
| 569 | `tools/lines-core-02.mjs` | 62 | loadDay, gameAt, addLines, foldPiece, coverage, pieceCount, countPiece, ENDED | 550, 551, 568, 570 | open |
| 570 | `tools/lines-core.mjs` | 4 |  | 554, 568, 569, 571 | open |
| 571 | `tools/lines-job.mjs` | 52 | trouble, readScores, main, HOUR, scoreDays | 550, 551, 570, 573, 585, 607, 609 | open |
| 572 | `tools/lines-lab.mjs` | 29 | trust, measure, lg, fair, cell, tell | 579 | open |
| 573 | `tools/lines-names.mjs` | 7 | sportyHealth | 544, 571 | open |
| 574 | `tools/lock-inputs.mjs` 🔒 | 30 | read, lockedFiles, unread, check, root, sha, skip |  | open |
| 575 | `tools/locked-notes.mjs` | 63 | check, markdown, ROOT, at, load, bare, bareOf | 606 | open |
| 576 | `tools/money-core.mjs` | 46 | priceAt, moneyOf, priceRule, readDays, MONEY_DAYS, BOOK_MARKS, dayOf, paidFor and 3 more | 577 | open |
| 577 | `tools/own-job.mjs` | 58 | chanceOf, betsOf, late, shadowOf, run, MK, num, firstWon and 1 more | 528, 550, 551, 564, 566, 576, 585, 587, 590, 592 | open |
| 578 | `tools/past-lines-ask.mjs` | 7 | source | 579, 582 | open |
| 579 | `tools/past-lines-job.mjs` | 33 | betsAt, games, run, NHL, totals, won, clean | 528, 556, 572, 578, 580, 585, 587, 598, 602, 607 | open |
| 580 | `tools/past-lines.mjs` | 60 | side, rowOf, readLines, listed, readGames, joinGames, CORE, num and 8 more | 579, 582, 584, 602 | open |
| 581 | `tools/players-core.mjs` | 56 | squad, missing, absences, fit, judge, tonight, plays, marked and 6 more | 582 | open |
| 582 | `tools/players-job.mjs` | 36 | run, r4, looksOf | 556, 578, 580, 581, 583, 584, 585, 607, 609 | open |
| 583 | `tools/players-read.mjs` | 19 | minutes, readBox, readOut, readBoxes, SITE, column | 582, 584 | open |
| 584 | `tools/players-sport.mjs` | 14 | misses, STEP, LEAGUES, readTeam, appRows | 580, 582, 583, 587, 598 | open |
| 585 | `tools/r2-store.mjs` | 26 | openStore | 557, 558, 571, 577, 579, 582, 586, 588, 589, 590 | open |
| 586 | `tools/ratings-bench.mjs` | 32 | bench, run, all, TRY, HOW, cfg | 556, 585, 587, 598, 607 | open |
| 587 | `tools/ratings-core.mjs` | 77 | prepare, track, blend, trackParts, follow, TOTAL, SPORT, LEVEL and 3 more | 528, 556, 557, 577, 579, 584, 586, 588, 589, 590 | open |
| 588 | `tools/ratings-facts.mjs` | 42 | addRow, addFit, solve, collect, run, FACTS, newFit, missOf | 556, 585, 587, 598, 607 | open |
| 589 | `tools/ratings-fit.mjs` | 63 | rowsOf, scoreOf, lossOf, table, run, W, goals, pois and 1 more | 556, 585, 587, 598, 607 | open |
| 590 | `tools/ratings-job.mjs` | 53 | rateSince, rateNext, run, beside, ID, DAY, ready, rowOf and 2 more | 528, 556, 577, 585, 587, 596, 598, 607 | open |
| 591 | `tools/ratings-shape.mjs` | 38 | shape, run, M, lg, split, KAPPA, join | 528, 556, 585, 587, 598, 607 | open |
| 592 | `tools/record-core.mjs` | 36 | betOf, wonAt, oddsAt, newest, sum, KINDS, num, pct and 1 more | 577, 593 | open |
| 593 | `tools/record-job.mjs` | 32 | readPicks, readGames, run, user | 551, 577, 585, 592, 607 | open |
| 594 | `tools/room.mjs` | 25 | folderOf, folders, requests, run, DAY | 585, 607 | open |
| 595 | `tools/run-end.js` | 25 | runFault, endRun, watchOwn, FEW | 604 | open |
| 596 | `tools/scoreboard.mjs` | 38 | addCells, scoreboard, readCells, call, z, newCells, STEPS, newCalls and 2 more | 556, 557, 590 | open |
| 597 | `tools/season-fill.mjs` | 50 | onDay, daysToAsk, toRead, runFill, maxOf, minutesOf, arg | 551, 585, 598, 607 | open |
| 598 | `tools/season-store.mjs` | 92 | packGame, packNext, source, readSeason, rivals, olderSeasons, fill, SS_PREFIX and 2 more | 557, 577, 579, 584, 586, 588, 589, 590, 591, 597 | open |
| 599 | `tools/settings-core-01.mjs` | 101 | solve, fit, miss2, walk, row, sums, choose, holds and 17 more | 600, 601 | open |
| 600 | `tools/settings-core-02.mjs` | 61 | rules, prove, shut, addTo, tellSettings, tellChoice, tellProof, tellRules and 4 more | 599, 601 | open |
| 601 | `tools/settings-core.mjs` | 4 |  | 599, 600, 603 | open |
| 602 | `tools/settings-job.mjs` | 20 | bring, pair, load, plan | 556, 579, 580, 587, 598, 603, 607 | open |
| 603 | `tools/settings-run.mjs` | 24 | thread, main | 585, 601, 602 | open |
| 604 | `tools/shadow-run.js` | 253 | dryOf, serve, http, fetch, numberOf, ROOT, HORIZON_H, untilOf and 9 more | 551, 554, 585, 595, 612, 613 | open |
| 605 | `tools/slate-report.mjs` | 35 | reasonOf, summary, tell, FAULT, day, list | 613 | open |
| 606 | `tools/split-text.mjs` | 26 | readSplit, ROOT | 575 | open |

## 24. Timers on GitHub

| No. | File | Lines | What stands in it | Works with | Audit |
|---|---|---|---|---|---|
| 607 | `.github/workflows/backtest.yml` | 100 |  | 557, 559, 561, 567, 571, 577, 579, 582, 586, 588 | open |
| 608 | `.github/workflows/brain.yml` | 38 |  | 558, 559 | open |
| 609 | `.github/workflows/clock.yml` | 83 |  | 558, 559, 562, 571, 582 | open |
| 610 | `.github/workflows/deploy-worker.yml` | 160 |  | 559 | open |
| 611 | `.github/workflows/locked-inputs.yml` | 19 |  | 559 | open |
| 612 | `.github/workflows/page-tests.yml` | 208 |  | 559, 604 | open |
| 613 | `.github/workflows/shadow-run.yml` | 95 |  | 559, 560, 562, 565, 604, 605 | open |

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
