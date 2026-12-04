import assert from 'node:assert/strict';
import { readFile, stat } from 'node:fs/promises';
import { spawnSync } from 'node:child_process';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { lessons } from '../dist/course.mjs';
import { matrices, inspectProfile, mixedBos, bertrand, attrition, auction, expectedAuctionProfit } from '../dist/math.mjs';
import './check-nash.mjs';
import './check-mixed.mjs';
import './check-ch4.mjs';
import './check-ch5.mjs';
import './check-ch6.mjs';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
for (const filename of ['dist/app.mjs', 'dist/ch4.mjs', 'dist/ch5.mjs', 'dist/ch6.mjs', 'dist/math.mjs', 'dist/course.mjs', 'dist/nash-round.mjs', 'scripts/serve.mjs']) {
  const result = spawnSync(process.execPath, ['--check', resolve(root, filename)], { encoding: 'utf8' });
  assert.equal(result.status, 0, result.stderr);
}

for (const filename of ['dist/index.html', 'dist/style.css', 'dist/window-theme.css', 'dist/assets/village.png', 'dist/assets/village-summer.png', 'dist/assets/village-autumn.png', 'dist/assets/village-winter.png', 'dist/assets/window-frame.svg', 'dist/assets/player-1.png', 'dist/assets/player-2.png']) {
  assert.ok((await stat(resolve(root, filename))).size > 0, `${filename} must exist.`);
}
const css = await readFile(resolve(root, 'dist/style.css'), 'utf8');
assert.ok(!/@import\s/i.test(css), 'All styles must load locally.');
assert.deepEqual(lessons.slice(0, 8).map(lesson => lesson.id), ['intro', 'nash', 'bos', 'dilemma', 'bertrand', 'attrition', 'first', 'second']);

function pureEquilibria(matrix) {
  return [0, 1].flatMap(row => [0, 1]
    .filter(column => inspectProfile(matrix, row, column).equilibrium)
    .map(column => [row, column]));
}

assert.deepEqual(pureEquilibria(matrices.nash), [[0, 0], [1, 1]]);
assert.deepEqual(pureEquilibria(matrices.bos), [[0, 0], [1, 1]]);
assert.deepEqual(pureEquilibria(matrices.dilemma), [[1, 1]]);
const mixed = mixedBos(2 / 3, 1 / 3);
assert.ok(Math.abs(mixed.player1Bach - mixed.player1Stravinsky) < 1e-10);
assert.ok(Math.abs(mixed.player2Bach - mixed.player2Stravinsky) < 1e-10);
assert.deepEqual(bertrand(4, 4).profits, [0, 0]);
assert.deepEqual(bertrand(8, 9).quantities, [100, 0]);
assert.deepEqual(bertrand(3, 4).profits, [-100, 0]);
assert.deepEqual(bertrand(21, 22).quantities, [0, 0]);
assert.deepEqual(attrition(15, 12).profits, [-2, -12]);
assert.deepEqual(attrition(0, 10).profits, [0, 10]);
assert.deepEqual(attrition(4, 4).profits, [1, 1]);
assert.equal(auction([80, 60, 40], 100, 'first', 0).profit, 20);
assert.equal(auction([80, 60, 40], 100, 'second', 0).profit, 40);
assert.equal(auction([60, 60, 40], 100, 'second', .9).winner, 1);
assert.equal(auction([130, 60, 40], 100, 'first', 0).profit, -30);
assert.equal(auction([20, 60, 40], 100, 'first', 0).paid, 0);
assert.equal(expectedAuctionProfit(60, 60, 100, 'second'), 20);

let comparisons = 0;
for (let value = 0; value <= 100; value++) {
  for (let highestOtherBid = 0; highestOtherBid <= 130; highestOtherBid++) {
    const truthfulProfit = expectedAuctionProfit(value, highestOtherBid, value, 'second');
    for (let bid = 0; bid <= 130; bid++) {
      assert.ok(truthfulProfit >= expectedAuctionProfit(bid, highestOtherBid, value, 'second'));
      comparisons++;
    }
  }
}
console.log(`Checks passed. ${comparisons.toLocaleString('en-US')} truthful-bidding comparisons verified.`);
