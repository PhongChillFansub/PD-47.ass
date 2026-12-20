import { test } from 'node:test';
import assert from 'node:assert/strict';
import { tagFsp, tagFscXY } from '../background/utils.js';

const cases = [
	[tagFsp, '\\fsp', '--spacing', 'reset'],
	[tagFsp, '\\fsp   ', '--spacing', 'reset'],
	[tagFsp, '\\fsp0', '--spacing', 0],
	[tagFsp, '\\fsp-2.5', '--spacing', -2.5],
	[tagFsp, '\\fsp 3', '--spacing', 3],
	[tagFsp, '\\fsp3abc', '--spacing', 3],
	[tagFsp, '\\fspxyz', '--spacing', 0],
	[tagFscXY, '\\fscx', '--scale-x', 'reset'],
	[tagFscXY, '\\fscy -20', '--scale-y', -20],
	[tagFscXY, '\\fscx120junk', '--scale-x', 120],
	[tagFscXY, '\\fscybad', '--scale-y', 0],
	[tagFscXY, '\\fscy0', '--scale-y', 0],
];

for (const [handler, tag, key, value] of cases) {
	test(`${tag}: parse ${key}`, () => {
		const context = {};
		assert.equal(handler(tag, context), true);
		assert.deepEqual(context, { [key]: value });
	});
}

for (const [handler, tag] of [
	[tagFsp, '\\fs12'],
	[tagFscXY, '\\fsc'],
	[tagFscXY, '\\fsp3'],
]) {
	test(`${tag}: không thuộc nhóm`, () => {
		const context = {};
		assert.equal(handler(tag, context), false);
		assert.deepEqual(context, {});
	});
}
