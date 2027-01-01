# task-graph plugin: own-write marking for the shared settings writer, a real unload, and wiring pins (follow-up on #15)

#graph
Found by the #15 guard review (2026-12-27); all pre-existing, none blocks #15's merge.
## Problem
- `PorpoisePlugin.saveSettings()` (src/main.ts:50-52) writes the WHOLE data.json from its startup copy of the settings, clobbering the task-graph keys the nested TaskGraphPlugin wrote since (the two Plugin instances share one file). With #15's watcher that stale on-disk state now gets applied in-session within 5 s instead of only after a restart.
- `PorpoisePlugin.onunload()` (src/main.ts:41-43) calls the nested instance's `onunload()` hook instead of `Component.unload()`, so the task-graph plugin's registered intervals and vault events (GitHub poll, vault events, the 5 s cache tick) are never cleared on plugin disable - a post-disable external change still reloads settings and rewrites task-cache.json.
- Two pin gaps in test/cache-watch.test.ts: no test ticks again after a reported change (dropping the digest advance at cacheWatch.ts:60 - a permanent 5 s reload loop - survives the suite), and the main.ts wiring (registerInterval + both addWatch, beginOwnWrite/recordOwnWrite inside both SaveQueue closures, `saveData(` only inside writeSettings) has no source-grep pin.
## Strategy
- route the shared settings writer through a marked writer (e.g. expose `TaskGraphPlugin.writeSharedData(write: () => Promise<void>)` wrapping beginOwnWrite/recordOwnWrite) or share ONE settings object between the two plugin instances
- unload the nested plugin through the Component lifecycle (`this.taskGraphPlugin.unload()` or addChild)
- tests-only: the one-line re-report pin after a reported tick (`deepEqual(await watcher.tick(), [])`) + A11-style source pins of the wiring
- optional hardening: do not adopt a non-parsing external read (or confirm on two consecutive ticks) - a partial file mid-write makes loadData return null and DEFAULT_SETTINGS get applied in memory
- repo policy: .gitignore:26 lists tests-run.log while the file is tracked (the #15 lane committed its evidence there) - pick one

