import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { deepEqual, equal, ok } from 'node:assert/strict';
import type { TaskCacheItem, GraphBoard } from '../src/features/task-graph/main.ts';

const task = (id: string, text: string, path: string): TaskCacheItem => ({
	id,
	text,
	notes: '',
	status: ' ',
	file: '_new',
	path,
	line: 0,
	endLine: 0,
	rawText: `# ${text}`,
	source: 'h1',
	rawStatus: ' ',
	statusCategory: 'backlog',
});

const board = (id: string): GraphBoard => ({
	id,
	name: id.toUpperCase(),
	filters: { tags: [], excludeTags: [], folders: [], status: [] },
	data: { layout: {}, edges: [], nodeStatus: {}, textNodes: [] },
});

test('A1 title gains the issue link', async () => {
	const { ReanchorTracker } = await import('../src/features/task-graph/taskReanchor.ts');
	const tracker = new ReanchorTracker();
	const previous = [task('prep/_new.md::#dosomething', 'do something!', 'prep/_new.md')];
	const next = [task('prep/_new.md::#dosomething27httpsgithubcommastoryberli', 'do something [#27](https://github.com/mastoryberlin/porpoise/issues/27)', 'prep/_new.md')];
	const result: { remap: Record<string, string> } = tracker.update('prep/_new.md', previous, next);
	deepEqual(result.remap, { 'prep/_new.md::#dosomething': 'prep/_new.md::#dosomething27httpsgithubcommastoryberli' });
	const orphanCount: number = tracker.orphanCount();
	equal(orphanCount, 0);
});

test('A2 link updated', async () => {
	const { ReanchorTracker } = await import('../src/features/task-graph/taskReanchor.ts');
	const tracker = new ReanchorTracker();
	const previous = [task('prep/_new.md::#dosomething27httpsgithubcommastoryberli', 'do something [#27](https://github.com/mastoryberlin/porpoise/issues/27)', 'prep/_new.md')];
	const next = [task('prep/_new.md::#dosomething28httpsgithubcommastoryberli', 'do something [#28](https://github.com/mastoryberlin/porpoise/issues/28)', 'prep/_new.md')];
	const result: { remap: Record<string, string> } = tracker.update('prep/_new.md', previous, next);
	deepEqual(result.remap, { 'prep/_new.md::#dosomething27httpsgithubcommastoryberli': 'prep/_new.md::#dosomething28httpsgithubcommastoryberli' });
});

test('A3 bang removed, same title', async () => {
	const { ReanchorTracker } = await import('../src/features/task-graph/taskReanchor.ts');
	const tracker = new ReanchorTracker();
	const previous = [task('prep/_new.md::#dosomething', 'do something!', 'prep/_new.md')];
	const next = [task('prep/_new.md::#dosomething', 'do something', 'prep/_new.md')];
	const result: { remap: Record<string, string> } = tracker.update('prep/_new.md', previous, next);
	deepEqual(result.remap, {});
	const orphanCount: number = tracker.orphanCount();
	equal(orphanCount, 0);
});

test('A4 real rename', async () => {
	const { ReanchorTracker } = await import('../src/features/task-graph/taskReanchor.ts');
	const tracker = new ReanchorTracker();
	const previous = [task('prep/_new.md::#dosomething', 'do something', 'prep/_new.md')];
	const next = [task('prep/_new.md::#dosomethingelse', 'do something else', 'prep/_new.md')];
	const result: { remap: Record<string, string> } = tracker.update('prep/_new.md', previous, next);
	deepEqual(result.remap, {});
	const orphanCount: number = tracker.orphanCount();
	equal(orphanCount, 1);
	const orphans: ReadonlyArray<{ id: string; title: string; path: string }> = tracker.orphans();
	deepEqual(orphans, [{ id: 'prep/_new.md::#dosomething', title: 'do something', path: 'prep/_new.md' }]);
});

test('A5 cross-file move, later update', async () => {
	const { ReanchorTracker } = await import('../src/features/task-graph/taskReanchor.ts');
	const tracker = new ReanchorTracker();
	const first: { remap: Record<string, string> } = tracker.update('porpoise/main/prep/_new.md', [task('porpoise/main/prep/_new.md::#dosomething27httpsgithubcommastoryberli', 'do something [#27](https://github.com/mastoryberlin/porpoise/issues/27)', 'porpoise/main/prep/_new.md')], []);
	deepEqual(first.remap, {});
	const countAfterFirst: number = tracker.orphanCount();
	equal(countAfterFirst, 1);
	const second: { remap: Record<string, string> } = tracker.update('porpoise/main/prep/_done.md', [], [task('porpoise/main/prep/_done.md::#dosomething27httpsgithubcommastoryberli', 'do something [#27](https://github.com/mastoryberlin/porpoise/issues/27)', 'porpoise/main/prep/_done.md')]);
	deepEqual(second.remap, { 'porpoise/main/prep/_new.md::#dosomething27httpsgithubcommastoryberli': 'porpoise/main/prep/_done.md::#dosomething27httpsgithubcommastoryberli' });
	const countAfterSecond: number = tracker.orphanCount();
	equal(countAfterSecond, 0);
});

test('A7 ambiguity', async () => {
	const { ReanchorTracker } = await import('../src/features/task-graph/taskReanchor.ts');
	const tracker = new ReanchorTracker();
	const previous = [
		task('p::#a1httpsgithubcomorissues1', 'a [#1](https://github.com/o/r/issues/1)', 'p'),
		task('p::#a2httpsgithubcomorissues2', 'a [#2](https://github.com/o/r/issues/2)', 'p'),
	];
	const next = [task('p::#a', 'a', 'p')];
	const result: { remap: Record<string, string> } = tracker.update('p', previous, next);
	deepEqual(result.remap, {});
	const orphanCount: number = tracker.orphanCount();
	equal(orphanCount, 2);

	const mirror = new ReanchorTracker();
	const mirrorResult: { remap: Record<string, string> } = mirror.update('p', [task('p::#a', 'a', 'p')], [
		task('p::#a1httpsgithubcomorissues1', 'a [#1](https://github.com/o/r/issues/1)', 'p'),
		task('p::#a2httpsgithubcomorissues2', 'a [#2](https://github.com/o/r/issues/2)', 'p'),
	]);
	deepEqual(mirrorResult.remap, {});
	const mirrorCount: number = mirror.orphanCount();
	equal(mirrorCount, 1);
});

test('A8 bound', async () => {
	const { ReanchorTracker } = await import('../src/features/task-graph/taskReanchor.ts');
	const tracker = new ReanchorTracker();
	for (let i = 0; i <= 200; i++) {
		tracker.update('p', [task(`p::#t${i}`, `t${i}`, 'p')], [task(`p::#u${i}`, `u${i}`, 'p')]);
	}
	const orphanCount: number = tracker.orphanCount();
	equal(orphanCount, 200);
	const orphans: ReadonlyArray<{ id: string; title: string; path: string }> = tracker.orphans();
	ok(!orphans.some(orphan => orphan.id === 'p::#t0'));
	ok(orphans.some(orphan => orphan.id === 'p::#t1'));
});

test('A9 no-op + undefined previous', async () => {
	const { ReanchorTracker, applyReanchor } = await import('../src/features/task-graph/taskReanchor.ts');
	const tracker = new ReanchorTracker();
	const first: { remap: Record<string, string> } = tracker.update('p', [task('p::#a', 'a', 'p')], [task('p::#b', 'b', 'p')]);
	deepEqual(first.remap, {});
	const countAfterFirst: number = tracker.orphanCount();
	equal(countAfterFirst, 1);

	const second: { remap: Record<string, string> } = tracker.update('p', [task('p::#b', 'b', 'p')], [task('p::#b', 'b', 'p')]);
	deepEqual(second.remap, {});
	const countAfterSecond: number = tracker.orphanCount();
	equal(countAfterSecond, 1);
	const orphans: ReadonlyArray<{ id: string; title: string; path: string }> = tracker.orphans();
	deepEqual(orphans, [{ id: 'p::#a', title: 'a', path: 'p' }]);

	const third: { remap: Record<string, string> } = tracker.update('q', undefined, [task('q::#c', 'c', 'q')]);
	deepEqual(third.remap, {});
	const countAfterThird: number = tracker.orphanCount();
	equal(countAfterThird, 1);

	const settings = { boards: [board('b1'), board('b2')], doneOrigins: { keep: 'p.md' } };
	const beforeBoards = settings.boards.map(b => structuredClone(b.data));
	const beforeOrigins = structuredClone(settings.doneOrigins);
	applyReanchor(settings, {});
	deepEqual(settings.boards[0]!.data, beforeBoards[0]);
	deepEqual(settings.boards[1]!.data, beforeBoards[1]);
	deepEqual(settings.doneOrigins, beforeOrigins);
});

test('A10 applyReanchor', async () => {
	const { applyReanchor } = await import('../src/features/task-graph/taskReanchor.ts');
	const board = (id: string) => ({ id, name: id.toUpperCase(), filters: { tags: [], excludeTags: [], folders: [], status: [] }, data: { layout: { old: { x: 1, y: 2 } }, edges: [{ id: 'e1', source: 'old', target: 'keep' }], groups: [{ id: 'g', title: 'G', members: ['old'], collapsed: false }], collapsedNodes: { old: true }, nodeStatus: { old: 'x' }, taskPaths: ['p'], textNodes: [] } }) as GraphBoard;
	const settings = { boards: [board('b1'), board('b2')], doneOrigins: { old: 'p.md', keep: 'p.md' } };
	applyReanchor(settings, { old: 'new' });
	for (const b of settings.boards) {
		deepEqual(b.data.layout, { new: { x: 1, y: 2 } });
		equal(b.data.edges[0]!.source, 'new');
		deepEqual(b.data.groups?.[0]?.members, ['new']);
		deepEqual(b.data.collapsedNodes, { new: true });
		deepEqual(b.data.nodeStatus, { new: 'x' });
		deepEqual(b.data.taskPaths, ['p']);
	}
	deepEqual(settings.doneOrigins, { new: 'p.md', keep: 'p.md' });
});

test('A11 wiring greps on main.ts', () => {
	const main = readFileSync(new URL('../src/features/task-graph/main.ts', import.meta.url), 'utf8');
	const count = (src: string, needle: string): number => src.split(needle).length - 1;
	const NEEDLE = String.raw`replace(/[^a-zA-Z0-9\u4e00-\u9fa5]/g, '');`;
	equal(count(main, NEEDLE), 0);
	const identity = readFileSync(new URL('../src/features/task-graph/taskIdentity.ts', import.meta.url), 'utf8');
	ok(count(identity, NEEDLE) >= 1);

	const lines = main.split('\n').map(line => line.trim());
	ok(lines.some(line => line.includes('new ReanchorTracker(') && !line.startsWith('const') && !line.startsWith('let') && !line.startsWith('var')));

	const storeIndex = lines.findIndex(line => line.includes('storeFileTasks('));
	const updateIndex = lines.findIndex(line => line.includes('this.reanchorTracker.update('));
	const setIndex = lines.findIndex(line => line.includes('this.taskCache.set(path, tasks)'));
	ok(storeIndex !== -1 && updateIndex !== -1 && setIndex !== -1 && storeIndex < updateIndex && updateIndex < setIndex);

	const applyIndex = lines.findIndex(line => line.includes('applyReanchor('));
	ok(applyIndex !== -1);
	ok(lines[applyIndex]!.includes('boards') && lines[applyIndex]!.includes('doneOrigins'));
	ok(lines.slice(applyIndex + 1, applyIndex + 6).some(line => line.includes('saveSettings(')));

	equal(count(main, 'taskIdForTitle('), 3);
});
