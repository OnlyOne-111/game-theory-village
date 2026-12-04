import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import vm from 'node:vm';
import * as math from '../dist/math.mjs';
import * as course from '../dist/course.mjs';
import * as nash from '../dist/nash-round.mjs';
import * as ch4 from '../dist/ch4.mjs';
import * as ch5 from '../dist/ch5.mjs';
import * as ch6 from '../dist/ch6.mjs';

// 1. Full 6-chapter / 25-lesson catalog & all four seasons enabled.
assert.equal(course.maps.length, 4);
assert.ok(course.maps.every(m => m.available), 'All 4 seasonal maps must be enabled.');
assert.deepEqual(course.maps.map(m => m.label), ['春', '夏', '秋', '冬']);
assert.deepEqual(course.maps.map(m => m.seasonHeader), ['春日', '夏季', '秋季', '冬季']);
assert.deepEqual(course.maps.map(m => m.seasonSubtitle), ['', '', '', '']);
assert.equal(course.maps[3].id, 'winter');
assert.equal(course.maps[3].image, './assets/village-winter.png');

// Verify updated Chapter 1 copy and deleted UI strings never regress.
assert.deepEqual(course.definitions.map(d => d.explanation), [
  '卖家的定价策略会影响顾客的去向，而顾客与竞争对手的反应，也会反过来左右你的决策。',
  '我们会将情境拆解为参与者、策略与收益，并借助清晰的模型对比不同选择。',
  '谁能参与、有哪些可选行动、如何结束，这些规则共同决定了一场游戏如何展开。',
  '接下来的课程还将探讨合作与协调，以及参与者利益部分重合的情境。',
  '每次作选择时，想一想其他人会怎么选，以及他们为什么会这样选。'
]);
assert.equal(course.definitions[2].translation, '游戏是一种有结构的玩乐活动。');
assert.equal(course.definitions[3].translation, '游戏可以指参与者遵循规则、展开直接较量的体力或智力竞赛。');
assert.ok(course.definitions.every(d => !d.source && !d.url && !d.note), 'Chapter 1 source/note citations must be removed.');

const [indexHtml, courseSrc, appSrcCheck, mathSrcCheck, ch4SrcCheck, ch5SrcCheck, ch6SrcCheck] = await Promise.all([
  readFile(new URL('../dist/index.html', import.meta.url), 'utf8'),
  readFile(new URL('../dist/course.mjs', import.meta.url), 'utf8'),
  readFile(new URL('../dist/app.mjs', import.meta.url), 'utf8'),
  readFile(new URL('../dist/math.mjs', import.meta.url), 'utf8'),
  readFile(new URL('../dist/ch4.mjs', import.meta.url), 'utf8'),
  readFile(new URL('../dist/ch5.mjs', import.meta.url), 'utf8'),
  readFile(new URL('../dist/ch6.mjs', import.meta.url), 'utf8')
]);
for (const removed of [
  '春日 · 学习季', '每一个选择，都有回响', '春 · 序与纳什', '第 1–2 章春季地图',
  '夏日 · 思辨季', '剔除劣势，看见理性链条', '夏 · 可理性化', '第 4 章夏季地图',
  '秋日 · 明辨季', '信息划分，看见共同知识', '秋 · 知识与共识', '第 5 章秋季地图',
  '冬日 · 推演季', '步步为营，逆向看穿未来', '冬 · 扩展式博弈', '第 6 章冬季地图',
  '内容与数字', '继续阅读', '资料核对于 2026 年 12 月 4 日', '春夏秋冬四季小镇插画为像素风素材',
  '按所提供讲义保留的导入表述', '原讲义标注 Wikipedia', '按讲义保留的 Wikipedia 引文',
  '当前词条使用其他措辞描述策略互动的数学建模', '本次在 Wikipedia 的 Outline of games 中核验到该表述',
  'Merriam-Webster · Game', '课程作者的直观概括 · Myself', '游戏是一种有结构的玩耍活动。', '这是一种词典释义。',
  '再探索一步 · 混合策略均衡', '与所提供讲义矩阵的调整',
  '离散价格步长可能出现额外均衡', '1830 年电锯发明之前', '锯木坊热身', '与讲义 P4 矩阵的校对说明',
  '走进盛夏瓜果分拣棚', '登上晴夏观星塔', '荷塘夏日音乐亭再次奏响',
  '深秋红叶圆桌亭里', '走进秋谷分格仓', '登上落叶推演塔', '走进丰收骰子酒馆与邮驿',
  '冰封海盗港里', '站在雾凇雪松亭下', '围坐在暖炉策略木屋', '登上多层嵌套的冰晶雪塔', '冬日蒸汽工坊里', '来到全站收官之站——冰湖雪原赛道',
  '斯塔克尔伯格', '你的一步', '也在改变别人的选择'
]) {
  for (const [name, src] of [['index.html', indexHtml], ['course.mjs', courseSrc], ['app.mjs', appSrcCheck], ['ch4.mjs', ch4SrcCheck], ['ch5.mjs', ch5SrcCheck], ['ch6.mjs', ch6SrcCheck]]) {
    assert.ok(!src.includes(removed), `${name} must not contain: ${removed}`);
  }
}
for (const [name, src] of [['course.mjs', courseSrc], ['ch4.mjs', ch4SrcCheck], ['ch5.mjs', ch5SrcCheck], ['ch6.mjs', ch6SrcCheck]]) {
  assert.ok(!/PPT/.test(src), `${name} must not contain PPT references.`);
  assert.ok(!/(?<![A-Za-z])P([3-9]|[1-4]\d)/.test(src), `${name} must not contain slide numbers.`);
}
assert.ok(!/(?<![A-Za-z])P(8|11|12|13|15|16|17|18|20|25|27|28|29|30|39)\b/.test(mathSrcCheck), 'math.mjs labels must not contain PPT slide numbers.');
assert.deepEqual(course.chapters.map(c => `${c.label} · ${c.title}`), [
  '第一章 · 初识博弈论',
  '第二章 · 纳什均衡',
  '第三章 · 混合策略纳什均衡',
  '第四章 · 可理性化',
  '第五章 · 知识',
  '第六章 · 完美信息扩展式博弈'
]);
assert.deepEqual(course.futureChapters, []);
assert.equal(course.lessons.length, 25);
assert.deepEqual(course.lessons.slice(19).map(l => l.id), [
  'ext-pirates', 'ext-tree', 'ext-strat', 'ext-spne', 'ext-stackelberg', 'ext-race'
]);
assert.equal(course.lessons.find(l => l.id === 'ext-stackelberg').title, '斯塔克伯格博弈');
const winterPins = course.lessons.filter(l => l.map === 'winter');
assert.equal(winterPins.length, 6);
assert.deepEqual(winterPins.map(l => l.place), [
  '冰封海盗港', '雾凇雪松亭', '暖炉策略木屋', '冰晶雪塔', '冬日蒸汽工坊', '冰湖雪原赛道'
]);

// 2. Section 1 math verification: Pirate Game 1-5 backward induction & PPT P4 erratum.
const pirate = math.solvePirateGame(100);
assert.equal(pirate.proposalCountA, 4598126);
assert.equal(math.binomial(104, 4), 4598126);
assert.deepEqual(pirate.stages[0].plans, [[100]]);
assert.equal(pirate.stages[1].passes, false);
assert.deepEqual(pirate.stages[2].plans, [[100, 0, 0]]);
assert.deepEqual(pirate.stages[3].plans, [[98, 0, 1, 1]]);
assert.deepEqual(pirate.stages[4].plans, [[97, 0, 1, 0, 2], [97, 0, 1, 2, 0]]);

assert.equal(math.evaluatePirateProposal([97, 0, 1, 0, 2]).passes, true);
assert.equal(math.evaluatePirateProposal([97, 0, 1, 0, 2]).yesCount, 3);
assert.equal(math.evaluatePirateProposal([97, 0, 1, 2, 0]).passes, true);
assert.equal(math.evaluatePirateProposal([97, 0, 1, 2, 0]).yesCount, 3);
// PPT P4 misprint (97, 0, 2, 0, 1) must FAIL under strict majority + bloodthirsty tie-breaker!
const p4Eval = math.evaluatePirateProposal([97, 0, 2, 0, 1]);
assert.equal(p4Eval.passes, false);
assert.equal(p4Eval.yesCount, 2);
assert.equal(p4Eval.votes[4].yes, false, 'Pirate E must reject when offered 1 == 1.');

// 3. Sections 2-4 math verification: Classic extensive-form trees (NE & SPNE).
const entry = math.evaluateTreeStrategicForm('entry');
assert.equal(entry.subgameCount, 2);
assert.deepEqual(entry.neProfiles, [['In', 'Acquiesce'], ['Out', 'Fight']]);
assert.deepEqual(entry.spneProfiles, [['In', 'Acquiesce']]);

const variant = math.evaluateTreeStrategicForm('entryVariant');
assert.equal(variant.subgameCount, 2);
assert.deepEqual(variant.spneProfiles, [['In', 'Acquiesce'], ['Out', 'Fight']]);

const two = math.evaluateTreeStrategicForm('twoStage');
assert.equal(two.subgameCount, 3);
assert.deepEqual(two.neProfiles, [['C', 'EG'], ['C', 'EH']]);
assert.deepEqual(two.spneProfiles, [['C', 'EH']]);

const three = math.evaluateTreeStrategicForm('threeStage');
assert.equal(three.subgameCount, 3);
assert.deepEqual(math.ch6Trees.threeStage.outcome('CH', 'E'), { history: '(C, E, H)', payoff: [0, 0] });
assert.deepEqual(three.neProfiles, [['CH', 'F'], ['DG', 'E'], ['DH', 'E']]);
assert.deepEqual(three.spneProfiles, [['DG', 'E']]);

// 4. Section 5 math verification: Stackelberg continuous equilibrium & Cournot comparison.
const st = math.evaluateStackelberg(5, 12, 2);
assert.equal(st.q2, 2.5);
assert.equal(st.price, 4.5);
assert.equal(st.pi1, 12.5);
assert.equal(st.pi2, 6.25);
assert.ok(Math.abs(st.cournot.q1 - 10 / 3) < 1e-10);
assert.ok(Math.abs(st.cournot.pi1 - 100 / 9) < 1e-10);
assert.ok(st.stackelberg.pi1 > st.cournot.pi1 && st.cournot.pi1 > st.stackelberg.pi2);
// Verify PPT P33 erratum branch: q1 > a - c => b2(q1) = 0.
assert.equal(math.evaluateStackelberg(11, 12, 2).q2, 0);
for (let q = 0; q <= 12; q += 0.25) {
  assert.ok(st.pi1 >= math.evaluateStackelberg(q, 12, 2).pi1 - 1e-10, 'q1=5 maximizes leader profit.');
}

// 5. Section 6 math verification: A Race 4x4 dynamic programming solver.
const race = math.solveRaceGrid({ maxK: 4, v1: 5, v2: 5, c1: 1, c2: 3 });
assert.deepEqual(race.g1[1][1].payoff, [4, 0]);
assert.equal(race.g1[1][1].bestStep, 1);
assert.deepEqual(race.g1[2][1].payoff, [2, 0]);
assert.equal(race.g1[2][1].bestStep, 2);
assert.deepEqual(race.g1[2][2].payoff, [2, 0]);
assert.equal(race.g1[2][2].bestStep, 2);
assert.deepEqual(race.g1[2][3].payoff, [3, 0]);
assert.equal(race.g1[2][3].bestStep, 1);
assert.deepEqual(race.g1[3][1].payoff, [0, 4]);
assert.equal(race.g1[3][1].bestStep, 0);
assert.deepEqual(race.g1[3][2].payoff, [0, 3]);
assert.equal(race.g1[3][2].bestStep, 0);
assert.deepEqual(race.g1[3][3].payoff, [2, 0]);
assert.equal(race.g1[3][3].bestStep, 1);
assert.deepEqual(race.g1[4][3].bestSteps, [0, 2]);
assert.deepEqual(race.g1[4][4].payoff, [1, 0]);
assert.equal(race.g1[4][4].bestStep, 1);
// Reactivity check with low prize v1=v2=2: at (2,1), sprinting 2 costs 3 > 2, so P1 concedes (0).
const raceLow = math.solveRaceGrid({ maxK: 4, v1: 2, v2: 2, c1: 1, c2: 3 });
assert.equal(raceLow.g1[2][1].bestStep, 0);

// 6. Minimal DOM app test: winter map (6 pins), full Ch6 6-section completion, old v1 progress preservation.
const nodes = new Map();
function makeNode(id) {
  if (!nodes.has(id)) nodes.set(id, {
    innerHTML: '', textContent: '', value: '', src: '', width: 0, height: 0, style: {}, scrollTop: 0, disabled: false, open: false,
    dataset: {}, classList: { add() {}, remove() {}, toggle() {} }, addEventListener() {}, focus() {}, close() { this.open = false; }, showModal() { this.open = true; }
  });
  return nodes.get(id);
}
function queryAll(selector) {
  if (selector === '[data-pirate-test]') {
    return ['sol1', 'sol2', 'ppt4'].map(k => { const b = makeNode(`#ptest-${k}`); b.dataset = { pirateTest: k }; return b; });
  }
  if (selector === '[data-tree-tab]') {
    return ['entry', 'twoStage', 'variant'].map(k => { const b = makeNode(`#ttab-${k}`); b.dataset = { treeTab: k }; return b; });
  }
  if (selector === '[data-entry-cell]') {
    return ['0,0', '1,1'].map(k => { const b = makeNode(`#ecell-${k}`); b.dataset = { entryCell: k }; return b; });
  }
  if (selector === '[data-spne-tab]') {
    return ['entry', 'twoStage', 'threeStage'].map(k => { const b = makeNode(`#stab-${k}`); b.dataset = { spneTab: k }; return b; });
  }
  if (selector === '[data-spne-sg]') {
    const tab = app.state.ch6.spne.tab;
    return math.ch6Trees[tab].subgames.map(sg => { const b = makeNode(`#ssg-${tab}-${sg}`); b.dataset = { spneSg: sg }; return b; });
  }
  if (selector === '[data-spne-prune]') {
    const tab = app.state.ch6.spne.tab;
    const count = tab === 'entry' ? 2 : 3;
    return Array.from({ length: count }, (_, i) => { const b = makeNode(`#sprune-${tab}-${i + 1}`); b.dataset = { spnePrune: String(i + 1) }; return b; });
  }
  return [];
}

let stored = JSON.stringify({ done: ['intro', 'bos', 'mixed-def', 'rat-dom', 'know-hats'], last: 'intro' });
const appSource = await readFile(new URL('../dist/app.mjs', import.meta.url), 'utf8');
const context = vm.createContext({
  ...math, ...course, ...nash, ...ch4, ...ch5, ...ch6,
  document: { querySelector: makeNode, getElementById: id => makeNode(`#${id}`), querySelectorAll: queryAll },
  localStorage: { getItem: () => stored, setItem: (_, value) => { stored = value; }, removeItem: () => { stored = null; } },
  setTimeout: () => 0, clearTimeout() {}
});
const runnable = appSource.replace(/^import .*;\r?\n/gm, '');
vm.runInContext(runnable + '\nglobalThis.testApp = { state, progress, openLesson, selectMap };', context);
const app = context.testApp;

// Verify winter map switch & zero future-chapters placeholder.
assert.ok(!makeNode('#course-nav').innerHTML.includes('future-chapter'), 'No future chapter placeholders remain.');
app.selectMap('winter');
assert.equal(app.state.map, 'winter');
assert.equal(makeNode('#map-background').src, './assets/village-winter.png');
assert.equal((makeNode('#map-pins').innerHTML.match(/class="map-pin/g) || []).length, 6);

// Complete all 6 Chapter 6 lessons & verify each new reset control.
app.openLesson('ext-pirates');
for (let i = 0; i < 4; i++) makeNode('#pirate-next-stage').onclick();
makeNode('#ptest-ppt4').onclick();
assert.equal(app.progress.done.has('ext-pirates'), true);
makeNode('#pirate-reset').onclick();
assert.equal(app.state.ch6.pirates.stage, 1);
assert.equal(app.state.ch6.pirates.testedKey, 'sol1');

app.openLesson('ext-tree');
makeNode('#tree-entry-bi').onclick();
assert.equal(app.state.ch6.tree.entryBI, true);
makeNode('#tree-entry-reset').onclick();
assert.equal(app.state.ch6.tree.entryBI, false);
makeNode('#ttab-twoStage').onclick();
makeNode('#tree-two-bi').onclick();
makeNode('#ttab-variant').onclick();
makeNode('#tree-var-f').onclick();
assert.equal(app.progress.done.has('ext-tree'), true);

app.openLesson('ext-strat');
makeNode('#strat-2c-e').onclick();
makeNode('#strat-3r-d').onclick();
makeNode('#ecell-0,0').onclick();
makeNode('#ecell-1,1').onclick();
assert.equal(app.progress.done.has('ext-strat'), true);

app.openLesson('ext-spne');
// Verify clicking a selected subgame button toggles/resets it!
makeNode('#ssg-entry-∅').onclick();
assert.equal(app.state.ch6.spne.entry.subgames.has('∅'), true);
makeNode('#ssg-entry-∅').onclick();
assert.equal(app.state.ch6.spne.entry.subgames.has('∅'), false);
makeNode('#sprune-entry-1').onclick();
assert.equal(app.state.ch6.spne.entry.pruned, 1);
makeNode('#spne-reset').onclick();
assert.equal(app.state.ch6.spne.entry.pruned, 0);
for (const [tab, sgs, prunes] of [
  ['entry', ['∅', 'In'], [1, 2]],
  ['twoStage', ['∅', 'C', 'D'], [1, 2, 3]],
  ['threeStage', ['∅', 'C', '(C, E)'], [1, 2, 3]]
]) {
  makeNode(`#stab-${tab}`).onclick();
  for (const sg of sgs) makeNode(`#ssg-${tab}-${sg}`).onclick();
  for (const p of prunes) makeNode(`#sprune-${tab}-${p}`).onclick();
}
assert.equal(app.progress.done.has('ext-spne'), true);

app.openLesson('ext-stackelberg');
makeNode('#stack-set-opt').onclick();
makeNode('#stack-toggle-cournot').onclick();
assert.equal(app.progress.done.has('ext-stackelberg'), true);
makeNode('#stack-reset').onclick();
assert.equal(app.state.ch6.stack.a, 12);
assert.equal(app.state.ch6.stack.c, 2);
assert.equal(app.state.ch6.stack.q1, 3);
assert.equal(app.state.ch6.stack.showCournot, false);

app.openLesson('ext-race');
makeNode('#race-all-batch').onclick();
makeNode('#race-ext-read').onclick();
assert.equal(app.progress.done.has('ext-race'), true);

const saved = JSON.parse(stored).done;
assert.equal(saved.length, 11);
assert.equal(makeNode('#progress-count').textContent, '11 / 25');

console.log('Chapter 6 checks passed: winter map (6 pins), 6-chapter 25-lesson closure, pirate game + P4 erratum, 4 extensive trees NE/SPNE, Stackelberg vs Cournot, A Race 4x4 DP solver, and v1 progress compatibility.');
