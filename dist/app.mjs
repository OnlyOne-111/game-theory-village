import { maps, chapters, futureChapters, lessons, definitions, mixedDefCards } from './course.mjs';
import { matrices, mixedLabMatrix, inspectProfile, deviateProfile, inspectMixed2x2, bosBestResponse, mixedDilemma, bertrand, attrition, auction, expectedAuctionProfit } from './math.mjs';
import { createNashState, transitionNash, nashReady, nashComplete } from './nash-round.mjs';
import { renderCh4Lesson } from './ch4.mjs';
import { renderCh5Lesson } from './ch5.mjs';
import { renderCh6Lesson } from './ch6.mjs';

const $ = selector => document.querySelector(selector);
const $$ = selector => [...document.querySelectorAll(selector)];
const storageKey = 'game-theory-village-v1';
let progress;
let storageAvailable = true;
try {
  const stored = JSON.parse(localStorage.getItem(storageKey) || '{}');
  progress = { done: new Set((Array.isArray(stored.done) ? stored.done : []).filter(id => lessons.some(lesson => lesson.id === id))), last: lessons.some(lesson => lesson.id === stored.last) ? stored.last : 'intro' };
} catch {
  progress = { done: new Set(), last: 'intro' };
  storageAvailable = false;
}

const initialMap = lessons.find(lesson => lesson.id === progress.last)?.map || 'spring';
const state = {
  current: 'intro', map: initialMap, introStep: 0, matrix: {}, prices: [9, 9], pricePlayed: false,
  wait: 5, opponentWait: randomInteger(2, 17), waitPlayed: false,
  auctions: {}, bosSeen: new Set(), p: .5, q: .5, nash: createNashState(),
  mixedDef: { card: 0, seen: new Set([0]), p: .7, q: .3, verified: false },
  mixedBos: { p: .5, q: .5, seen: new Set(), deviatePlayer: 0, deviateProb: .25, deviateTested: false },
  mixedDilemma: { p: .5, q: .5, exploredMix: false, foundEq: false },
  ch4: {}, ch5: {}, ch6: {}, resetConfirm: false, journalResetConfirm: false
};
let toastTimer;

function randomInteger(min, max) { return Math.floor(Math.random() * (max - min + 1)) + min; }
function number(value) { return Number(value.toFixed(2)).toLocaleString('zh-CN'); }
function saveProgress() {
  try { localStorage.setItem(storageKey, JSON.stringify({ done: [...progress.done], last: progress.last })); }
  catch { storageAvailable = false; }
}
function toast(message) {
  $('#toast').textContent = message;
  $('#toast').classList.add('visible');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => $('#toast').classList.remove('visible'), 3300);
}
function complete(id) {
  if (progress.done.has(id)) return;
  progress.done.add(id);
  saveProgress();
  renderMap();
  updateFooter();
  toast(`已收录手记 · ${lessons.find(lesson => lesson.id === id).title}`);
}
function resetAllProgress() {
  progress.done.clear();
  progress.last = 'intro';
  try {
    if (typeof localStorage.removeItem === 'function') localStorage.removeItem(storageKey);
    else saveProgress();
  } catch { storageAvailable = false; }
  state.introStep = 0;
  state.matrix = {};
  state.prices = [9, 9];
  state.pricePlayed = false;
  state.wait = 5;
  state.opponentWait = randomInteger(2, 17);
  state.waitPlayed = false;
  state.auctions = {};
  state.bosSeen = new Set();
  state.p = .5;
  state.q = .5;
  state.nash = createNashState();
  state.mixedDef = { card: 0, seen: new Set([0]), p: .7, q: .3, verified: false };
  state.mixedBos = { p: .5, q: .5, seen: new Set(), deviatePlayer: 0, deviateProb: .25, deviateTested: false };
  state.mixedDilemma = { p: .5, q: .5, exploredMix: false, foundEq: false };
  state.ch4 = {};
  state.ch5 = {};
  state.ch6 = {};
  state.resetConfirm = false;
  state.journalResetConfirm = false;
  renderMap();
  if ($('#lesson-dialog').open) { renderLesson(); updateFooter(); }
  if ($('#journal-dialog').open) showJournal();
  toast('已重置所有章节的学习记录');
}

function selectMap(mapId) {
  const target = maps.find(item => item.id === mapId && item.available);
  if (!target) return;
  state.map = target.id;
  renderMap();
}

function renderMap() {
  const activeMap = maps.find(item => item.id === state.map && item.available) || maps[0];
  state.map = activeMap.id;
  const next = lessons.find(lesson => !progress.done.has(lesson.id)) || lessons[0];
  let lastChapter = null;
  $('#course-nav').innerHTML = lessons.map(lesson => {
    let heading = '';
    if (lesson.chapter !== lastChapter) {
      lastChapter = lesson.chapter;
      const chapter = chapters.find(item => item.id === lesson.chapter);
      const mapAttr = chapter.map ? ` data-chapter-map="${chapter.map}" role="button" tabindex="0" title="切换到${maps.find(m => m.id === chapter.map).season}季地图"` : '';
      const activeCls = chapter.map === activeMap.id ? ' map-active' : '';
      heading = `<span class="chapter-heading${chapter.map ? ' clickable-chapter' : ''}${activeCls}"${mapAttr}>${chapter.label} · ${chapter.title}</span>`;
    }
    return `${heading}<button class="lesson-nav ${progress.done.has(lesson.id) ? 'done' : ''} ${lesson.id === progress.last ? 'active' : ''}" data-lesson="${lesson.id}"><span class="nav-marker" aria-hidden="true">${progress.done.has(lesson.id) ? '✓' : '◇'}</span>${lesson.title}</button>`;
  }).join('') + (futureChapters.length ? '<div class="future-chapters">' + futureChapters.map(chapter => `<div class="future-chapter">第${chapter}章<span>待扩充</span></div>`).join('') + '</div>' : '');

  const switcher = $('#map-switcher');
  if (switcher) {
    switcher.innerHTML = `<div class="season-tabs">${maps.map(item => item.available
      ? `<button class="season-tab ${item.id === activeMap.id ? 'active' : ''}" role="tab" aria-selected="${item.id === activeMap.id}" data-map-tab="${item.id}">${item.label}</button>`
      : `<button class="season-tab upcoming" disabled>${item.season} · 待扩充</button>`
    ).join('')}</div>`;
  }
  const bg = $('#map-background');
  if (bg) {
    bg.src = activeMap.image;
    bg.width = activeMap.width;
    bg.height = activeMap.height;
  }
  const seasonTitle = $('#season-title');
  if (seasonTitle) seasonTitle.textContent = activeMap.seasonHeader;

  const mapLessons = lessons.filter(lesson => lesson.map === activeMap.id && typeof lesson.x === 'number' && typeof lesson.y === 'number');
  $('#map-pins').innerHTML = mapLessons.map(lesson => `<button class="map-pin ${progress.done.has(lesson.id) ? 'done' : ''} ${lesson.id === next.id ? 'current' : ''}" style="left:${lesson.x}%;top:${lesson.y}%" data-lesson="${lesson.id}" aria-label="${lesson.place}，学习${lesson.title}"><span class="pin-icon" aria-hidden="true">${progress.done.has(lesson.id) ? '✓' : lesson.symbol}</span><span class="pin-label">${lesson.id === 'first' ? '第一价格拍卖' : lesson.id === 'second' ? '第二价格拍卖' : lesson.place}</span></button>`).join('');
  $$('[data-lesson]').forEach(button => button.addEventListener('click', () => openLesson(button.dataset.lesson)));
  $$('[data-map-tab]').forEach(button => button.addEventListener('click', () => selectMap(button.dataset.mapTab)));
  $$('[data-chapter-map]').forEach(heading => {
    heading.addEventListener('click', () => selectMap(heading.dataset.chapterMap));
    heading.addEventListener('keydown', event => { if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); selectMap(heading.dataset.chapterMap); } });
  });
  const count = progress.done.size;
  $('#progress-count').textContent = `${count} / ${lessons.length}`;
  $('#progress-percent').textContent = `${Math.round(count / lessons.length * 100)}%`;
  $('#progress-fill').style.width = `${count / lessons.length * 100}%`;
  const resetBox = $('#sidebar-reset-box');
  if (resetBox) {
    resetBox.innerHTML = state.resetConfirm
      ? '<span class="reset-prompt">清空全部章节记录？</span><div class="reset-actions"><button class="reset-confirm-btn" id="sidebar-reset-confirm" type="button">确认重置</button><button class="reset-cancel-btn" id="sidebar-reset-cancel" type="button">取消</button></div>'
      : '<button class="reset-trigger-btn" id="sidebar-reset-trigger" type="button">重置所有章节学习记录</button>';
    const trig = $('#sidebar-reset-trigger');
    const conf = $('#sidebar-reset-confirm');
    const canc = $('#sidebar-reset-cancel');
    if (trig) trig.onclick = () => { state.resetConfirm = true; renderMap(); };
    if (conf) conf.onclick = resetAllProgress;
    if (canc) canc.onclick = () => { state.resetConfirm = false; renderMap(); };
  }
}

function openLesson(id) {
  if (!lessons.some(lesson => lesson.id === id)) return;
  const lesson = lessons.find(item => item.id === id);
  state.current = id;
  progress.last = id;
  if (lesson.map) state.map = lesson.map;
  saveProgress();
  renderMap();
  $('#journal-dialog').close();
  $('#help-dialog').close();
  const chapter = chapters.find(item => item.id === lesson.chapter);
  $('#lesson-chapter').textContent = `${chapter.label} · ${lesson.place}`;
  $('#lesson-title').textContent = lesson.title;
  $('#lesson-english').textContent = lesson.english;
  renderLesson();
  updateFooter();
  if (!$('#lesson-dialog').open) $('#lesson-dialog').showModal();
  $('#lesson-body').scrollTop = 0;
}

function updateFooter() {
  const index = lessons.findIndex(lesson => lesson.id === state.current);
  $('#back-button').disabled = index === 0;
  $('#next-button').textContent = index === lessons.length - 1 ? '回到小镇' : state.current === 'nash' ? '继续下一节' : '下一节';
  $('#lesson-status').textContent = progress.done.has(state.current) ? '✓ 已收录学习手记' : '完成小任务，收录学习手记';
}

function renderLesson() {
  if (state.current === 'intro') return renderIntro();
  if (state.current === 'nash') return renderNash();
  if (matrices[state.current]) return renderMatrix();
  if (state.current === 'bertrand') return renderBertrand();
  if (state.current === 'attrition') return renderAttrition();
  if (state.current === 'mixed-def') return renderMixedDef();
  if (state.current === 'mixed-bos') return renderMixedBos();
  if (state.current === 'mixed-dilemma') return renderMixedDilemma();
  if (state.current.startsWith('rat-')) return renderCh4Lesson(state.current, { $, $$, state, progress, complete, story, control, number });
  if (state.current.startsWith('know-')) return renderCh5Lesson(state.current, { $, $$, state, progress, complete, story, control, number });
  if (state.current.startsWith('ext-')) return renderCh6Lesson(state.current, { $, $$, state, progress, complete, story, control, number });
  renderAuction();
}

function story(symbol, content) {
  return `<div class="story"><span class="story-symbol" aria-hidden="true">${symbol}</span><p>${content}</p></div>`;
}
function control(id, label, min, max, value, unit = '', step = 1) {
  return `<label class="control" for="${id}"><span>${label}<output id="${id}-value" for="${id}">${number(value)}${unit}</output></span><input id="${id}" type="range" min="${min}" max="${max}" step="${step}" value="${value}"><span class="range-labels"><span>${min}${unit}</span><span>${max}${unit}</span></span></label>`;
}
function stat(label, value, negative = false) {
  return `<div class="stat"><span>${label}</span><b class="${negative ? 'negative' : ''}">${value}</b></div>`;
}

function renderIntro() {
  state.introStep = Math.max(0, Math.min(definitions.length - 1, state.introStep));
  const step = state.introStep;
  const definition = definitions[step];
  const last = step === definitions.length - 1;
  const done = progress.done.has('intro');
  let content = story('▤', '先读懂这五句话，再去小镇里发现它们。');
  content += `<div class="definition-steps" aria-label="导入进度">${definitions.map((_, i) => `<button class="${i === step ? 'active' : ''}" data-definition="${i}" aria-label="查看第${i + 1}句定义" ${i === step ? 'aria-current="step"' : ''}></button>`).join('')}</div>`;
  content += `<article class="definition-panel"><span class="eyebrow">${step + 1} / ${definitions.length}</span><h3>${definition.term}</h3><blockquote>${definition.quote}</blockquote><p class="translation">${definition.translation}</p><p>${definition.explanation}</p>${definition.source ? `<p class="source">${definition.url ? `<a href="${definition.url}" target="_blank" rel="noopener">${definition.source}</a>` : definition.source}</p>` : ''}${definition.note ? `<p class="fine">${definition.note}</p>` : ''}</article><div class="button-row between"><button class="outline" id="definition-back" ${step === 0 ? 'disabled' : ''}>上一句</button><button class="primary" id="definition-next" ${last && done ? 'disabled' : ''}>${last ? (done ? '✓ 已收录学习手记' : '读完五句，完成本节') : '继续读'}</button></div>`;
  if (last && done) content += '<div class="feedback" id="intro-feedback" role="status">五句导入已读完，学习手记已收录。现在可以前往第二章，开始探索纳什均衡。</div>';
  $('#lesson-body').innerHTML = content;
  $$('[data-definition]').forEach(button => button.onclick = () => { state.introStep = Number(button.dataset.definition); renderIntro(); });
  $('#definition-back').onclick = () => { state.introStep--; renderIntro(); };
  $('#definition-next').onclick = () => {
    if (!last) { state.introStep++; renderIntro(); }
    else { complete('intro'); renderIntro(); }
  };
}

const nashCharacters = ['蓝衣男孩', '红裙女孩'];
function nashName(player) {
  const role = state.nash.role;
  return `玩家${player + 1}${role === null ? '' : player === role ? ' · 你' : ' · 系统'}`;
}
function nashPortrait(player) {
  return `<img class="nash-avatar" src="./assets/player-${player + 1}.png" width="160" height="160" alt="${nashCharacters[player]}像素头像">`;
}
function nashAction(action, focusId) {
  const scroll = $('#lesson-body').scrollTop;
  state.nash = transitionNash(state.nash, action, Math.random);
  if (nashComplete(state.nash)) complete('nash');
  renderNash();
  $('#lesson-body').scrollTop = ['start', 'replay', 'mode', 'reveal', 'change-role'].includes(action.type) ? 0 : scroll;
  if (focusId) document.getElementById(focusId)?.focus({ preventScroll: true });
}
function nashRules() {
  const matrix = matrices.nash;
  return `<section class="nash-rules" aria-label="得分规则"><h3>怎样得分</h3><div class="nash-rule-grid"><div><strong>两人都选1号</strong><span>各得 <b>${matrix[0][0][0]}</b> 分</span></div><div><strong>两人都选2号</strong><span>各得 <b>${matrix[1][1][0]}</b> 分</span></div><div><strong>两人选择不同</strong><span>各得 <b>${matrix[0][1][0]}</b> 分</span></div></div></section>`;
}
function nashPlayers() {
  const game = state.nash;
  return `<div class="nash-players">${[0, 1].map(player => {
    const mine = player === game.role;
    const choice = game.result ? [game.result.row, game.result.column][player] : mine ? game.playerAction : null;
    return `<section class="nash-player player-${player + 1}">${nashPortrait(player)}<div><h3>${nashName(player)}</h3><p>${nashCharacters[player]}</p><strong class="nash-lock">${game.result ? `${choice + 1}号长椅 · ${game.result.payoff[player]}分` : mine ? choice === null ? '等待你的选择' : `已选${choice + 1}号 · 尚未提交` : '对方已锁定'}</strong></div></section>`;
  }).join('')}</div>`;
}
function nashComparison() {
  const game = state.nash;
  const original = game.result;
  let comparison = '<p class="nash-hint">分别试试下面两个按钮，观察每一方自己的得分。</p>';
  if (game.experiment) {
    const player = game.experiment === 'you' ? game.role : 1 - game.role;
    const changed = deviateProfile(matrices.nash, original, player);
    const gain = changed.payoff[player] > original.payoff[player];
    comparison = `<div class="nash-comparison" role="status"><h4>${game.experiment === 'you' ? '只改变你' : '只改变系统'}的选择</h4><p>${nashName(1 - player)}保持${[original.row, original.column][1 - player] + 1}号长椅不变。</p><table class="compare-table"><caption>每次实验都与本轮原始结果比较</caption><thead><tr><th scope="col">参与者</th><th scope="col">改变前</th><th scope="col">假设改变后</th></tr></thead><tbody>${[0, 1].map(p => `<tr><th scope="row">${nashName(p)}</th><td>${[original.row, original.column][p] + 1}号 · ${original.payoff[p]}分</td><td>${[changed.row, changed.column][p] + 1}号 · ${changed.payoff[p]}分${p !== player ? '<small>选择不变</small>' : ''}</td></tr>`).join('')}</tbody></table><p class="nash-verdict"><strong>${nashName(player)}${gain ? '能' : '不能'}通过单独改选提高收益。</strong>自己的得分从${original.payoff[player]}分变为${changed.payoff[player]}分。</p></div>`;
  }
  return `<section class="nash-experiment"><h3>如果对方保持不变，你只改变自己的选择，能获得更多分吗？</h3><p>这是本轮结果的假设比较，不计入新一轮，也不改变原始得分。</p><div class="button-row"><button class="outline" id="nash-experiment-you" aria-pressed="${game.experiment === 'you'}">只改变我的选择</button><button class="outline" id="nash-experiment-system" aria-pressed="${game.experiment === 'system'}">只改变对方的选择</button><button class="outline" id="nash-restore">恢复本轮结果</button></div>${comparison}<p class="nash-checks">${game.compared.you ? '✓ 已查看你的改选' : '○ 待查看你的改选'}<span>${game.compared.system ? '✓ 已查看系统的改选' : '○ 待查看系统的改选'}</span></p>${nashReady(game) ? '<button class="primary" id="nash-reveal">揭晓背后的原理</button>' : ''}</section>`;
}
function nashPrinciple() {
  const game = state.nash;
  const original = game.result;
  const matrix = matrices.nash;
  const equilibria = [0, 1].flatMap(row => [0, 1].filter(column => inspectProfile(matrix, row, column).equilibrium).map(column => [row, column]));
  const table = `<table class="matrix nash-matrix"><caption>玩家1为行 · 玩家2为列<br>每格为（玩家1收益，玩家2收益）${original ? '<br>深色边框标出本轮原始结果' : ''}</caption><thead><tr><th scope="col">玩家1 / 玩家2</th>${[0, 1].map(c => `<th scope="col">${nashName(1)}<br>${c + 1}号长椅</th>`).join('')}</tr></thead><tbody>${matrix.map((row, r) => `<tr><th scope="row">${nashName(0)}<br>${r + 1}号长椅</th>${row.map((payoff, c) => `<td class="${original?.row === r && original?.column === c ? 'selected' : ''}"><span class="nash-payoff">（<span class="cell-p1">${payoff[0]}</span>，<span class="cell-p2">${payoff[1]}</span>）</span>${original?.row === r && original?.column === c ? '<small>本轮原始结果</small>' : ''}</td>`).join('')}</tr>`).join('')}</tbody></table>`;
  const comparisons = original ? `<section class="nash-round-explanation"><h3>回看本轮：${original.row + 1}号 / ${original.column + 1}号</h3>${[0, 1].map(player => {
    const alternative = deviateProfile(matrix, original, player);
    return `<p><strong>${nashName(player)}</strong>单独换到${[alternative.row, alternative.column][player] + 1}号，自己的收益从${original.payoff[player]}分变为${alternative.payoff[player]}分，${alternative.payoff[player] > original.payoff[player] ? '有改选的动力' : '无法提高收益'}。</p>`;
  }).join('')}<p class="nash-verdict"><strong>${original.equilibrium ? '双方都无法通过单独改选提高收益，本轮原始组合是纯策略纳什均衡。' : '双方都有通过单独改选提高收益的动力，本轮原始组合不满足纯策略纳什均衡条件。'}</strong></p></section>` : '<p class="nash-hint">你尚未结算一轮。返回“体验游戏”后，可用自己的结果检验这些比较。</p>';
  return `<section class="nash-principle"><h3>选择什么时候会稳定下来？</h3><p class="nash-definition">固定对方的选择，如果双方都无法仅靠改变自己的选择提高收益，这个策略组合就是<strong>纯策略纳什均衡</strong>。</p>${table}${comparisons}<div class="concept"><h3>本例的两个纯策略均衡</h3><ul>${equilibria.map(([r, c]) => `<li><strong>双方都选${r + 1}号。</strong>各得${matrix[r][c][0]}分，任何一方单独改选后，自己的收益都变为${inspectProfile(matrix, r, c).alternative1}分。</li>`).join('')}</ul><p>双方都选2号虽然得分更低，但任何一方单独换到1号都会降到0分，因此它也是均衡。</p><p>判断均衡要分别比较双方单独改选前后的收益。“得分最高”和“选择相同”都不能作为通用判断标准。</p><p class="fine">系统每轮各以50%的概率选择1号或2号，这是随机教学对手规则，不代表均衡策略。每轮都是独立练习。</p></div>${nashReady(game) ? `<button class="primary" id="nash-read" ${game.principleRead ? 'disabled' : ''}>${game.principleRead ? '✓ 已读原理，本节已完成' : '我已读完原理，完成本节'}</button>` : '<p class="nash-hint">完成一轮并查看双方的单独改选后，阅读原理即可收录本节手记。</p>'}</section>`;
}
function renderNash() {
  const game = state.nash;
  let content = `<div class="nash-mode" role="group" aria-label="学习模式"><button class="outline" id="nash-mode-experience" aria-pressed="${game.mode === 'experience'}">体验游戏</button><button class="outline" id="nash-mode-principle" aria-pressed="${game.mode === 'principle'}">查看原理</button></div>`;
  if (game.mode === 'principle') {
    if (game.role !== null) content += `<p class="nash-identity">你：玩家${game.role + 1} · ${nashCharacters[game.role]}　｜　系统：玩家${2 - game.role} · ${nashCharacters[1 - game.role]}</p>`;
    content += nashPrinciple();
  } else if (game.stage === 'role') {
    content += `<div class="nash-intro"><span class="eyebrow">约定广场 · 长椅之约</span><h3>今天，你想成为谁？</h3><p>选择你的角色，另一位居民由系统控制。</p></div><div class="nash-role-grid">${[0, 1].map(player => `<button class="nash-role-card player-${player + 1}" id="nash-role-${player}" aria-pressed="${game.role === player}">${nashPortrait(player)}<strong>玩家${player + 1} · ${nashCharacters[player]}</strong><span>${game.role === null ? '选择这个角色' : game.role === player ? '✓ 你 · 已选中' : '系统控制'}</span></button>`).join('')}</div><div class="nash-start"><button class="primary" id="nash-start" ${game.role === null ? 'disabled' : ''}>以此角色开始</button></div>`;
  } else {
    content += `<p class="nash-round-label">第 ${game.round} 轮 · ${game.result ? '双方选择已揭晓' : '各自选择，同时揭晓'}</p>`;
    if (!game.result) content += story('⚑', '你和朋友准备在公园碰面。你们暂时无法联系，需要各自选择一个见面地点。你们都更喜欢树荫休息区，但最重要的是找到对方。两人都选树荫休息区（1号长椅），各得 2 分；都选入口休息区（2号长椅），各得 1 分；选择不同，各得 0 分。你会去哪里？') + nashRules();
    content += nashPlayers();
    if (!game.result) {
      content += `<p class="fine">系统在本轮开始时，各以50%的概率选择1号或2号，并已锁定。提交前，你可以修改自己的选择。</p><div class="nash-benches" role="group" aria-label="你的长椅选择">${[0, 1].map(choice => `<button class="outline nash-bench" id="nash-choice-${choice}" aria-pressed="${game.playerAction === choice}"><span class="bench-art" aria-hidden="true"></span><strong>${choice + 1}号长椅</strong><span>${game.playerAction === choice ? '✓ 你的选择' : '选择这张长椅'}</span></button>`).join('')}</div><div class="nash-submit"><button class="primary" id="nash-submit" ${game.playerAction === null ? 'disabled' : ''}>确认选择</button><span role="status">${game.playerAction === null ? '请先选择一张长椅' : `你选了${game.playerAction + 1}号，确认后一起揭晓`}</span></div>`;
    } else {
      content += `<div class="feedback nash-settled" role="status"><strong>本轮已结算</strong><p>你选择${game.playerAction + 1}号，得${game.result.payoff[game.role]}分；系统选择${game.systemAction + 1}号，得${game.result.payoff[1 - game.role]}分。</p></div>` + nashComparison();
    }
  }
  if (game.role !== null && game.stage !== 'role') content += `<div class="button-row nash-round-actions">${game.result ? '<button class="secondary" id="nash-replay">再玩一轮</button>' : ''}<button class="outline" id="nash-change-role">更换角色</button></div>`;
  $('#lesson-body').innerHTML = `<div class="nash-lesson">${content}</div>`;
  for (const mode of ['experience', 'principle']) $(`#nash-mode-${mode}`).onclick = () => nashAction({ type: 'mode', mode }, `nash-mode-${mode}`);
  const bind = (id, action, focus = id) => { const button = document.getElementById(id); if (button) button.onclick = () => nashAction(action, focus); };
  for (const role of [0, 1]) bind(`nash-role-${role}`, { type: 'role', role });
  for (const choice of [0, 1]) bind(`nash-choice-${choice}`, { type: 'choose', choice });
  bind('nash-start', { type: 'start' }, 'nash-choice-0');
  bind('nash-submit', { type: 'submit' }, 'nash-experiment-you');
  for (const who of ['you', 'system']) bind(`nash-experiment-${who}`, { type: 'experiment', who });
  bind('nash-restore', { type: 'restore' });
  bind('nash-reveal', { type: 'reveal' }, 'nash-mode-principle');
  bind('nash-read', { type: 'read' }, 'nash-replay');
  bind('nash-replay', { type: 'replay' }, 'nash-choice-0');
  bind('nash-change-role', { type: 'change-role' }, 'nash-role-0');
}

const matrixInfo = {
  bos: {
    story: '今晚同时上演 Bach 和 Stravinsky。玩家 1 更喜欢 Bach，玩家 2 更喜欢 Stravinsky。两人都希望一起去。你能帮他们协调吗？',
    labels: ['Bach', 'Stravinsky'],
    concept: '<p>本关收益矩阵中，<strong>（Bach, Bach）</strong>与<strong>（Stravinsky, Stravinsky）</strong>都是纯策略纳什均衡。每个人独自离开对方都会让自己的收益变为 0。</p><p>两人对共同去哪个场地存在偏好冲突。沟通可以帮助他们协调到一个均衡。这个例子也称 Battle of the Sexes，这里采用 Bach or Stravinsky 的音乐会情境。</p>',
    task: '小任务 · 点击并收集两种纯策略均衡。'
  },
  dilemma: {
    story: '两位嫌疑人被分开询问，无法沟通。每个人可以坦白或不坦白。这里用效用表示结果，数字越大越好。两人分别会怎么选？',
    labels: ['不坦白', '坦白'],
    concept: '<p>对方不坦白时，自己坦白可得 4，高于不坦白的 3。对方坦白时，自己坦白可得 1，高于不坦白的 0。所以<strong>坦白是双方的严格占优策略</strong>。</p><p>唯一纳什均衡是<strong>（坦白, 坦白）</strong>，收益为（1,1）。双方不坦白时的（3,3）使每个人都更好，但其中每个人都有单方坦白的激励。</p><p class="fine">本关为一次性、同时决策的博弈。收益表示效用，全部按（玩家 1, 玩家 2）排列。</p>',
    task: '小任务 · 找到双方都不会单方改变的选择组合。'
  }
};

function renderMatrix() {
  const id = state.current;
  const info = matrixInfo[id];
  const matrix = matrices[id];
  if (!state.matrix[id]) state.matrix[id] = { row: 0, column: 1, played: false, reveal: false };
  const game = state.matrix[id];
  const table = `<table class="matrix"><caption>玩家 2 选择列 · 玩家 1 选择行</caption><thead><tr><th>玩家 1 / 玩家 2</th>${info.labels.map(label => `<th scope="col">${label}</th>`).join('')}</tr></thead><tbody>${matrix.map((row, r) => `<tr><th scope="row">${info.labels[r]}</th>${row.map((payoff, c) => `<td class="${game.played && game.row === r && game.column === c ? 'selected' : ''} ${game.reveal && inspectProfile(matrix, r, c).equilibrium ? 'equilibrium' : ''}"><button data-cell="${r},${c}" aria-label="玩家1选${info.labels[r]}，玩家2选${info.labels[c]}，收益${payoff[0]}和${payoff[1]}"><span class="cell-p1">${payoff[0]}</span><span aria-hidden="true"> , </span><span class="cell-p2">${payoff[1]}</span></button></td>`).join('')}</tr>`).join('')}</tbody></table>`;
  $('#lesson-body').innerHTML = story(id === 'bos' ? '♫' : '⚑', info.story) + `<p class="mission">${info.task}</p><div class="game-columns"><div class="game-board">${table}<div class="matrix-legend"><span class="player-blue">第一个数 · 玩家 1 收益</span><span class="player-orange">第二个数 · 玩家 2 收益</span></div><div class="button-row"><button class="outline" id="reveal-equilibria">${game.reveal ? '隐藏均衡提示' : '显示均衡提示'}</button></div></div><div class="panel" id="matrix-inspector"></div></div><div class="concept">${info.concept}</div>`;
  renderMatrixInspector();
  $$('[data-cell]').forEach(button => button.onclick = () => {
    [game.row, game.column] = button.dataset.cell.split(',').map(Number);
    game.played = true;
    checkMatrixCompletion();
    renderMatrix();
  });
  $('#reveal-equilibria').onclick = () => { game.reveal = !game.reveal; renderMatrix(); };
}

function renderMatrixInspector() {
  const id = state.current;
  const game = state.matrix[id];
  if (!game.played) {
    $('#matrix-inspector').innerHTML = '<h3>先选择一个结果</h3><p>点击矩阵中的任意一格，把两位玩家放进这个结果。</p><p class="fine">接着分别只改变一位玩家的选择，看看谁能从改变中受益。</p>';
    return;
  }
  const info = matrixInfo[id];
  const result = inspectProfile(matrices[id], game.row, game.column);
  $('#matrix-inspector').innerHTML = `<span class="eyebrow">当前组合</span><p class="profile-name">${info.labels[game.row]} / ${info.labels[game.column]}</p><p class="fine">玩家 1 单方改变后，收益从 <b>${result.payoff[0]}</b> 变为 <b>${result.alternative1}</b>。<br>玩家 2 单方改变后，收益从 <b>${result.payoff[1]}</b> 变为 <b>${result.alternative2}</b>。</p><div class="feedback ${result.equilibrium ? '' : 'warn'}"><strong>${result.equilibrium ? '✓ 这是一个纳什均衡' : '还有人能通过单方改变获益'}</strong><p>${result.equilibrium ? '双方都已经在回应对方的当前选择。' : result.alternative1 > result.payoff[0] ? '让玩家 1 换一个选择，看看收益怎样改变。' : '让玩家 2 换一个选择，看看收益怎样改变。'}</p></div><div class="deviation"><button class="outline" id="deviate-1">只改变玩家 1</button><button class="outline" id="deviate-2">只改变玩家 2</button></div>${id === 'bos' ? `<p class="fine">已找到 ${state.bosSeen.size} / 2 种纯策略均衡</p>` : ''}`;
  $('#deviate-1').onclick = () => { game.row = 1 - game.row; checkMatrixCompletion(); renderMatrix(); };
  $('#deviate-2').onclick = () => { game.column = 1 - game.column; checkMatrixCompletion(); renderMatrix(); };
}

function checkMatrixCompletion() {
  const id = state.current;
  const game = state.matrix[id];
  if (!inspectProfile(matrices[id], game.row, game.column).equilibrium) return;
  if (id === 'bos') {
    state.bosSeen.add(`${game.row},${game.column}`);
    if (state.bosSeen.size === 2) complete(id);
  } else complete(id);
}

function renderBertrand() {
  $('#lesson-body').innerHTML = story('▥', '你和邻居都卖完全相同的草莓。今天有 100 位顾客，每人买一篮，都会选择更便宜的一家。同价时，两家各卖 50 篮。') + '<p class="mission">小任务 · 改变价格并结算，比较降价前后的销量和利润。</p>' + `<div class="shop-row">${['你的摊位', '邻居的摊位'].map((name, i) => `<section class="shop"><div class="awning"></div><h3>${name}</h3>${control(`price-${i}`, '每篮售价', 0, 20, state.prices[i], ' 金币', .1)}<div class="shop-result" id="shop-result-${i}"></div></section>`).join('')}</div><p class="fine">每篮成本 4 金币。双方产能充足，顾客最高愿付 20 金币。滑块以 0.1 为步长，理论模型允许任意细微的连续价格变化。</p><div class="button-row"><button class="primary" id="price-settle">按当前价格结算</button><button class="outline" id="undercut">我比邻居便宜 0.1</button><button class="secondary" id="set-cost">双方都按成本定价</button></div><div class="feedback" id="price-feedback" role="status"></div><div class="concept"><p>利润 =（价格 − 单位成本）× 销量。</p><p>在<strong>相同恒定边际成本、同质产品、无限产能与连续价格</strong>的标准模型中，纳什均衡为 <strong>p₁ = p₂ = c = 4</strong>，双方利润均为 0。</p><p>同价且高于成本时，轻微降价可能让一家拿到全部顾客。如果对方按成本定价，自己提高价格会失去顾客，低于成本则会亏损。</p></div>`;
  const update = () => {
    const result = bertrand(...state.prices);
    state.prices.forEach((price, i) => {
      $(`#price-${i}-value`).textContent = `${number(price)} 金币`;
      $(`#shop-result-${i}`).innerHTML = `<span>售出<b>${result.quantities[i]} 篮</b></span><span>利润<b style="color:${result.profits[i] < 0 ? '#b25c40' : '#507740'}">${number(result.profits[i])}</b></span>`;
    });
    return result;
  };
  const settle = () => {
    state.pricePlayed = true;
    const result = update();
    const atCost = state.prices.every(price => price === 4);
    $('#price-feedback').classList.toggle('warn', result.profits.some(profit => profit < 0));
    $('#price-feedback').innerHTML = atCost ? '<strong>✓ 来到了标准模型的纳什均衡</strong><p>两家都卖 50 篮，利润为 0。任何一方单独提价都会失去顾客，单独降价会亏损。</p>' : `<strong>你的利润为 ${number(result.profits[0])}，邻居的利润为 ${number(result.profits[1])}。</strong><p>${result.profits.some(profit => profit < 0) ? '低于成本的销量带来了亏损。试试提高价格，或者观察双方按成本定价的结果。' : '固定邻居的价格，再改变自己的价格，观察利润能否提高。你也可以把双方都设为成本，检查经典均衡。'}</p>`;
    complete('bertrand');
  };
  [0, 1].forEach(i => $(`#price-${i}`).oninput = event => { state.prices[i] = Number(event.target.value); update(); $('#price-feedback').textContent = ''; });
  $('#price-settle').onclick = settle;
  $('#undercut').onclick = () => { state.prices[0] = Math.max(0, Math.round((state.prices[1] - .1) * 10) / 10); $('#price-0').value = state.prices[0]; settle(); };
  $('#set-cost').onclick = () => { state.prices = [4, 4]; [0, 1].forEach(i => $(`#price-${i}`).value = 4); settle(); };
  update();
}

function renderAttrition() {
  $('#lesson-body').innerHTML = story('⌛', '河边只剩一个好钓位。你与另一位村民分别秘密决定愿意坚持多久。先退出的人让出钓位，争夺到那一刻就结束。双方每分钟都付出 1 金币成本，钓位对两人都值 10 金币。') + `<p class="mission">小任务 · 选择坚持时间，看看赢得钓位是否值得。</p><div class="game-columns"><div class="panel"><h3>你的退出时间</h3>${control('wait-time', '最多愿意等多久', 0, 20, state.wait, ' 分钟')}<p class="fine">对手本轮的退出时间已确定，开奖前保密。你改变选择时，对手本轮计划保持不变。</p><div class="button-row"><button class="primary" id="wait-settle">提交等待计划</button><button class="outline" id="wait-new">新一轮</button></div></div><div class="panel"><h3>河畔的两份计划</h3><div id="wait-plans"></div></div></div><div class="feedback" id="wait-feedback" role="status"></div><div class="concept"><p>若你计划坚持 t₁，对手计划坚持 t₂，实际争夺时间为 <strong>min(t₁, t₂)</strong>。双方各付出这段时间的成本。</p><p>坚持更久的一方获得价值 V 的奖品，净收益为 V − c × min(t₁,t₂)。先退出者的净收益为 −c × min(t₁,t₂)。同时退出时，本关以等概率分配钓位，显示双方的期望收益 V/2 − ct。</p><details><summary>从消耗成本到均衡</summary><div><p>在允许任意非负连续退出时间、双方价值为 V、每单位时间成本为 c 的完全信息模型中，一方立即退出，另一方计划坚持至少 V/c，可以构成纯策略纳什均衡。前者要获胜，就得付出至少抵消奖品价值的成本。</p><p class="fine">本关的隐藏对手采用 2 至 17 分钟的随机示意计划，试玩时间上限为 20。该随机规则用于体验成本，不代表模型的均衡策略。重复试玩是独立重开一局。</p></div></details></div>`;
  $('#wait-time').disabled = state.waitPlayed;
  $('#wait-settle').disabled = state.waitPlayed;
  $('#wait-time').oninput = event => { state.wait = Number(event.target.value); $('#wait-time-value').textContent = `${state.wait} 分钟`; updateWait(); };
  $('#wait-settle').onclick = () => { state.waitPlayed = true; renderAttrition(); complete('attrition'); };
  $('#wait-new').onclick = () => { state.waitPlayed = false; state.opponentWait = randomInteger(2, 17); renderAttrition(); };
  updateWait();
}

function updateWait() {
  $('#wait-plans').innerHTML = `<p>你计划等待 <strong>${state.wait}</strong> 分钟</p><div class="timeline"><span style="width:${state.wait * 5}%"></span></div><p style="margin-top:20px">对手计划等待 <strong>${state.waitPlayed ? state.opponentWait : '?'}</strong> 分钟</p><div class="timeline orange"><span style="width:${state.waitPlayed ? state.opponentWait * 5 : 0}%"></span></div>`;
  if (!state.waitPlayed) return;
  const result = attrition(state.wait, state.opponentWait);
  const title = result.winner === 0 ? '你获得了钓位' : result.winner === 1 ? '对手获得了钓位' : '同时退出，双方各有一半概率获得钓位';
  $('#wait-feedback').classList.toggle('warn', result.profits[0] < 0);
  $('#wait-feedback').innerHTML = `<h3>${title}</h3><p>争夺在第 ${result.duration} 分钟结束。双方各付出 ${result.cost} 金币。</p><div class="results">${stat('实际等待 / 分钟', result.duration)}${stat(result.winner === null ? '你的期望净收益' : '你的净收益', number(result.profits[0]), result.profits[0] < 0)}${stat(result.winner === null ? '对手期望净收益' : '对手净收益', number(result.profits[1]), result.profits[1] < 0)}</div><p style="margin-top:15px">${result.winner === 0 && result.profits[0] < 0 ? '你赢得了钓位，但累计成本已经超过它的价值。' : result.winner === null ? '这里显示随机分配奖品前的期望收益。平手规则会影响模型。' : '成本由实际争夺时长决定。获胜者剩余的计划等待时间不会继续发生。'}</p>`;
}

function makeAuctionRound(format) {
  const value = randomInteger(40, 100);
  const opponentValues = [randomInteger(0, 100), randomInteger(0, 100)];
  return { value, opponentValues, opponentBids: opponentValues.map(v => format === 'first' ? Math.round(2 * v / 3) : v), bid: format === 'first' ? Math.round(2 * value / 3) : value, played: false, tieDraw: Math.random(), highest: 60 };
}

function renderAuction() {
  const format = state.current;
  if (!state.auctions[format]) state.auctions[format] = makeAuctionRound(format);
  const game = state.auctions[format];
  const first = format === 'first';
  $('#lesson-body').innerHTML = story('♜', `春日拍卖会上，一袋稀有种子正在出售。你和两位村民各自提交密封报价，最高报价者得到种子，${first ? '并支付自己的报价' : '并支付第二高报价'}。未中标者不付款。`) + `<p class="mission">小任务 · 提交你的报价，核对中标、付款与净收益。</p><div class="game-columns"><div><div class="auction-object"><span class="seed-bag" aria-hidden="true"></span><h3>一袋稀有种子</h3><p>它对你的价值是 <strong>${game.value} 金币</strong></p></div><div class="panel">${control('bid', '你的密封报价', 0, 130, game.bid, ' 金币')}<div class="button-row"><button class="primary" id="bid-submit">密封出价并开奖</button><button class="outline" id="auction-new">新一轮</button></div><p class="fine">同价最高时，最高报价者等概率中标。每轮最多结算一次。</p></div></div><div><h3 style="font-size:17px">拍卖桌上的信封</h3><div class="bidders" id="bid-envelopes"></div><div id="auction-result" role="status"></div></div></div><div id="auction-compare"></div><div class="concept">${first ? '<p><strong>第一价格规则</strong>下，中标后的净收益 = 私人估值 − 自己的报价。更高报价可能增加中标机会，也会提高中标后的付款。</p><details><summary>与纳什均衡有什么联系？</summary><div><p>当估值是私人信息时，策略是一套“看到自己的估值后如何报价”的规则。分析这种策略会用到贝叶斯纳什均衡。</p><p>在 n 位风险中性竞标者、估值独立同分布于 U[0,100]、单物品且无保留价的标准模型中，对称均衡为 b(v) = (n−1)v/n。三人时，b(v) = 2v/3。</p><p class="fine">这个公式依赖上述假设。试玩中的报价和估值取整数，用于演示；理论公式来自连续估值与连续报价模型。</p></div></details>' : '<p><strong>第二价格规则</strong>下，中标后的净收益 = 私人估值 − 第二高报价。</p><p>在私人估值、单物品、无预算约束，且效用为估值减付款的标准设定中，<strong>报出真实估值是弱占优策略</strong>。对手的任何报价给定时，真实出价都能取得至少不差的收益。</p><p>最高对手报价低于你的估值时，你希望赢。高于你的估值时，你希望输。真实出价正好把这两种情况分开。</p>'}<p class="fine">试玩对手的估值均从 0 至 100 的整数中等概率抽取。第一价格关卡中，对手报价约为估值的 2/3；第二价格关卡中，对手报真实估值。你的估值从 40 至 100 中抽取以方便体验，结果仅作教学示意。</p></div>${first ? '' : secondLab(game)}`;
  $('#bid').disabled = game.played;
  $('#bid-submit').disabled = game.played;
  $('#bid').oninput = event => { game.bid = Number(event.target.value); $('#bid-value').textContent = `${game.bid} 金币`; updateAuction(); };
  $('#bid-submit').onclick = () => { game.played = true; renderAuction(); complete(format); };
  $('#auction-new').onclick = () => { state.auctions[format] = makeAuctionRound(format); renderAuction(); };
  updateAuction();
  if (!first) bindSecondLab(game);
}

function updateAuction() {
  const format = state.current;
  const game = state.auctions[format];
  const bids = [game.bid, ...game.opponentBids];
  const result = game.played ? auction(bids, game.value, format, game.tieDraw) : null;
  $('#bid-envelopes').innerHTML = ['你', '村民小麦', '村民青禾'].map((name, i) => `<div class="bidder ${result?.winner === i ? 'winner' : ''}"><span>${name}</span><b>${game.played ? bids[i] : i === 0 ? game.bid : '?'}</b><span>${game.played ? result.winner === i ? '中标' : '未中标' : '密封报价'}</span></div>`).join('');
  if (!result) {
    $('#auction-result').innerHTML = '<p class="fine" style="margin-top:20px">其他村民已写好报价。点击开奖后，才能看到他们的信封。</p>';
    return;
  }
  $('#auction-result').innerHTML = `<div class="feedback ${result.profit < 0 ? 'warn' : ''}"><h3>${result.winner === 0 ? '你赢得了种子' : '本轮种子由其他村民获得'}</h3><p>${result.tied ? '最高价出现平手，已按等概率抽签决定中标者。' : ''}中标者支付 ${number(result.price)} 金币。</p></div><div class="results">${stat('你的估值', game.value)}${stat('你的付款', result.paid)}${stat('你的净收益', number(result.profit), result.profit < 0)}</div>`;
  const firstResult = auction(bids, game.value, 'first', game.tieDraw);
  const secondResult = auction(bids, game.value, 'second', game.tieDraw);
  $('#auction-compare').innerHTML = `<details><summary>保持这组报价，对照两种付款规则</summary><div><table class="compare-table"><thead><tr><th>拍卖规则</th><th>中标者付款</th><th>你的付款</th><th>你的净收益</th></tr></thead><tbody><tr><td>第一价格</td><td>${number(firstResult.price)}</td><td>${number(firstResult.paid)}</td><td>${number(firstResult.profit)}</td></tr><tr><td>第二价格</td><td>${number(secondResult.price)}</td><td>${number(secondResult.paid)}</td><td>${number(secondResult.profit)}</td></tr></tbody></table><p class="fine">这个对照固定所有人的报价及平手抽签结果。参与者在不同机制中可能采用不同报价策略。</p></div></details>`;
}

function secondLab(game) {
  return `<details id="truth-lab"><summary>再探索一步 · 报高、报低与真实出价</summary><div><p>把最高对手报价固定下来，比较三种报价。你的估值保持 ${game.value}。</p>${control('highest-bid', '最高对手报价', 0, 130, game.highest, ' 金币')}<div id="truth-results"></div><p class="fine">平手时假设仅有一位最高对手，你和对方各有一半中标概率。表格显示期望净收益，包含平手情况。</p></div></details>`;
}

function bindSecondLab(game) {
  const update = () => {
    const candidateBids = [Math.max(0, game.value - 20), game.value, game.value + 20];
    $('#highest-bid-value').textContent = `${game.highest} 金币`;
    $('#truth-results').innerHTML = `<table class="compare-table"><thead><tr><th>报价方式</th><th>你的报价</th><th>期望净收益</th></tr></thead><tbody>${['少报 20', '真实估值', '多报 20'].map((label, i) => `<tr><td>${label}</td><td>${candidateBids[i]}</td><td>${number(expectedAuctionProfit(candidateBids[i], game.highest, game.value, 'second'))}</td></tr>`).join('')}</tbody></table><p class="fine">${game.highest < game.value ? '对手报价低于你的估值，赢得物品能带来非负净收益。少报可能让你错过获利机会。' : game.highest > game.value ? '对手报价超过你的估值，真实出价会让你退出。多报可能让你以超过估值的价格买下物品。' : '对手报价正好等于你的估值。赢或输都带来 0 净收益。'}</p>`;
  };
  $('#highest-bid').oninput = event => { game.highest = Number(event.target.value); update(); };
  update();
}

function formatProb(value) {
  if (Math.abs(value - 1 / 3) < 1e-6) return '1/3 ≈ 0.33';
  if (Math.abs(value - 2 / 3) < 1e-6) return '2/3 ≈ 0.67';
  return number(value);
}
function shortProb(value) {
  if (Math.abs(value - 1 / 3) < 1e-6) return '1/3';
  if (Math.abs(value - 2 / 3) < 1e-6) return '2/3';
  return number(value);
}
function formatPayoff(value) {
  if (Math.abs(value - 1 / 3) < 1e-6) return '1/3 ≈ 0.33';
  if (Math.abs(value - 2 / 3) < 1e-6) return '2/3 ≈ 0.67';
  if (Math.abs(value - 4 / 3) < 1e-6) return '4/3 ≈ 1.33';
  return number(value);
}
function formatJoint(value) {
  if (Math.abs(value - 1 / 9) < 1e-6) return '1/9';
  if (Math.abs(value - 2 / 9) < 1e-6) return '2/9';
  if (Math.abs(value - 4 / 9) < 1e-6) return '4/9';
  return number(value);
}
function supportText(indices, labels) {
  return `{ ${indices.map(index => labels[index]).join('，')} }`;
}
function mixedMatrixTable(matrix, labels, joint, caption) {
  return `<table class="matrix mixed-matrix"><caption>${caption}</caption><thead><tr><th scope="col">玩家 1 / 玩家 2</th>${labels.map(label => `<th scope="col">${label}</th>`).join('')}</tr></thead><tbody>${matrix.map((row, r) => `<tr><th scope="row">${labels[r]}</th>${row.map((payoff, c) => `<td class="${joint[r][c] <= 1e-9 ? 'zero-prob' : 'active-prob'}"><div class="mixed-cell"><span class="mixed-payoff">（<span class="cell-p1">${payoff[0]}</span>，<span class="cell-p2">${payoff[1]}</span>）</span><small class="joint-prob">概率 ${formatJoint(joint[r][c])}</small></div></td>`).join('')}</tr>`).join('')}</tbody></table>`;
}

function renderMixedDef() {
  const game = state.mixedDef;
  const card = mixedDefCards[game.card];
  const labels = ['正面', '反面'];
  let content = story('◈', '当固定不变的纯策略找不到稳定点，或双方不想被对手完全看穿时，可以把选择拓展为纯策略上的概率分布——这就是混合策略。');
  content += '<p class="mission">小任务 · 依次读完三张核心定义卡，并在下方实验室找到使双方满足支撑集引理的概率分布。</p>';
  content += `<div class="mixed-tabs" role="tablist" aria-label="混合策略核心定义">${mixedDefCards.map((item, i) => `<button class="outline ${i === game.card ? 'active-tab' : ''}" role="tab" aria-selected="${i === game.card}" data-mixed-card="${i}">${game.seen.has(i) ? '✓ ' : ''}${i + 1}. ${item.title}</button>`).join('')}</div>`;
  content += `<article class="definition-panel mixed-card"><span class="eyebrow">${card.badge}</span><h3>${card.title}</h3><p class="translation">${card.summary}</p><div class="theorem-box"><h4>${card.definitionTitle}</h4><p>${card.definitionBody}</p></div>${card.secondBoxTitle ? `<div class="theorem-box lemma-box"><h4>${card.secondBoxTitle}</h4><p>${card.secondBoxBody}</p></div>` : ''}<ul class="mixed-list">${card.bullets.map(item => `<li>${item}</li>`).join('')}</ul>${card.formulas.map(formula => `<div class="formula"><small>${formula.label}</small><span class="math">${formula.expr}</span></div>`).join('')}<p class="fine">${card.note}</p></article>`;
  content += `<div class="button-row between"><button class="outline" id="mdef-prev" ${game.card === 0 ? 'disabled' : ''}>上一张卡片</button><button class="primary" id="mdef-next" ${game.card === mixedDefCards.length - 1 ? 'disabled' : ''}>下一张卡片</button></div>`;
  content += `<section class="mixed-lab"><h3>期望收益与支撑集引理实验室 · 猜硬币示例</h3><p class="fine">玩家 1 希望两枚硬币<strong>同面</strong>（各得 +1 / −1），玩家 2 希望<strong>异面</strong>。这个有限博弈<strong>没有纯策略纳什均衡</strong>；按存在性命题，它在混合策略空间必然存在均衡。拖动概率观察联合概率展开与支撑集检验。</p><div class="game-columns"><div class="game-board"><div id="mdef-matrix"></div><div class="matrix-legend"><span class="player-blue">第一个数 · 玩家 1 收益</span><span class="player-orange">第二个数 · 玩家 2 收益</span></div>${control('mdef-p', '玩家 1 选「正面」的概率 p = α₁(正)', 0, 1, game.p, '', .05)}${control('mdef-q', '玩家 2 选「正面」的概率 q = α₂(正)', 0, 1, game.q, '', .05)}<div class="button-row preset-row"><button class="outline" id="mdef-pure">退化纯策略 (1, 1)</button><button class="outline" id="mdef-unbalanced">不均衡混合 (0.7, 0.3)</button><button class="secondary" id="mdef-eq">验证均衡 (0.5, 0.5)</button></div></div><div class="panel" id="mdef-panel"></div></div><div class="mixed-checks" id="mdef-checks"></div></section>`;
  $('#lesson-body').innerHTML = `<div class="mixed-lesson">${content}</div>`;

  const checkDone = () => {
    $('#mdef-checks').innerHTML = `<span>${game.seen.size === mixedDefCards.length ? '✓' : '○'} 已读完核心定义卡（${game.seen.size} / ${mixedDefCards.length}）</span><span>${game.verified ? '✓' : '○'} 已在实验室验证支撑集引理并找到均衡</span>`;
    if (game.seen.size === mixedDefCards.length && game.verified) complete('mixed-def');
  };

  const updateLab = () => {
    const result = inspectMixed2x2(mixedLabMatrix, game.p, game.q);
    $('#mdef-p-value').textContent = number(game.p);
    $('#mdef-q-value').textContent = number(game.q);
    $('#mdef-matrix').innerHTML = mixedMatrixTable(mixedLabMatrix, labels, result.joint, '猜硬币收益矩阵与联合概率 α₁(a₁)·α₂(a₂)');
    const j = result.joint;
    const p1Explain = result.player1.bestResponse
      ? '玩家 1 支撑集内所有纯策略都是对 α₂ 的最佳应对。'
      : `玩家 1 的支撑集是 ${supportText(result.player1.support, labels)}，但最佳纯策略期望收益为 ${number(result.player1.best)}，高于当前期望 ${number(result.player1.expected)}，有偏离激励。`;
    const p2Explain = result.player2.bestResponse
      ? '玩家 2 支撑集内所有纯策略都是对 α₁ 的最佳应对。'
      : `玩家 2 的支撑集是 ${supportText(result.player2.support, labels)}，但最佳纯策略期望收益为 ${number(result.player2.best)}，高于当前期望 ${number(result.player2.expected)}，有偏离激励。`;
    $('#mdef-panel').innerHTML = `<span class="eyebrow">实时公式代入</span><p class="fine"><strong>混合策略：</strong>α₁ = (${number(game.p)}, ${number(1 - game.p)})，α₂ = (${number(game.q)}, ${number(1 - game.q)})</p><p class="fine"><strong>按联合概率展开：</strong><br>U₁(α) = ${number(j[0][0])}×1 + ${number(j[0][1])}×(−1) + ${number(j[1][0])}×(−1) + ${number(j[1][1])}×1 = <strong>${number(result.player1.expected)}</strong></p><table class="compare-table"><thead><tr><th>纯策略 / 指标</th><th>玩家 1 期望收益</th><th>玩家 2 期望收益</th></tr></thead><tbody><tr><td>选「正面」 e(正)</td><td>${number(result.player1.pure[0])}</td><td>${number(result.player2.pure[0])}</td></tr><tr><td>选「反面」 e(反)</td><td>${number(result.player1.pure[1])}</td><td>${number(result.player2.pure[1])}</td></tr><tr><td><strong>混合策略期望 Uᵢ(α)</strong></td><td><strong>${number(result.player1.expected)}</strong></td><td><strong>${number(result.player2.expected)}</strong></td></tr><tr><td>当前支撑集 supp(αᵢ)</td><td>${supportText(result.player1.support, labels)}</td><td>${supportText(result.player2.support, labels)}</td></tr></tbody></table><div class="feedback ${result.equilibrium ? '' : 'warn'}" role="status"><strong>${result.equilibrium ? '✓ 满足支撑集引理，找到混合策略纳什均衡！' : '尚未满足混合策略纳什均衡条件'}</strong><p>${result.equilibrium ? '此时双方支撑集均为 { 正面，反面 }，支撑集内每个纯策略的期望收益都等于 0，任意单方改变概率都无法提高收益。' : `${p1Explain}<br>${p2Explain}`}</p></div>`;
    if (result.equilibrium) game.verified = true;
    checkDone();
  };

  $$('[data-mixed-card]').forEach(button => button.onclick = () => {
    game.card = Number(button.dataset.mixedCard);
    game.seen.add(game.card);
    if (game.seen.size === mixedDefCards.length && game.verified) complete('mixed-def');
    renderMixedDef();
  });
  $('#mdef-prev').onclick = () => { game.card = Math.max(0, game.card - 1); game.seen.add(game.card); renderMixedDef(); };
  $('#mdef-next').onclick = () => {
    game.card = Math.min(mixedDefCards.length - 1, game.card + 1);
    game.seen.add(game.card);
    if (game.seen.size === mixedDefCards.length && game.verified) complete('mixed-def');
    renderMixedDef();
  };
  $('#mdef-p').oninput = event => { game.p = Number(event.target.value); updateLab(); };
  $('#mdef-q').oninput = event => { game.q = Number(event.target.value); updateLab(); };
  const setPreset = (p, q) => { game.p = p; game.q = q; $('#mdef-p').value = p; $('#mdef-q').value = q; updateLab(); };
  $('#mdef-pure').onclick = () => setPreset(1, 1);
  $('#mdef-unbalanced').onclick = () => setPreset(.7, .3);
  $('#mdef-eq').onclick = () => setPreset(.5, .5);
  updateLab();
}

function bosBestResponseSvg(p, q) {
  const sx = value => (68 + value * 250).toFixed(2);
  const sy = value => (224 - value * 190).toFixed(2);
  const x23 = sx(2 / 3);
  const y13 = sy(1 / 3);
  const cx = sx(p);
  const cy = sy(q);
  return `<svg class="br-svg" viewBox="0 0 360 280" role="img" aria-label="BoS 最佳应对函数图，横轴为玩家 1 选 Bach 的概率 p，纵轴为玩家 2 选 Bach 的概率 q，两条曲线共有 3 个交点">
    <rect x="68" y="34" width="250" height="190" fill="#fff6da" stroke="#bd7e30" stroke-width="2" />
    <line x1="${x23}" y1="34" x2="${x23}" y2="224" stroke="#c89e5c" stroke-dasharray="4 4" stroke-width="1.5" />
    <line x1="68" y1="${y13}" x2="318" y2="${y13}" stroke="#c89e5c" stroke-dasharray="4 4" stroke-width="1.5" />
    <path d="M 68 224 L 68 ${y13} L 318 ${y13} L 318 34" fill="none" stroke="#245d60" stroke-width="5" stroke-linecap="round" stroke-linejoin="round" />
    <path d="M 68 224 L ${x23} 224 L ${x23} 34 L 318 34" fill="none" stroke="#934015" stroke-width="4" stroke-dasharray="9 4" stroke-linecap="round" stroke-linejoin="round" />
    <circle cx="68" cy="224" r="7" fill="#e7e7ad" stroke="#4b6b29" stroke-width="3" />
    <circle cx="${x23}" cy="${y13}" r="7" fill="#e7e7ad" stroke="#4b6b29" stroke-width="3" />
    <circle cx="318" cy="34" r="7" fill="#e7e7ad" stroke="#4b6b29" stroke-width="3" />
    <polygon points="${cx},${Number(cy) - 8} ${Number(cx) + 8},${cy} ${cx},${Number(cy) + 8} ${Number(cx) - 8},${cy}" fill="#ffbd50" stroke="#542b10" stroke-width="2.5" />
    <text x="68" y="244" text-anchor="middle" font-size="12" fill="#542b10">0</text>
    <text x="${x23}" y="244" text-anchor="middle" font-size="12" font-weight="700" fill="#934015">2/3</text>
    <text x="318" y="244" text-anchor="middle" font-size="12" fill="#542b10">1</text>
    <text x="193" y="266" text-anchor="middle" font-size="13" font-weight="700" fill="#245d60">α₁(B) = p（玩家 1 选 Bach 概率）</text>
    <text x="56" y="228" text-anchor="end" font-size="12" fill="#542b10">0</text>
    <text x="56" y="${Number(y13) + 4}" text-anchor="end" font-size="12" font-weight="700" fill="#245d60">1/3</text>
    <text x="56" y="38" text-anchor="end" font-size="12" fill="#542b10">1</text>
    <text x="18" y="132" text-anchor="middle" font-size="13" font-weight="700" fill="#934015" transform="rotate(-90 18 132)">α₂(B) = q</text>
    <text x="80" y="214" font-size="11" font-weight="700" fill="#394e25">均衡 1 (0,0)</text>
    <text x="${Number(x23) + 10}" y="${Number(y13) + 18}" text-anchor="start" font-size="11" font-weight="700" fill="#394e25">均衡 2<tspan x="${Number(x23) + 10}" dy="14">(2/3, 1/3)</tspan></text>
    <text x="308" y="24" text-anchor="end" font-size="11" font-weight="700" fill="#394e25">均衡 3 (1,1)</text>
  </svg>`;
}

function renderMixedBos() {
  const game = state.mixedBos;
  const labels = ['Bach', 'Stravinsky'];
  let content = story('♫', '玩家 1 偏爱 Bach，玩家 2 偏爱 Stravinsky，但两人都希望一起去。第二章找到了两个纯策略均衡；在混合策略空间里，双方独立随机化会带来第三个新均衡。');
  content += '<p class="mission">小任务 · 在最佳应对图中收集 BoS 的全部 3 个混合策略纳什均衡（2 个退化 + 1 个非退化），并完成偏离验证。</p>';
  content += `<div class="game-columns"><div class="game-board"><div id="mbos-matrix"></div><div class="matrix-legend"><span class="player-blue">第一个数 · 玩家 1 收益</span><span class="player-orange">第二个数 · 玩家 2 收益</span></div>${control('mbos-p', '玩家 1 选 Bach 的概率 p = α₁(B)', 0, 1, game.p, '', .01)}${control('mbos-q', '玩家 2 选 Bach 的概率 q = α₂(B)', 0, 1, game.q, '', .01)}<div class="button-row preset-row"><button class="outline" id="mbos-eq-bb">退化均衡 (1, 1)</button><button class="secondary" id="mbos-eq-mix">非退化均衡 (2/3, 1/3)</button><button class="outline" id="mbos-eq-ss">退化均衡 (0, 0)</button></div></div><div class="panel"><h3>最佳应对函数图与 3 个交点</h3><div id="mbos-svg"></div><div class="br-legend"><span class="player-blue">━━ B₁(α₂)</span><span class="player-orange">╍╍ B₂(α₁)</span><span>● 均衡交点</span><span>◆ 当前 (p, q)</span></div><div id="mbos-panel"></div></div></div>`;
  content += `<section class="panel verify-box"><h3>偏离检验：如何验证 ((2/3, 1/3), (1/3, 2/3)) 确实是混合策略纳什均衡？</h3><p class="fine">固定一方为均衡混合策略，让另一方尝试<strong>任意</strong>混合策略（任意概率 p 或 q），检查其期望收益能否超过 2/3。</p><div class="button-row"><button class="outline" id="mbos-dev-p1" aria-pressed="${game.deviatePlayer === 0}">固定玩家 2 为 (1/3, 2/3)，玩家 1 偏离</button><button class="outline" id="mbos-dev-p2" aria-pressed="${game.deviatePlayer === 1}">固定玩家 1 为 (2/3, 1/3)，玩家 2 偏离</button></div><div id="mbos-dev-control">${control('mbos-dev-prob', game.deviatePlayer === 0 ? '玩家 1 尝试偏离概率 p = α₁(B)' : '玩家 2 尝试偏离概率 q = α₂(B)', 0, 1, game.deviateProb, '', .01)}</div><div id="mbos-dev-result"></div></section>`;
  content += '<div class="mixed-checks" id="mbos-checks"></div>';
  content += `<div class="concept"><h3>从无差异方程到最佳应对函数</h3><p>记混合策略组合为 <span class="math">((α<sub>1</sub>(B), α<sub>1</sub>(S)), (α<sub>2</sub>(B), α<sub>2</sub>(S)))</span>。若双方都以严格正概率混合两种行动，由支撑集引理，必须让对方对自己的两种纯策略无差异：</p><div class="formula"><small>玩家 1 对 Bach 与 Stravinsky 无差异（解出玩家 2 的概率）</small><span class="math">U<sub>1</sub>((1,0), α*<sub>2</sub>) = U<sub>1</sub>((0,1), α*<sub>2</sub>) ⇔ 2α*<sub>2</sub>(B) = 1 − α*<sub>2</sub>(B) ⇒ α*<sub>2</sub>(B) = 1/3，α*<sub>2</sub>(S) = 2/3</span></div><div class="formula"><small>玩家 2 对 Bach 与 Stravinsky 无差异（解出玩家 1 的概率）</small><span class="math">U<sub>2</sub>(α*<sub>1</sub>, (1,0)) = U<sub>2</sub>(α*<sub>1</sub>, (0,1)) ⇔ α*<sub>1</sub>(B) = 2(1 − α*<sub>1</sub>(B)) ⇒ α*<sub>1</sub>(B) = 2/3，α*<sub>1</sub>(S) = 1/3</span></div><p>由此得到唯一的<strong>非退化混合策略纳什均衡</strong>：<span class="math">((2/3, 1/3), (1/3, 2/3))</span>，此时双方期望收益均为 <span class="math">2/3</span>。</p><div class="piecewise-grid"><div class="piecewise-card"><h4>玩家 1 的最佳应对函数 B₁((α₂(B), 1 − α₂(B)))</h4><div class="piecewise"><span class="brace" aria-hidden="true">{</span><div class="piecewise-rows"><div><span class="math">{0}</span><span>若 α₂(B) &lt; 1/3</span></div><div><span class="math">{α₁(B) : 0 ≤ α₁(B) ≤ 1}</span><span>若 α₂(B) = 1/3</span></div><div><span class="math">{1}</span><span>若 α₂(B) &gt; 1/3</span></div></div></div></div><div class="piecewise-card"><h4>玩家 2 的最佳应对函数 B₂((α₁(B), 1 − α₁(B)))</h4><div class="piecewise"><span class="brace" aria-hidden="true">{</span><div class="piecewise-rows"><div><span class="math">{0}</span><span>若 α₁(B) &lt; 2/3</span></div><div><span class="math">{α₂(B) : 0 ≤ α₂(B) ≤ 1}</span><span>若 α₁(B) = 2/3</span></div><div><span class="math">{1}</span><span>若 α₁(B) &gt; 2/3</span></div></div></div></div></div><p>两条最佳应对曲线共有 <strong>3 个交点</strong>，因此 BoS 一共有 <strong>3 个混合策略纳什均衡</strong>：两个退化纯策略均衡 <span class="math">((1,0),(1,0))</span>、<span class="math">((0,1),(0,1))</span>，以及一个非退化均衡 <span class="math">((2/3,1/3),(1/3,2/3))</span>。</p><p class="fine">有趣的是，非退化均衡中双方有 4/9 的概率碰面、5/9 的概率错开，期望收益 2/3 反而低于任意一个纯策略均衡（2 或 1）。</p></div>`;
  $('#lesson-body').innerHTML = `<div class="mixed-lesson">${content}</div>`;

  const updateChecks = () => {
    $('#mbos-checks').innerHTML = `<span>${game.seen.has('bb') ? '✓' : '○'} 退化均衡 ((1,0), (1,0))</span><span>${game.seen.has('mix') ? '✓' : '○'} 非退化均衡 ((2/3,1/3), (1/3,2/3))</span><span>${game.seen.has('ss') ? '✓' : '○'} 退化均衡 ((0,1), (0,1))</span><span>${game.deviateTested ? '✓' : '○'} 完成单方偏离检验</span>`;
    if (game.seen.size === 3 && game.deviateTested) complete('mixed-bos');
  };

  const updateMain = () => {
    const result = inspectMixed2x2(matrices.bos, game.p, game.q);
    const br1 = bosBestResponse(game.q, 0);
    const br2 = bosBestResponse(game.p, 1);
    $('#mbos-p-value').textContent = formatProb(game.p);
    $('#mbos-q-value').textContent = formatProb(game.q);
    $('#mbos-matrix').innerHTML = mixedMatrixTable(matrices.bos, labels, result.joint, 'BoS 收益矩阵与联合概率');
    $('#mbos-svg').innerHTML = bosBestResponseSvg(game.p, game.q);
    let verdictTitle = '当前不是混合策略纳什均衡';
    let verdictText = '';
    if (result.equilibrium) {
      if (result.nonDegenerate) {
        game.seen.add('mix');
        verdictTitle = '✓ 非退化混合策略纳什均衡 ((2/3, 1/3), (1/3, 2/3))';
        verdictText = '双方对各自的 Bach 与 Stravinsky 完全无差异，期望收益都是 2/3，任何单方改变概率都无法获益。';
      } else if (Math.abs(game.p - 1) < 1e-6 && Math.abs(game.q - 1) < 1e-6) {
        game.seen.add('bb');
        verdictTitle = '✓ 退化混合策略纳什均衡 ((1, 0), (1, 0))';
        verdictText = '对应纯策略均衡 (Bach, Bach)，收益为 (2, 1)。两条最佳应对曲线交于右上角 (1, 1)。';
      } else {
        game.seen.add('ss');
        verdictTitle = '✓ 退化混合策略纳什均衡 ((0, 1), (0, 1))';
        verdictText = '对应纯策略均衡 (Stravinsky, Stravinsky)，收益为 (1, 2)。两条最佳应对曲线交于左下角 (0, 0)。';
      }
    } else {
      const hints = [];
      if (!result.player1.bestResponse) hints.push(`给定 q = ${shortProb(game.q)}，玩家 1 的最佳应对为 B₁ = ${br1.set}（期望收益可达 ${formatPayoff(result.player1.best)}，高于当前 ${formatPayoff(result.player1.expected)}）。`);
      if (!result.player2.bestResponse) hints.push(`给定 p = ${shortProb(game.p)}，玩家 2 的最佳应对为 B₂ = ${br2.set}（期望收益可达 ${formatPayoff(result.player2.best)}，高于当前 ${formatPayoff(result.player2.expected)}）。`);
      verdictText = hints.join(' ');
    }
    $('#mbos-panel').innerHTML = `<table class="compare-table"><thead><tr><th>指标</th><th>玩家 1</th><th>玩家 2</th></tr></thead><tbody><tr><td>纯策略 Bach 期望</td><td>${formatPayoff(result.player1.pure[0])}</td><td>${formatPayoff(result.player2.pure[0])}</td></tr><tr><td>纯策略 Stravinsky 期望</td><td>${formatPayoff(result.player1.pure[1])}</td><td>${formatPayoff(result.player2.pure[1])}</td></tr><tr><td><strong>当前混合期望 Uᵢ(α)</strong></td><td><strong>${formatPayoff(result.player1.expected)}</strong></td><td><strong>${formatPayoff(result.player2.expected)}</strong></td></tr><tr><td>当前最佳应对集合 Bᵢ</td><td>${br1.set}</td><td>${br2.set}</td></tr></tbody></table><div class="feedback ${result.equilibrium ? '' : 'warn'}" role="status"><strong>${verdictTitle}</strong><p>${verdictText}</p></div>`;
    updateChecks();
  };

  const updateDeviation = () => {
    const devP = game.deviatePlayer === 0 ? game.deviateProb : 2 / 3;
    const devQ = game.deviatePlayer === 1 ? game.deviateProb : 1 / 3;
    const devResult = inspectMixed2x2(matrices.bos, devP, devQ);
    const payoff = game.deviatePlayer === 0 ? devResult.player1.expected : devResult.player2.expected;
    const val = game.deviateProb;
    $('#mbos-dev-prob-value').textContent = number(val);
    const line = game.deviatePlayer === 0
      ? `U₁((${number(val)}, ${number(1 - val)}), (1/3, 2/3)) = ${number(val)} × (2 × 1/3) + ${number(1 - val)} × (1 × 2/3) = <strong>${formatPayoff(payoff)}</strong>`
      : `U₂((2/3, 1/3), (${number(val)}, ${number(1 - val)})) = ${number(val)} × (1 × 2/3) + ${number(1 - val)} × (2 × 1/3) = <strong>${formatPayoff(payoff)}</strong>`;
    $('#mbos-dev-result').innerHTML = `<div class="formula"><small>无论偏离概率如何变化，期望收益恒定不变</small><span class="math">${line}</span></div><p class="fine">原均衡期望收益也是 <strong>2/3</strong>，收益差为 <strong>0</strong>。因此${game.deviatePlayer === 0 ? '玩家 1' : '玩家 2'}没有任何偏离激励！</p>`;
    updateChecks();
  };

  $('#mbos-p').oninput = event => { game.p = Number(event.target.value); updateMain(); };
  $('#mbos-q').oninput = event => { game.q = Number(event.target.value); updateMain(); };
  const setBos = (p, q) => { game.p = p; game.q = q; $('#mbos-p').value = p; $('#mbos-q').value = q; updateMain(); };
  $('#mbos-eq-bb').onclick = () => setBos(1, 1);
  $('#mbos-eq-mix').onclick = () => setBos(2 / 3, 1 / 3);
  $('#mbos-eq-ss').onclick = () => setBos(0, 0);
  $('#mbos-dev-p1').onclick = () => { game.deviatePlayer = 0; game.deviateTested = true; renderMixedBos(); };
  $('#mbos-dev-p2').onclick = () => { game.deviatePlayer = 1; game.deviateTested = true; renderMixedBos(); };
  $('#mbos-dev-prob').oninput = event => { game.deviateProb = Number(event.target.value); game.deviateTested = true; updateDeviation(); };
  updateMain();
  updateDeviation();
}

function dilemmaBestResponseSvg(p, q) {
  const sx = value => (68 + value * 250).toFixed(2);
  const sy = value => (224 - value * 190).toFixed(2);
  const cx = Number(sx(p));
  const cy = Number(sy(q));
  const leftGuide = p > 1e-6 ? `<line x1="${cx}" y1="${cy}" x2="76" y2="${cy}" stroke="#245d60" stroke-width="2" stroke-dasharray="5 4" /><polygon points="70,${cy} 79,${cy - 5} 79,${cy + 5}" fill="#245d60" />` : '';
  const downGuide = q > 1e-6 ? `<line x1="${cx}" y1="${cy}" x2="${cx}" y2="216" stroke="#934015" stroke-width="2" stroke-dasharray="5 4" /><polygon points="${cx},222 ${cx - 5},213 ${cx + 5},213" fill="#934015" />` : '';
  return `<svg class="br-svg" viewBox="0 0 360 280" role="img" aria-label="囚徒困境最佳应对函数图，B₁ 恒为左边界 p=0，B₂ 恒为底边界 q=0，两条线仅在原点 (0,0) 相交">
    <rect x="68" y="34" width="250" height="190" fill="#fff6da" stroke="#bd7e30" stroke-width="2" />
    <line x1="193" y1="34" x2="193" y2="224" stroke="#dfbe81" stroke-dasharray="3 4" stroke-width="1" />
    <line x1="68" y1="129" x2="318" y2="129" stroke="#dfbe81" stroke-dasharray="3 4" stroke-width="1" />
    <line x1="68" y1="224" x2="68" y2="34" stroke="#245d60" stroke-width="6" stroke-linecap="round" />
    <line x1="68" y1="224" x2="318" y2="224" stroke="#934015" stroke-width="6" stroke-linecap="round" />
    ${leftGuide}
    ${downGuide}
    <circle cx="68" cy="224" r="8" fill="#e7e7ad" stroke="#4b6b29" stroke-width="3" />
    <polygon points="${cx},${cy - 8} ${cx + 8},${cy} ${cx},${cy + 8} ${cx - 8},${cy}" fill="#ffbd50" stroke="#542b10" stroke-width="2.5" />
    <text x="68" y="244" text-anchor="middle" font-size="12" font-weight="700" fill="#394e25">0</text>
    <text x="193" y="244" text-anchor="middle" font-size="12" fill="#542b10">0.5</text>
    <text x="318" y="244" text-anchor="middle" font-size="12" fill="#542b10">1</text>
    <text x="193" y="266" text-anchor="middle" font-size="13" font-weight="700" fill="#245d60">α₁(不坦白) = p（玩家 1 不坦白概率）</text>
    <text x="56" y="228" text-anchor="end" font-size="12" font-weight="700" fill="#394e25">0</text>
    <text x="56" y="133" text-anchor="end" font-size="12" fill="#542b10">0.5</text>
    <text x="56" y="38" text-anchor="end" font-size="12" fill="#542b10">1</text>
    <text x="18" y="132" text-anchor="middle" font-size="13" font-weight="700" fill="#934015" transform="rotate(-90 18 132)">α₂(不坦白) = q</text>
    <text x="82" y="210" font-size="11" font-weight="700" fill="#394e25">唯一均衡 (0, 0) · 双方坦白</text>
    <text x="78" y="50" font-size="11" font-weight="700" fill="#245d60">B₁(α₂) ≡ {0}</text>
    <text x="312" y="212" text-anchor="end" font-size="11" font-weight="700" fill="#934015">B₂(α₁) ≡ {0}</text>
  </svg>`;
}

function renderMixedDilemma() {
  const game = state.mixedDilemma;
  const labels = ['不坦白', '坦白'];
  let content = story('⚖', '在 BoS 中允许混合策略带来了第三个新均衡；那么在囚徒困境里，如果双方按概率随机决定“不坦白”或“坦白”，能否产生新的非退化均衡？');
  content += '<p class="mission">小任务 · 调整概率观察「坦白」与「不坦白」的期望收益差，再验证囚徒困境唯一的退化混合策略纳什均衡。</p>';
  content += `<div class="game-columns"><div class="game-board"><div id="mdil-matrix"></div><div class="matrix-legend"><span class="player-blue">第一个数 · 玩家 1 收益</span><span class="player-orange">第二个数 · 玩家 2 收益</span></div>${control('mdil-p', '玩家 1 选择「不坦白」的概率 p', 0, 1, game.p, '', .05)}${control('mdil-q', '玩家 2 选择「不坦白」的概率 q', 0, 1, game.q, '', .05)}<p class="fine">因此选择「坦白」的概率分别为 1 − p 与 1 − q，策略记作 α₁ = (p, 1 − p)，α₂ = (q, 1 − q)。</p><div class="button-row preset-row"><button class="outline" id="mdil-half">双方 50% 不坦白 (0.5, 0.5)</button><button class="outline" id="mdil-coop">双方 100% 不坦白 (1, 1)</button><button class="secondary" id="mdil-eq">代入唯一退化均衡 (0, 0)</button></div></div><div class="panel"><h3>最佳应对函数图与唯一交点</h3><div id="mdil-svg"></div><div class="br-legend"><span class="player-blue">━━ B₁(α₂) ≡ {0}</span><span class="player-orange">━━ B₂(α₁) ≡ {0}</span><span>● 唯一交点 (0, 0)</span><span>◆ 当前 (p, q)</span></div><div id="mdil-panel"></div></div></div>`;
  content += '<div class="mixed-checks" id="mdil-checks"></div>';
  content += `<div class="concept"><h3>为什么囚徒困境没有非退化混合策略纳什均衡？</h3><p>设玩家 2 以概率 <span class="math">q</span> 选择「不坦白」、以概率 <span class="math">1 − q</span> 选择「坦白」。分别计算玩家 1 两个纯策略的期望收益：</p><div class="formula"><small>对任意 q ∈ [0, 1]，比较玩家 1 的两个纯策略</small><span class="math">U<sub>1</sub>(不坦白, α<sub>2</sub>) = 3q + 0·(1 − q) = 3q<br>U<sub>1</sub>(坦白, α<sub>2</sub>) = 4q + 1·(1 − q) = 3q + 1</span></div><p>试图令两者相等以构造无差异方程，得到 <span class="math">3q = 3q + 1 ⇒ 0 = 1</span>，<strong>无解！</strong>无论对手怎么混合，「坦白」带来的期望收益都严格比「不坦白」高出 <strong>1</strong>。</p><p>根据<strong>支撑集引理</strong>，任何不是最佳应对的纯策略都不能进入均衡混合策略的支撑集，因此必然有 <span class="math">α*<sub>1</sub>(不坦白) = 0</span>，即 <span class="math">α*<sub>1</sub> = (0, 1)</span>；对称地，<span class="math">α*<sub>2</sub> = (0, 1)</span>。</p><p><strong>核心结论：</strong>囚徒困境<strong>只有一个退化（degenerated）混合策略纳什均衡</strong> <span class="math">((0, 1), (0, 1))</span>（即纯策略组合（坦白, 坦白），期望收益为 (1, 1)）。即使允许随机化，只要存在严格占优策略，双方仍无法跳出囚徒困境。</p><table class="compare-table"><thead><tr><th>博弈对照</th><th>纯策略均衡数</th><th>非退化混合均衡</th><th>全部混合策略纳什均衡</th></tr></thead><tbody><tr><td>BoS（协调偏好冲突）</td><td>2 个</td><td>1 个：((2/3,1/3), (1/3,2/3))</td><td>共 3 个</td></tr><tr><td>囚徒困境（严格占优）</td><td>1 个</td><td>不存在（无差异方程无解）</td><td>仅 1 个退化均衡：((0,1), (0,1))</td></tr></tbody></table></div>`;
  $('#lesson-body').innerHTML = `<div class="mixed-lesson">${content}</div>`;

  const updateChecks = () => {
    $('#mdil-checks').innerHTML = `<span>${game.exploredMix ? '✓' : '○'} 已在非零概率下观察「坦白 − 不坦白 = +1」的恒定收益差</span><span>${game.foundEq ? '✓' : '○'} 已定位唯一退化混合策略均衡 ((0, 1), (0, 1))</span>`;
    if (game.exploredMix && game.foundEq) complete('mixed-dilemma');
  };

  const update = () => {
    const result = mixedDilemma(game.p, game.q);
    $('#mdil-p-value').textContent = number(game.p);
    $('#mdil-q-value').textContent = number(game.q);
    $('#mdil-matrix').innerHTML = mixedMatrixTable(matrices.dilemma, labels, result.joint, '囚徒困境收益矩阵与联合概率');
    $('#mdil-svg').innerHTML = dilemmaBestResponseSvg(game.p, game.q);
    let title = '✓ 唯一退化混合策略纳什均衡 ((0, 1), (0, 1))';
    let detail = '双方都以概率 0 选「不坦白」、概率 1 选「坦白」，支撑集均只含 { 坦白 }，期望收益为 (1, 1)，无任何单方偏离激励。';
    if (!result.equilibrium) {
      title = '不是均衡：双方都有把不坦白概率降到 0 的严格激励';
      const parts = [];
      if (game.p > 1e-6) parts.push(`玩家 1 若改为全部坦白（p = 0），期望收益从 ${number(result.player1.expected)} 升至 ${number(result.player1.best)}（+${number(result.player1.best - result.player1.expected)}）`);
      if (game.q > 1e-6) parts.push(`玩家 2 若改为全部坦白（q = 0），期望收益从 ${number(result.player2.expected)} 升至 ${number(result.player2.best)}（+${number(result.player2.best - result.player2.expected)}）`);
      detail = `${parts.join('；')}。`;
    }
    $('#mdil-panel').innerHTML = `<table class="compare-table"><thead><tr><th>纯策略 / 指标</th><th>玩家 1</th><th>玩家 2</th></tr></thead><tbody><tr><td>选「不坦白」期望</td><td>${number(result.player1.pure[0])}（= 3q）</td><td>${number(result.player2.pure[0])}（= 3p）</td></tr><tr><td>选「坦白」期望</td><td>${number(result.player1.pure[1])}（= 3q + 1）</td><td>${number(result.player2.pure[1])}（= 3p + 1）</td></tr><tr><td><strong>收益差（坦白 − 不坦白）</strong></td><td><strong>+${number(result.player1Gap)}（恒定）</strong></td><td><strong>+${number(result.player2Gap)}（恒定）</strong></td></tr><tr><td>当前混合期望 Uᵢ(α)</td><td>${number(result.player1.expected)}</td><td>${number(result.player2.expected)}</td></tr><tr><td>当前支撑集 supp(αᵢ)</td><td>${supportText(result.player1.support, labels)}</td><td>${supportText(result.player2.support, labels)}</td></tr></tbody></table><div class="feedback ${result.equilibrium ? '' : 'warn'}" role="status"><strong>${title}</strong><p>${detail}</p></div>`;
    updateChecks();
  };

  const applyProb = (p, q) => {
    game.p = p;
    game.q = q;
    $('#mdil-p').value = p;
    $('#mdil-q').value = q;
    if (p > 1e-6 || q > 1e-6) game.exploredMix = true;
    if (p <= 1e-6 && q <= 1e-6) game.foundEq = true;
    update();
  };

  $('#mdil-p').oninput = event => applyProb(Number(event.target.value), game.q);
  $('#mdil-q').oninput = event => applyProb(game.p, Number(event.target.value));
  $('#mdil-half').onclick = () => applyProb(.5, .5);
  $('#mdil-coop').onclick = () => applyProb(1, 1);
  $('#mdil-eq').onclick = () => applyProb(0, 0);
  update();
}

function showJournal() {
  $('#lesson-dialog').close();
  const count = progress.done.size;
  const resetBlock = state.journalResetConfirm
    ? `<div class="journal-reset-bar"><span class="reset-prompt">确认清空全部 ${lessons.length} 节学习记录与试玩进度？</span><div class="button-row"><button class="primary" id="journal-reset-confirm" type="button">确认清空</button><button class="outline" id="journal-reset-cancel" type="button">取消</button></div></div>`
    : `<div class="journal-top-bar"><p>已完成 ${count} / ${lessons.length} 节探索。${storageAvailable ? '进度保存在当前浏览器。' : '当前浏览器无法保存进度，本次页面内仍可继续学习。'}</p><button class="outline" id="journal-reset-trigger" type="button">重置全部学习记录</button></div>`;
  $('#journal-body').innerHTML = `${resetBlock}${lessons.map(lesson => `<article class="journal-entry"><h3>${progress.done.has(lesson.id) ? '✓' : '◇'} ${lesson.title}</h3><p>${progress.done.has(lesson.id) ? lesson.takeaway : lesson.mission}</p><button class="outline" data-journal-lesson="${lesson.id}">${progress.done.has(lesson.id) ? '再玩一次' : '去探索'}</button></article>`).join('')}<p class="fine" style="margin-top:20px">全部六章（25 节）与春夏秋冬四季地图已完整上线，欢迎反复探索！</p>`;
  $$('[data-journal-lesson]').forEach(button => button.onclick = () => openLesson(button.dataset.journalLesson));
  const jTrig = $('#journal-reset-trigger');
  const jConf = $('#journal-reset-confirm');
  const jCanc = $('#journal-reset-cancel');
  if (jTrig) jTrig.onclick = () => { state.journalResetConfirm = true; showJournal(); };
  if (jConf) jConf.onclick = resetAllProgress;
  if (jCanc) jCanc.onclick = () => { state.journalResetConfirm = false; showJournal(); };
  $('#journal-dialog').showModal();
}

function showHelp() {
  $('#help-body').innerHTML = `<h3>从第一章出发</h3><p>按左侧目录的顺序学习，或者在地图上方自由切换「春」「夏」「秋」「冬」点击地点探索。每节课都有一个小任务，完成后核心结论会收入学习手记；随时可在左侧进度区或学习手记中一键重置全部学习记录。</p><p>本站完整包含六章、二十五节探索与四季小镇地图：春季地图对应第一、二章（8 个地点），第三章通过左侧目录或顺着课程导航学习，夏季地图对应第四章《可理性化》（4 个地标），秋季地图对应第五章《知识》（4 个地标），冬季地图对应第六章《完美信息扩展式博弈》（6 个地标）。所有交互均为单人教学体验，对手采用关卡说明中的规则。</p>`;
  $('#help-dialog').showModal();
}

$('#home').onclick = () => { $$('dialog[open]').forEach(dialog => dialog.close()); $('#village').focus(); };
$('#back-button').onclick = () => openLesson(lessons[lessons.findIndex(lesson => lesson.id === state.current) - 1].id);
$('#next-button').onclick = () => {
  const next = lessons[lessons.findIndex(lesson => lesson.id === state.current) + 1];
  if (next) openLesson(next.id);
  else { $('#lesson-dialog').close(); renderMap(); }
};
$('#journal-button').onclick = showJournal;
$('#help-button').onclick = showHelp;
$$('[data-close]').forEach(button => button.onclick = () => button.closest('dialog').close());
$$('dialog').forEach(dialog => dialog.addEventListener('click', event => { if (event.target === dialog) { const rect = dialog.getBoundingClientRect(); if (event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom) dialog.close(); } }));
renderMap();
