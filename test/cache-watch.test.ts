import { test } from 'node:test';
import { equal, deepEqual, ok } from 'node:assert/strict';

type CacheWatchModule = typeof import('../src/features/task-graph/cacheWatch.ts');

/** Lazy availability loader: the suite must never red at module level. */
async function loadCacheWatch(): Promise<CacheWatchModule | null> {
	try {
		return await import('../src/features/task-graph/cacheWatch.ts');
	} catch {
		return null;
	}
}

const DATA_PATH = 'plugins/porpoise/data.json';
const SNAPSHOT_PATH = 'plugins/porpoise/task-cache.json';

function makeFs(initial: Record<string, string>) {
	const files = new Map<string, string>(Object.entries(initial));
	return {
		files,
		read: async (path: string): Promise<string | null> => files.get(path) ?? null,
	};
}

test('CONTRACT: cacheWatch module is available', async () => {
	const mod = await loadCacheWatch();
	ok(mod !== null, 'cacheWatch is available');
	equal(typeof mod?.ExternalCacheWatcher, 'function', 'ExternalCacheWatcher is exported');
});

test('CONTRACT: external change to data.json is reported and triggers the redraw callback', async () => {
	const mod = await loadCacheWatch();
	ok(mod, 'cacheWatch is available');
	const fs = makeFs({ [DATA_PATH]: '{"boards":[]}' });
	const watcher = new mod.ExternalCacheWatcher(fs.read);
	const redraws: string[] = [];
	await watcher.addWatch(DATA_PATH, 'data', (kind) => { redraws.push(kind); });

	fs.files.set(DATA_PATH, '{"boards":[],"external":true}');
	const changed = await watcher.tick();
	deepEqual(changed, ['data'], 'external data.json change is reported by tick');
	deepEqual(redraws, ['data'], 'external data.json change triggers the redraw callback');
});

test('CONTRACT: external change to task-cache.json is reported and triggers the redraw callback', async () => {
	const mod = await loadCacheWatch();
	ok(mod, 'cacheWatch is available');
	const fs = makeFs({ [SNAPSHOT_PATH]: '{"version":1}' });
	const watcher = new mod.ExternalCacheWatcher(fs.read);
	const redraws: string[] = [];
	await watcher.addWatch(SNAPSHOT_PATH, 'snapshot', (kind) => { redraws.push(kind); });

	fs.files.set(SNAPSHOT_PATH, '{"version":1,"entries":[]}');
	const changed = await watcher.tick();
	deepEqual(changed, ['snapshot'], 'external task-cache.json change is reported by tick');
	deepEqual(redraws, ['snapshot'], 'external task-cache.json change triggers the redraw callback');
});

test('CONTRACT: own writes are not reported as external changes', async () => {
	const mod = await loadCacheWatch();
	ok(mod, 'cacheWatch is available');
	const fs = makeFs({ [DATA_PATH]: '{"boards":[]}' });
	const watcher = new mod.ExternalCacheWatcher(fs.read);
	const redraws: string[] = [];
	await watcher.addWatch(DATA_PATH, 'data', (kind) => { redraws.push(kind); });

	watcher.beginOwnWrite(DATA_PATH);
	fs.files.set(DATA_PATH, '{"boards":[],"own":true}');
	await watcher.recordOwnWrite(DATA_PATH);

	const changed = await watcher.tick();
	deepEqual(changed, [], 'own write is not reported by tick');
	deepEqual(redraws, [], 'own write does not trigger the redraw callback');
});

test('CONTRACT: an in-flight own write is skipped by tick', async () => {
	const mod = await loadCacheWatch();
	ok(mod, 'cacheWatch is available');
	const fs = makeFs({ [SNAPSHOT_PATH]: '{"version":1}' });
	const watcher = new mod.ExternalCacheWatcher(fs.read);
	const redraws: string[] = [];
	await watcher.addWatch(SNAPSHOT_PATH, 'snapshot', (kind) => { redraws.push(kind); });

	watcher.beginOwnWrite(SNAPSHOT_PATH);
	fs.files.set(SNAPSHOT_PATH, '{"version":1,"inflight":true}');

	const changed = await watcher.tick();
	deepEqual(changed, [], 'in-flight own write is not reported');
	deepEqual(redraws, [], 'in-flight own write does not trigger the redraw callback');

	await watcher.recordOwnWrite(SNAPSHOT_PATH);
	const changedAfter = await watcher.tick();
	deepEqual(changedAfter, [], 'recorded own write is not reported on the next tick either');
});

test('CONTRACT: an own write followed by an external modification is reported as external', async () => {
	const mod = await loadCacheWatch();
	ok(mod, 'cacheWatch is available');
	const fs = makeFs({ [DATA_PATH]: '{"boards":[]}' });
	const watcher = new mod.ExternalCacheWatcher(fs.read);
	const redraws: string[] = [];
	await watcher.addWatch(DATA_PATH, 'data', (kind) => { redraws.push(kind); });

	watcher.beginOwnWrite(DATA_PATH);
	fs.files.set(DATA_PATH, '{"boards":[],"own":true}');
	await watcher.recordOwnWrite(DATA_PATH);
	await watcher.tick();

	fs.files.set(DATA_PATH, '{"boards":[],"external":true}');
	const changed = await watcher.tick();
	deepEqual(changed, ['data'], 'external modification after an own write is reported');
	deepEqual(redraws, ['data'], 'external modification after an own write triggers the redraw callback');
});

test('CONTRACT: tick with no changes reports nothing', async () => {
	const mod = await loadCacheWatch();
	ok(mod, 'cacheWatch is available');
	const fs = makeFs({ [DATA_PATH]: '{"boards":[]}', [SNAPSHOT_PATH]: '{"version":1}' });
	const watcher = new mod.ExternalCacheWatcher(fs.read);
	const redraws: string[] = [];
	await watcher.addWatch(DATA_PATH, 'data', (kind) => { redraws.push(kind); });
	await watcher.addWatch(SNAPSHOT_PATH, 'snapshot', (kind) => { redraws.push(kind); });

	const changed = await watcher.tick();
	deepEqual(changed, [], 'unchanged files are not reported');
	deepEqual(redraws, [], 'unchanged files do not trigger the redraw callback');
});

test('CONTRACT: a cache file appearing after startup counts as an external change', async () => {
	const mod = await loadCacheWatch();
	ok(mod, 'cacheWatch is available');
	const fs = makeFs({});
	const watcher = new mod.ExternalCacheWatcher(fs.read);
	const redraws: string[] = [];
	await watcher.addWatch(SNAPSHOT_PATH, 'snapshot', (kind) => { redraws.push(kind); });

	deepEqual(await watcher.tick(), [], 'baseline tick reports nothing');
	fs.files.set(SNAPSHOT_PATH, '{"version":1,"entries":[]}');
	const changed = await watcher.tick();
	deepEqual(changed, ['snapshot'], 'a newly appearing cache file is reported as external');
	deepEqual(redraws, ['snapshot'], 'a newly appearing cache file triggers the redraw callback');
});
