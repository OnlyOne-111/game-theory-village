import {
  solvePirateGame, evaluatePirateProposal, ch6Trees,
  evaluateTreeStrategicForm, evaluateStackelberg, solveRaceGrid
} from './math.mjs';

function ensureCh6State(state) {
  if (!state.ch6 || !state.ch6.pirates) {
    state.ch6 = {
      pirates: { stage: 1, reached5: false, testedKey: 'sol1', testedDone: false },
      tree: { tab: 'entry', entryBI: false, twoMode: 'bi', variantBranch: 'A', seen: { entry: false, twoStage: false, variant: false } },
      strat: { twoC: 'E', twoD: 'H', threeRoot: 'D', threeCE: 'G', threeP2: 'E', assembledTwo: false, assembledThreeD: false, entryNeSeen: new Set(), entrySelected: null },
      spne: {
        tab: 'entry',
        entry: { subgames: new Set(), pruned: 0 },
        twoStage: { subgames: new Set(), pruned: 0 },
        threeStage: { subgames: new Set(), pruned: 0 }
      },
      stack: { a: 12, c: 2, q1: 3, showCournot: false, hitOpt: false, comparedCournot: false },
      race: { v1: 5, v2: 5, c1: 1, c2: 3, batch: 1, selectedCell: [1, 1], revealedAll: false, extRead: false }
    };
  }
  return state.ch6;
}

export function renderCh6Lesson(id, ctx) {
  ensureCh6State(ctx.state);
  if (id === 'ext-pirates') return renderExtPirates(ctx);
  if (id === 'ext-tree') return renderExtTree(ctx);
  if (id === 'ext-strat') return renderExtStrat(ctx);
  if (id === 'ext-spne') return renderExtSpne(ctx);
  if (id === 'ext-stackelberg') return renderExtStackelberg(ctx);
  return renderExtRace(ctx);
}

// ============================================================
// Section 1: 海盗分金与动态博弈初探
// ============================================================
function renderExtPirates(ctx) {
  const { $, $$, state, complete, story } = ctx;
  const game = state.ch6.pirates;
  const solved = solvePirateGame(100);
  const cur = solved.stages[game.stage - 1];

  const testProposals = {
    sol1: { label: '逆向解 ① (97, 0, 1, 0, 2)', plan: [97, 0, 1, 0, 2] },
    sol2: { label: '逆向解 ② (97, 0, 1, 2, 0)', plan: [97, 0, 1, 2, 0] },
    ppt4: { label: '检验易错方案 (97, 0, 2, 0, 1)', plan: [97, 0, 2, 0, 1] }
  };
  const evalProp = evaluatePirateProposal(testProposals[game.testedKey].plan);

  let content = story('⚓', '5 位完全理性的海盗 A、B、C、D、E 按资历从高到低依次提议如何分配 100 枚金币。提案必须获得严格过半（> 50%）赞成票才能通过，否则提案者将被扔下海！');
  content += '<p class="mission">小任务 · 从 1 人逐步倒推至 5 人完成海盗分金逆向归纳，并在提案检验台验证最优方案与易错反例。</p>';

  content += `<section class="panel ch6-rules">
    <span class="eyebrow">规则与海盗的三层词典序偏好</span>
    <div class="ch6-rule-pills">
      <div><strong>1. 保命优先</strong><span>宁愿 0 金币活命，也不愿被扔下海</span></div>
      <div><strong>2. 金币越多越好</strong><span>保命前提下最大化自己分得的整数金币</span></div>
      <div><strong>3. 嗜血平手偏好</strong><span>金币数完全相同时，更愿意把提案者扔下海</span></div>
    </div>
    <p class="fine">关键约束：过半定义为<strong>严格大于 50%</strong>（2 人需 2 票、3 人需 2 票、4 人需 3 票、5 人需 3 票）；海盗互不信任，不遵守任何口头承诺。</p>
  </section>`;

  content += `<section class="mixed-lab">
    <h3>人数步进倒推台（1 人 → 2 人 → 3 人 → 4 人 → 5 人）</h3>
    <div class="mixed-tabs" role="tablist" aria-label="海盗人数倒推步骤">
      ${solved.stages.map(s => `<button class="outline ${s.count === game.stage ? 'active-tab' : ''}" role="tab" aria-selected="${s.count === game.stage}" data-pirate-stage="${s.count}">${s.count} 人局（${s.pirates.join('')}）</button>`).join('')}
    </div>
    <div class="panel">
      <div class="ch6-stage-head">
        <div>
          <span class="eyebrow">倒推第 ${cur.count} 步 · 当前提案者：海盗 ${cur.proposer}</span>
          <h4>严格过半门槛：至少需要 ${cur.neededVotes} / ${cur.count} 票赞成</h4>
        </div>
        <div class="button-row" style="margin-top:0">
          <button class="primary" id="pirate-next-stage" ${game.stage >= 5 ? 'disabled' : ''}>${game.stage >= 5 ? '✓ 已倒推至 5 人完整局' : `继续倒推至 ${game.stage + 1} 人局 →`}</button>
          <button class="outline" id="pirate-reset">重置演练</button>
        </div>
      </div>
      <div class="feedback ${cur.passes ? '' : 'warn'}" role="status">${cur.summary}</div>
      <div class="pirate-cards">
        ${cur.pirates.map((name, idx) => {
          const alloc = cur.passes ? cur.plans[0][idx] : (name === 'D' ? '扔下海' : 100);
          const alt = cur.plans.length > 1 && cur.plans[1][idx] !== cur.plans[0][idx] ? ` / ${cur.plans[1][idx]}` : '';
          return `<div class="pirate-card ${name === cur.proposer ? 'proposer' : ''}">
            <div class="pirate-top"><strong>海盗 ${name}</strong><span class="pirate-coin">${typeof alloc === 'number' ? `${alloc}${alt} 金币` : alloc}</span></div>
            <p class="fine">${cur.votes[name]}</p>
          </div>`;
        }).join('')}
      </div>
      ${cur.count === 5 ? '<p class="fine" style="margin-top:12px"><strong>严格逆向归纳双解：</strong>海盗 A 必须买通 C（给 1 枚，高于 4 人局的 0），并在 D 与 E 中任选一人给 2 枚（高于 4 人局的 1），故 <strong>(97, 0, 1, 0, 2)</strong> 与 <strong>(97, 0, 1, 2, 0)</strong> 均为严格最优解！</p>' : ''}
    </div>
  </section>`;

  content += `<section class="mixed-lab">
    <h3>5 人局提案投票检验台</h3>
    <div class="button-row preset-row">
      ${Object.entries(testProposals).map(([key, item]) => `<button class="outline ${game.testedKey === key ? 'active-tab' : ''}" data-pirate-test="${key}">${item.label}</button>`).join('')}
    </div>
    <div class="panel" style="margin-top:12px">
      <table class="compare-table">
        <thead><tr><th>海盗</th><th>本方案分得</th><th>否决后 4 人局收益</th><th>投票</th><th>决策理由</th></tr></thead>
        <tbody>
          ${evalProp.votes.map(v => `<tr>
            <td><strong>${v.name}</strong></td>
            <td>${v.offer}</td>
            <td>${v.nextPayoff === null ? '—（被扔下海）' : v.nextPayoff}</td>
            <td class="${v.yes ? 'ck-ok' : 'ck-fail'}"><strong>${v.yes ? '✓ 赞成' : '✗ 反对'}</strong></td>
            <td>${v.reason}</td>
          </tr>`).join('')}
        </tbody>
      </table>
      <div class="feedback ${evalProp.passes ? '' : 'warn'}" role="status">
        <strong>投票结果：${evalProp.yesCount} / 5 票赞成 — ${evalProp.passes ? '严格过半，提案通过！' : '未过半，提案被否决，海盗 A 被扔下海！'}</strong>
      </div>
      <details><summary>易错辨析：为何 (97, 0, 2, 0, 1) 会被推翻？</summary><div><p class="fine">在 4 人局最优解 (B:98, C:0, D:1, E:1) 中，C 分得 0 枚、E 分得 1 枚。若 A 提出 (97, 0, 2, 0, 1)，E 只得到 1 枚——与否决后 4 人局所得完全相等！在「严格过半（>50%）」与「收益相同时更愿扔人下海」两条明确前提下，E 会投反对票，最终仅 A、C 两人赞成（2/5 ≤ 50%），方案失败。正确解应把 1 枚给 C、2 枚给 D 或 E，即 <strong>(97, 0, 1, 0, 2)</strong> 或 <strong>(97, 0, 1, 2, 0)</strong>。</p></div></details>
    </div>
  </section>`;

  content += `<section class="mixed-lab">
    <h3>策略总数（隔板法）与动态博弈三组核心概念</h3>
    <div class="formula"><small>100 枚无差别金币分给 5 位海盗（非负整数解 xₐ + x_B + x_C + x_D + x_E = 100）</small><span class="math">方案总数 = C(100 + 5 − 1, 5 − 1) = C(104, 4) = (104 × 103 × 102 × 101) / 24 = <strong>${solved.proposalCountA.toLocaleString('en-US')}</strong></span></div>
    <div class="ch5-ext-grid">
      <article class="panel"><span class="eyebrow">对照 1 · 时间结构</span><h4>静态 vs 动态博弈</h4><p class="fine">静态博弈中各方同时决策（或互不知晓对手选择）；动态博弈中参与者按先后顺序依次决策，后手可观察先手的历史行动。</p></article>
      <article class="panel"><span class="eyebrow">对照 2 · 表示形式</span><h4>策略式 vs 扩展式</h4><p class="fine">策略式用收益矩阵一次性列举全部策略组合；扩展式用<strong>博弈树</strong>刻画行动顺序、历史节点、信息结构与终结收益。</p></article>
      <article class="panel"><span class="eyebrow">对照 3 · 信息状态</span><h4>完美信息 vs 不完美信息</h4><p class="fine">完美信息指每次轮到某人决策时，他都确切知道此前发生的全部历史；不完美信息则存在玩家无法区分的历史节点。</p></article>
    </div>
    <div class="mixed-checks">
      <span>${game.reached5 ? '✓' : '○'} 完成 1 人至 5 人海盗分金倒推</span>
      <span>${game.testedDone ? '✓' : '○'} 在提案检验台核验最优方案或反例</span>
    </div>
  </section>`;

  $('#lesson-body').innerHTML = `<div class="mixed-lesson ch6-lesson">${content}</div>`;

  const checkDone = () => {
    if (game.stage === 5) game.reached5 = true;
    if (game.reached5 && game.testedDone) complete('ext-pirates');
  };

  $$('[data-pirate-stage]').forEach(btn => btn.onclick = () => {
    game.stage = Number(btn.dataset.pirateStage);
    if (game.stage === 5) game.reached5 = true;
    checkDone();
    renderExtPirates(ctx);
  });
  $('#pirate-next-stage').onclick = () => {
    if (game.stage < 5) game.stage++;
    if (game.stage === 5) game.reached5 = true;
    checkDone();
    renderExtPirates(ctx);
  };
  $('#pirate-reset').onclick = () => {
    game.stage = 1;
    game.testedKey = 'sol1';
    renderExtPirates(ctx);
  };
  $$('[data-pirate-test]').forEach(btn => btn.onclick = () => {
    game.testedKey = btn.dataset.pirateTest;
    game.testedDone = true;
    checkDone();
    renderExtPirates(ctx);
  });
  checkDone();
}

// ============================================================
// Reusable SVG Game Trees for Sections 2, 3, 4
// ============================================================
function svgEntryTree({ variant = false, highlightEdges = [], dimmedEdges = [], subgames = new Set() } = {}) {
  const hi = new Set(highlightEdges);
  const dim = new Set(dimmedEdges);
  const edgeStyle = key => hi.has(key)
    ? 'stroke="#2e6b35" stroke-width="4.5"'
    : dim.has(key) ? 'stroke="#c9b489" stroke-width="2.5" stroke-dasharray="5 4"' : 'stroke="#542b10" stroke-width="3"';
  const fightPayoff = variant ? '(0, 1)' : '(0, 0)';
  return `<svg class="tree-svg" viewBox="0 0 460 230" role="img" aria-label="市场进入博弈树">
    ${subgames.has('∅') ? '<rect x="14" y="10" width="432" height="210" rx="10" fill="none" stroke="#934015" stroke-width="2.5" stroke-dasharray="7 4" />' : ''}
    ${subgames.has('In') ? '<rect x="40" y="92" width="230" height="118" rx="10" fill="#e7e7ad44" stroke="#365d40" stroke-width="2.5" stroke-dasharray="6 4" />' : ''}
    <line x1="250" y1="42" x2="150" y2="112" ${edgeStyle('In')} />
    <line x1="250" y1="42" x2="365" y2="112" ${edgeStyle('Out')} />
    <line x1="150" y1="112" x2="88" y2="182" ${edgeStyle('Acquiesce')} />
    <line x1="150" y1="112" x2="212" y2="182" ${edgeStyle('Fight')} />
    <circle cx="250" cy="42" r="7" fill="#fff7dc" stroke="#542b10" stroke-width="2.5" />
    <circle cx="150" cy="112" r="7" fill="#542b10" />
    <text x="250" y="25" text-anchor="middle" font-size="13" font-weight="800" fill="#245d60">挑战者 Challenger (∅)</text>
    <text x="182" y="70" text-anchor="end" font-size="13" font-weight="700" fill="#542b10">In</text>
    <text x="318" y="70" text-anchor="start" font-size="13" font-weight="700" fill="#542b10">Out</text>
    <text x="134" y="114" text-anchor="end" font-size="12" font-weight="800" fill="#934015">在位者 (In)</text>
    <text x="106" y="148" text-anchor="end" font-size="12" font-weight="700" fill="#542b10">Acquiesce</text>
    <text x="194" y="148" text-anchor="start" font-size="12" font-weight="700" fill="#542b10">Fight</text>
    <text x="88" y="204" text-anchor="middle" font-size="15" font-weight="800" fill="#542b10">(2, 1)</text>
    <text x="212" y="204" text-anchor="middle" font-size="15" font-weight="800" fill="#542b10">${fightPayoff}</text>
    <text x="365" y="135" text-anchor="middle" font-size="15" font-weight="800" fill="#542b10">(1, 2)</text>
  </svg>`;
}

function svgTwoStageTree({ highlightEdges = [], dimmedEdges = [], subgames = new Set() } = {}) {
  const hi = new Set(highlightEdges);
  const dim = new Set(dimmedEdges);
  const edgeStyle = key => hi.has(key)
    ? 'stroke="#2e6b35" stroke-width="4.5"'
    : dim.has(key) ? 'stroke="#c9b489" stroke-width="2.5" stroke-dasharray="5 4"' : 'stroke="#542b10" stroke-width="3"';
  return `<svg class="tree-svg" viewBox="0 0 480 230" role="img" aria-label="双层对称博弈树">
    ${subgames.has('∅') ? '<rect x="12" y="10" width="456" height="210" rx="10" fill="none" stroke="#934015" stroke-width="2.5" stroke-dasharray="7 4" />' : ''}
    ${subgames.has('C') ? '<rect x="26" y="88" width="204" height="122" rx="10" fill="#e7e7ad44" stroke="#365d40" stroke-width="2.5" stroke-dasharray="6 4" />' : ''}
    ${subgames.has('D') ? '<rect x="250" y="88" width="204" height="122" rx="10" fill="#e7e7ad44" stroke="#245d60" stroke-width="2.5" stroke-dasharray="6 4" />' : ''}
    <line x1="240" y1="40" x2="128" y2="108" ${edgeStyle('C')} />
    <line x1="240" y1="40" x2="352" y2="108" ${edgeStyle('D')} />
    <line x1="128" y1="108" x2="72" y2="180" ${edgeStyle('E')} />
    <line x1="128" y1="108" x2="184" y2="180" ${edgeStyle('F')} />
    <line x1="352" y1="108" x2="296" y2="180" ${edgeStyle('G')} />
    <line x1="352" y1="108" x2="408" y2="180" ${edgeStyle('H')} />
    <circle cx="240" cy="40" r="7" fill="#fff7dc" stroke="#542b10" stroke-width="2.5" />
    <circle cx="128" cy="108" r="7" fill="#542b10" />
    <circle cx="352" cy="108" r="7" fill="#542b10" />
    <text x="240" y="24" text-anchor="middle" font-size="13" font-weight="800" fill="#245d60">玩家 1 (∅)</text>
    <text x="172" y="68" text-anchor="end" font-size="13" font-weight="800" fill="#542b10">C</text>
    <text x="308" y="68" text-anchor="start" font-size="13" font-weight="800" fill="#542b10">D</text>
    <text x="112" y="109" text-anchor="end" font-size="12" font-weight="800" fill="#934015">玩家 2 (C)</text>
    <text x="368" y="109" text-anchor="start" font-size="12" font-weight="800" fill="#934015">玩家 2 (D)</text>
    <text x="88" y="148" text-anchor="end" font-size="13" font-weight="700" fill="#542b10">E</text>
    <text x="168" y="148" text-anchor="start" font-size="13" font-weight="700" fill="#542b10">F</text>
    <text x="312" y="148" text-anchor="end" font-size="13" font-weight="700" fill="#542b10">G</text>
    <text x="392" y="148" text-anchor="start" font-size="13" font-weight="700" fill="#542b10">H</text>
    <text x="72" y="202" text-anchor="middle" font-size="15" font-weight="800" fill="#542b10">(2, 1)</text>
    <text x="184" y="202" text-anchor="middle" font-size="15" font-weight="800" fill="#542b10">(3, 0)</text>
    <text x="296" y="202" text-anchor="middle" font-size="15" font-weight="800" fill="#542b10">(0, 2)</text>
    <text x="408" y="202" text-anchor="middle" font-size="15" font-weight="800" fill="#542b10">(1, 3)</text>
  </svg>`;
}

function svgThreeStageTree({ highlightEdges = [], dimmedEdges = [], subgames = new Set() } = {}) {
  const hi = new Set(highlightEdges);
  const dim = new Set(dimmedEdges);
  const edgeStyle = key => hi.has(key)
    ? 'stroke="#2e6b35" stroke-width="4.5"'
    : dim.has(key) ? 'stroke="#c9b489" stroke-width="2.5" stroke-dasharray="5 4"' : 'stroke="#542b10" stroke-width="3"';
  return `<svg class="tree-svg" viewBox="0 0 460 284" role="img" aria-label="三层博弈树">
    ${subgames.has('∅') ? '<rect x="12" y="8" width="436" height="268" rx="10" fill="none" stroke="#934015" stroke-width="2.5" stroke-dasharray="7 4" />' : ''}
    ${subgames.has('C') ? '<rect x="26" y="78" width="286" height="190" rx="10" fill="#e7e7ad35" stroke="#245d60" stroke-width="2.5" stroke-dasharray="6 4" />' : ''}
    ${subgames.has('(C, E)') ? '<rect x="42" y="144" width="194" height="114" rx="10" fill="#ffcf7740" stroke="#365d40" stroke-width="2.5" stroke-dasharray="5 3" />' : ''}
    <line x1="295" y1="38" x2="215" y2="100" ${edgeStyle('C')} />
    <line x1="295" y1="38" x2="375" y2="100" ${edgeStyle('D')} />
    <line x1="215" y1="100" x2="140" y2="164" ${edgeStyle('E')} />
    <line x1="215" y1="100" x2="285" y2="164" ${edgeStyle('F')} />
    <line x1="140" y1="164" x2="86" y2="226" ${edgeStyle('G')} />
    <line x1="140" y1="164" x2="194" y2="226" ${edgeStyle('H')} />
    <circle cx="295" cy="38" r="7" fill="#fff7dc" stroke="#542b10" stroke-width="2.5" />
    <circle cx="215" cy="100" r="7" fill="#542b10" />
    <circle cx="140" cy="164" r="7" fill="#542b10" />
    <text x="295" y="23" text-anchor="middle" font-size="13" font-weight="800" fill="#245d60">玩家 1 (∅)</text>
    <text x="244" y="64" text-anchor="end" font-size="13" font-weight="800" fill="#542b10">C</text>
    <text x="346" y="64" text-anchor="start" font-size="13" font-weight="800" fill="#542b10">D</text>
    <text x="198" y="102" text-anchor="end" font-size="12" font-weight="800" fill="#934015">玩家 2 (C)</text>
    <text x="166" y="128" text-anchor="end" font-size="13" font-weight="800" fill="#542b10">E</text>
    <text x="260" y="128" text-anchor="start" font-size="13" font-weight="800" fill="#542b10">F</text>
    <text x="122" y="166" text-anchor="end" font-size="12" font-weight="800" fill="#245d60">玩家 1 (C,E)</text>
    <text x="102" y="198" text-anchor="end" font-size="13" font-weight="800" fill="#542b10">G</text>
    <text x="178" y="198" text-anchor="start" font-size="13" font-weight="800" fill="#542b10">H</text>
    <text x="86" y="246" text-anchor="middle" font-size="15" font-weight="800" fill="#542b10">(1, 2)</text>
    <text x="194" y="246" text-anchor="middle" font-size="15" font-weight="800" fill="#542b10">(0, 0)</text>
    <text x="285" y="186" text-anchor="middle" font-size="15" font-weight="800" fill="#542b10">(3, 1)</text>
    <text x="375" y="122" text-anchor="middle" font-size="15" font-weight="800" fill="#542b10">(2, 0)</text>
  </svg>`;
}

// ============================================================
// Section 2: 博弈树、历史与逆向归纳
// ============================================================
function renderExtTree(ctx) {
  const { $, $$, state, complete, story } = ctx;
  const game = state.ch6.tree;

  let content = story('⑂', '完美信息扩展式博弈用一棵「博弈树」精确描绘谁在何时决策、走过哪些历史，以及如何自底向上逆向归纳。');
  content += '<p class="mission">小任务 · 分别演练「市场进入博弈」「双层对称树」与「无差异变体」三棵博弈树，理解逆向归纳的威力与局限。</p>';

  content += `<section class="theorem-box">
    <h4>Definition · 完美信息扩展式博弈四要素 ⟨N, H, P, (≿ᵢ)⟩</h4>
    <ul class="mixed-list ch4-box-list">
      <li><strong>参与者集合 <span class="math">N</span></strong>；</li>
      <li><strong>终结历史集合 <span class="math">H</span></strong>：每条终结历史是一串完整行动序列 <span class="math">(a¹, a², …, aᵐ)</span>，且任意序列都不是另一序列的真子历史；</li>
      <li><strong>参与者函数 <span class="math">P</span></strong>：为每个非终结历史（真子历史，含空历史 <span class="math">∅</span>）指派行动者 <span class="math">P(h) ∈ N</span>，可选行动集记为 <span class="math">A(h) = {a : (h, a) 是历史}</span>；</li>
      <li><strong>偏好关系 <span class="math">(≿ᵢ)</span></strong>（常用收益函数 <span class="math">uᵢ</span> 表示每位参与者对终结历史的排序）。</li>
    </ul>
  </section>`;

  content += `<section class="mixed-lab">
    <h3>三棵经典博弈树实验室</h3>
    <div class="mixed-tabs" role="tablist" aria-label="选择博弈树示例">
      <button class="outline ${game.tab === 'entry' ? 'active-tab' : ''}" data-tree-tab="entry">${game.seen.entry ? '✓ ' : ''}① 市场进入博弈</button>
      <button class="outline ${game.tab === 'twoStage' ? 'active-tab' : ''}" data-tree-tab="twoStage">${game.seen.twoStage ? '✓ ' : ''}② 双层树：逆向 vs 前向</button>
      <button class="outline ${game.tab === 'variant' ? 'active-tab' : ''}" data-tree-tab="variant">${game.seen.variant ? '✓ ' : ''}③ 无差异变体与局限</button>
    </div>`;

  if (game.tab === 'entry') {
    content += `<div class="game-columns">
      <div class="panel">${svgEntryTree({ highlightEdges: game.entryBI ? ['In', 'Acquiesce'] : [], dimmedEdges: game.entryBI ? ['Out', 'Fight'] : [] })}
        <div class="button-row preset-row">
          <button class="primary" id="tree-entry-bi">${game.entryBI ? '✓ 已展示逆向归纳路径 (In, Acquiesce)' : '执行自底向上逆向归纳'}</button>
          <button class="outline" id="tree-entry-reset">重置演练</button>
        </div>
      </div>
      <div class="panel">
        <span class="eyebrow">四要素拆解</span>
        <ul class="mixed-list">
          <li><strong>参与者</strong>：{ 挑战者 (1), 在位者 (2) }</li>
          <li><strong>终结历史</strong>：(In, Acquiesce)、(In, Fight)、(Out)</li>
          <li><strong>全部历史</strong>：∅, In, Out, (In, Acquiesce), (In, Fight)</li>
          <li><strong>行动者与行动集</strong>：P(∅)=挑战者，A(∅)={In, Out}；P(In)=在位者，A(In)={Acquiesce, Fight}</li>
          <li><strong>收益</strong>：u₁(I,A)=2, u₁(I,F)=0, u₁(O)=1；u₂(I,A)=1, <strong>u₂(I,F)=0</strong>, u₂(O)=2</li>
        </ul>
        ${game.entryBI ? '<div class="feedback" role="status"><strong>逆向归纳解：(In, Acquiesce)，收益 (2, 1)</strong><p>先看后手：一旦挑战者进入，在位者选默许得 1 &gt; 开战得 0；挑战者预见此事，比较进入得 2 &gt; 退出得 1，果断选择进入！</p></div>' : ''}
      </div>
    </div>`;
  } else if (game.tab === 'twoStage') {
    const isBI = game.twoMode === 'bi';
    content += `<div class="game-columns">
      <div class="panel">${svgTwoStageTree({
        highlightEdges: isBI ? ['C', 'E', 'H'] : ['C', 'F'],
        dimmedEdges: isBI ? ['D', 'F', 'G'] : ['D', 'E', 'G', 'H']
      })}
        <div class="button-row preset-row">
          <button class="primary" id="tree-two-bi" aria-pressed="${isBI}">逆向归纳（正确解）</button>
          <button class="outline" id="tree-two-fwd" aria-pressed="${!isBI}">前向一厢情愿误区</button>
        </div>
      </div>
      <div class="panel">
        <span class="eyebrow">双层对称树：⟨N, H, P⟩ 与推理方向对照</span>
        <p class="fine">N = {1, 2}，H = {(C,E), (C,F), (D,G), (D,H)}，P(∅)=1，P(C)=2，P(D)=2。</p>
        <div class="feedback ${isBI ? '' : 'warn'}" role="status">
          ${isBI
            ? '<strong>✓ 逆向归纳（Backward Induction）：</strong><p>① 节点 C 处：玩家 2 选 E（1 &gt; 0）；<br>② 节点 D 处：玩家 2 选 H（3 &gt; 2）；<br>③ 根节点 ∅：玩家 1 预见选 C 得 2、选 D 得 1，故选择 <strong>C</strong>！最终路径 (C, E)，收益 <strong>(2, 1)</strong>。</p>'
            : '<strong>前向推理误区（Forward Deduction 陷阱）：</strong><p>如果玩家 1 只盯着整棵树中自己最高的叶子收益 3（即 (C, F)）而忽视玩家 2 的理性反应，就误以为选 C 能得 3；实际上到了 C 节点玩家 2 绝不会选 F（0 &lt; 1），而会选 E！</p>'}
        </div>
      </div>
    </div>`;
  } else {
    const isA = game.variantBranch === 'A';
    content += `<div class="game-columns">
      <div class="panel">${svgEntryTree({
        variant: true,
        highlightEdges: isA ? ['In', 'Acquiesce'] : ['Out', 'Fight'],
        dimmedEdges: isA ? ['Out', 'Fight'] : ['In', 'Acquiesce']
      })}
        <div class="button-row preset-row">
          <button class="outline" id="tree-var-a" aria-pressed="${isA}">若在位者选 Acquiesce → (2, 1)</button>
          <button class="outline" id="tree-var-f" aria-pressed="${!isA}">若在位者选 Fight → (1, 2)</button>
        </div>
      </div>
      <div class="panel">
        <span class="eyebrow">逆向归纳的局限性</span>
        <p>把 (In, Fight) 的收益从 (0, 0) 改为 <strong>(0, 1)</strong> 后，在位者在节点 In 处选 Acquiesce（得 1）与选 Fight（得 1）<strong>完全无差异</strong>！</p>
        <div class="feedback warn" role="status">
          <strong>当前分支假设：在位者选 ${isA ? 'Acquiesce → 挑战者选 In，结果 (2, 1)' : 'Fight → 挑战者选 Out，结果 (1, 2)'}</strong>
          <p>当后手出现收益无差异时，单纯的“逆向归纳口诀”无法确定唯一结果，因此必须引入严格的<strong>策略</strong>与<strong>均衡</strong>概念！</p>
        </div>
      </div>
    </div>`;
  }

  content += `<div class="mixed-checks">
    <span>${game.seen.entry ? '✓' : '○'} 完成进入博弈逆向归纳</span>
    <span>${game.seen.twoStage ? '✓' : '○'} 对比双层树逆向归纳与前向误区</span>
    <span>${game.seen.variant ? '✓' : '○'} 体验无差异变体的双分支局限</span>
  </div></section>`;

  $('#lesson-body').innerHTML = `<div class="mixed-lesson ch6-lesson">${content}</div>`;

  const checkDone = () => {
    if (game.seen.entry && game.seen.twoStage && game.seen.variant) complete('ext-tree');
  };

  $$('[data-tree-tab]').forEach(btn => btn.onclick = () => {
    game.tab = btn.dataset.treeTab;
    renderExtTree(ctx);
  });
  const btnEntry = $('#tree-entry-bi');
  if (btnEntry) btnEntry.onclick = () => { game.entryBI = true; game.seen.entry = true; checkDone(); renderExtTree(ctx); };
  const btnEntryReset = $('#tree-entry-reset');
  if (btnEntryReset) btnEntryReset.onclick = () => { game.entryBI = false; renderExtTree(ctx); };
  const btnTwoBi = $('#tree-two-bi');
  if (btnTwoBi) btnTwoBi.onclick = () => { game.twoMode = 'bi'; game.seen.twoStage = true; checkDone(); renderExtTree(ctx); };
  const btnTwoFwd = $('#tree-two-fwd');
  if (btnTwoFwd) btnTwoFwd.onclick = () => { game.twoMode = 'fwd'; game.seen.twoStage = true; checkDone(); renderExtTree(ctx); };
  const btnVarA = $('#tree-var-a');
  if (btnVarA) btnVarA.onclick = () => { game.variantBranch = 'A'; game.seen.variant = true; checkDone(); renderExtTree(ctx); };
  const btnVarF = $('#tree-var-f');
  if (btnVarF) btnVarF.onclick = () => { game.variantBranch = 'F'; game.seen.variant = true; checkDone(); renderExtTree(ctx); };
  checkDone();
}

// ============================================================
// Section 3: 扩展式策略与纳什均衡
// ============================================================
function renderExtStrat(ctx) {
  const { $, $$, state, complete, story } = ctx;
  const game = state.ch6.strat;
  const s2 = `${game.twoC}${game.twoD}`;
  const s1 = `${game.threeRoot}${game.threeCE}`;
  const threeOut = ch6Trees.threeStage.outcome(s1, game.threeP2);
  const entryForm = evaluateTreeStrategicForm('entry');

  let content = story('♟', '在扩展式博弈里，「策略」的严格含义并不是一步行动，而是一份覆盖你所有决策节点的完备预案！');
  content += '<p class="mission">小任务 · 在双层树与三层树中拼装完备策略（含选 D 后仍须指定 (C,E) 行动），并在进入博弈策略矩阵中找出全部 2 个纳什均衡。</p>';

  content += `<section class="ch4-defs">
    <div class="theorem-box">
      <h4>Definition · 扩展式策略（Strategy）</h4>
      <p>参与者 <span class="math">i</span> 的一个<strong>策略</strong>是一个函数，它为<strong>每一个轮到玩家 i 行动的历史 <span class="math">h</span></strong>（即满足 <span class="math">P(h) = i</span>）都指定一个来自 <span class="math">A(h)</span> 的行动——<strong>即便该历史在实际对局中不会被到达！</strong></p>
    </div>
  </section>`;

  content += `<section class="mixed-lab">
    <h3>策略拼装互动：双层树与三层树</h3>
    <div class="ch4-branch-grid">
      <div class="panel">
        <span class="eyebrow">拼装 ① · 双层树中玩家 2 的 4 个策略（EG, EH, FG, FH）</span>
        ${svgTwoStageTree({ highlightEdges: [game.twoC, game.twoD] })}
        <div class="ch6-pick-row">
          <span>历史 C 处：</span>
          <button class="outline ${game.twoC === 'E' ? 'active-tab' : ''}" id="strat-2c-e">选 E</button>
          <button class="outline ${game.twoC === 'F' ? 'active-tab' : ''}" id="strat-2c-f">选 F</button>
        </div>
        <div class="ch6-pick-row">
          <span>历史 D 处：</span>
          <button class="outline ${game.twoD === 'G' ? 'active-tab' : ''}" id="strat-2d-g">选 G</button>
          <button class="outline ${game.twoD === 'H' ? 'active-tab' : ''}" id="strat-2d-h">选 H</button>
        </div>
        <div class="formula"><small>当前拼装出的玩家 2 完备策略</small><span class="math">s₂ = <strong>${s2}</strong>（C→${game.twoC}，D→${game.twoD}）</span></div>
      </div>
      <div class="panel">
        <span class="eyebrow">拼装 ② · 三层树中玩家 1 的 4 个策略（CG, CH, DG, DH）</span>
        ${svgThreeStageTree({ highlightEdges: [game.threeRoot, game.threeCE, game.threeP2] })}
        <div class="ch6-pick-row">
          <span>节点 ∅ 处：</span>
          <button class="outline ${game.threeRoot === 'C' ? 'active-tab' : ''}" id="strat-3r-c">选 C</button>
          <button class="outline ${game.threeRoot === 'D' ? 'active-tab' : ''}" id="strat-3r-d">选 D（立刻结束）</button>
        </div>
        <div class="ch6-pick-row">
          <span>节点 (C, E) 处：</span>
          <button class="outline ${game.threeCE === 'G' ? 'active-tab' : ''}" id="strat-3ce-g">选 G</button>
          <button class="outline ${game.threeCE === 'H' ? 'active-tab' : ''}" id="strat-3ce-h">选 H</button>
        </div>
        <div class="ch6-pick-row">
          <span>玩家 2 策略：</span>
          <button class="outline ${game.threeP2 === 'E' ? 'active-tab' : ''}" id="strat-3p2-e">选 E</button>
          <button class="outline ${game.threeP2 === 'F' ? 'active-tab' : ''}" id="strat-3p2-f">选 F</button>
        </div>
        <div class="formula"><small>完备策略与结果函数 O(s)</small><span class="math">s₁ = <strong>${s1}</strong>，O((${s1}, ${game.threeP2})) = <strong>${threeOut.history}</strong> → (${threeOut.payoff.join(', ')})</span></div>
        <p class="fine">${game.threeRoot === 'D' ? '<strong>✓ 核心洞见：</strong>即便根节点选了 D 让博弈立刻终止、永远不会到达 (C, E)，完备策略仍必须指定 (C, E) 处的行动（区分 DG 与 DH）！' : '试试在根节点选 D，体会为什么不经过的节点 (C, E) 依然属于策略定义域。'}</p>
      </div>
    </div>
  </section>`;

  const sel = game.entrySelected;
  const selIsNE = sel && entryForm.neIndices.some(([r, c]) => r === sel[0] && c === sel[1]);
  content += `<section class="mixed-lab">
    <h3>结果函数、纳什均衡与不可置信威胁</h3>
    <div class="theorem-box lemma-box">
      <h4>Definition · 扩展式博弈的纳什均衡</h4>
      <p>策略组合 <span class="math">s*</span> 是纳什均衡，当且仅当对每位参与者 <span class="math">i</span> 以及玩家 <span class="math">i</span> 的任意替代策略 <span class="math">r<sub>i</sub></span>，均有：<span class="math">u<sub>i</sub>(O(s*<sub>−i</sub>, s*<sub>i</sub>)) ≥ u<sub>i</sub>(O(s*<sub>−i</sub>, r<sub>i</sub>))</span>，其中 <span class="math">O(s)</span> 表示策略组合产生的终结历史。</p>
    </div>
    <div class="game-columns" style="margin-top:16px">
      <div class="game-board">
        <table class="matrix">
          <caption>将进入博弈转为 2×2 策略式矩阵（点击找齐 2 个 NE）</caption>
          <thead><tr><th>挑战者 / 在位者</th><th>Acquiesce</th><th>Fight</th></tr></thead>
          <tbody>
            ${entryForm.payoffs.map((row, r) => `<tr><th scope="row">${entryForm.tree.p1Strategies[r]}</th>${row.map((payoff, c) => {
              const key = `${r},${c}`;
              const found = game.entryNeSeen.has(key);
              const active = sel && sel[0] === r && sel[1] === c;
              return `<td class="${active ? 'selected' : ''} ${found ? 'equilibrium' : ''}"><button data-entry-cell="${r},${c}"><span class="cell-p1">${payoff[0]}</span> , <span class="cell-p2">${payoff[1]}</span></button></td>`;
            }).join('')}</tr>`).join('')}
          </tbody>
        </table>
      </div>
      <div class="panel">
        <span class="eyebrow">策略组合总数 = 4 · 找出全部 2 个 NE（已收集 ${game.entryNeSeen.size} / 2）</span>
        ${!sel ? '<p>点击左侧进入博弈策略矩阵中的格子，找出哪两个策略组合构成纳什均衡。</p>' : `
          <div class="feedback ${selIsNE ? '' : 'warn'}" role="status">
            <strong>${selIsNE ? `✓ (${entryForm.tree.p1Strategies[sel[0]]}, ${entryForm.tree.p2Strategies[sel[1]]}) 是纳什均衡！` : `(${entryForm.tree.p1Strategies[sel[0]]}, ${entryForm.tree.p2Strategies[sel[1]]}) 不是纳什均衡`}</strong>
            <p>${sel[0] === 0 && sel[1] === 0 ? '挑战者选 In 得 2 > Out 的 1，在位者选 Acquiesce 得 1 > Fight 的 0，完全合理！' : sel[0] === 1 && sel[1] === 1 ? '注意这个「不可置信威胁」！在位者声称“只要你进我就开战”，吓得挑战者选 Out（1 > 0）；因为挑战者没进，在位者选 Fight 得 2 与 Acquiesce 一样，故它是 NE——但若挑战者真进来了，在位者绝不会宁愿拿 0 也不拿 1！' : '至少有一方可以通过单方改换策略严格提高收益，请再找找！'}</p>
          </div>
        `}
        <p class="fine" style="margin-top:10px">结论：在完美信息扩展式博弈中，纳什均衡允许<strong>不可置信威胁（Non-credible Threat）</strong>，还不够精炼——下一节我们用「子博弈精炼均衡 SPNE」彻底清除它！</p>
      </div>
    </div>
    <div class="mixed-checks">
      <span>${game.assembledTwo ? '✓' : '○'} 拼装双层树玩家 2 策略</span>
      <span>${game.assembledThreeD ? '✓' : '○'} 在三层树拼装 DG 或 DH（体验未到达节点）</span>
      <span>${game.entryNeSeen.size === 2 ? '✓' : '○'} 找齐进入博弈全部 2 个 NE（${game.entryNeSeen.size} / 2）</span>
    </div>
  </section>`;

  $('#lesson-body').innerHTML = `<div class="mixed-lesson ch6-lesson">${content}</div>`;

  const checkDone = () => {
    if (game.assembledTwo && game.assembledThreeD && game.entryNeSeen.size === 2) complete('ext-strat');
  };

  $('#strat-2c-e').onclick = () => { game.twoC = 'E'; game.assembledTwo = true; checkDone(); renderExtStrat(ctx); };
  $('#strat-2c-f').onclick = () => { game.twoC = 'F'; game.assembledTwo = true; checkDone(); renderExtStrat(ctx); };
  $('#strat-2d-g').onclick = () => { game.twoD = 'G'; game.assembledTwo = true; checkDone(); renderExtStrat(ctx); };
  $('#strat-2d-h').onclick = () => { game.twoD = 'H'; game.assembledTwo = true; checkDone(); renderExtStrat(ctx); };
  $('#strat-3r-c').onclick = () => { game.threeRoot = 'C'; renderExtStrat(ctx); };
  $('#strat-3r-d').onclick = () => { game.threeRoot = 'D'; game.assembledThreeD = true; checkDone(); renderExtStrat(ctx); };
  $('#strat-3ce-g').onclick = () => { game.threeCE = 'G'; if (game.threeRoot === 'D') game.assembledThreeD = true; checkDone(); renderExtStrat(ctx); };
  $('#strat-3ce-h').onclick = () => { game.threeCE = 'H'; if (game.threeRoot === 'D') game.assembledThreeD = true; checkDone(); renderExtStrat(ctx); };
  $('#strat-3p2-e').onclick = () => { game.threeP2 = 'E'; renderExtStrat(ctx); };
  $('#strat-3p2-f').onclick = () => { game.threeP2 = 'F'; renderExtStrat(ctx); };
  $$('[data-entry-cell]').forEach(btn => btn.onclick = () => {
    const [r, c] = btn.dataset.entryCell.split(',').map(Number);
    game.entrySelected = [r, c];
    if (entryForm.neIndices.some(([nr, nc]) => nr === r && nc === c)) game.entryNeSeen.add(`${r},${c}`);
    checkDone();
    renderExtStrat(ctx);
  });
  checkDone();
}

// ============================================================
// Section 4: 子博弈与子博弈精炼均衡
// ============================================================
function renderExtSpne(ctx) {
  const { $, $$, state, complete, story } = ctx;
  const game = state.ch6.spne;
  const tab = game.tab;
  const cur = game[tab];
  const treeInfo = evaluateTreeStrategicForm(tab);
  const subCount = treeInfo.subgameCount;

  const isTreeDone = key => {
    const info = evaluateTreeStrategicForm(key);
    const st = game[key];
    const maxPrune = key === 'entry' ? 2 : 3;
    return st.subgames.size === info.subgameCount && st.pruned >= maxPrune;
  };

  let content = story('❖', '如果把博弈树中每一个非终结节点及其下游分支看作一个独立的“子博弈”，要求策略在每一个子博弈里都是纳什均衡，不可置信威胁就会立刻现形！');
  content += '<p class="mission">小任务 · 在三棵经典博弈树上框选出全部子博弈，并完成自底向上剪枝，找出全部唯一 SPNE。</p>';

  content += `<section class="ch4-defs">
    <div class="ch4-branch-grid">
      <div class="theorem-box">
        <h4>Definition · 子博弈与 SPNE</h4>
        <p>任给非终结历史 <span class="math">h</span>，跟在 <span class="math">h</span> 之后的剩余部分称为<strong>子博弈（Subgame）</strong>；空历史 <span class="math">∅</span> 对应的子博弈即整场博弈，故<strong>子博弈个数 = 非终结历史个数</strong>。</p>
        <p><strong>子博弈精炼均衡（SPNE）</strong>要求在<strong>每一个子博弈</strong>中，任何玩家都无法通过偏离 <span class="math">s*ᵢ</span> 获益。有限完美信息博弈必存在 SPNE。</p>
      </div>
      <div class="theorem-box lemma-box">
        <h4>三大核心命题</h4>
        <ul class="mixed-list ch4-box-list">
          <li><strong>命题 1</strong>：每个 SPNE 都是纳什均衡（<span class="math">SPNE ⊆ NE</span>）；</li>
          <li><strong>命题 2</strong>：SPNE 在每一个子博弈中都诱导一个纳什均衡；</li>
          <li><strong>命题 3</strong>：有限完美信息扩展式博弈中，<strong>SPNE 集合严格等于逆向归纳选出的策略组合集合</strong>。</li>
        </ul>
      </div>
    </div>
  </section>`;

  content += `<section class="mixed-lab">
    <h3>三棵经典树：框选子博弈 + 自底向上剪枝实战</h3>
    <div class="mixed-tabs" role="tablist" aria-label="选择 SPNE 实战博弈树">
      <button class="outline ${tab === 'entry' ? 'active-tab' : ''}" data-spne-tab="entry">${isTreeDone('entry') ? '✓ ' : ''}① 进入博弈（2 子博弈）</button>
      <button class="outline ${tab === 'twoStage' ? 'active-tab' : ''}" data-spne-tab="twoStage">${isTreeDone('twoStage') ? '✓ ' : ''}② 双层树（3 子博弈）</button>
      <button class="outline ${tab === 'threeStage' ? 'active-tab' : ''}" data-spne-tab="threeStage">${isTreeDone('threeStage') ? '✓ ' : ''}③ 三层树（3 子博弈）</button>
    </div>`;

  let svgHtml = '';
  let pruneSteps = [];
  let summaryBox = '';
  if (tab === 'entry') {
    const hi = cur.pruned === 0 ? [] : cur.pruned === 1 ? ['Acquiesce'] : ['In', 'Acquiesce'];
    const dim = cur.pruned === 0 ? [] : cur.pruned === 1 ? ['Fight'] : ['Out', 'Fight'];
    svgHtml = svgEntryTree({ highlightEdges: hi, dimmedEdges: dim, subgames: cur.subgames });
    pruneSteps = [
      { n: 1, text: '剪枝 1：子博弈 In 中在位者选 Acquiesce（1 > 0），剪去 Fight' },
      { n: 2, text: '剪枝 2：根节点 ∅ 挑战者选 In（2 > 1），得唯一 SPNE (In, Acquiesce)' }
    ];
    summaryBox = '<p class="fine"><strong>对照：</strong>全部 NE 为 (In, Acquiesce) 与 (Out, Fight)；唯一 SPNE 为 <strong>(In, Acquiesce)</strong>，彻底剔除不可置信威胁 (Out, Fight)！</p>';
  } else if (tab === 'twoStage') {
    const hi = cur.pruned === 0 ? [] : cur.pruned === 1 ? ['E'] : cur.pruned === 2 ? ['E', 'H'] : ['C', 'E', 'H'];
    const dim = cur.pruned === 0 ? [] : cur.pruned === 1 ? ['F'] : cur.pruned === 2 ? ['F', 'G'] : ['D', 'F', 'G'];
    svgHtml = svgTwoStageTree({ highlightEdges: hi, dimmedEdges: dim, subgames: cur.subgames });
    pruneSteps = [
      { n: 1, text: '剪枝 1：子博弈 C 中玩家 2 选 E（1 > 0），剪去 F' },
      { n: 2, text: '剪枝 2：子博弈 D 中玩家 2 选 H（3 > 2），剪去 G' },
      { n: 3, text: '剪枝 3：根节点 ∅ 玩家 1 选 C（2 > 1），得唯一 SPNE (C, EH)' }
    ];
    summaryBox = '<p class="fine"><strong>对照：</strong>共 3 个子博弈（∅, C, D）；全部 NE 为 (C, EG) 与 (C, EH)，唯一 SPNE 为 <strong>(C, EH)</strong>（因 EG 在未到达的子博弈 D 中选了次优的 G）。</p>';
  } else {
    const hi = cur.pruned === 0 ? [] : cur.pruned === 1 ? ['G'] : cur.pruned === 2 ? ['G', 'E'] : ['D', 'G', 'E'];
    const dim = cur.pruned === 0 ? [] : cur.pruned === 1 ? ['H'] : cur.pruned === 2 ? ['H', 'F'] : ['C', 'H', 'F'];
    svgHtml = svgThreeStageTree({ highlightEdges: hi, dimmedEdges: dim, subgames: cur.subgames });
    pruneSteps = [
      { n: 1, text: '剪枝 1：最底子博弈 (C, E) 中玩家 1 选 G（1 > 0），剪去 H' },
      { n: 2, text: '剪枝 2：子博弈 C 中玩家 2 预见 G 得 2 > 选 F 得 1，选 E' },
      { n: 3, text: '剪枝 3：根节点 ∅ 玩家 1 预见 (C,E,G) 得 1 < 选 D 得 2，得唯一 SPNE (DG, E)' }
    ];
    summaryBox = `<table class="compare-table ch4-mini-table">
      <thead><tr><th>三层树策略式对照</th><th>玩家 2 选 E</th><th>玩家 2 选 F</th></tr></thead>
      <tbody>
        <tr><td>CG</td><td>(1, 2)</td><td>(3, 1)</td></tr>
        <tr><td>CH</td><td>(0, 0)</td><td class="ck-ok"><strong>(3, 1) · NE</strong></td></tr>
        <tr><td>DG</td><td class="ck-ok"><strong>(2, 0) · 唯一 SPNE &amp; NE</strong></td><td>(2, 0)</td></tr>
        <tr><td>DH</td><td class="ck-ok"><strong>(2, 0) · NE（含非精炼 H）</strong></td><td>(2, 0)</td></tr>
      </tbody>
    </table>
    <p class="fine" style="margin-top:8px"><strong>结论对照：</strong>本树共有 <strong>3 个子博弈</strong>（∅、C、(C, E)），唯一 SPNE 为 <strong>(DG, E)</strong>，全部 3 个纳什均衡为 <strong>(CH, F)、(DG, E)、(DH, E)</strong>。</p>`;
  }

  content += `<div class="game-columns">
    <div class="panel">${svgHtml}</div>
    <div class="panel">
      <span class="eyebrow">步骤 A · 点击框选全部子博弈（再次点击可取消 · 已选 ${cur.subgames.size} / ${subCount}）</span>
      <div class="button-row preset-row">
        ${treeInfo.tree.subgames.map(sg => `<button class="outline ${cur.subgames.has(sg) ? 'active-tab' : ''}" aria-pressed="${cur.subgames.has(sg)}" data-spne-sg="${sg}">${cur.subgames.has(sg) ? '✓ ' : ''}子博弈 ${sg}</button>`).join('')}
      </div>
      <span class="eyebrow" style="margin-top:16px">步骤 B · 自底向上剪枝（已完成 ${cur.pruned} / ${pruneSteps.length} 步）</span>
      <div class="ch6-prune-list">
        ${pruneSteps.map(step => `<button class="${cur.pruned + 1 === step.n ? 'primary' : 'outline'}" data-spne-prune="${step.n}" ${cur.pruned >= step.n || cur.pruned + 1 < step.n ? 'disabled' : ''}>${cur.pruned >= step.n ? '✓ ' : ''}${step.text}</button>`).join('')}
      </div>
      <div class="button-row preset-row">
        <button class="outline" id="spne-reset">重置剪枝</button>
      </div>
      ${cur.pruned === pruneSteps.length ? `<div class="feedback" role="status"><strong>✓ 剪枝完成！唯一 SPNE：(${treeInfo.spneProfiles[0].join(', ')})</strong></div>` : ''}
      ${summaryBox}
    </div>
  </div>`;

  content += `<div class="mixed-checks">
    <span>${isTreeDone('entry') ? '✓' : '○'} ① 进入博弈（2 子博弈 + SPNE (In, Acquiesce)）</span>
    <span>${isTreeDone('twoStage') ? '✓' : '○'} ② 双层树（3 子博弈 + SPNE (C, EH)）</span>
    <span>${isTreeDone('threeStage') ? '✓' : '○'} ③ 三层树（3 子博弈 + 唯一 SPNE (DG, E)）</span>
  </div></section>`;

  $('#lesson-body').innerHTML = `<div class="mixed-lesson ch6-lesson">${content}</div>`;

  const checkDone = () => {
    if (isTreeDone('entry') && isTreeDone('twoStage') && isTreeDone('threeStage')) complete('ext-spne');
  };

  $$('[data-spne-tab]').forEach(btn => btn.onclick = () => { game.tab = btn.dataset.spneTab; renderExtSpne(ctx); });
  $$('[data-spne-sg]').forEach(btn => btn.onclick = () => {
    const sg = btn.dataset.spneSg;
    if (cur.subgames.has(sg)) cur.subgames.delete(sg);
    else cur.subgames.add(sg);
    checkDone();
    renderExtSpne(ctx);
  });
  $$('[data-spne-prune]').forEach(btn => btn.onclick = () => {
    cur.pruned = Number(btn.dataset.spnePrune);
    checkDone();
    renderExtSpne(ctx);
  });
  $('#spne-reset').onclick = () => {
    cur.pruned = 0;
    renderExtSpne(ctx);
  };
  checkDone();
}

// ============================================================
// Section 5: 斯塔克伯格博弈
// ============================================================
function stackelbergSvg(res, showCournot) {
  const maxAxis = Math.max(1, res.margin * 1.15);
  const sx = q => (52 + (q / maxAxis) * 230).toFixed(1);
  const sy = q => (196 - (q / maxAxis) * 164).toFixed(1);
  const brX0 = sx(0), brY0 = sy(res.margin / 2);
  const brXm = sx(res.margin), brYm = sy(0);
  const brXend = sx(maxAxis);
  const curX = sx(res.q1), curY = sy(res.q2);
  const stX = sx(res.stackelberg.q1), stY = sy(res.stackelberg.q2);
  const cnX = sx(res.cournot.q1), cnY = sy(res.cournot.q2);
  return `<svg class="br-svg ch6-stack-svg" viewBox="0 0 320 232" role="img" aria-label="斯塔克伯格博弈跟随者反应曲线与均衡对照图">
    <rect x="52" y="24" width="230" height="172" fill="#fff6da" stroke="#bd7e30" stroke-width="2" />
    <path d="M ${brX0} ${brY0} L ${brXm} ${brYm} L ${brXend} ${brYm}" fill="none" stroke="#934015" stroke-width="3.5" />
    ${showCournot ? `<line x1="${sx(res.margin / 2)}" y1="${sy(0)}" x2="${sx(0)}" y2="${sy(res.margin)}" stroke="#245d60" stroke-width="2" stroke-dasharray="5 4" /><circle cx="${cnX}" cy="${cnY}" r="6" fill="#ffcf77" stroke="#245d60" stroke-width="2.5" /><text x="${Number(cnX) - 10}" y="${Number(cnY) + 17}" text-anchor="end" font-size="11" font-weight="800" fill="#245d60">古诺 NE</text>` : ''}
    <circle cx="${stX}" cy="${stY}" r="6.5" fill="#e7e7ad" stroke="#365d40" stroke-width="2.5" />
    <text x="${Number(stX) + 8}" y="${Number(stY) - 7}" font-size="11" font-weight="800" fill="#365d40">SPNE</text>
    <polygon points="${curX},${Number(curY) - 7} ${Number(curX) + 7},${curY} ${curX},${Number(curY) + 7} ${Number(curX) - 7},${curY}" fill="#ffbd50" stroke="#542b10" stroke-width="2" />
    <text x="167" y="220" text-anchor="middle" font-size="12" font-weight="800" fill="#245d60">领导者产量 q₁</text>
    <text x="16" y="112" text-anchor="middle" font-size="12" font-weight="800" fill="#934015" transform="rotate(-90 16 112)">跟随者 b₂(q₁)</text>
    <text x="${brXm}" y="209" text-anchor="middle" font-size="11" fill="#542b10">a−c=${res.margin}</text>
    <text x="46" y="${Number(brY0) + 4}" text-anchor="end" font-size="11" fill="#542b10">${(res.margin / 2).toFixed(1)}</text>
  </svg>`;
}

function stackelbergProfitSvg(res, showCournot) {
  const maxQ = Math.max(1, res.margin * 1.15);
  const maxPi = Math.max(1, res.stackelberg.pi1 * 1.25);
  const sx = q => 52 + (q / maxQ) * 230;
  const sy = pi => 196 - (Math.max(0, pi) / maxPi) * 164;
  const pts = [];
  for (let i = 0; i <= 40; i++) {
    const q = (res.margin * i) / 40;
    const pi = (q * (res.margin - q)) / 2;
    pts.push(`${i === 0 ? 'M' : 'L'} ${sx(q).toFixed(1)} ${sy(pi).toFixed(1)}`);
  }
  const curX = sx(res.q1).toFixed(1);
  const curY = sy(Math.max(0, res.pi1)).toFixed(1);
  const peakX = sx(res.stackelberg.q1).toFixed(1);
  const peakY = sy(res.stackelberg.pi1).toFixed(1);
  const cnY = sy(res.cournot.pi1).toFixed(1);
  return `<svg class="br-svg ch6-stack-svg" viewBox="0 0 320 232" role="img" aria-label="斯塔克伯格博弈领导者利润曲线">
    <rect x="52" y="24" width="230" height="172" fill="#fff6da" stroke="#bd7e30" stroke-width="2" />
    ${showCournot ? `<line x1="52" y1="${cnY}" x2="282" y2="${cnY}" stroke="#245d60" stroke-width="2" stroke-dasharray="5 4" /><text x="278" y="${Number(cnY) - 5}" text-anchor="end" font-size="10.5" font-weight="800" fill="#245d60">古诺利润 ${res.cournot.pi1.toFixed(2)}</text>` : ''}
    <path d="${pts.join(' ')}" fill="none" stroke="#365d40" stroke-width="3.5" />
    <circle cx="${peakX}" cy="${peakY}" r="6" fill="#e7e7ad" stroke="#365d40" stroke-width="2.5" />
    <polygon points="${curX},${Number(curY) - 7} ${Number(curX) + 7},${curY} ${curX},${Number(curY) + 7} ${Number(curX) - 7},${curY}" fill="#ffbd50" stroke="#542b10" stroke-width="2" />
    <text x="167" y="220" text-anchor="middle" font-size="12" font-weight="800" fill="#245d60">领导者产量 q₁</text>
    <text x="16" y="112" text-anchor="middle" font-size="12" font-weight="800" fill="#365d40" transform="rotate(-90 16 112)">领导者利润 π₁</text>
    <text x="${peakX}" y="${Number(peakY) - 9}" text-anchor="middle" font-size="11" font-weight="800" fill="#365d40">峰值 ${res.stackelberg.pi1.toFixed(2)}</text>
  </svg>`;
}

function renderExtStackelberg(ctx) {
  const { $, state, complete, story, control, number } = ctx;
  const game = state.ch6.stack;
  if (game.c >= game.a - 2) game.c = Math.max(0, game.a - 2);
  const maxQ1 = Math.max(2, game.a - game.c + 2);
  if (game.q1 > maxQ1) game.q1 = maxQ1;

  let content = story('⚙', '在序贯产量竞争中，企业 1（领导者）先决定产量 q₁，企业 2（跟随者）观察到 q₁ 后再决定产量 q₂。谁先行动，真的就占优势吗？');
  content += '<p class="mission">小任务 · 调出斯塔克伯格博弈领导者最优产量 q₁* = (a−c)/2，并一键叠加古诺同时竞争进行定量对比。</p>';

  content += `<section class="theorem-box">
    <h4>模型设定与跟随者最佳应对 b₂(q₁)</h4>
    <p>逆需求函数 <span class="math">P<sub>d</sub>(Q) = max(0, a − Q)</span>（<span class="math">Q = q₁ + q₂</span>），边际成本 <span class="math">Cᵢ(qᵢ) = c · qᵢ</span>。由逆向归纳，企业 2 给定 <span class="math">q₁</span> 后的最佳应对函数为：</p>
    <div class="piecewise-card" style="margin:8px 14px 12px">
      <div class="piecewise"><span class="brace" aria-hidden="true">{</span><div class="piecewise-rows"><div><span class="math">b₂(q₁) = (a − c − q₁) / 2</span><span>if q₁ ≤ a − c</span></div><div><span class="math">b₂(q₁) = 0</span><span><strong>if q₁ &gt; a − c</strong></span></div></div></div>
    </div>
    <p class="fine ch4-box-note">当 <span class="math">q₁ &gt; a − c</span> 时，领导者已把价格压至成本以下，跟随者最优产量为 0。代入 π₁ 求极值得 <span class="math">q₁* = (a−c)/2</span>、<span class="math">q₂* = (a−c)/4</span>、<span class="math">π₁* = (a−c)²/8</span>、<span class="math">π₂* = (a−c)²/16</span>。</p>
  </section>`;

  content += `<section class="mixed-lab">
    <h3>斯塔克伯格交互实验室（可调 a、c、q₁ 并对比古诺）</h3>
    <div class="ch6-stack-controls panel">
      ${control('stack-a', '市场截距 a', 8, 20, game.a, '', 1)}
      ${control('stack-c', '边际成本 c', 0, 6, game.c, '', 1)}
      ${control('stack-q1', '领导者产量 q₁', 0, maxQ1, game.q1, '', .5)}
      <div class="button-row preset-row">
        <button class="primary" id="stack-set-opt">设为 SPNE 最优 q₁* = (a−c)/2</button>
        <button class="outline" id="stack-set-cournot">设为古诺产量 qᶜ = (a−c)/3</button>
        <button class="secondary" id="stack-toggle-cournot" aria-pressed="${game.showCournot}">${game.showCournot ? '✓ 已叠加古诺同时竞争对照' : '叠加古诺同时竞争对照'}</button>
        <button class="outline" id="stack-reset">重置演练</button>
      </div>
    </div>
    <div class="ch4-branch-grid" id="stack-charts"></div>
    <div id="stack-table-box"></div>
    <div class="mixed-checks" id="stack-checks"></div>
  </section>`;

  content += `<section class="mixed-lab">
    <h3>五张拓展手记卡</h3>
    <div class="ch6-ext5-grid">
      <article class="panel"><span class="eyebrow">拓展 1</span><h4>领导者与跟随者</h4><p class="fine">先行者通过不可逆产能承诺锁定市场地位，后行者只能沿反应曲线被动调整。</p></article>
      <article class="panel"><span class="eyebrow">拓展 2</span><h4>先动优势（First-mover Advantage）</h4><p class="fine">产量竞争（战略替代）中，领导者利润 (a−c)²/8 高于古诺 (a−c)²/9 与跟随者 (a−c)²/16；但在价格竞争中先动反可能吃亏。</p></article>
      <article class="panel"><span class="eyebrow">拓展 3</span><h4>双重边际化（Double Marginalization）</h4><p class="fine">供应链上下游序贯定价时，上游与下游各自加价导致总产量过低、总利润低于一体化企业。</p></article>
      <article class="panel"><span class="eyebrow">拓展 4</span><h4>含固定成本的斯塔克伯格博弈</h4><p class="fine">若进入需付固定成本 F，领导者可能故意过度生产实施「遏制进入（Entry Deterrence）」，迫使跟随者产量为 0。</p></article>
      <article class="panel"><span class="eyebrow">拓展 5</span><h4>双层优化（Bilevel Optimization）</h4><p class="fine">斯塔克伯格模型在数学上正是 max π₁ s.t. q₂ ∈ argmax π₂ 的双层优化，广泛用于安全博弈、定价与机器学习超参优化。</p></article>
    </div>
  </section>`;

  $('#lesson-body').innerHTML = `<div class="mixed-lesson ch6-lesson">${content}</div>`;

  const update = () => {
    const res = evaluateStackelberg(game.q1, game.a, game.c);
    if (Math.abs(game.q1 - res.stackelberg.q1) < 1e-6) game.hitOpt = true;
    $('#stack-a-value').textContent = number(game.a);
    $('#stack-c-value').textContent = number(game.c);
    $('#stack-q1-value').textContent = number(game.q1);
    $('#stack-charts').innerHTML = `<div class="panel"><h4>跟随者反应曲线 b₂(q₁)</h4>${stackelbergSvg(res, game.showCournot)}</div><div class="panel"><h4>领导者利润曲线 π₁(q₁, b₂(q₁))</h4>${stackelbergProfitSvg(res, game.showCournot)}</div>`;
    $('#stack-table-box').innerHTML = `<table class="compare-table" style="margin-top:14px">
      <thead><tr><th>指标</th><th>当前实验（q₁ = ${number(res.q1)}）</th><th>斯塔克伯格 SPNE</th><th>古诺同时竞争 NE</th></tr></thead>
      <tbody>
        <tr><td>企业 1 产量 q₁</td><td><strong>${number(res.q1)}</strong></td><td>${number(res.stackelberg.q1)}（=(a−c)/2）</td><td>${number(res.cournot.q1)}（=(a−c)/3）</td></tr>
        <tr><td>企业 2 产量 q₂</td><td><strong>${number(res.q2)}</strong></td><td>${number(res.stackelberg.q2)}（=(a−c)/4）</td><td>${number(res.cournot.q2)}（=(a−c)/3）</td></tr>
        <tr><td>市场总产量 Q / 价格 P</td><td>${number(res.totalQ)} / ${number(res.price)}</td><td>${number(res.stackelberg.totalQ)} / ${number(res.stackelberg.price)}</td><td>${number(res.cournot.totalQ)} / ${number(res.cournot.price)}</td></tr>
        <tr><td>企业 1 利润 π₁</td><td><strong>${number(res.pi1)}</strong></td><td><strong>${number(res.stackelberg.pi1)}</strong>（=(a−c)²/8）</td><td>${number(res.cournot.pi1)}（=(a−c)²/9）</td></tr>
        <tr><td>企业 2 利润 π₂</td><td>${number(res.pi2)}</td><td>${number(res.stackelberg.pi2)}（=(a−c)²/16）</td><td>${number(res.cournot.pi2)}（=(a−c)²/9）</td></tr>
      </tbody>
    </table>
    <div class="feedback ${Math.abs(game.q1 - res.stackelberg.q1) < 1e-6 ? '' : 'warn'}" role="status">
      ${Math.abs(game.q1 - res.stackelberg.q1) < 1e-6
        ? `<strong>✓ 到达斯塔克伯格 SPNE！</strong>领导者产量 ${number(res.stackelberg.q1)}，利润 ${number(res.stackelberg.pi1)} 高于古诺 ${number(res.cournot.pi1)}，体现显著的先动优势；同时总产量更高、价格更低！`
        : `当前领导者利润为 ${number(res.pi1)}，距离峰值 ${number(res.stackelberg.pi1)}（在 q₁* = ${number(res.stackelberg.q1)} 处）尚有差距。试试拖动 q₁ 或点击最优按钮！`}
    </div>`;
    $('#stack-checks').innerHTML = `<span>${game.hitOpt ? '✓' : '○'} 调出并验证斯塔克伯格最优产量 q₁* = (a−c)/2</span><span>${game.comparedCournot ? '✓' : '○'} 叠加古诺同时竞争定量对照先动优势</span>`;
    if (game.hitOpt && game.comparedCournot) complete('ext-stackelberg');
  };

  $('#stack-a').oninput = e => { game.a = Number(e.target.value); renderExtStackelberg(ctx); };
  $('#stack-c').oninput = e => { game.c = Number(e.target.value); renderExtStackelberg(ctx); };
  $('#stack-q1').oninput = e => { game.q1 = Number(e.target.value); update(); };
  $('#stack-set-opt').onclick = () => { game.q1 = (game.a - game.c) / 2; $('#stack-q1').value = game.q1; game.hitOpt = true; update(); };
  $('#stack-set-cournot').onclick = () => { game.q1 = Number(((game.a - game.c) / 3).toFixed(2)); $('#stack-q1').value = game.q1; update(); };
  $('#stack-toggle-cournot').onclick = () => { game.showCournot = !game.showCournot; game.comparedCournot = true; renderExtStackelberg(ctx); };
  $('#stack-reset').onclick = () => { game.a = 12; game.c = 2; game.q1 = 3; game.showCournot = false; renderExtStackelberg(ctx); };
  update();
}

// ============================================================
// Section 6: 科研竞赛与动态博弈拓展
// ============================================================
function renderExtRace(ctx) {
  const { $, $$, state, complete, story, control, number } = ctx;
  const game = state.ch6.race;
  const solved = solveRaceGrid({ maxK: 4, v1: game.v1, v2: game.v2, c1: game.c1, c2: game.c2 });
  const visible = new Set();
  for (let b = 0; b < game.batch; b++) {
    for (const [k1, k2] of solved.pptStages[b].cells) visible.add(`${k1},${k2}`);
  }
  const [sk1, sk2] = game.selectedCell;
  const selCell = solved.g1[sk1][sk2];

  let content = story('⚑', '两位科学家轮流推进科研进度：每回合可走 0 步（免费）、1 步（成本 c(1)）或 2 步（成本 c(2)），率先冲线者独得大奖 vᵢ，若连续两回合双方都停滞（连双 0）则竞赛终止、无人获奖。');
  content += '<p class="mission">小任务 · 按自底向上的次序从 G₁(1,1) 逐步点亮逆向归纳网格至 G₁(4,4)，并阅读全站收官拓展卡。</p>';

  content += `<section class="theorem-box">
    <h4>科研竞赛 A Race 建模</h4>
    <p>玩家 <span class="math">i ∈ {1, 2}</span> 初始距终点 <span class="math">kᵢ &gt; 0</span> 步；轮流行动（<span class="math">P(∅)=1, P(x₁)=2, …</span>），每步选 <span class="math">s ∈ {0, 1, 2}</span>，花费 <span class="math">0 / c(1) / c(2)</span>。率先到达终点者获益 <span class="math">vᵢ − 累计成本</span>，落败者获益 <span class="math">−累计成本</span>；若连续两回合均走 0 步，博弈结束且双方均不得奖。</p>
  </section>`;

  content += `<section class="mixed-lab">
    <h3>二维状态网格逆向归纳实验室 G₁(k₁, k₂)</h3>
    <div class="ch6-race-params panel">
      ${control('race-v1', '玩家 1 奖金 v₁', 2, 10, game.v1, '', 1)}
      ${control('race-v2', '玩家 2 奖金 v₂', 2, 10, game.v2, '', 1)}
      ${control('race-c1', '走 1 步成本 c(1)', 1, 4, game.c1, '', 1)}
      ${control('race-c2', '走 2 步成本 c(2)', 1, 6, game.c2, '', 1)}
    </div>
    <div class="button-row preset-row">
      <button class="primary" id="race-next-batch" ${game.batch >= 4 ? 'disabled' : ''}>${game.batch >= 4 ? '✓ 已推演至 G₁(4, 4)' : `点亮下一批：${solved.pptStages[game.batch].label}`}</button>
      <button class="secondary" id="race-all-batch" ${game.batch >= 4 ? 'disabled' : ''}>一键点亮全部 4×4 网格</button>
      <button class="outline" id="race-reset-batch">重置为仅 G₁(1,1)</button>
      <button class="outline" id="race-default-params">恢复默认参数 (5, 5, 1, 3)</button>
    </div>
    <div class="game-columns" style="margin-top:14px">
      <div class="game-board">
        <table class="matrix race-grid">
          <caption>G₁(k₁, k₂)：轮到玩家 1 行动（行 k₁ 为玩家 1 剩步，列 k₂ 为玩家 2 剩步；点击已点亮格看拆解）</caption>
          <thead><tr><th>k₁ / k₂</th><th>k₂ = 1</th><th>k₂ = 2</th><th>k₂ = 3</th><th>k₂ = 4</th></tr></thead>
          <tbody>
            ${[1, 2, 3, 4].map(k1 => `<tr><th scope="row">k₁ = ${k1}</th>${[1, 2, 3, 4].map(k2 => {
              const key = `${k1},${k2}`;
              const isVis = visible.has(key);
              const cell = solved.g1[k1][k2];
              const isSel = sk1 === k1 && sk2 === k2;
              if (!isVis) return '<td class="race-hidden"><div class="race-cell-box"><small>待推演</small></div></td>';
              const stepLabel = cell.hasTie ? `${cell.bestSteps.join('/')} 步` : `${cell.bestStep} 步`;
              return `<td class="race-vis ${isSel ? 'selected' : ''} ${cell.bestStep === 0 ? 'race-concede' : 'race-push'}"><button data-race-cell="${k1},${k2}"><strong class="race-step">${stepLabel}</strong><span class="race-pay">(<span class="cell-p1">${number(cell.payoff[0])}</span>, <span class="cell-p2">${number(cell.payoff[1])}</span>)</span></button></td>`;
            }).join('')}</tr>`).join('')}
          </tbody>
        </table>
      </div>
      <div class="panel">
        <span class="eyebrow">当前拆解状态：G₁(${sk1}, ${sk2})（轮到玩家 1）</span>
        <p class="fine">玩家 1 距终点 <strong>${sk1}</strong> 步，玩家 2 距终点 <strong>${sk2}</strong> 步。逐一比较 0、1、2 步的逆向归纳收益：</p>
        <table class="compare-table ch4-mini-table">
          <thead><tr><th>行动</th><th>玩家 1 收益</th><th>玩家 2 收益</th><th>结论</th></tr></thead>
          <tbody>
            ${[0, 1, 2].map(step => {
              const opt = selCell.options[step];
              const isOpt = selCell.bestSteps.includes(step);
              return `<tr class="${isOpt ? 'collapse-row' : ''}"><td>走 ${step} 步（成本 ${step === 0 ? 0 : step === 1 ? game.c1 : game.c2}）</td><td><strong>${number(opt[0])}</strong></td><td>${number(opt[1])}</td><td>${isOpt ? '<strong>✓ 最优</strong>' : '次优'}</td></tr>`;
            }).join('')}
          </tbody>
        </table>
        <div class="feedback" role="status">
          <strong>G₁(${sk1}, ${sk2}) 最优决策：走 ${selCell.bestSteps.join(' 或 ')} 步，均衡收益 (${number(selCell.payoff[0])}, ${number(selCell.payoff[1])})</strong>
          <p>${selCell.hasTie ? '此处存在平手最优步数，网格默认按“收益相同时优先较小步数（省力）”展示。' : selCell.bestStep === 0 ? '落后较多时继续投入只会白付成本，玩家 1 理性选择走 0 步放弃竞争！' : selCell.bestStep === 2 ? '对手逼近终点，玩家 1 必须高成本冲刺 2 步抢先撞线！' : '领先或均势时无需急着高价冲刺，玩家 1 稳健走 1 步即可锁定胜局或逼退对手！'}</p>
        </div>
      </div>
    </div>
  </section>`;

  content += `<section class="mixed-lab">
    <h3>全站收官 · 动态博弈四大拓展手记</h3>
    <div class="ch4-ext-grid">
      <article class="panel"><span class="eyebrow">拓展 1 · 策略聚焦</span><h4>为何聚焦纯策略（Focus on pure strategies）</h4><p class="fine">在有限完美信息扩展式博弈中，Zermelo / Kuhn 逆向归纳保证了<strong>纯策略 SPNE 必然存在</strong>，因此在基础阶段无需引入混合行为策略即可求解。</p></article>
      <article class="panel"><span class="eyebrow">拓展 2 · 运筹与控制</span><h4>动态规划最优化原理（Principle of Optimality）</h4><p class="fine">Bellman 动态规划要求“最优策略的任何子路径仍是子问题的最优策略”——SPNE 正是将最优化原理从单人决策推广到了多人策略互动！</p></article>
      <article class="panel"><span class="eyebrow">拓展 3 · 行为博弈</span><h4>最后通牒博弈（Ultimatum Game）</h4><p class="fine">提案者提分配方案，响应者只能接受或拒绝（拒绝则双方得 0）。理论 SPNE 预测几乎全占，但真人实验常拒绝极不公平的分配，开启了公平偏好与行为博弈论。</p></article>
      <article class="panel"><span class="eyebrow">拓展 4 · 长期合作</span><h4>重复囚徒困境（Repeated Prisoner's Dilemma）</h4><p class="fine">有限次重复囚徒困境通过逆向归纳仍会坍缩为每轮背叛；但无限次（或随机终止）重复博弈里，冷酷触发（Grim Trigger）等 SPNE 可以让「长期合作」成为稳定均衡！</p></article>
    </div>
    <div class="button-row">
      <button class="primary" id="race-ext-read" ${game.extRead ? 'disabled' : ''}>${game.extRead ? '✓ 已读完全站收官拓展（全六章完结）' : '我已读完全站收官拓展'}</button>
    </div>
    <div class="mixed-checks">
      <span>${game.revealedAll ? '✓' : '○'} 按次序点亮推演完 G₁(1,1) 至 G₁(4,4)</span>
      <span>${game.extRead ? '✓' : '○'} 阅读并确认全站收官四大拓展卡</span>
    </div>
  </section>`;

  $('#lesson-body').innerHTML = `<div class="mixed-lesson ch6-lesson">${content}</div>`;

  const checkDone = () => {
    if (game.batch >= 4) game.revealedAll = true;
    if (game.revealedAll && game.extRead) complete('ext-race');
  };

  $('#race-v1').oninput = e => { game.v1 = Number(e.target.value); renderExtRace(ctx); };
  $('#race-v2').oninput = e => { game.v2 = Number(e.target.value); renderExtRace(ctx); };
  $('#race-c1').oninput = e => { game.c1 = Number(e.target.value); renderExtRace(ctx); };
  $('#race-c2').oninput = e => { game.c2 = Number(e.target.value); renderExtRace(ctx); };
  $('#race-next-batch').onclick = () => { if (game.batch < 4) game.batch++; checkDone(); renderExtRace(ctx); };
  $('#race-all-batch').onclick = () => { game.batch = 4; checkDone(); renderExtRace(ctx); };
  $('#race-reset-batch').onclick = () => { game.batch = 1; game.selectedCell = [1, 1]; renderExtRace(ctx); };
  $('#race-default-params').onclick = () => { game.v1 = 5; game.v2 = 5; game.c1 = 1; game.c2 = 3; renderExtRace(ctx); };
  $$('[data-race-cell]').forEach(btn => btn.onclick = () => {
    game.selectedCell = btn.dataset.raceCell.split(',').map(Number);
    renderExtRace(ctx);
  });
  $('#race-ext-read').onclick = () => { game.extRead = true; checkDone(); renderExtRace(ctx); };
  checkDone();
}
