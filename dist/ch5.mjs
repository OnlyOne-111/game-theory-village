import {
  simulateHatPuzzle, hatStates, hatInitialPartition, checkPartitionalAxioms,
  knowledgeOperator, verifyKnowledgeProperties, hatContractionStages,
  diceKnowledgeModel, inspectDiceState
} from './math.mjs';

function ensureCh5State(state) {
  if (!state.ch5 || !state.ch5.hats) {
    state.ch5 = {
      hats: { n: 4, k: 1, round: 0, completedCases: { q1: false, q2: false, q3: false } },
      part: { player: 0, selected: 'RRB', seenSingleton: false, seenPair: false, checkedP1: false, checkedP2: false },
      func: { stage: 1, focusState: 'RRR', reachedStage3: false, k1Done: false, k2Done: false, k3Done: false, k3Preset: 0 },
      common: {
        omega: 1,
        eventKey: 'e5',
        depth: 0,
        verifiedE5: false,
        verifiedE4: false,
        extensionsRead: false
      }
    };
  }
  return state.ch5;
}

function fmtSet(arr) {
  return arr.length === 0 ? '∅' : `{ ${arr.join(', ')} }`;
}

export function renderCh5Lesson(id, ctx) {
  ensureCh5State(ctx.state);
  if (id === 'know-hats') return renderKnowHats(ctx);
  if (id === 'know-part') return renderKnowPart(ctx);
  if (id === 'know-func') return renderKnowFunc(ctx);
  return renderKnowCommon(ctx);
}

function renderKnowHats(ctx) {
  const { $, $$, state, complete, story } = ctx;
  const game = state.ch5.hats;
  const sim = simulateHatPuzzle(game.n, game.k);
  const maxRound = sim.allRaisedRound;
  const curRound = Math.min(game.round, maxRound);
  const roundObj = curRound > 0 ? sim.rounds[curRound - 1] : null;

  let content = story('◉', 'n 位完全理性的参与者围坐一桌，每人戴着一顶黑帽（B）或红帽（R）。每个人能看见其余 n − 1 人的帽色，唯独看不见自己的帽色。');
  content += '<p class="mission">小任务 · 在可玩推演台中依次报数，完整跑通 Q1（k=1）、Q2（k=2）与 Q3（2<k<n）三组场景，体会“无人举手”如何产生新信息。</p>';

  content += `<section class="panel ch5-rule-box">
    <span class="eyebrow">观察者的公共宣告</span>
    <blockquote class="ch5-quote">“Each of you is wearing a hat that is either black or red. <strong>At least one of the hats is red.</strong> I will start to count 1, 2, 3… After each number, you will have the opportunity to raise a hand. You may do so <strong>if and only if you know exactly the color of your hat.</strong>”</blockquote>
    <p class="fine">每位参与者都是完全理性的，并且上述规则与「至少有一顶红帽」成为所有人的共同前提。下面自由选择总人数 n 与红帽数 k，一轮一轮点击报数观察吧！</p>
  </section>`;

  const playersHtml = Array.from({ length: game.n }, (_, idx) => {
    const isRed = idx < game.k;
    const seesRed = isRed ? game.k - 1 : game.k;
    const seesBlack = game.n - 1 - seesRed;
    const raisedAt = isRed ? sim.redRaiseRound : sim.blackRaiseRound;
    const hasRaised = curRound >= raisedAt;
    const justRaised = curRound === raisedAt;
    let thought = '';
    if (curRound === 0) {
      thought = `看到他人有 ${seesRed} 红 ${seesBlack} 黑；等待报数 1。`;
    } else if (hasRaised) {
      thought = isRed
        ? `第 ${sim.redRaiseRound} 轮举手！已知至少 ${game.k} 顶红帽，但我只看见 ${seesRed} 顶 → 我必戴红帽！`
        : `第 ${sim.blackRaiseRound} 轮补举手！看到恰有 ${game.k} 人在第 ${sim.redRaiseRound} 轮举手 → 全部红帽已认出，我必戴黑帽！`;
    } else if (curRound < sim.redRaiseRound) {
      thought = `第 ${curRound} 轮后得知至少 ${curRound + 1} 顶红帽；看见他人 ${seesRed} 红，仍无法排除自己戴黑帽。`;
    } else {
      thought = `第 ${curRound} 轮见到 ${game.k} 位红帽同时举手！下一轮（第 ${curRound + 1} 轮）我将确知自己戴黑帽。`;
    }
    return `<div class="hat-seat ${isRed ? 'hat-red' : 'hat-black'} ${hasRaised ? 'raised' : ''} ${justRaised ? 'just-raised' : ''}">
      <div class="hat-head"><span class="hat-badge">${isRed ? '红帽 R' : '黑帽 B'}</span><strong>玩家 ${idx + 1}</strong></div>
      <p class="fine">视野：${seesRed} 红 / ${seesBlack} 黑</p>
      <div class="hat-status">${hasRaised ? `✋ 已举手（第 ${raisedAt} 轮）` : '○ 未举手'}</div>
      <p class="hat-thought">${thought}</p>
    </div>`;
  }).join('');

  let roundBanner = '点击「报数 1」开始第一轮观察。';
  let bannerWarn = false;
  if (roundObj) {
    if (roundObj.totalRaised === 0) {
      bannerWarn = true;
      roundBanner = `第 ${curRound} 轮：<strong>0 人举手！</strong>这阵沉默产生了关键新信息——既然没人看见 0…${curRound - 1} 顶红帽并举手，全桌立刻共同得知：<strong>红帽数量至少为 ${roundObj.lowerBoundAfter} 顶</strong>！`;
    } else if (roundObj.redRaised > 0) {
      roundBanner = roundObj.allDone
        ? `第 ${curRound} 轮：<strong>全部 ${game.k} 位红帽玩家同时举手！</strong>因为 k = n（全红），全员在第 ${game.n} 轮同时确知帽色。`
        : `第 ${curRound} 轮：<strong>戴红帽的 ${game.k} 位玩家同时举手！</strong>他们都只看到他人有 ${game.k - 1} 顶红帽，结合“至少 ${game.k} 顶红帽”立刻推出自己戴红帽。请再点一次「报数 ${curRound + 1}」，看看剩余 ${game.n - game.k} 位戴黑帽玩家如何补举手！`;
    } else {
      roundBanner = `第 ${curRound} 轮：<strong>其余 ${game.n - game.k} 位戴黑帽玩家同时补举手！</strong>上一轮恰好有 ${game.k} 人举手，说明全桌红帽恰好就是这 ${game.k} 顶，因此没在第 ${game.k} 轮举手的玩家必戴黑帽。至此全员举手！`;
    }
  }

  content += `<section class="mixed-lab">
    <h3>帽子谜题推演台（覆盖 Q1 / Q2 / Q3 与全红特例）</h3>
    <div class="button-row preset-row">
      <button class="outline ${game.n === 4 && game.k === 1 ? 'active-tab' : ''}" id="hat-preset-q1">Q1：k = 1（n=4, k=1）</button>
      <button class="outline ${game.n === 4 && game.k === 2 ? 'active-tab' : ''}" id="hat-preset-q2">Q2：k = 2（n=4, k=2）</button>
      <button class="outline ${game.n === 5 && game.k === 3 ? 'active-tab' : ''}" id="hat-preset-q3">Q3：2 &lt; k &lt; n（n=5, k=3）</button>
      <button class="outline ${game.n === 3 && game.k === 3 ? 'active-tab' : ''}" id="hat-preset-all">特例：全红 k = n（n=3, k=3）</button>
    </div>
    <div class="ch5-hat-controls">
      <label class="ch5-select">总人数 n：
        <select id="hat-select-n">${[3, 4, 5].map(val => `<option value="${val}" ${val === game.n ? 'selected' : ''}>${val} 人</option>`).join('')}</select>
      </label>
      <label class="ch5-select">红帽数 k：
        <select id="hat-select-k">${Array.from({ length: game.n }, (_, i) => i + 1).map(val => `<option value="${val}" ${val === game.k ? 'selected' : ''}>${val} 顶红帽（${game.n - val} 顶黑帽）</option>`).join('')}</select>
      </label>
      <div class="ch5-count-actions">
        <button class="primary" id="hat-step-btn" ${curRound >= maxRound ? 'disabled' : ''}>${curRound >= maxRound ? `✓ 全员已于第 ${maxRound} 轮完成举手` : `观察者报数 ${curRound + 1}`}</button>
        <button class="outline" id="hat-reset-btn">重置报数</button>
      </div>
    </div>
    <div class="feedback ${bannerWarn ? 'warn' : ''}" role="status">${roundBanner}</div>
    <div class="hat-grid">${playersHtml}</div>
  </section>`;

  content += `<div class="concept">
    <h3>结论口径辨析：何时「红帽举手」，何时「全员举手」？</h3>
    <table class="compare-table">
      <thead><tr><th>情形</th><th>戴红帽的 k 位玩家</th><th>其余 n − k 位黑帽玩家</th><th>全员完成举手轮次</th></tr></thead>
      <tbody>
        <tr><td>Q1：k = 1（1 顶红帽，n ≥ 2）</td><td>第 <strong>1</strong> 轮举手</td><td>看到 1 人举手后，第 <strong>2</strong> 轮补举手</td><td>第 2 轮</td></tr>
        <tr><td>Q2：k = 2（2 顶红帽，n ≥ 3）</td><td>第 1 轮沉默 → 第 <strong>2</strong> 轮同举</td><td>看到 2 人举手后，第 <strong>3</strong> 轮补举手</td><td>第 3 轮</td></tr>
        <tr><td>Q3：2 &lt; k &lt; n</td><td>前 k − 1 轮沉默 → 第 <strong>k</strong> 轮同举</td><td>看到 k 人举手后，第 <strong>k + 1</strong> 轮补举手</td><td>第 k + 1 轮</td></tr>
        <tr><td>特例：全红 k = n</td><td>前 n − 1 轮沉默 → 第 <strong>n</strong> 轮全员同举</td><td>无黑帽玩家</td><td>第 n 轮</td></tr>
      </tbody>
    </table>
  </div>`;

  const cc = game.completedCases;
  content += `<div class="mixed-checks">
    <span>${cc.q1 ? '✓' : '○'} 跑通 Q1（k = 1）至全员举手</span>
    <span>${cc.q2 ? '✓' : '○'} 跑通 Q2（k = 2）至全员举手</span>
    <span>${cc.q3 ? '✓' : '○'} 跑通 Q3（2 &lt; k &lt; n）至全员举手</span>
  </div>`;

  $('#lesson-body').innerHTML = `<div class="mixed-lesson ch5-lesson">${content}</div>`;

  const checkDone = () => {
    if (curRound >= maxRound) {
      if (game.k === 1 && game.k < game.n) cc.q1 = true;
      if (game.k === 2 && game.k < game.n) cc.q2 = true;
      if (game.k > 2 && game.k < game.n) cc.q3 = true;
    }
    if (cc.q1 && cc.q2 && cc.q3) complete('know-hats');
  };

  const setScenario = (n, k) => { game.n = n; game.k = Math.min(k, n); game.round = 0; renderKnowHats(ctx); };
  $('#hat-preset-q1').onclick = () => setScenario(4, 1);
  $('#hat-preset-q2').onclick = () => setScenario(4, 2);
  $('#hat-preset-q3').onclick = () => setScenario(5, 3);
  $('#hat-preset-all').onclick = () => setScenario(3, 3);
  $('#hat-select-n').onchange = e => setScenario(Number(e.target.value), Math.min(game.k, Number(e.target.value)));
  $('#hat-select-k').onchange = e => setScenario(game.n, Number(e.target.value));
  $('#hat-step-btn').onclick = () => {
    if (game.round < maxRound) game.round++;
    checkDone();
    renderKnowHats(ctx);
  };
  $('#hat-reset-btn').onclick = () => { game.round = 0; renderKnowHats(ctx); };
  checkDone();
}

function renderKnowPart(ctx) {
  const { $, $$, state, complete, story } = ctx;
  const game = state.ch5.part;
  const part = hatInitialPartition(3, game.player);
  const axioms = checkPartitionalAxioms(part.states, part.map);
  const selected = part.states.includes(game.selected) ? game.selected : 'RRB';
  const cell = part.map[selected];
  const obs = selected.slice(0, game.player) + '?' + selected.slice(game.player + 1);
  const isSingleton = cell.length === 1;

  let content = story('⊞', '要把圆桌推理写进数学模型，第一步是列出世界所有可能的状态集合 Ω，再用「信息函数 Pᵢ¹(ω)」把参与者无法区分的状态归入同一个不可区分集合里。');
  content += '<p class="mission">小任务 · 在 n = 3 的 7 个状态中分别点击体验单点边界状态与两状态分格，并校验划分公理 P1 与 P2。</p>';

  content += `<section class="ch4-defs">
    <div class="theorem-box">
      <h4>Definition · 状态空间 Ω 与初始信息函数 Pᵢ¹(c)</h4>
      <p>状态是世界帽色配置的完整描述 <span class="math">c = (c<sub>1</sub>, c<sub>2</sub>, …, c<sub>n</sub>) ∈ {B, R}<sup>n</sup></span>。由于“至少有一顶红帽”，状态集合为 <span class="math">Ω = { c ∈ {B, R}<sup>n</sup> : |{i : c<sub>i</sub> = R}| ≥ 1 }</span>，共有 <strong><span class="math">2<sup>n</sup> − 1</span></strong> 个状态（n = 3 时共 7 个状态，排除了全黑 BBB）。</p>
      <p>信息函数 <span class="math">P : Ω → 2<sup>Ω</sup></span> 为每个状态 <span class="math">ω ∈ Ω</span> 分配一个非空子集 <span class="math">P(ω) ⊆ Ω</span>，表示当真实状态为 <span class="math">ω</span> 时决策者认为可能发生的状态集合。初始信息函数统一记作 <strong><span class="math">P<sub>i</sub><sup>1</sup>(c)</span></strong>：</p>
      <ul class="mixed-list ch4-box-list">
        <li><strong>一般情形（他人至少有一顶红帽）</strong>：<span class="math">P<sub>i</sub><sup>1</sup>(c) = { (c<sub>−i</sub>, B), (c<sub>−i</sub>, R) }</span>；</li>
        <li><strong>边界特例（其余人全黑 <span class="math">c<sub>−i</sub> = B<sup>n−1</sup></span>）</strong>：因全黑不在 <span class="math">Ω</span> 内，故 <strong><span class="math">P<sub>i</sub><sup>1</sup>(c) = { c }</span></strong>（单点集！）。</li>
      </ul>
      <p class="fine ch4-box-note">记号约定：全章统一将第 1 阶段玩家 i 的初始信息函数记作 <strong>Pᵢ¹(c)</strong>（下标为玩家 i，上标为阶段 1）。</p>
    </div>
    <div class="theorem-box lemma-box">
      <h4>Definition · 划分信息函数（Partitional）与公理 P1、P2</h4>
      <p>若信息函数 <span class="math">P</span> 满足以下两条公理，则当且仅当它是<strong>划分信息函数</strong>（把 <span class="math">Ω</span> 划分为互不相交的等价类分格，每个 <span class="math">P(ω)</span> 即包含 <span class="math">ω</span> 的那个分格）：</p>
      <ul class="mixed-list ch4-box-list">
        <li><strong>P1</strong>：<span class="math">ω ∈ P(ω)</span> 对所有 <span class="math">ω ∈ Ω</span> 成立（决策者绝不把真实状态排除在可行集之外）；</li>
        <li><strong>P2</strong>：若 <span class="math">ω' ∈ P(ω)</span>，则 <span class="math">P(ω') = P(ω)</span>（信息一致性：不可区分的状态产生完全相同的可行集）。</li>
      </ul>
    </div>
  </section>`;

  content += `<section class="mixed-lab">
    <h3>信息划分交互台（n = 3，Ω 共 7 个状态）</h3>
    <div class="mixed-tabs" role="tablist" aria-label="选择观察者视角">
      ${[0, 1, 2].map(p => `<button class="outline ${game.player === p ? 'active-tab' : ''}" role="tab" aria-selected="${game.player === p}" data-part-player="${p}">玩家 ${p + 1} 的视角 P${p + 1}¹(ω)</button>`).join('')}
    </div>
    <p class="fine">点击任意真实状态 ω，观察玩家 ${game.player + 1} 看到的他人帽色，以及高亮相对应的不可区分集合 <span class="math">P<sub>${game.player + 1}</sub><sup>1</sup>(ω)</span>：</p>
    <div class="state-card-grid">
      ${part.states.map(st => {
        const inBlock = cell.includes(st);
        const isCurrent = st === selected;
        const single = part.map[st].length === 1;
        return `<button class="state-card ${isCurrent ? 'current-state' : ''} ${inBlock ? 'in-block' : ''}" data-part-state="${st}">
          <span class="state-code">${[...st].map((ch, idx) => `<span class="${ch === 'R' ? 'dot-r' : 'dot-b'} ${idx === game.player ? 'self-hat' : ''}">${ch}</span>`).join('')}</span>
          <small>${isCurrent ? '当前真实 ω' : inBlock ? '不可区分 ∈ P(ω)' : single ? '边界单点' : '可区分'}</small>
        </button>`;
      }).join('')}
      <div class="state-card excluded-state" aria-label="BBB 不属于状态空间">
        <span class="state-code"><span class="dot-b">B</span><span class="dot-b">B</span><span class="dot-b">B</span></span>
        <small>∉ Ω（已排除）</small>
      </div>
    </div>
    <div class="game-columns ch5-part-cols">
      <div class="panel">
        <span class="eyebrow">当前视角解析 · 玩家 ${game.player + 1}</span>
        <p>真实状态 <span class="math">ω = ${selected}</span>，玩家 ${game.player + 1} 看到的视野为 <span class="math">${obs}</span>（<code>?</code> 为自己帽色）。</p>
        <div class="formula"><small>玩家 ${game.player + 1} 的不可区分集合</small><span class="math">P<sub>${game.player + 1}</sub><sup>1</sup>(${selected}) = ${fmtSet(cell)}</span></div>
        <div class="feedback ${isSingleton ? '' : 'warn'}" role="status">
          <strong>${isSingleton ? '✓ 命中边界特例：单点集！' : '两状态不可区分分格'}</strong>
          <p>${isSingleton ? `其余两位玩家全戴黑帽（c₋ᵢ = BB），而 BBB ∉ Ω，所以玩家 ${game.player + 1} 的可行集只剩 {${selected}}，第 1 轮就能确知自己戴红帽！` : `他人中至少有 1 顶红帽，无论自己戴 B 还是 R 都属于 Ω，因此玩家 ${game.player + 1} 无法区分 ${cell.join(' 与 ')}。`}</p>
        </div>
      </div>
      <div class="panel">
        <span class="eyebrow">完整划分分格 𝒫${game.player + 1}¹（共 ${part.blocks.length} 格覆盖 7 状态）</span>
        <div class="partition-blocks">
          ${part.blocks.map(block => `<div class="part-block ${block.includes(selected) ? 'active-block' : ''}">${fmtSet(block)}<small>${block.length === 1 ? '单点边界' : '2 状态格'}</small></div>`).join('')}
        </div>
        <div class="button-row preset-row">
          <button class="outline" id="part-check-p1" aria-pressed="${game.checkedP1}">${game.checkedP1 ? '✓ 公理 P1 成立' : '校验公理 P1'}</button>
          <button class="outline" id="part-check-p2" aria-pressed="${game.checkedP2}">${game.checkedP2 ? '✓ 公理 P2 成立' : '校验公理 P2'}</button>
          <button class="outline" id="part-reset">重置演练</button>
        </div>
        ${game.checkedP1 ? `<p class="fine"><strong>P1 校验通过（${axioms.p1}）：</strong>对全部 7 个状态 ω ∈ Ω，均有 ω ∈ P${game.player + 1}¹(ω)，绝不排除真实状态。</p>` : ''}
        ${game.checkedP2 ? `<p class="fine"><strong>P2 校验通过（${axioms.p2}）：</strong>同一分格内任意 ω' 都有 P${game.player + 1}¹(ω') = P${game.player + 1}¹(ω)，4 个分格互不相交且并集等于 Ω，是标准划分信息函数。</p>` : ''}
      </div>
    </div>
    <div class="mixed-checks">
      <span>${game.seenSingleton ? '✓' : '○'} 体验边界单点状态（c₋ᵢ 全黑 ⇒ Pᵢ¹(c) = {c}）</span>
      <span>${game.seenPair ? '✓' : '○'} 体验两状态不可区分分格</span>
      <span>${game.checkedP1 && game.checkedP2 ? '✓' : '○'} 校验划分公理 P1 与 P2</span>
    </div>
  </section>`;

  $('#lesson-body').innerHTML = `<div class="mixed-lesson ch5-lesson">${content}</div>`;

  const checkDone = () => {
    if (game.seenSingleton && game.seenPair && game.checkedP1 && game.checkedP2) complete('know-part');
  };

  $$('[data-part-player]').forEach(btn => btn.onclick = () => {
    game.player = Number(btn.dataset.partPlayer);
    renderKnowPart(ctx);
  });
  $$('[data-part-state]').forEach(btn => btn.onclick = () => {
    game.selected = btn.dataset.partState;
    const nextCell = part.map[game.selected];
    if (nextCell.length === 1) game.seenSingleton = true;
    else game.seenPair = true;
    checkDone();
    renderKnowPart(ctx);
  });
  $('#part-check-p1').onclick = () => { game.checkedP1 = true; checkDone(); renderKnowPart(ctx); };
  $('#part-check-p2').onclick = () => { game.checkedP2 = true; checkDone(); renderKnowPart(ctx); };
  $('#part-reset').onclick = () => { game.checkedP1 = false; game.checkedP2 = false; renderKnowPart(ctx); };
  checkDone();
}

const k3Presets = [
  {
    name: '示例 A（非平凡交集）',
    desc: 'E 与 F 在部分分格上交错重叠，对比 K(E) ∩ K(F) 与 K(E ∩ F)',
    E: ['RBB', 'BRB', 'RRB', 'BBR'],
    F: ['RBB', 'BBR', 'RBR', 'BRR']
  },
  {
    name: '示例 B（包含情形 E ⊆ F）',
    desc: 'E ⊆ F，同时验证 K2 单调性与 K3 交集保持',
    E: ['RBB', 'BRB', 'RRB'],
    F: ['RBB', 'BRB', 'RRB', 'BBR', 'RBR']
  }
];

function renderKnowFunc(ctx) {
  const { $, $$, state, complete, story } = ctx;
  const game = state.ch5.func;
  const stages = hatContractionStages(3);
  const cur = stages[game.stage - 1];
  const f1 = stages[0].eliminated;
  const f2 = stages[1].eliminated;
  const allStates = hatStates(3);
  const p1Init = hatInitialPartition(3, 0);
  const preset = k3Presets[game.k3Preset];
  const k2Sample = verifyKnowledgeProperties(p1Init.states, p1Init.map, k3Presets[1].E, k3Presets[1].F);
  const k3Sample = verifyKnowledgeProperties(p1Init.states, p1Init.map, preset.E, preset.F);

  let content = story('▲', '把“知道某件事”严格写成集合包含关系 K(E) = {ω ∈ Ω : P(ω) ⊆ E}，再用集合收缩 Pᵢ¹ → Pᵢ² → Pᵢ³ 完整证明帽子谜题！');
  content += '<p class="mission">小任务 · 步进完成三阶段集合收缩（剔除 F¹、F² 直至单点坍缩），并完成 K1、K2、K3 三条知识函数性质的交互校验。</p>';

  content += `<section class="ch4-defs">
    <div class="theorem-box">
      <h4>Definition · 事件 E 与知识函数 K(E)</h4>
      <p><strong>事件（Event）</strong> <span class="math">E</span> 是状态集合 <span class="math">Ω</span> 的一个子集（a set of states，<span class="math">E ⊆ Ω</span>）。</p>
      <p>在状态 <span class="math">ω</span> 下，决策者<strong>知道事件 E</strong>，当且仅当其不可区分集合全部落入 <span class="math">E</span> 内：<span class="math">P(ω) ⊆ E</span>。由此定义<strong>知识函数</strong>：</p>
      <div class="formula"><span class="math">K(E) = { ω ∈ Ω : P(ω) ⊆ E }</span></div>
      <p>在帽子谜题中，“玩家 <span class="math">i</span> 知道自己帽色”对应的事件为 <span class="math">E<sub>i</sub> = { c ∈ Ω : P<sub>i</sub>(c) ⊆ {c' : c'<sub>i</sub> = B} 或 P<sub>i</sub>(c) ⊆ {c' : c'<sub>i</sub> = R} }</span>。</p>
    </div>
  </section>`;

  const stageDesc = [
    '第 1 阶段（初始 Pᵢ¹）：Ω¹ 包含全部 7 个状态。只有 1 顶红帽的状态 F¹ = { RBB, BRB, BBR } 中，唯一红帽玩家的可行集坍缩为单点并举手。',
    '第 2 阶段（剔除 F¹，得 Pᵢ² = Pᵢ¹ \\ F¹）：第 1 轮无人举手，所有人共同排除 F¹！剩下 4 个状态（至少 2 顶红帽），此时 F² = { RRB, RBR, BRR } 中戴红帽的两位玩家可行集同时坍缩为单点并在第 2 轮举手！',
    '第 3 阶段（剔除 F²，得 Pᵢ³ = Pᵢ² \\ F²）：第 2 轮仍无人举手，所有人排除 F²！只剩唯一状态 { RRR }，三位玩家的 P₁³、P₂³、P₃³ 全部坍缩为单点 { RRR }，全员在第 3 轮同时举手！'
  ][game.stage - 1];

  const remSet = new Set(cur.remaining);
  content += `<section class="mixed-lab">
    <h3>集合收缩步进实验室（n = 3，Pᵢ¹ → Pᵢ² → Pᵢ³）</h3>
    <div class="button-row preset-row">
      <button class="${game.stage === 1 ? 'primary' : 'outline'}" id="func-stage-1">阶段 1：初始 Pᵢ¹（7 状态）</button>
      <button class="${game.stage === 2 ? 'primary' : 'outline'}" id="func-stage-2">阶段 2：剔除 F¹ → Pᵢ²（4 状态）</button>
      <button class="${game.stage === 3 ? 'primary' : 'outline'}" id="func-stage-3">阶段 3：剔除 F² → Pᵢ³（1 状态）</button>
    </div>
    <div class="feedback" role="status"><strong>当前第 ${game.stage} 阶段：</strong>${stageDesc}</div>
    <div class="contraction-groups">
      <div class="c-group ${game.stage > 1 ? 'c-elim' : 'c-active'}">
        <span class="eyebrow">F¹（1 顶红帽 · 第 1 轮举手集）</span>
        <div class="c-pills">${f1.map(s => `<span class="c-pill ${game.stage > 1 ? 'struck' : ''}">${s}</span>`).join('')}</div>
      </div>
      <div class="c-group ${game.stage > 2 ? 'c-elim' : game.stage === 2 ? 'c-active' : ''}">
        <span class="eyebrow">F²（2 顶红帽 · 第 2 轮举手集）</span>
        <div class="c-pills">${f2.map(s => `<span class="c-pill ${game.stage > 2 ? 'struck' : ''}">${s}</span>`).join('')}</div>
      </div>
      <div class="c-group ${game.stage === 3 ? 'c-active' : ''}">
        <span class="eyebrow">F³（3 顶红帽 · 第 3 轮举手集）</span>
        <div class="c-pills"><span class="c-pill">RRR</span></div>
      </div>
    </div>
    <table class="compare-table ch5-contract-table">
      <thead><tr><th>状态 c</th><th>玩家 1：P₁<sup>${game.stage}</sup>(c)</th><th>玩家 2：P₂<sup>${game.stage}</sup>(c)</th><th>玩家 3：P₃<sup>${game.stage}</sup>(c)</th><th>本轮谁举手？</th></tr></thead>
      <tbody>
        ${allStates.map(st => {
          if (!remSet.has(st)) {
            return `<tr class="eliminated-row"><td><s>${st}</s></td><td colspan="4">已在前面轮次剔除（∉ Ω<sup>${game.stage}</sup>）</td></tr>`;
          }
          const raisers = [0, 1, 2].filter(i => cur.whoKnows[st][i]).map(i => `玩家 ${i + 1}`);
          return `<tr class="${raisers.length ? 'collapse-row' : ''}">
            <td><strong>${st}</strong></td>
            ${[0, 1, 2].map(i => `<td class="${cur.whoKnows[st][i] ? 'singleton-cell' : ''}">${fmtSet(cur.partitions[i][st])}</td>`).join('')}
            <td>${raisers.length ? `<strong>✋ ${raisers.join('、')}</strong>` : '无人举手'}</td>
          </tr>`;
        }).join('')}
      </tbody>
    </table>
    <p class="fine">注：若真实状态恰为 RRB（∈ F²），第 2 轮玩家 1、2 举手后，玩家 3 观察到“恰有 2 人举手”即知状态 ∈ F²，把 P₃²(RRB) = {RRB, RRR} 与 F² 取交得单点 {RRB}，于第 3 轮补举手！</p>
  </section>`;

  content += `<section class="mixed-lab">
    <h3>知识函数的三条基本性质校验（K1、K2、K3）</h3>
    <p class="fine">以玩家 1 的初始划分 <span class="math">𝒫<sub>1</sub><sup>1</sup> = { {RBB}, {BRB, RRB}, {BBR, RBR}, {BRR, RRR} }</span> 为例，逐条交互检验三条定理性质：</p>
    <div class="button-row preset-row" style="margin-bottom:12px">
      <button class="outline" id="func-k-reset">重置演练</button>
    </div>
    <div class="ch5-k-grid">
      <article class="panel">
        <span class="eyebrow">K1 · 必然知道全集</span>
        <h4><span class="math">K(Ω) = Ω</span></h4>
        <p class="fine">在任意状态下，决策者都知道“发生了 Ω 中的某个状态”。</p>
        <button class="outline" id="verify-k1" aria-pressed="${game.k1Done}">${game.k1Done ? '✓ K1 验证通过' : '验证 K1'}</button>
        ${game.k1Done ? `<p class="fine ch5-k-res">计算结果：K(Ω) = ${fmtSet(k2Sample.kOmega)} = Ω（共 7 状态，成立 ✓）。</p>` : ''}
      </article>
      <article class="panel">
        <span class="eyebrow">K2 · 单调性</span>
        <h4><span class="math">E ⊆ F ⇒ K(E) ⊆ K(F)</span></h4>
        <p class="fine">若事件 E 蕴含 F，则知道 E 必然知道 F。</p>
        <button class="outline" id="verify-k2" aria-pressed="${game.k2Done}">${game.k2Done ? '✓ K2 验证通过' : '验证 K2'}</button>
        ${game.k2Done ? `<p class="fine ch5-k-res">取 E = ${fmtSet(k3Presets[1].E)} ⊆ F = ${fmtSet(k3Presets[1].F)}：<br>K(E) = ${fmtSet(k2Sample.kE)} ⊆ K(F) = ${fmtSet(k2Sample.kF)}（成立 ✓）。</p>` : ''}
      </article>
      <article class="panel">
        <span class="eyebrow">K3 · 交集保持</span>
        <h4><span class="math">K(E) ∩ K(F) = K(E ∩ F)</span></h4>
        <p class="fine">同时知道 E 和 F，等价于知道交事件 E ∩ F。</p>
        <div class="button-row preset-row">
          <button class="outline" id="verify-k3" aria-pressed="${game.k3Done}">${game.k3Done ? '✓ K3 验证通过' : '验证 K3'}</button>
          <button class="outline" id="toggle-k3-preset">切换 E/F 组合（当前：${preset.name}）</button>
        </div>
        ${game.k3Done ? `<p class="fine ch5-k-res">E = ${fmtSet(preset.E)}，F = ${fmtSet(preset.F)}<br>E ∩ F = ${fmtSet(k3Sample.eInterF)}<br>K(E) ∩ K(F) = ${fmtSet(k3Sample.kEInterKF)} = K(E ∩ F) = ${fmtSet(k3Sample.kOfInter)}（成立 ✓）。</p>` : ''}
      </article>
    </div>
    <div class="mixed-checks">
      <span>${game.reachedStage3 ? '✓' : '○'} 完成三阶段集合收缩（Pᵢ¹ → Pᵢ² → Pᵢ³）</span>
      <span>${game.k1Done && game.k2Done && game.k3Done ? '✓' : '○'} 校验全部三条性质 K1、K2、K3</span>
    </div>
  </section>`;

  $('#lesson-body').innerHTML = `<div class="mixed-lesson ch5-lesson">${content}</div>`;

  const checkDone = () => {
    if (game.reachedStage3 && game.k1Done && game.k2Done && game.k3Done) complete('know-func');
  };

  $('#func-stage-1').onclick = () => { game.stage = 1; renderKnowFunc(ctx); };
  $('#func-stage-2').onclick = () => { game.stage = 2; renderKnowFunc(ctx); };
  $('#func-stage-3').onclick = () => { game.stage = 3; game.reachedStage3 = true; checkDone(); renderKnowFunc(ctx); };
  $('#verify-k1').onclick = () => { game.k1Done = true; checkDone(); renderKnowFunc(ctx); };
  $('#verify-k2').onclick = () => { game.k2Done = true; checkDone(); renderKnowFunc(ctx); };
  $('#verify-k3').onclick = () => { game.k3Done = true; checkDone(); renderKnowFunc(ctx); };
  $('#toggle-k3-preset').onclick = () => { game.k3Preset = 1 - game.k3Preset; game.k3Done = true; checkDone(); renderKnowFunc(ctx); };
  $('#func-k-reset').onclick = () => { game.k1Done = false; game.k2Done = false; game.k3Done = false; game.k3Preset = 0; renderKnowFunc(ctx); };
  checkDone();
}

const diceEvents = {
  e5: { key: 'e5', label: 'E = { 1, 2, 3, 4, 5 }（点数不为 6）', states: [1, 2, 3, 4, 5] },
  e4: { key: 'e4', label: 'E = { 1, 2, 3, 4 }（点数 ≤ 4）', states: [1, 2, 3, 4] }
};

function renderKnowCommon(ctx) {
  const { $, $$, state, complete, story } = ctx;
  const game = state.ch5.common;
  const ev = diceEvents[game.eventKey];
  const info = inspectDiceState(ev.states, game.omega, 4);
  const { p1Blocks, p2Blocks } = diceKnowledgeModel;

  let content = story('⚄', '双方都各自知道一件事（相互知识），和“我知道你知道我知道……”无穷嵌套下去（共同知识），究竟差在哪里？投一颗六面骰子来亲眼见证吧！');
  content += '<p class="mission">小任务 · 在骰子实验中分别展开 E = {1..5} 与 E = {1..4} 的多层嵌套知识（并在 ω=1 或 2 观察坍缩），再确认阅读三大拓展手记。</p>';

  content += `<section class="ch4-defs">
    <div class="ch4-branch-grid">
      <div class="theorem-box">
        <h4>相互知识（Mutual Knowledge）</h4>
        <p>在状态 <span class="math">ω</span> 下，如果每位参与者各自都知道事件 <span class="math">E</span>（即 <span class="math">ω ∈ K<sub>1</sub>(E) ∩ K<sub>2</sub>(E)</span>），则称 <span class="math">E</span> 在 <span class="math">ω</span> 处是<strong>相互知识</strong>——它只停留在第 1 层。</p>
      </div>
      <div class="theorem-box lemma-box">
        <h4>Definition · 共同知识（Common Knowledge）</h4>
        <p>事件 <span class="math">E ⊆ Ω</span> 在状态 <span class="math">ω ∈ Ω</span> 处是玩家 1 与玩家 2 之间的<strong>共同知识</strong>，当且仅当 <span class="math">ω</span> 属于以下无穷嵌套序列中的<strong>每一个集合</strong>：</p>
        <div class="formula"><span class="math">K<sub>1</sub>(E), K<sub>2</sub>(E), K<sub>1</sub>(K<sub>2</sub>(E)), K<sub>2</sub>(K<sub>1</sub>(E)), …</span></div>
      </div>
    </div>
  </section>`;

  const renderPartitionRow = (title, blocks, cls) => `<div class="dice-part-row">
    <strong class="${cls}">${title}</strong>
    <div class="dice-blocks">${blocks.map(b => `<span class="dice-block ${b.includes(game.omega) ? 'dice-block-active' : ''}">${fmtSet(b)}</span>`).join('')}</div>
  </div>`;

  const layerRows = [0, 1, 2, 3].slice(0, game.depth).map(idx => {
    const a = info.analysis.chainFrom1[idx];
    const b = info.analysis.chainFrom2[idx];
    const aIn = a.states.includes(game.omega);
    const bIn = b.states.includes(game.omega);
    return `<tr>
      <td><strong>第 ${idx + 1} 层</strong></td>
      <td class="${aIn ? 'ck-ok' : 'ck-fail'}"><span class="math">${a.label}</span> = <strong>${fmtSet(a.states)}</strong><small>${a.states.length === 0 ? '已坍缩为空集 ∅' : aIn ? `ω=${game.omega} ∈ ✓` : `ω=${game.omega} ∉ ✗`}</small></td>
      <td class="${bIn ? 'ck-ok' : 'ck-fail'}"><span class="math">${b.label}</span> = <strong>${fmtSet(b.states)}</strong><small>${b.states.length === 0 ? '已坍缩为空集 ∅' : bIn ? `ω=${game.omega} ∈ ✓` : `ω=${game.omega} ∉ ✗`}</small></td>
    </tr>`;
  }).join('');

  let diceVerdictTitle = '';
  let diceVerdictText = '';
  let diceWarn = false;
  if (!info.inEvent) {
    diceWarn = true;
    diceVerdictTitle = `当前点数 ω = ${game.omega} ∉ E（事件 E 本身未发生）`;
    diceVerdictText = `按共同知识的前提，首先要满足 ω ∈ E。请换一个落在 ${fmtSet(ev.states)} 内的点数（例如点击点数 1 或 2）再展开观察！`;
  } else if (info.isCommon) {
    diceVerdictTitle = `✓ 在 ω = ${game.omega} 下，${ev.label} 是共同知识！`;
    diceVerdictText = '因为 {1,2}、{3,4,5} 与 {1}、{2,3,4}、{5} 全部包含在 {1,2,3,4,5} 内，无论嵌套多少层 K₁ 与 K₂，结果始终稳稳停留在 {1, 2, 3, 4, 5}！';
  } else if (info.isMutual) {
    diceWarn = true;
    diceVerdictTitle = `在 ω = ${game.omega} 下，E = {1,2,3,4} 仅为相互知识，不是共同知识！`;
    diceVerdictText = game.omega === 1
      ? '第 1 层双方都知道 E（相互知识成立），第 2 层玩家 2 也知道玩家 1 知道 E（K₂(K₁(E)) = {1}），但到了第 3 层玩家 1 分不清 1 和 2，K₁(K₂(K₁(E))) 坍缩为 ∅！'
      : '第 1 层双方都知道 E（相互知识成立，2 ∈ {1,2}），但到了第 2 层玩家 2 分不清 2、3、4（若为 3 或 4，玩家 1 不知道 E），故 K₂(K₁(E)) = {1} 不含 2；第 3 层更坍缩为 ∅！';
  } else {
    diceWarn = true;
    diceVerdictTitle = `在 ω = ${game.omega} 下，连第 1 层相互知识都不成立`;
    diceVerdictText = `虽然玩家 2 知道 E（P₂(${game.omega}) = {2,3,4} ⊆ E），但玩家 1 的分格 P₁(${game.omega}) = {3,4,5} 包含 5 ∉ E，因此玩家 1 并不知情。试试选 ω = 1 或 ω = 2 观察“相互知识却非共同知识”的精妙差别！`;
  }

  content += `<section class="mixed-lab">
    <h3>骰子共同知识交互实验室（Ω = { 1, 2, 3, 4, 5, 6 }）</h3>
    <div class="panel ch5-dice-part-box">
      ${renderPartitionRow('玩家 1 划分 𝒫₁：', p1Blocks, 'player-blue')}
      ${renderPartitionRow('玩家 2 划分 𝒫₂：', p2Blocks, 'player-orange')}
    </div>
    <div class="ch5-dice-controls">
      <div>
        <span class="eyebrow">步骤 1 · 掷出或选定真实点数 ω（体现前提 ω ∈ E）</span>
        <div class="button-row preset-row">
          <button class="secondary" id="dice-roll">🎲 随机掷骰子</button>
          ${[1, 2, 3, 4, 5, 6].map(d => `<button class="outline dice-face ${game.omega === d ? 'active-tab' : ''}" data-dice-omega="${d}">${d}</button>`).join('')}
        </div>
      </div>
      <div>
        <span class="eyebrow">步骤 2 · 选择待检验事件 E</span>
        <div class="button-row preset-row">
          <button class="outline ${game.eventKey === 'e5' ? 'active-tab' : ''}" id="dice-ev-e5">E = { 1, 2, 3, 4, 5 }</button>
          <button class="outline ${game.eventKey === 'e4' ? 'active-tab' : ''}" id="dice-ev-e4">E = { 1, 2, 3, 4 }</button>
        </div>
      </div>
    </div>
    <div class="panel ch5-dice-stage">
      <div class="button-row preset-row">
        <button class="primary" id="dice-expand-next" ${game.depth >= 4 ? 'disabled' : ''}>${game.depth >= 4 ? '✓ 已展开全部 4 层嵌套' : `展开第 ${game.depth + 1} 层知识算子`}</button>
        <button class="secondary" id="dice-expand-all" ${game.depth >= 4 ? 'disabled' : ''}>一键展开全部 4 层</button>
        <button class="outline" id="dice-reset-depth">收起重新展开</button>
      </div>
      <p class="fine">当前真实点数：<strong>ω = ${game.omega}</strong>　｜　待检验事件：<strong>${ev.label}</strong>　｜　ω ∈ E：<strong>${info.inEvent ? '是 ✓' : '否 ✗'}</strong></p>
      ${game.depth === 0 ? '<p class="fine">点击上方「展开第 1 层知识算子」，逐层观察 K₁(E)、K₂(E)、K₂(K₁(E))、K₁(K₂(K₁(E)))… 的演变过程。</p>' : `
        <table class="compare-table ch5-dice-table">
          <thead><tr><th>嵌套层级</th><th>从 K₁ 出发的交替嵌套</th><th>从 K₂ 出发的交替嵌套</th></tr></thead>
          <tbody>${layerRows}</tbody>
        </table>
      `}
      ${game.depth >= 3 ? `<div class="feedback ${diceWarn ? 'warn' : ''}" role="status"><strong>${diceVerdictTitle}</strong><p>${diceVerdictText}</p></div>` : ''}
    </div>
  </section>`;

  content += `<section class="mixed-lab">
    <h3>三大拓展手记</h3>
    <div class="ch5-ext-grid">
      <article class="panel">
        <span class="eyebrow">拓展 1 · Aumann (1976) 一致性定理</span>
        <h4>Agree to disagree?</h4>
        <p class="fine">如果两位理性参与者对同一事件拥有相同的先验概率（common prior），并且彼此根据各自私有信息更新后的后验概率成为<strong>共同知识</strong>，那么两人的后验概率必然完全相等——理性人无法在共同知识下“同意彼此分歧”！</p>
      </article>
      <article class="panel">
        <span class="eyebrow">拓展 2 · Rubinstein (1989) 邮驿谜题</span>
        <h4>电子邮件博弈：几乎共同知识 ≠ 共同知识</h4>
        <p class="fine">两位盟友通过有极小丢信率 ε &gt; 0 的邮驿互相发确认信。哪怕来回确认了一百封（极高阶的“几乎共同知识 / almost common knowledge”），最后发信者仍无法确信对方收到了最后一封回执——<strong>有限阶相互知识无法跨越到真正的共同知识</strong>，合作均衡轰然崩塌！</p>
      </article>
      <article class="panel">
        <span class="eyebrow">拓展 3 · 跨章认知回扣</span>
        <h4>共同知识、信念、理性与纳什均衡</h4>
        <p class="fine">回顾全站前五章：第四章《可理性化》依托「理性成为共同知识」（但信念不必彼此猜对）；第二、三章《纳什均衡》进一步要求策略与信念彼此一致；第五章则用信息划分 𝒫ᵢ 与知识算子 Kᵢ，把“谁知道什么、知道别人知道什么”刻画成了精确的集合论语言。</p>
      </article>
    </div>
    <div class="button-row">
      <button class="primary" id="ch5-ext-read" ${game.extensionsRead ? 'disabled' : ''}>${game.extensionsRead ? '✓ 已读完第五章拓展手记' : '我已读完第五章三大拓展手记'}</button>
    </div>
    <div class="mixed-checks">
      <span>${game.verifiedE5 ? '✓' : '○'} 展开 E = {1,2,3,4,5} 验证共同知识不动点</span>
      <span>${game.verifiedE4 ? '✓' : '○'} 在 ω = 1 或 2 展开 E = {1,2,3,4} 验证坍缩为空集</span>
      <span>${game.extensionsRead ? '✓' : '○'} 确认阅读三大拓展手记卡</span>
    </div>
  </section>`;

  $('#lesson-body').innerHTML = `<div class="mixed-lesson ch5-lesson">${content}</div>`;

  const checkDone = () => {
    if (game.depth >= 3 && game.eventKey === 'e5' && info.inEvent) game.verifiedE5 = true;
    if (game.depth >= 3 && game.eventKey === 'e4' && (game.omega === 1 || game.omega === 2)) game.verifiedE4 = true;
    if (game.verifiedE5 && game.verifiedE4 && game.extensionsRead) complete('know-common');
  };

  $('#dice-roll').onclick = () => {
    game.omega = Math.floor(Math.random() * 6) + 1;
    checkDone();
    renderKnowCommon(ctx);
  };
  $$('[data-dice-omega]').forEach(btn => btn.onclick = () => {
    game.omega = Number(btn.dataset.diceOmega);
    checkDone();
    renderKnowCommon(ctx);
  });
  $('#dice-ev-e5').onclick = () => { game.eventKey = 'e5'; game.depth = 0; renderKnowCommon(ctx); };
  $('#dice-ev-e4').onclick = () => { game.eventKey = 'e4'; game.depth = 0; renderKnowCommon(ctx); };
  $('#dice-expand-next').onclick = () => { if (game.depth < 4) game.depth++; checkDone(); renderKnowCommon(ctx); };
  $('#dice-expand-all').onclick = () => { game.depth = 4; checkDone(); renderKnowCommon(ctx); };
  $('#dice-reset-depth').onclick = () => { game.depth = 0; renderKnowCommon(ctx); };
  $('#ch5-ext-read').onclick = () => { game.extensionsRead = true; checkDone(); renderKnowCommon(ctx); };
  checkDone();
}
