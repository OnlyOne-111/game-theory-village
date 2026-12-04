import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import vm from 'node:vm';
import * as math from '../dist/math.mjs';
import * as course from '../dist/course.mjs';
import * as nash from '../dist/nash-round.mjs';

const { createNashState, transitionNash, nashReady, nashComplete } = nash;
const expectedPayoffs = [[[2, 2], [0, 0]], [[0, 0], [1, 1]]];
let scenarios = 0;
for (const role of [0, 1]) for (const system of [0, 1]) for (const choice of [0, 1]) {
  let draws = 0;
  let game = createNashState();
  const act = action => game = transitionNash(game, action, () => { draws++; return system === 0 ? .25 : .75; });
  act({ type: 'start' });
  assert.equal(draws, 0, 'No role means no round or random draw.');
  act({ type: 'mode', mode: 'principle' });
  assert.equal(game.mode, 'principle', 'Theory must be freely available before play.');
  act({ type: 'read' });
  assert.equal(nashComplete(game), false);
  act({ type: 'mode', mode: 'experience' });
  act({ type: 'role', role });
  act({ type: 'start' });
  assert.equal(game.systemAction, system);
  assert.equal(draws, 1);
  act({ type: 'submit' });
  assert.equal(game.result, null, 'Cannot submit without a choice.');
  act({ type: 'start' });
  act({ type: 'role', role: 1 - role });
  assert.equal(game.role, role, 'A running round cannot silently change roles.');
  for (const value of [choice, 1 - choice, choice]) act({ type: 'choose', choice: value });
  act({ type: 'mode', mode: 'principle' });
  act({ type: 'mode', mode: 'experience' });
  assert.equal(draws, 1, 'Choice edits and mode switches must not redraw.');
  assert.equal(game.systemAction, system);
  act({ type: 'submit' });
  const result = game.result;
  const row = role === 0 ? choice : system;
  const column = role === 1 ? choice : system;
  assert.equal(result.row, row);
  assert.equal(result.column, column);
  assert.deepEqual(result.payoff, expectedPayoffs[row][column]);
  assert.equal(game.systemAction, system, 'Submission preserves the locked action.');
  act({ type: 'submit' });
  act({ type: 'choose', choice: 1 - choice });
  assert.equal(game.result, result, 'Repeated submission must retain the original settlement.');
  const snapshot = JSON.stringify(result);
  Object.freeze(result.payoff);
  Object.freeze(result);
  for (const who of ['system', 'you', 'system', 'you']) {
    act({ type: 'experiment', who });
    const player = who === 'you' ? role : 1 - role;
    const alternative = math.deviateProfile(math.matrices.nash, result, player);
    assert.equal(alternative[player === 0 ? 'row' : 'column'], 1 - result[player === 0 ? 'row' : 'column']);
    assert.equal(alternative[player === 0 ? 'column' : 'row'], result[player === 0 ? 'column' : 'row']);
    assert.deepEqual(alternative.payoff, expectedPayoffs[alternative.row][alternative.column]);
    assert.equal(JSON.stringify(game.result), snapshot, 'Experiments preserve original payoffs and actions.');
    act({ type: 'restore' });
    assert.equal(game.experiment, null);
  }
  assert.equal(nashReady(game), true);
  assert.equal(nashComplete(game), false, 'Reading is required even after both comparisons.');
  act({ type: 'reveal' });
  act({ type: 'read' });
  assert.equal(nashComplete(game), true, 'Both equilibrium and non-equilibrium rounds can complete.');
  assert.equal(draws, 1, 'Neither settlement, experiments nor theory can redraw.');
  act({ type: 'replay' });
  assert.equal(draws, 2);
  assert.equal(game.round, 2);
  assert.equal(game.playerAction, null);
  assert.equal(game.result, null);
  assert.deepEqual(game.compared, { you: false, system: false });
  assert.equal(game.principleRead, false);
  assert.equal(game.mode, 'experience');
  act({ type: 'change-role' });
  assert.equal(game.role, null);
  assert.equal(game.systemAction, null);
  assert.equal(draws, 2);
  scenarios++;
}
for (const [draw, action] of [[0, 0], [.499999, 0], [.5, 1], [.999999, 1]]) {
  assert.equal(transitionNash({ ...createNashState(), role: 0 }, { type: 'start' }, () => draw).systemAction, action);
}
// Asymmetric payoffs detect accidental swapping of the payoff components.
const asymmetric = [[[2, 1], [0, 4]], [[3, 0], [1, 2]]];
assert.equal(math.deviateProfile(asymmetric, { row: 0, column: 0 }, 1).payoff[1], 4);
assert.equal(math.deviateProfile(asymmetric, { row: 0, column: 0 }, 0).payoff[0], 3);

// Run the actual app rendering/handlers with a minimal DOM shell, no browser dependency.
// Real layout and user click paths are separately checked in the browser.
const nodes = new Map();
function node(id) {
  if (!nodes.has(id)) nodes.set(id, { innerHTML: '', textContent: '', style: {}, scrollTop: 0,
    classList: { add() {}, remove() {} }, addEventListener() {}, focus() {}, close() {}, showModal() {} });
  return nodes.get(id);
}
let stored = JSON.stringify({ done: ['intro', 'bos'], last: 'nash' });
const context = vm.createContext({ ...math, ...course, ...nash,
  document: { querySelector: node, getElementById: id => node(`#${id}`), querySelectorAll: () => [] },
  localStorage: { getItem: () => stored, setItem: (_, value) => { stored = value; } },
  setTimeout: () => 0, clearTimeout() {},
});
const source = (await readFile(new URL('../dist/app.mjs', import.meta.url), 'utf8')).replace(/^import .*;\r?\n/gm, '');
vm.runInContext(source + '\nglobalThis.testApp = { state, progress, openLesson, renderNash, nashAction };', context);
const app = context.testApp;
app.openLesson('nash');
assert.ok(app.progress.done.has('intro') && app.progress.done.has('bos'), 'Old v1 progress is preserved.');
assert.ok(!node('#lesson-body').innerHTML.includes('nash-matrix'));
app.nashAction({ type: 'role', role: 1 });
// From here, only one permitted draw. Any random use in a renderer/handler fails.
vm.runInContext('Math.random = () => 0;', context);
app.nashAction({ type: 'start' });
vm.runInContext('Math.random = () => { throw Error("Unexpected random draw"); };', context);
app.nashAction({ type: 'choose', choice: 1 });
app.renderNash();
app.openLesson('bos');
app.openLesson('nash');
app.nashAction({ type: 'mode', mode: 'principle' });
app.nashAction({ type: 'mode', mode: 'experience' });
assert.equal(app.state.nash.systemAction, 0);
assert.ok(node('#lesson-body').innerHTML.includes('对方已锁定'));
const submit = node('#nash-submit').onclick;
submit(); submit();
assert.equal(app.state.nash.result.row, 0);
assert.equal(app.state.nash.result.column, 1);
assert.equal(app.progress.done.has('nash'), false);
app.nashAction({ type: 'experiment', who: 'you' });
assert.equal(node('#lesson-body').innerHTML.includes('id="nash-reveal"'), false);
app.nashAction({ type: 'experiment', who: 'system' });
app.nashAction({ type: 'reveal' });
assert.ok(node('#lesson-body').innerHTML.includes('玩家2 · 你'));
assert.equal(app.progress.done.has('nash'), false);
app.nashAction({ type: 'read' });
assert.equal(app.progress.done.has('nash'), true);
assert.deepEqual(JSON.parse(stored).done, ['intro', 'bos', 'nash']);
console.log(`Nash checks passed: ${scenarios} role/action scenarios, random boundaries, app redraws, duplicate handlers and v1 progress.`);
