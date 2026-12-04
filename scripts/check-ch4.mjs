import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import vm from 'node:vm';
import * as math from '../dist/math.mjs';
import * as course from '../dist/course.mjs';
import * as nash from '../dist/nash-round.mjs';
import * as ch4 from '../dist/ch4.mjs';

// 1. Multi-season map architecture & 4-chapter assertions (compatible with Chapter 5+ additions).
assert.deepEqual(course.maps.map(m => m.id), ['spring', 'summer', 'autumn', 'winter']);
assert.equal(course.maps[0].available, true);
assert.equal(course.maps[1].available, true);
assert.deepEqual(course.chapters.slice(0, 4).map(c => `${c.label} · ${c.title}`), [
  '第一章 · 初识博弈论',
  '第二章 · 纳什均衡',
  '第三章 · 混合策略纳什均衡',
  '第四章 · 可理性化'
]);
assert.deepEqual(course.lessons.slice(11, 15).map(l => l.id), ['rat-dom', 'rat-iesda', 'rat-belief', 'rat-bos']);

const springPins = course.lessons.filter(l => l.map === 'spring');
const summerPins = course.lessons.filter(l => l.map === 'summer');
assert.equal(springPins.length, 8);
assert.equal(summerPins.length, 4);
assert.deepEqual(summerPins.map(l => l.place), ['向日葵锯木坊', '盛夏瓜果分拣棚', '晴夏观星塔', '荷塘夏日音乐亭']);

// 2. Section 1 math verification (PPT P4, P6, P7, P8).
// Standard Prisoner's Dilemma: Confess strictly dominates Don't Confess.
const pdDom = math.compareDominance(
  math.mixedRowPayoffs(math.matrices.dilemma, [0, 1]),
  math.mixedRowPayoffs(math.matrices.dilemma, [1, 0])
);
assert.equal(pdDom.strictlyDominates, true);

// PPT P6: Pure U or D alone does NOT dominate M; mixed (1/2, 0, 1/2) strictly dominates M.
assert.equal(math.evaluateP6Mix(1).strictlyDominates, false);
assert.equal(math.evaluateP6Mix(0).strictlyDominates, false);
assert.equal(math.evaluateP6Mix(1 / 3).strictlyDominates, false);
assert.equal(math.evaluateP6Mix(2 / 3).strictlyDominates, false);
const p6Half = math.evaluateP6Mix(.5);
assert.equal(p6Half.strictlyDominates, true);
assert.deepEqual(p6Half.mixPayoffs, [.5, .5]);

// PPT P7: Identical payoff vectors -> neither strictly nor weakly dominated for either player.
for (const player of [0, 1]) {
  const vecY = player === 0
    ? math.mixedRowPayoffs(math.ch4Matrices.p7.payoffs, [1, 0])
    : math.mixedColPayoffs(math.ch4Matrices.p7.payoffs, [1, 0]);
  const vecN = player === 0
    ? math.mixedRowPayoffs(math.ch4Matrices.p7.payoffs, [0, 1])
    : math.mixedColPayoffs(math.ch4Matrices.p7.payoffs, [0, 1]);
  assert.deepEqual(vecY, [1, 0]);
  assert.deepEqual(vecN, [1, 0]);
  assert.equal(math.compareDominance(vecY, vecN).strictlyDominates, false);
  assert.equal(math.compareDominance(vecY, vecN).weaklyDominates, false);
  assert.equal(math.compareDominance(vecN, vecY).strictlyDominates, false);
  assert.equal(math.compareDominance(vecN, vecY).weaklyDominates, false);
}

// PPT P8: Pure D strictly dominates mixed (1/2, 1/2, 0), though D does not dominate pure U or pure M.
assert.equal(math.evaluateP8Mix(1).strictlyDominates, false);
assert.equal(math.evaluateP8Mix(0).strictlyDominates, false);
const p8Half = math.evaluateP8Mix(.5);
assert.equal(p8Half.strictlyDominates, true);
assert.deepEqual(p8Half.mixPayoffs, [-.5, -.5]);

// 3. Section 2 math verification (PPT P10–P13).
const iesda = math.evaluateIesdaP10();
assert.equal(iesda.steps[1].witness.strictlyDominates, true);
assert.equal(iesda.steps[2].witness.strictlyDominates, true);
assert.equal(iesda.steps[3].witness.strictlyDominates, true);
assert.deepEqual(iesda.survivor, [1, 1]);
assert.deepEqual(iesda.survivorPayoff, [3, 1]);

const p12 = math.inspectP12Limitation();
assert.deepEqual(p12.pureNE, [[2, 2]]);
assert.deepEqual(p12.rowsProtected, [true, true, true]);
assert.deepEqual(p12.colsProtected, [true, true, true]);
assert.equal(p12.anyDominated, false);

const weakU = math.evaluateWeakOrderP13('U');
assert.equal(weakU.steps[1].witness.weaklyDominates, true);
assert.equal(weakU.steps[1].witness.strictlyDominates, false);
assert.equal(weakU.steps[2].witness.weaklyDominates, true);
assert.deepEqual(weakU.payoff, [2, 1]);

const weakD = math.evaluateWeakOrderP13('D');
assert.equal(weakD.steps[1].witness.weaklyDominates, true);
assert.equal(weakD.steps[1].witness.strictlyDominates, false);
assert.equal(weakD.steps[2].witness.weaklyDominates, true);
assert.deepEqual(weakD.payoff, [1, 1]);

// 4. Section 4 math verification (BoS Rationalizability & Cournot bounds).
const bsMismatch = math.evaluateBosBelief(1, 0);
assert.equal(bsMismatch.supportsBS, true);
assert.equal(bsMismatch.supportsBB, false);
assert.equal(bsMismatch.supportsSS, false);
assert.equal(math.inspectProfile(math.matrices.bos, 0, 1).equilibrium, false, '(B, S) is NOT a Nash equilibrium.');

const bsBoundary = math.evaluateBosBelief(1 / 3, 2 / 3);
assert.equal(bsBoundary.supportsBS, true);
assert.equal(bsBoundary.supportsBB, true);
assert.equal(bsBoundary.supportsSS, true);

const cournot = math.cournotIesdaBounds(12, 0, 5);
assert.equal(cournot.equilibrium, 4);
assert.deepEqual(cournot.bounds[1], { round: 1, low: 0, high: 6 });
assert.deepEqual(cournot.bounds[2], { round: 2, low: 3, high: 6 });
assert.deepEqual(cournot.bounds[3], { round: 3, low: 3, high: 4.5 });

// 5. Minimal DOM app test for multi-season map switch, old v1 progress compatibility, and Chapter 4 completion.
const nodes = new Map();
function makeNode(id) {
  if (!nodes.has(id)) nodes.set(id, {
    innerHTML: '', textContent: '', value: '', src: '', width: 0, height: 0, style: {}, scrollTop: 0, disabled: false,
    dataset: {}, classList: { add() {}, remove() {}, toggle() {} }, addEventListener() {}, focus() {}, close() {}, showModal() {}
  });
  return nodes.get(id);
}
function queryAll(selector) {
  const html = makeNode('#lesson-body').innerHTML;
  if (selector === '[data-dom-tab]') {
    return ['p6', 'p7', 'p8'].map(tab => {
      const btn = makeNode(`#tab-${tab}`);
      btn.dataset = { domTab: tab };
      return btn;
    });
  }
  if (selector === '[data-belief-level]') {
    return [1, 2, 3, 4].map(lvl => {
      const btn = makeNode(`#lvl-${lvl}`);
      btn.dataset = { beliefLevel: String(lvl) };
      return btn;
    });
  }
  if (selector === '[data-quiz-id]') {
    const out = [];
    for (const qid of ['q1', 'q2', 'q3']) {
      for (const idx of [0, 1, 2]) {
        if (html.includes(`data-quiz-id="${qid}"`)) {
          const btn = makeNode(`#quiz-${qid}-${idx}`);
          btn.dataset = { quizId: qid, quizIdx: String(idx) };
          out.push(btn);
        }
      }
    }
    return out;
  }
  return [];
}

let stored = JSON.stringify({ done: ['intro', 'nash', 'mixed-def'], last: 'intro' });
const appSource = await readFile(new URL('../dist/app.mjs', import.meta.url), 'utf8');
const context = vm.createContext({
  ...math, ...course, ...nash, ...ch4,
  document: { querySelector: makeNode, getElementById: id => makeNode(`#${id}`), querySelectorAll: queryAll },
  localStorage: { getItem: () => stored, setItem: (_, value) => { stored = value; } },
  setTimeout: () => 0, clearTimeout() {}
});
const runnable = appSource.replace(/^import .*;\r?\n/gm, '');
vm.runInContext(runnable + '\nglobalThis.testApp = { state, progress, openLesson, selectMap };', context);
const app = context.testApp;

// Initial load stays on spring map with 8 pins and preserves old v1 progress.
assert.equal(app.state.map, 'spring');
assert.equal(makeNode('#map-background').src, './assets/village.png');
assert.equal((makeNode('#map-pins').innerHTML.match(/class="map-pin/g) || []).length, 8);
assert.equal(app.progress.done.has('intro'), true);
assert.equal(app.progress.done.has('nash'), true);
assert.equal(app.progress.done.has('mixed-def'), true);
assert.equal(makeNode('#progress-count').textContent, `3 / ${course.lessons.length}`);

// Switching to summer map updates image to village-summer.png and shows 4 pins.
app.selectMap('summer');
assert.equal(app.state.map, 'summer');
assert.equal(makeNode('#map-background').src, './assets/village-summer.png');
assert.equal((makeNode('#map-pins').innerHTML.match(/class="map-pin/g) || []).length, 4);

// Opening a Chapter 3 lesson does NOT alter map; opening Chapter 2 syncs back to spring; opening Chapter 4 syncs to summer.
app.openLesson('mixed-bos');
assert.equal(app.state.map, 'summer');
app.openLesson('bos');
assert.equal(app.state.map, 'spring');
app.openLesson('rat-dom');
assert.equal(app.state.map, 'summer');
assert.equal(makeNode('#lesson-chapter').textContent, '第四章 · 向日葵锯木坊');

// Complete rat-dom (all 3 labs).
makeNode('#dom-p6-half').onclick();
makeNode('#tab-p7').onclick();
makeNode('#dom-p7-confirm').onclick();
makeNode('#tab-p8').onclick();
makeNode('#dom-p8-half').onclick();
assert.equal(app.progress.done.has('rat-dom'), true);

// Complete rat-iesda (3-step IESDA + P12 check & NE + weak paths U & D).
app.openLesson('rat-iesda');
makeNode('#iesda-del-l').onclick(); // out-of-order guard
assert.equal(app.state.ch4.iesda.step, 0);
makeNode('#iesda-del-d').onclick();
makeNode('#iesda-del-l').onclick();
makeNode('#iesda-del-u').onclick();
makeNode('#p12-check-dom').onclick();
makeNode('#p12-show-ne').onclick();
makeNode('#p12-reset').onclick();
assert.equal(app.state.ch4.iesda.p12Checked, false);
assert.equal(app.state.ch4.iesda.p12ShowNE, false);
makeNode('#p12-check-dom').onclick();
makeNode('#p12-show-ne').onclick();
makeNode('#weak-u-1').onclick();
makeNode('#weak-u-2').onclick();
makeNode('#weak-d-1').onclick();
makeNode('#weak-d-2').onclick();
assert.equal(app.progress.done.has('rat-iesda'), true);

// Complete rat-belief (4 levels + 3 correct quiz answers).
app.openLesson('rat-belief');
makeNode('#lvl-2').onclick();
makeNode('#lvl-3').onclick();
makeNode('#lvl-4').onclick();
makeNode('#quiz-q1-1').onclick();
makeNode('#quiz-q2-1').onclick();
makeNode('#quiz-q3-0').onclick();
assert.equal(app.progress.done.has('rat-belief'), true);

// Complete rat-bos (mismatch belief + extension summary read).
app.openLesson('rat-bos');
makeNode('#ch4-bos-mismatch').onclick();
assert.equal(app.progress.done.has('rat-bos'), false);
makeNode('#ch4-bos-ext-read').onclick();
assert.equal(app.progress.done.has('rat-bos'), true);

const saved = JSON.parse(stored).done;
for (const id of ['intro', 'nash', 'mixed-def', 'rat-dom', 'rat-iesda', 'rat-belief', 'rat-bos']) {
  assert.ok(saved.includes(id), `Saved v1 progress should contain ${id}`);
}
assert.equal(makeNode('#progress-count').textContent, `7 / ${course.lessons.length}`);

console.log('Chapter 4 checks passed: four-season map switch, dominance (P4/P6/P7/P8), IESDA (P10/P12), weak-dominance order paths (P13), BoS rationalizability (P17), Cournot bounds, and v1 progress compatibility.');
