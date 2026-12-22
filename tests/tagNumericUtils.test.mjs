import { test } from 'node:test';
import assert from 'node:assert/strict';
import { tagFsp, tagFscXY, tagFsc, tagBlur, tagFaXY, tagFr, tagBord, tagShad } from '../background/utils.js';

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

// Những hàm này chỉ lưu giá trị thô; reset và clamp do bước sau xử lí.

const extraCases = [
	[tagFsc, '\\fsc', { '--scale-x': 'reset', '--scale-y': 'reset' }],
	[tagFsc, '\\fsc150', { '--scale-x': 'reset', '--scale-y': 'reset' }],
	[tagBlur, '\\blur', { '--blur': 'reset' }],
	[tagBlur, '\\blur-3', { '--blur': -3 }],
	[tagFaXY, '\\fax 1.5tail', { '--skew-x': 1.5 }],
	[tagFaXY, '\\fay-0.5', { '--skew-y': -0.5 }],
	[tagFaXY, '\\fax', { '--skew-x': 'reset' }],
	[tagFr, '\\frx30', { '--angle-x': 30 }],
	[tagFr, '\\fry-40', { '--angle-y': -40 }],
	[tagFr, '\\frz0', { '--angle-z': 0 }],
	[tagFr, '\\fr45', { '--angle-z': 45 }],
	[tagFr, '\\fr', { '--angle-z': 'reset' }],
	[tagBord, '\\bord', { '--outline': 'reset' }],
	[tagBord, '\\bord-2', { '--outline': -2 }],
	[tagBord, '\\bordbad', { '--outline': 0 }],
	[tagShad, '\\shad-2', { '--shadow-x': -2, '--shadow-y': -2 }],
	[tagShad, '\\shad', { '--shadow-x': 'reset', '--shadow-y': 'reset' }],
	[tagShad, '\\xshad-2.5', { '--shadow-x': -2.5 }],
	[tagShad, '\\yshad3garbage', { '--shadow-y': 3 }],
	[tagShad, '\\yshad', { '--shadow-y': 'reset' }],
];

for (const [handler, tag, expected] of extraCases) {
	test(`${tag}: xử lí tag`, () => {
		const context = {};
		assert.equal(handler(tag, context), true);
		assert.deepEqual(context, expected);
	});
}

for (const [handler, tag] of [
	[tagFsc, '\\fscx120'], [tagFsc, '\\fscy120'],
	[tagBlur, '\\bord2'], [tagFaXY, '\\fad(1,2)'],
	[tagFr, '\\fsp3'], [tagBord, '\\xbord2'],
	[tagShad, '\\bord2'],
]) {
	test(`${tag}: không thuộc nhóm ${handler.name}`, () => {
		const context = { existing: 42 };
		assert.equal(handler(tag, context), false);
		assert.deepEqual(context, { existing: 42 });
	});
}

const parenthesizedCases = [
	[tagFsp, '\\fsp(3)', { '--spacing': 3 }],
	[tagFsp, '\\fsp()', { '--spacing': 'reset' }],
	[tagFsp, '\\fsp( , )', { '--spacing': 'reset' }],
	[tagFsp, '\\fsp(, 3, 4)', { '--spacing': 3 }],
	[tagFsp, '\\fsp(3', { '--spacing': 3 }],
	[tagFsp, '\\fsp2(3)', { '--spacing': 3 }],
	[tagFsp, '\\fsp2()', { '--spacing': 2 }],
	[tagFsp, '\\fsp(3)4', { '--spacing': 3 }],
	[tagFscXY, '\\fscx(120)', { '--scale-x': 120 }],
	[tagFscXY, '\\fscy()', { '--scale-y': 'reset' }],
	[tagBlur, '\\blur(2)', { '--blur': 2 }],
	[tagFaXY, '\\fay(-1.5)', { '--skew-y': -1.5 }],
	[tagFr, '\\frz(45)', { '--angle-z': 45 }],
	[tagBord, '\\bord(2)', { '--outline': 2 }],
	[tagShad, '\\shad(-2)', { '--shadow-x': -2, '--shadow-y': -2 }],
	[tagShad, '\\xshad()', { '--shadow-x': 'reset' }],
	[tagFsc, '\\fsc(120)', { '--scale-x': 'reset', '--scale-y': 'reset' }],
];

for (const [handler, tag, expected] of parenthesizedCases) {
	test(`${tag}: tham số trong ngoặc`, () => {
		const context = {};
		assert.equal(handler(tag, context), true);
		assert.deepEqual(context, expected);
	});
}

const singleBracketCases = [
	[tagFsp, '\\fsp(3', { '--spacing': 3 }],
	[tagFsp, '\\fsp3)', { '--spacing': 3 }],
	[tagFsp, '\\fsp(', { '--spacing': 'reset' }],
	[tagFsp, '\\fsp)', { '--spacing': 'reset' }],
	[tagFsp, '\\fsp, 3)', { '--spacing': 3 }],
	[tagFsp, '\\fsp3)ignored', { '--spacing': 3 }],
	[tagFscXY, '\\fscx(120', { '--scale-x': 120 }],
	[tagFscXY, '\\fscy-20)', { '--scale-y': -20 }],
	[tagBlur, '\\blur2)', { '--blur': 2 }],
	[tagShad, '\\shad(-2', { '--shadow-x': -2, '--shadow-y': -2 }],
];

for (const [handler, tag, expected] of singleBracketCases) {
	test(`${tag}: chỉ có một dấu ngoặc`, () => {
		const context = {};
		assert.equal(handler(tag, context), true);
		assert.deepEqual(context, expected);
	});
}
