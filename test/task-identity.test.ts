import { test } from 'node:test';
import { equal } from 'node:assert/strict';

test('A6 id rule + normalization', async () => {
	const { taskIdForTitle, normalizeTaskTitle } = await import('../src/features/task-graph/taskIdentity.ts');

	const id1: string = taskIdForTitle('prep/_new.md', 'do something!');
	equal(id1, 'prep/_new.md::#dosomething');

	const id2: string = taskIdForTitle('prep/_new.md', 'do something [#27](https://github.com/mastoryberlin/porpoise/issues/27)');
	equal(id2, 'prep/_new.md::#dosomething27httpsgithubcommastoryberli');

	const id3: string = taskIdForTitle('prep/_done.md', 'turn #prep files into #github issues! [#13](https://github.com/mastoryberlin/shared/issues/13)');
	equal(id3, 'prep/_done.md::#turnprepfilesintogithubissues13https');

	const id4: string = taskIdForTitle('p', 'x'.repeat(60));
	equal(id4, 'p::#' + 'x'.repeat(50));

	const norm1: string = normalizeTaskTitle('do something [#27](https://github.com/mastoryberlin/porpoise/issues/27)');
	equal(norm1, 'do something');

	const norm2: string = normalizeTaskTitle('  do something! ');
	equal(norm2, 'do something');

	const norm3: string = normalizeTaskTitle('plain');
	equal(norm3, 'plain');

	const norm4: string = normalizeTaskTitle('do something!!');
	equal(norm4, 'do something!');
});
