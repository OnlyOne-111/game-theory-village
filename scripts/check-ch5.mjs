import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import vm from 'node:vm';
import * as math from '../dist/math.mjs';
import * as course from '../dist/course.mjs';
import * as nash from '../dist/nash-round.mjs';
import * as ch4 from '../dist/ch4.mjs';
import * as ch5 from '../dist/ch5.mjs';

// 1. Five-chapter & autumn map verification (compatible with Chapter 6 additions).
assert.equal(course.maps[2].id, 'autumn');
assert.equal(course.maps[2].available, true);
assert.equal(course.maps[2].image, './assets/village-autumn.png');
assert.deepEqual(course.chapters.slice(0, 5).map(c => `${c.label} · ${c.title}`), [
  '第一章 · 初识博弈论',
  '第二章 · 纳什均衡',
  '第三章 · 混合策略纳什均衡',
  '第四章 · 可理性化',
  '第五章 · 知识'
]);
assert.deepEqual(course.lessons.slice(15, 19).map(l => l.id), ['know-hats', 'know-part', 'know-func', 'know-common']);
const autumnPins = course.lessons.filter(l => l.map === 'autumn');
assert.equal(autumnPins.length, 4);
assert.deepEqual(autumnPins.map(l => l.place), ['红叶圆桌亭', '秋谷分格仓', '落叶推演塔', '丰收骰子酒馆与邮驿']);

// 2. Section 1 math verification: Hat Puzzle simulation (Q1, Q2, Q3, all-red).
const q1 = math.simulateHatPuzzle(4, 1);
assert.equal(q1.redRaiseRound, 1);
assert.equal(q1.blackRaiseRound, 2);
assert.equal(q1.allRaisedRound, 2);
assert.equal(q1.rounds[0].redRaised, 1);
assert.equal(q1.rounds[1].blackRaised, 3);

const q2 = math.simulateHatPuzzle(4, 2);
assert.equal(q2.rounds[0].totalRaised, 0);
assert.equal(q2.redRaiseRound, 2);
assert.equal(q2.blackRaiseRound, 3);
assert.equal(q2.allRaisedRound, 3);

const q3 = math.simulateHatPuzzle(5, 3);
assert.equal(q3.rounds[0].totalRaised, 0);
assert.equal(q3.rounds[1].totalRaised, 0);
assert.equal(q3.redRaiseRound, 3);
assert.equal(q3.blackRaiseRound, 4);
assert.equal(q3.rounds[2].redRaised, 3);
assert.equal(q3.rounds[3].blackRaised, 2);

const allRed = math.simulateHatPuzzle(3, 3);
assert.equal(allRed.redRaiseRound, 3);
assert.equal(allRed.blackRaiseRound, null);
assert.equal(allRed.allRaisedRound, 3);

// 3. Section 2 math verification: n=3 state space (7 states), boundary singleton, axioms P1 & P2.
const states3 = math.hatStates(3);
assert.equal(states3.length, 7);
assert.equal(states3.includes('BBB'), false);

for (let i = 0; i < 3; i++) {
  const part = math.hatInitialPartition(3, i);
  assert.equal(part.blocks.length, 4);
  const axioms = math.checkPartitionalAxioms(part.states, part.map);
  assert.equal(axioms.p1, true);
  assert.equal(axioms.p2, true);
  assert.equal(axioms.partitional, true);
  // Boundary special case: c_{-i} all black => singleton P_i^1(c) = {c}.
  const singleState = ['RBB', 'BRB', 'BBR'][i];
  assert.deepEqual(part.map[singleState], [singleState]);
}
// Negative axiom test: non-partitional mapping fails P1/P2.
const badAxioms = math.checkPartitionalAxioms(['a', 'b'], { a: ['a', 'b'], b: ['b'] });
assert.equal(badAxioms.p1, true);
assert.equal(badAxioms.p2, false);
assert.equal(badAxioms.partitional, false);

// 4. Section 3 math verification: dynamic contraction P_i^1 -> P_i^2 -> P_i^3 and K1-K3.
const stages = math.hatContractionStages(3);
assert.equal(stages.length, 3);
assert.deepEqual(stages[0].eliminated, ['RBB', 'BRB', 'BBR']);
assert.deepEqual(stages[1].eliminated, ['RRB', 'RBR', 'BRR']);
assert.deepEqual(stages[2].remaining, ['RRR']);
assert.deepEqual(stages[1].partitions[0].RRB, ['RRB']);
assert.deepEqual(stages[1].partitions[1].RRB, ['RRB']);
assert.deepEqual(stages[1].partitions[2].RRB, ['RRB', 'RRR']);
assert.deepEqual(stages[1].whoKnows.RRB, [true, true, false]);
assert.deepEqual(stages[2].whoKnows.RRR, [true, true, true]);

const p1 = math.hatInitialPartition(3, 0);
const kCheckA = math.verifyKnowledgeProperties(p1.states, p1.map, ['RBB', 'BRB', 'RRB', 'BBR'], ['RBB', 'BBR', 'RBR', 'BRR']);
assert.equal(kCheckA.k1Holds, true);
assert.equal(kCheckA.k3Holds, true);
assert.deepEqual(kCheckA.kE, ['RBB', 'BRB', 'RRB']);
assert.deepEqual(kCheckA.kF, ['RBB', 'BBR', 'RBR']);
assert.deepEqual(kCheckA.kOfInter, ['RBB']);

const kCheckB = math.verifyKnowledgeProperties(p1.states, p1.map, ['RBB', 'BRB', 'RRB'], ['RBB', 'BRB', 'RRB', 'BBR', 'RBR']);
assert.equal(kCheckB.eSubsetF, true);
assert.equal(kCheckB.k2Holds, true);
assert.equal(kCheckB.k3Holds, true);

// 5. Section 4 math verification: Dice experiment across ALL 6 states for both events!
const e5 = [1, 2, 3, 4, 5];
const e4 = [1, 2, 3, 4];
const ck5 = math.evaluateDiceCommonKnowledge(e5, 4);
assert.deepEqual(ck5.k1E, e5);
assert.deepEqual(ck5.k2E, e5);
assert.deepEqual(ck5.mutual, e5);
assert.deepEqual(ck5.commonKnowledge, e5);
for (const step of ck5.chainFrom1) assert.deepEqual(step.states, e5);
for (const step of ck5.chainFrom2) assert.deepEqual(step.states, e5);

const ck4 = math.evaluateDiceCommonKnowledge(e4, 4);
assert.deepEqual(ck4.k1E, [1, 2]);
assert.deepEqual(ck4.k2E, [1, 2, 3, 4]);
assert.deepEqual(ck4.mutual, [1, 2]);
assert.deepEqual(ck4.chainFrom1.map(s => s.states), [[1, 2], [1], [], []]);
assert.deepEqual(ck4.chainFrom2.map(s => s.states), [[1, 2, 3, 4], [1, 2], [1], []]);
assert.deepEqual(ck4.commonKnowledge, []);

for (const omega of [1, 2, 3, 4, 5, 6]) {
  const s5 = math.inspectDiceState(e5, omega);
  assert.equal(s5.inEvent, omega <= 5);
  assert.equal(s5.isCommon, omega <= 5);
  const s4 = math.inspectDiceState(e4, omega);
  assert.equal(s4.inEvent, omega <= 4);
  assert.equal(s4.isMutual, omega === 1 || omega === 2);
  assert.equal(s4.isCommon, false);
}

// 6. Minimal DOM app test: autumn map switch, Chapter 5 completion, v1 preservation, and reset-all-progress control.
const nodes = new Map();
function makeNode(id) {
  if (!nodes.has(id)) nodes.set(id, {
    innerHTML: '', textContent: '', value: '', src: '', width: 0, height: 0, style: {}, scrollTop: 0, disabled: false, open: false,
    dataset: {}, classList: { add() {}, remove() {}, toggle() {} }, addEventListener() {}, focus() {}, close() { this.open = false; }, showModal() { this.open = true; }
  });
  return nodes.get(id);
}
function queryAll(selector) {
  if (selector === '[data-part-state]') {
    return ['RBB', 'RRB'].map(st => { const b = makeNode(`#st-${st}`); b.dataset = { partState: st }; return b; });
  }
  if (selector === '[data-dice-omega]') {
    return [1, 2, 3, 4, 5, 6].map(d => { const b = makeNode(`#omega-${d}`); b.dataset = { diceOmega: String(d) }; return b; });
  }
  return [];
}

let stored = JSON.stringify({ done: ['intro', 'rat-dom'], last: 'intro' });
const appSource = await readFile(new URL('../dist/app.mjs', import.meta.url), 'utf8');
const context = vm.createContext({
  ...math, ...course, ...nash, ...ch4, ...ch5,
  document: { querySelector: makeNode, getElementById: id => makeNode(`#${id}`), querySelectorAll: queryAll },
  localStorage: {
    getItem: () => stored,
    setItem: (_, value) => { stored = value; },
    removeItem: () => { stored = null; }
  },
  setTimeout: () => 0, clearTimeout() {}
});
const runnable = appSource.replace(/^import .*;\r?\n/gm, '');
vm.runInContext(runnable + '\nglobalThis.testApp = { state, progress, openLesson, selectMap, resetAllProgress };', context);
const app = context.testApp;

// Verify autumn map switch and 4 pins.
app.selectMap('autumn');
assert.equal(app.state.map, 'autumn');
assert.equal(makeNode('#map-background').src, './assets/village-autumn.png');
assert.equal((makeNode('#map-pins').innerHTML.match(/class="map-pin/g) || []).length, 4);

// Complete Section 1 (know-hats): Q1, Q2, Q3.
app.openLesson('know-hats');
assert.equal(makeNode('#lesson-chapter').textContent, '第五章 · 红叶圆桌亭');
makeNode('#hat-preset-q1').onclick();
makeNode('#hat-step-btn').onclick();
makeNode('#hat-step-btn').onclick();
makeNode('#hat-preset-q2').onclick();
makeNode('#hat-step-btn').onclick();
makeNode('#hat-step-btn').onclick();
makeNode('#hat-step-btn').onclick();
makeNode('#hat-preset-q3').onclick();
for (let i = 0; i < 4; i++) makeNode('#hat-step-btn').onclick();
assert.equal(app.progress.done.has('know-hats'), true);

// Complete Section 2 (know-part): singleton + pair + P1 & P2.
app.openLesson('know-part');
makeNode('#st-RBB').onclick();
makeNode('#st-RRB').onclick();
makeNode('#part-check-p1').onclick();
makeNode('#part-check-p2').onclick();
makeNode('#part-reset').onclick();
assert.equal(app.state.ch5.part.checkedP1, false);
assert.equal(app.state.ch5.part.checkedP2, false);
makeNode('#part-check-p1').onclick();
makeNode('#part-check-p2').onclick();
assert.equal(app.progress.done.has('know-part'), true);

// Complete Section 3 (know-func): stage 3 + K1/K2/K3.
app.openLesson('know-func');
makeNode('#func-stage-2').onclick();
makeNode('#func-stage-3').onclick();
makeNode('#verify-k1').onclick();
makeNode('#verify-k2').onclick();
makeNode('#verify-k3').onclick();
makeNode('#func-k-reset').onclick();
assert.equal(app.state.ch5.func.k1Done, false);
assert.equal(app.state.ch5.func.k2Done, false);
assert.equal(app.state.ch5.func.k3Done, false);
makeNode('#verify-k1').onclick();
makeNode('#verify-k2').onclick();
makeNode('#verify-k3').onclick();
assert.equal(app.progress.done.has('know-func'), true);

// Complete Section 4 (know-common): E5 + E4 at omega=1 + extensions read.
app.openLesson('know-common');
makeNode('#dice-ev-e5').onclick();
makeNode('#dice-expand-all').onclick();
makeNode('#dice-ev-e4').onclick();
makeNode('#omega-1').onclick();
makeNode('#dice-expand-all').onclick();
makeNode('#ch5-ext-read').onclick();
assert.equal(app.progress.done.has('know-common'), true);
assert.equal(makeNode('#progress-count').textContent, `6 / ${course.lessons.length}`);

// Verify reset-all-progress control via inline sidebar trigger -> confirm!
makeNode('#sidebar-reset-trigger').onclick();
assert.equal(app.state.resetConfirm, true);
makeNode('#sidebar-reset-confirm').onclick();
assert.equal(app.progress.done.size, 0);
assert.equal(stored, null);
assert.equal(makeNode('#progress-count').textContent, `0 / ${course.lessons.length}`);
assert.equal(makeNode('#progress-percent').textContent, '0%');
assert.equal(app.state.resetConfirm, false);

console.log('Chapter 5 checks passed: autumn map (4 pins), hat puzzle Q1-Q3/all-red, n=3 partitions & P1/P2, contraction P1->P2->P3 & K1-K3, dice 6-state common knowledge, and reset-all-progress control.');
