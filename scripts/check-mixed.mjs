import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import vm from 'node:vm';
import * as math from '../dist/math.mjs';
import * as course from '../dist/course.mjs';
import * as nash from '../dist/nash-round.mjs';

// 1. Chapter metadata & Requirement 2: Chapter 2 title is "纳什均衡", Chapter 3 has 3 sections.
assert.deepEqual(course.chapters.slice(0, 3).map(c => `${c.label} · ${c.title}`), [
  '第一章 · 初识博弈论',
  '第二章 · 纳什均衡',
  '第三章 · 混合策略纳什均衡'
]);
assert.deepEqual(course.lessons.slice(8, 11).map(l => l.id), ['mixed-def', 'mixed-bos', 'mixed-dilemma']);
assert.equal(course.mixedDefCards.length, 3);

// 2. Map constraint: spring map keeps exact original 8 lessons; Chapter 3 adds zero map pins.
const springLessons = course.lessons.filter(l => l.map === 'spring' && typeof l.x === 'number' && typeof l.y === 'number');
assert.deepEqual(springLessons.map(l => l.id), ['intro', 'nash', 'bos', 'dilemma', 'bertrand', 'attrition', 'first', 'second']);
for (const lesson of course.lessons.slice(8, 11)) {
  assert.equal(lesson.map, undefined);
  assert.equal(lesson.x, undefined);
  assert.equal(lesson.y, undefined);
}

// 3. Requirement 1: deleted Chapter 1 strawberry quiz text must not exist in dist source files.
const appSource = await readFile(new URL('../dist/app.mjs', import.meta.url), 'utf8');
const courseSource = await readFile(new URL('../dist/course.mjs', import.meta.url), 'utf8');
for (const forbidden of [
  '你在哪个情境中，需要考虑其他人的选择？',
  '独自拼拼图，寻找能拼在一起的两块碎片',
  '在集市卖草莓，邻居的定价会影响你的顾客数量',
  '按固定配方烘烤一块只给自己吃的饼干',
  '一个基本模型包含',
  '在草莓集市里，两家卖家是参与者',
  '第二章 · 纳什均衡与应用',
  '第二章 · 纳什均衡与运用'
]) {
  assert.ok(!appSource.includes(forbidden), `app.mjs must not contain: ${forbidden}`);
  assert.ok(!courseSource.includes(forbidden), `course.mjs must not contain: ${forbidden}`);
}

// 4. Math checks for Chapter 3 Section 1 (Matching Pennies lab).
for (const r of [0, 1]) for (const c of [0, 1]) {
  assert.equal(math.inspectProfile(math.mixedLabMatrix, r, c).equilibrium, false, 'Matching Pennies has no pure NE.');
}
const penniesEq = math.inspectMixed2x2(math.mixedLabMatrix, .5, .5);
assert.equal(penniesEq.equilibrium, true);
assert.equal(penniesEq.nonDegenerate, true);
assert.ok(Math.abs(penniesEq.player1.expected) < 1e-10);
assert.ok(Math.abs(penniesEq.player2.expected) < 1e-10);
assert.deepEqual(penniesEq.player1.support, [0, 1]);
assert.deepEqual(penniesEq.player2.support, [0, 1]);
assert.equal(math.inspectMixed2x2(math.mixedLabMatrix, .7, .3).equilibrium, false);
assert.equal(math.inspectMixed2x2(math.mixedLabMatrix, 1, 1).equilibrium, false);

// 5. Math checks for Chapter 3 Section 2 (Mixed-Strategy BoS).
const bosBB = math.inspectMixed2x2(math.matrices.bos, 1, 1);
const bosSS = math.inspectMixed2x2(math.matrices.bos, 0, 0);
const bosMix = math.inspectMixed2x2(math.matrices.bos, 2 / 3, 1 / 3);
assert.equal(bosBB.equilibrium, true);
assert.equal(bosBB.nonDegenerate, false);
assert.equal(bosSS.equilibrium, true);
assert.equal(bosSS.nonDegenerate, false);
assert.equal(bosMix.equilibrium, true);
assert.equal(bosMix.nonDegenerate, true);
assert.ok(Math.abs(bosMix.player1.expected - 2 / 3) < 1e-10);
assert.ok(Math.abs(bosMix.player2.expected - 2 / 3) < 1e-10);
for (const [p, q] of [[.5, .5], [1 / 3, 2 / 3], [1, 0], [0, 1], [.2, .8]]) {
  assert.equal(math.inspectMixed2x2(math.matrices.bos, p, q).equilibrium, false);
}
// Verify PPT Slide 6 deviation invariance over 101 grid points for both players.
for (let k = 0; k <= 100; k++) {
  const prob = k / 100;
  const dev1 = math.inspectMixed2x2(math.matrices.bos, prob, 1 / 3);
  const dev2 = math.inspectMixed2x2(math.matrices.bos, 2 / 3, prob);
  assert.ok(Math.abs(dev1.player1.expected - 2 / 3) < 1e-10);
  assert.ok(Math.abs(dev2.player2.expected - 2 / 3) < 1e-10);
}
// Verify PPT Slide 7 piecewise best response functions.
assert.equal(math.bosBestResponse(0, 0).kind, 'zero');
assert.equal(math.bosBestResponse(.33, 0).kind, 'zero');
assert.equal(math.bosBestResponse(1 / 3, 0).kind, 'all');
assert.equal(math.bosBestResponse(.34, 0).kind, 'one');
assert.equal(math.bosBestResponse(1, 0).kind, 'one');
assert.equal(math.bosBestResponse(0, 1).kind, 'zero');
assert.equal(math.bosBestResponse(.66, 1).kind, 'zero');
assert.equal(math.bosBestResponse(2 / 3, 1).kind, 'all');
assert.equal(math.bosBestResponse(.67, 1).kind, 'one');
assert.equal(math.bosBestResponse(1, 1).kind, 'one');

// 6. Math checks for Chapter 3 Section 3 (Mixed-Strategy Prisoner's Dilemma).
let dilemmaEqCount = 0;
for (let i = 0; i <= 100; i++) {
  for (let j = 0; j <= 100; j++) {
    const p = i / 100;
    const q = j / 100;
    const r = math.mixedDilemma(p, q);
    assert.ok(Math.abs(r.player1Gap - 1) < 1e-10);
    assert.ok(Math.abs(r.player2Gap - 1) < 1e-10);
    if (r.equilibrium) {
      dilemmaEqCount++;
      assert.equal(p, 0);
      assert.equal(q, 0);
      assert.equal(r.nonDegenerate, false);
      assert.ok(Math.abs(r.player1.expected - 1) < 1e-10);
      assert.ok(Math.abs(r.player2.expected - 1) < 1e-10);
    }
  }
}
assert.equal(dilemmaEqCount, 1, 'Prisoner’s Dilemma has only one degenerated MSNE.');

// 7. Minimal DOM app test covering Chapter 1, Chapter 2 heading, map pin count, and Chapter 3 completion.
const nodes = new Map();
function node(id) {
  if (!nodes.has(id)) nodes.set(id, {
    innerHTML: '', textContent: '', value: '', style: {}, scrollTop: 0, disabled: false,
    classList: { add() {}, remove() {}, toggle() {} }, addEventListener() {}, focus() {}, close() {}, showModal() {}
  });
  return nodes.get(id);
}
let stored = JSON.stringify({ done: ['bos'], last: 'intro' });
const context = vm.createContext({
  ...math, ...course, ...nash,
  document: { querySelector: node, getElementById: id => node(`#${id}`), querySelectorAll: () => [] },
  localStorage: { getItem: () => stored, setItem: (_, value) => { stored = value; } },
  setTimeout: () => 0, clearTimeout() {}
});
const runnable = appSource.replace(/^import .*;\r?\n/gm, '');
vm.runInContext(runnable + '\nglobalThis.testApp = { state, progress, openLesson, renderIntro, renderMixedDef, renderMixedBos, renderMixedDilemma };', context);
const app = context.testApp;

// Verify sidebar headings and exact 8 spring map pins.
const navHtml = node('#course-nav').innerHTML;
assert.ok(navHtml.includes('第二章 · 纳什均衡</span>'), 'Chapter 2 heading updated.');
assert.ok(navHtml.includes('第三章 · 混合策略纳什均衡</span>'), 'Chapter 3 heading present.');
assert.ok(!navHtml.includes('第三章<span>待扩充</span>'), 'Chapter 3 removed from future placeholders.');
const mapPinCount = (node('#map-pins').innerHTML.match(/class="map-pin/g) || []).length;
assert.equal(mapPinCount, 8, 'Spring map pins must stay at exactly 8.');

// Verify Chapter 1 completes on step 5 without quiz page.
app.openLesson('intro');
for (let i = 0; i < 4; i++) node('#definition-next').onclick();
assert.equal(app.state.introStep, 4);
assert.equal(app.progress.done.has('intro'), false);
node('#definition-next').onclick();
assert.equal(app.progress.done.has('intro'), true);

// Verify Chapter 3 Section 1 completes after reading 3 cards and verifying equilibrium.
app.openLesson('mixed-def');
assert.equal(node('#lesson-chapter').textContent, '第三章 · 第一节');
node('#mdef-next').onclick();
node('#mdef-next').onclick();
assert.equal(app.progress.done.has('mixed-def'), false);
node('#mdef-eq').onclick();
assert.equal(app.progress.done.has('mixed-def'), true);

// Verify Chapter 3 Section 2 completes after collecting all 3 equilibria and testing deviation.
app.openLesson('mixed-bos');
assert.equal(node('#lesson-chapter').textContent, '第三章 · 第二节');
node('#mbos-eq-bb').onclick();
node('#mbos-eq-mix').onclick();
node('#mbos-eq-ss').onclick();
assert.equal(app.progress.done.has('mixed-bos'), false);
node('#mbos-dev-p2').onclick();
assert.equal(app.progress.done.has('mixed-bos'), true);

// Verify Chapter 3 Section 3 completes after testing mix and locating unique degenerated equilibrium.
app.openLesson('mixed-dilemma');
assert.equal(node('#lesson-chapter').textContent, '第三章 · 第三节');
node('#mdil-half').onclick();
assert.equal(app.progress.done.has('mixed-dilemma'), false);
node('#mdil-eq').onclick();
assert.equal(app.progress.done.has('mixed-dilemma'), true);

// Existing v1 progress ('bos') preserved alongside new completions.
const savedDone = JSON.parse(stored).done;
for (const id of ['bos', 'intro', 'mixed-def', 'mixed-bos', 'mixed-dilemma']) {
  assert.ok(savedDone.includes(id), `${id} should be saved in progress.`);
}

console.log('Mixed strategy checks passed: chapter metadata, 8-pin map invariant, Chapter 1 removal, BoS deviation invariance (202 points), Prisoner’s Dilemma grid (10,201 points), and Chapter 3 completion flows.');
