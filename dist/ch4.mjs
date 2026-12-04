import {
  matrices, ch4Matrices, mixedRowPayoffs, mixedColPayoffs, compareDominance,
  evaluateP6Mix, evaluateP8Mix, evaluateIesdaP10, inspectP12Limitation,
  evaluateWeakOrderP13, evaluateBosBelief, cournotIesdaBounds
} from './math.mjs';

function ensureCh4State(state) {
  if (!state.ch4 || !state.ch4.dom) {
    state.ch4 = {
      dom: { tab: 'p6', p6: .2, p8: .2, p7Player: 0, done: { p6: false, p7: false, p8: false } },
      iesda: {
        step: 0, wrongHint: '', p10Done: false,
        p12Checked: false, p12ShowNE: false,
        weakU: 0, weakD: 0, weakDoneU: false, weakDoneD: false
      },
      belief: { level: 1, seenLevels: new Set([1]), answers: {} },
      bos: { mu1: .2, mu2: .8, verifiedBS: false, extensionsRead: false }
    };
  }
  return state.ch4;
}

function formatFrac(value, number) {
  if (Math.abs(value - 1 / 3) < 1e-6) return '1/3 ≈ 0.33';
  if (Math.abs(value - 2 / 3) < 1e-6) return '2/3 ≈ 0.67';
  if (Math.abs(value - .5) < 1e-6) return '1/2 (0.5)';
  return number(value);
}

function staticMatrix(rows, cols, payoffs, caption, options = {}) {
  const activeRows = options.activeRows ? new Set(options.activeRows) : null;
  const activeCols = options.activeCols ? new Set(options.activeCols) : null;
  const highlightCells = new Set((options.highlights || []).map(([r, c]) => `${r},${c}`));
  const survivorCells = new Set((options.survivors || []).map(([r, c]) => `${r},${c}`));
  const badgeMap = options.badges || {};
  return `<table class="matrix ch4-matrix"><caption>${caption}</caption><thead><tr><th scope="col">玩家 1 / 玩家 2</th>${cols.map((col, c) => `<th scope="col" class="${activeCols && !activeCols.has(c) ? 'eliminated-head' : ''}">${col}</th>`).join('')}</tr></thead><tbody>${payoffs.map((row, r) => `<tr class="${activeRows && !activeRows.has(r) ? 'eliminated-row' : ''}"><th scope="row" class="${activeRows && !activeRows.has(r) ? 'eliminated-head' : ''}">${rows[r]}</th>${row.map((cell, c) => {
    const eliminated = (activeRows && !activeRows.has(r)) || (activeCols && !activeCols.has(c));
    const key = `${r},${c}`;
    const cls = [
      eliminated ? 'eliminated-cell' : '',
      highlightCells.has(key) ? 'selected' : '',
      survivorCells.has(key) ? 'equilibrium' : ''
    ].filter(Boolean).join(' ');
    const badge = badgeMap[key] ? `<small class="cell-badge">${badgeMap[key]}</small>` : '';
    return `<td class="${cls}"><div class="ch4-cell"><span class="ch4-payoff">（<span class="cell-p1">${cell[0]}</span>，<span class="cell-p2">${cell[1]}</span>）</span>${badge}</div></td>`;
  }).join('')}</tr>`).join('')}</tbody></table>`;
}

export function renderCh4Lesson(id, ctx) {
  ensureCh4State(ctx.state);
  if (id === 'rat-dom') return renderRatDom(ctx);
  if (id === 'rat-iesda') return renderRatIesda(ctx);
  if (id === 'rat-belief') return renderRatBelief(ctx);
  return renderRatBos(ctx);
}

function renderRatDom(ctx) {
  const { $, $$, state, complete, story, control, number } = ctx;
  const game = state.ch4.dom;
  const pdLabels = ['不坦白', '坦白'];

  let content = story('❖', '在纳什均衡提出之前，博弈论者是怎样预测结果的？站在单个参与者的视角，先排除那些“无论对手怎么选，都绝不应该选”的劣势策略！');
  content += '<p class="mission">小任务 · 区分严格劣势与弱劣势，完成下方三组交互辨析实验（混合占优纯、无占优反例、纯占优混合）。</p>';

  content += `<section class="panel ch4-intro-card">
    <div class="ch4-two-col">
      <div>
        <h3>从单个参与者的视角看博弈</h3>
        <ul class="mixed-list">
          <li>有没有一种直观的方式，不需要先解均衡就能预测博弈怎么玩？</li>
          <li><strong>劣势策略（Dominated Strategy）</strong>：无论对手怎么选，它都比另一个策略更差——<strong>绝对不该选</strong>。</li>
          <li><strong>优势策略（Dominant Strategy）</strong>：无论对手怎么选，它都比其他行动更优——<strong>闭眼选都不会错</strong>。</li>
        </ul>
      </div>
      <div>
        ${staticMatrix(pdLabels, pdLabels, matrices.dilemma, '囚徒困境热身（数字越大越好）', {
          highlights: [[1, 0], [1, 1]],
          badges: { '1,0': '4 > 3', '1,1': '1 > 0' }
        })}
        <p class="fine">对手不坦白时，坦白得 <strong>4 &gt; 3</strong>；对手坦白时，坦白得 <strong>1 &gt; 0</strong>。因此「不坦白」是严格劣势策略，「坦白」是严格优势策略。</p>
      </div>
    </div>
  </section>`;

  content += `<section class="ch4-defs">
    <div class="theorem-box">
      <h4>Definition · 严格劣势策略（Strictly Dominated）</h4>
      <p>在策略博弈 <span class="math">⟨N, (A<sub>i</sub>), (u<sub>i</sub>)⟩</span> 中，若存在参与者 <span class="math">i</span> 的某个<strong>混合策略</strong> <span class="math">α<sub>i</sub></span>，使得对<strong>任意</strong>对手策略组合 <span class="math">a<sub>−i</sub> ∈ A<sub>−i</sub></span> 均有 <span class="math">U<sub>i</sub>(a<sub>−i</sub>, α<sub>i</sub>) &gt; U<sub>i</sub>(a<sub>−i</sub>, a<sub>i</sub>)</span>，则称行动 <span class="math">a<sub>i</sub> ∈ A<sub>i</sub></span> 是<strong>严格劣势</strong>的。</p>
    </div>
    <div class="theorem-box lemma-box">
      <h4>Definition · 弱劣势策略（Weakly Dominated）</h4>
      <p>若存在混合策略 <span class="math">α<sub>i</sub></span>，使得对所有 <span class="math">a<sub>−i</sub> ∈ A<sub>−i</sub></span> 均有 <span class="math">U<sub>i</sub>(a<sub>−i</sub>, α<sub>i</sub>) ≥ U<sub>i</sub>(a<sub>−i</sub>, a<sub>i</sub>)</span>，<strong>并且至少存在一个</strong> <span class="math">a<sub>−i</sub> ∈ A<sub>−i</sub></span> 满足严格不等式 <span class="math">U<sub>i</sub>(a<sub>−i</sub>, α<sub>i</sub>) &gt; U<sub>i</sub>(a<sub>−i</sub>, a<sub>i</sub>)</span>，则称 <span class="math">a<sub>i</sub></span> 是<strong>弱劣势</strong>的。</p>
    </div>
    <p class="fine">关键提醒：定义中用来占优的 <span class="math">α<sub>i</sub></span> <strong>可以是混合策略</strong>（纯策略只是把概率 1 放在单一行动上的特例）。下面三组实验室带你亲手检验混合与纯策略之间的占优关系！</p>
  </section>`;

  content += `<section class="mixed-lab">
    <h3>三组占优辨析实验室</h3>
    <div class="mixed-tabs" role="tablist" aria-label="三组占优辨析实验">
      <button class="outline ${game.tab === 'p6' ? 'active-tab' : ''}" role="tab" aria-selected="${game.tab === 'p6'}" data-dom-tab="p6">${game.done.p6 ? '✓ ' : ''}① 混合占优纯</button>
      <button class="outline ${game.tab === 'p7' ? 'active-tab' : ''}" role="tab" aria-selected="${game.tab === 'p7'}" data-dom-tab="p7">${game.done.p7 ? '✓ ' : ''}② 无占优反例</button>
      <button class="outline ${game.tab === 'p8' ? 'active-tab' : ''}" role="tab" aria-selected="${game.tab === 'p8'}" data-dom-tab="p8">${game.done.p8 ? '✓ ' : ''}③ 纯占优混合</button>
    </div>
    <div id="ch4-dom-stage"></div>
    <div class="mixed-checks" id="ch4-dom-checks"></div>
  </section>`;

  $('#lesson-body').innerHTML = `<div class="mixed-lesson ch4-lesson">${content}</div>`;

  const updateChecks = () => {
    $('#ch4-dom-checks').innerHTML = `<span>${game.done.p6 ? '✓' : '○'} ① 找到严格占优 M 的混合策略</span><span>${game.done.p7 ? '✓' : '○'} ② 核验边界反例为何均无占优</span><span>${game.done.p8 ? '✓' : '○'} ③ 验证纯策略 D 严格占优 (1/2, 1/2, 0)</span>`;
    if (game.done.p6 && game.done.p7 && game.done.p8) complete('rat-dom');
  };

  const renderStage = () => {
    const stage = $('#ch4-dom-stage');
    if (game.tab === 'p6') {
      const m = ch4Matrices.p6;
      stage.innerHTML = `<div class="game-columns">
        <div class="game-board">
          ${staticMatrix(m.rows, m.cols, m.payoffs, '3×2 收益矩阵（检验 M 是否被占优）', { highlights: [[1, 0], [1, 1]] })}
          <div class="matrix-legend"><span class="player-blue">玩家 1（行）</span><span class="player-orange">玩家 2（列）</span></div>
          ${control('dom-p6-slider', '混合策略 (p, 0, 1 − p) 中选 U 的概率 p', 0, 1, game.p6, '', .05)}
          <div class="button-row preset-row">
            <button class="outline" id="dom-p6-u">纯策略 U (1, 0, 0)</button>
            <button class="secondary" id="dom-p6-half">代入 (1/2, 0, 1/2)</button>
            <button class="outline" id="dom-p6-d">纯策略 D (0, 0, 1)</button>
          </div>
        </div>
        <div class="panel" id="dom-p6-panel"></div>
      </div>`;
      const updateP6 = () => {
        const res = evaluateP6Mix(game.p6);
        $('#dom-p6-slider-value').textContent = formatFrac(game.p6, number);
        if (res.strictlyDominates) game.done.p6 = true;
        $('#dom-p6-panel').innerHTML = `<span class="eyebrow">实时对比 · 混合策略 vs 纯策略 M</span>
          <p class="fine">当前测试策略：<span class="math">α<sub>1</sub> = (${number(game.p6)}, 0, ${number(1 - game.p6)})</span></p>
          <table class="compare-table"><thead><tr><th>对手行动</th><th>α₁ 期望收益</th><th>纯策略 M 收益</th><th>比较</th></tr></thead><tbody>
            <tr><td>选 L</td><td>${number(res.mixPayoffs[0])}（= 3p − 1）</td><td>0</td><td>${res.diffs[0] > 1e-9 ? '<strong>严格更优 ✓</strong>' : '未胜出'}</td></tr>
            <tr><td>选 R</td><td>${number(res.mixPayoffs[1])}（= 2 − 3p）</td><td>0</td><td>${res.diffs[1] > 1e-9 ? '<strong>严格更优 ✓</strong>' : '未胜出'}</td></tr>
          </tbody></table>
          <div class="feedback ${res.strictlyDominates ? '' : 'warn'}" role="status">
            <strong>${res.strictlyDominates ? '✓ 严格占优成立！M 是严格劣势策略' : '尚未同时在 L 与 R 下击败 M'}</strong>
            <p>${res.strictlyDominates ? `对所有对手行动，混合策略 (${number(game.p6)}, 0, ${number(1 - game.p6)}) 的期望收益（${number(res.mixPayoffs[0])} 与 ${number(res.mixPayoffs[1])}）都严格大于 0。只要 p ∈ (1/3, 2/3)（例如 (1/2, 0, 1/2)），就能严格占优 M——尽管单个纯策略 U 或 D 都做不到！` : '纯策略 U 对 R 得 −1，纯策略 D 对 L 得 −1，单独看都无法占优 M。试试把 p 调到 (1/3, 2/3) 之间，例如点击「代入 (1/2, 0, 1/2)」。'}</p>
          </div>`;
        updateChecks();
      };
      $('#dom-p6-slider').oninput = e => { game.p6 = Number(e.target.value); updateP6(); };
      const setP6 = val => { game.p6 = val; $('#dom-p6-slider').value = val; updateP6(); };
      $('#dom-p6-u').onclick = () => setP6(1);
      $('#dom-p6-half').onclick = () => setP6(.5);
      $('#dom-p6-d').onclick = () => setP6(0);
      updateP6();
    } else if (game.tab === 'p7') {
      const m = ch4Matrices.p7;
      const p = game.p7Player;
      const vecY = p === 0 ? mixedRowPayoffs(m.payoffs, [1, 0]) : mixedColPayoffs(m.payoffs, [1, 0]);
      const vecN = p === 0 ? mixedRowPayoffs(m.payoffs, [0, 1]) : mixedColPayoffs(m.payoffs, [0, 1]);
      const yVsN = compareDominance(vecY, vecN);
      const nVsY = compareDominance(vecN, vecY);
      stage.innerHTML = `<div class="game-columns">
        <div class="game-board">
          ${staticMatrix(m.rows, m.cols, m.payoffs, '2×2 无占优边界反例')}
          <div class="button-row preset-row">
            <button class="outline" id="dom-p7-p1" aria-pressed="${p === 0}">检验玩家 1（Y 与 N）</button>
            <button class="outline" id="dom-p7-p2" aria-pressed="${p === 1}">检验玩家 2（Y 与 N）</button>
          </div>
        </div>
        <div class="panel">
          <span class="eyebrow">边界反例检验 · 玩家 ${p + 1}</span>
          <table class="compare-table"><thead><tr><th>对手行动</th><th>选 Y 收益</th><th>选 N 收益</th><th>差值 (Y − N)</th></tr></thead><tbody>
            <tr><td>对手选 Y</td><td>${vecY[0]}</td><td>${vecN[0]}</td><td>${vecY[0] - vecN[0]}</td></tr>
            <tr><td>对手选 N</td><td>${vecY[1]}</td><td>${vecN[1]}</td><td>${vecY[1] - vecN[1]}</td></tr>
          </tbody></table>
          <div class="feedback" role="status">
            <strong>Y 不被占优，N 也不被占优（既非严格劣势，也非弱劣势）</strong>
            <p>虽然两行收益处处相等（满足 <span class="math">≥</span>），但<strong>找不到任何一个对手行动使严格不等式 <span class="math">&gt;</span> 成立</strong>（Y 弱占优 N：${yVsN.weaklyDominates ? '是' : '否'}；N 弱占优 Y：${nVsY.weaklyDominates ? '是' : '否'}）。这说明弱劣势定义里的“至少有一处严格更优”不可或缺！</p>
          </div>
          <div class="button-row"><button class="primary" id="dom-p7-confirm" ${game.done.p7 ? 'disabled' : ''}>${game.done.p7 ? '✓ 已确认无占优反例' : '我明白了，确认反例结论'}</button></div>
        </div>
      </div>`;
      $('#dom-p7-p1').onclick = () => { game.p7Player = 0; renderStage(); };
      $('#dom-p7-p2').onclick = () => { game.p7Player = 1; renderStage(); };
      $('#dom-p7-confirm').onclick = () => { game.done.p7 = true; renderRatDom(ctx); };
    } else {
      const m = ch4Matrices.p8;
      stage.innerHTML = `<div class="game-columns">
        <div class="game-board">
          ${staticMatrix(m.rows, m.cols, m.payoffs, '3×2 收益矩阵（纯策略 D 占优混合策略）', { highlights: [[2, 0], [2, 1]] })}
          <div class="matrix-legend"><span class="player-blue">玩家 1（行）</span><span class="player-orange">玩家 2（列）</span></div>
          ${control('dom-p8-slider', '被检验的混合策略 (p, 1 − p, 0) 中选 U 的概率 p', 0, 1, game.p8, '', .05)}
          <div class="button-row preset-row">
            <button class="outline" id="dom-p8-u">纯策略 U (1, 0, 0)</button>
            <button class="secondary" id="dom-p8-half">验证 (1/2, 1/2, 0)</button>
            <button class="outline" id="dom-p8-m">纯策略 M (0, 1, 0)</button>
          </div>
        </div>
        <div class="panel" id="dom-p8-panel"></div>
      </div>`;
      const updateP8 = () => {
        const res = evaluateP8Mix(game.p8);
        $('#dom-p8-slider-value').textContent = formatFrac(game.p8, number);
        if (res.strictlyDominates) game.done.p8 = true;
        $('#dom-p8-panel').innerHTML = `<span class="eyebrow">实时对比 · 纯策略 D vs 混合策略 (p, 1 − p, 0)</span>
          <p class="fine">被检验混合策略：<span class="math">α<sub>1</sub> = (${number(game.p8)}, ${number(1 - game.p8)}, 0)</span></p>
          <table class="compare-table"><thead><tr><th>对手行动</th><th>纯策略 D 收益</th><th>混合策略 α₁ 期望</th><th>D 是否严格更优</th></tr></thead><tbody>
            <tr><td>选 L</td><td>0</td><td>${number(res.mixPayoffs[0])}（= 3p − 2）</td><td>${res.diffs[0] > 1e-9 ? '<strong>是 ✓</strong>' : '否'}</td></tr>
            <tr><td>选 R</td><td>0</td><td>${number(res.mixPayoffs[1])}（= 1 − 3p）</td><td>${res.diffs[1] > 1e-9 ? '<strong>是 ✓</strong>' : '否'}</td></tr>
          </tbody></table>
          <div class="feedback ${res.strictlyDominates ? '' : 'warn'}" role="status">
            <strong>${res.strictlyDominates ? '✓ 纯策略 D 严格占优该混合策略！' : '当前混合策略未被 D 严格占优'}</strong>
            <p>${res.strictlyDominates ? `在对手选 L 和 R 时，(${number(game.p8)}, ${number(1 - game.p8)}, 0) 的期望收益（${number(res.mixPayoffs[0])} 与 ${number(res.mixPayoffs[1])}）都严格小于 0。例如 (1/2, 1/2, 0) 在两边都是 −0.5 &lt; 0，被纯策略 D 严格占优——尽管纯 U 与纯 M 各自都没有被 D 占优！` : '纯 U 对 L 得 1 &gt; 0，纯 M 对 R 得 1 &gt; 0，所以纯策略 U 或 M 都未被 D 占优；试试把 p 调到 (1/3, 2/3) 之间，例如点击「验证 (1/2, 1/2, 0)」。'}</p>
          </div>`;
        updateChecks();
      };
      $('#dom-p8-slider').oninput = e => { game.p8 = Number(e.target.value); updateP8(); };
      const setP8 = val => { game.p8 = val; $('#dom-p8-slider').value = val; updateP8(); };
      $('#dom-p8-u').onclick = () => setP8(1);
      $('#dom-p8-half').onclick = () => setP8(.5);
      $('#dom-p8-m').onclick = () => setP8(0);
      updateP8();
    }
    updateChecks();
  };

  $$('[data-dom-tab]').forEach(btn => btn.onclick = () => {
    game.tab = btn.dataset.domTab;
    renderRatDom(ctx);
  });
  renderStage();
}

function renderRatIesda(ctx) {
  const { $, state, complete, story } = ctx;
  const game = state.ch4.iesda;
  const iesda = evaluateIesdaP10();
  const curStep = iesda.steps[game.step];
  const p10 = ch4Matrices.p10;
  const p12 = ch4Matrices.p12;
  const p12Info = inspectP12Limitation();
  const p13 = ch4Matrices.p13;
  const pathU = evaluateWeakOrderP13('U');
  const pathD = evaluateWeakOrderP13('D');

  let content = story('▦', '如果每个理性参与者都不会选择严格劣势策略，第一轮剔除后，原本不劣势的行动在缩小后的博弈里可能变成新的劣势策略。一轮一轮剔除下去，最后会留下什么？');
  content += '<p class="mission">小任务 · 完成 3×2 三步 IESDA 剔除演练、核验 3×3 局限性反例，并走通弱劣势剔除的「先删 U」与「先删 D」两条路径。</p>';

  content += `<section class="theorem-box">
    <h4>Definition · 严格劣势策略的重复剔除（IESDA）</h4>
    <p>有限策略博弈 <span class="math">⟨N, (A<sub>i</sub>), (u<sub>i</sub>)⟩</span> 的结果集合 <span class="math">X = ×<sub>j∈N</sub> X<sub>j</sub></span> 称为<strong>在严格劣势策略重复剔除下幸存</strong>，如果存在一列逐步缩小的集合 <span class="math">((X<sub>j</sub><sup>t</sup>)<sub>j∈N</sub>)<sub>t=0</sub><sup>T</sup></span>，对每位参与者 <span class="math">j ∈ N</span> 满足：</p>
    <ul class="mixed-list ch4-box-list">
      <li><span class="math">X<sub>j</sub><sup>0</sup> = A<sub>j</sub></span> 且 <span class="math">X<sub>j</sub><sup>T</sup> = X<sub>j</sub></span>；</li>
      <li>对每个 <span class="math">t = 0, 1, …, T − 1</span>，有 <span class="math">X<sub>j</sub><sup>t+1</sup> ⊆ X<sub>j</sub><sup>t</sup></span>；</li>
      <li>每轮删去的行动 <span class="math">X<sub>j</sub><sup>t</sup> \\ X<sub>j</sub><sup>t+1</sup></span> 在当前受限博弈 <span class="math">⟨N, (X<sub>i</sub><sup>t</sup>), (u<sub>i</sub><sup>t</sup>)⟩</span> 中均为<strong>严格劣势</strong>；</li>
      <li>终止时，<span class="math">X<sub>j</sub><sup>T</sup></span> 中不再存在任何严格劣势行动。</li>
    </ul>
    <p class="fine ch4-box-note">核心性质：<strong>严格劣势策略绝不会在任何纳什均衡中被使用</strong>；且严格劣势剔除的最终幸存集合<strong>不依赖删除顺序</strong>。</p>
  </section>`;

  const stepSetText = `X₁<sup>${game.step}</sup> = { ${curStep.activeRows.map(r => p10.rows[r]).join(', ')} }，X₂<sup>${game.step}</sup> = { ${curStep.activeCols.map(c => p10.cols[c]).join(', ')} }`;
  const stepLog = [
    '初始状态：没有任何纯策略直接严格占优另一纯策略，但玩家 1 的混合策略 (1/2, 1/2, 0) 对 L 和 R 均得 1.5 > 1，严格占优 D！',
    '第 1 轮完成：用混合策略 (1/2, 1/2, 0) 剔除 D。在剩余博弈 {U, M} × {L, R} 中，对玩家 2 而言 R 恒得 1 > L 的 0，因此 L 变为严格劣势！',
    '第 2 轮完成：用 R 剔除 L。在剩余博弈 {U, M} × {R} 中，玩家 1 选 M 得 3 > 选 U 得 0，因此 U 变为严格劣势！',
    '✓ 第 3 轮完成（T = 3）：唯一幸存结果为 (M, R)，收益 (3, 1)！它也必然是该博弈唯一的纳什均衡。'
  ][game.step];

  content += `<section class="mixed-lab">
    <h3>实战 ①：3×2 矩阵三步 IESDA 剔除演练</h3>
    <div class="game-columns">
      <div class="game-board">
        ${staticMatrix(p10.rows, p10.cols, p10.payoffs, '3×2 收益矩阵（灰色斜线为已剔除行动）', {
          activeRows: curStep.activeRows,
          activeCols: curStep.activeCols,
          survivors: game.step === 3 ? [[1, 1]] : []
        })}
        <p class="fine">当前幸存集：<span class="math">${stepSetText}</span></p>
      </div>
      <div class="panel">
        <span class="eyebrow">步进点击剔除 · 当前第 ${game.step} / 3 轮</span>
        <p>${stepLog}</p>
        <div class="button-row preset-row">
          <button class="${game.step === 0 ? 'primary' : 'outline'}" id="iesda-del-d" ${game.step >= 1 ? 'disabled' : ''}>${game.step >= 1 ? '✓ 已剔除 D' : '剔除 D（被 (1/2,1/2,0) 占优）'}</button>
          <button class="${game.step === 1 ? 'primary' : 'outline'}" id="iesda-del-l" ${game.step >= 2 ? 'disabled' : ''}>${game.step >= 2 ? '✓ 已剔除 L' : '剔除 L（被 R 占优）'}</button>
          <button class="${game.step === 2 ? 'primary' : 'outline'}" id="iesda-del-u" ${game.step >= 3 ? 'disabled' : ''}>${game.step >= 3 ? '✓ 已剔除 U' : '剔除 U（被 M 占优）'}</button>
          <button class="outline" id="iesda-reset">重置演练</button>
        </div>
        ${game.wrongHint ? `<div class="feedback warn" role="status">${game.wrongHint}</div>` : ''}
        ${game.step === 3 ? '<div class="feedback" role="status"><strong>✓ 三步分拣完成！</strong>幸存集 X = {M} × {R} = {(M, R)}，收益（3, 1）。注意第 1 步必须借助混合占优才能启动后续连锁剔除！</div>' : ''}
      </div>
    </div>
  </section>`;

  const p12Badges = game.p12Checked ? {
    '0,0': 'U 最优', '1,1': 'M 最优', '2,2': game.p12ShowNE ? '唯一纯 NE' : 'D/R 最优',
    '1,0': 'L 最优', '0,1': 'M 最优'
  } : (game.p12ShowNE ? { '2,2': '唯一纯 NE' } : {});

  content += `<section class="mixed-lab">
    <h3>对照 ②：IESDA 的局限性（3×3 博弈）</h3>
    <div class="game-columns">
      <div class="game-board">
        ${staticMatrix(p12.rows, p12.cols, p12.payoffs, '3×3 收益矩阵', {
          highlights: game.p12Checked ? [[0, 0], [1, 1], [2, 2], [1, 0], [0, 1]] : [],
          survivors: game.p12ShowNE ? [[2, 2]] : [],
          badges: p12Badges
        })}
      </div>
      <div class="panel">
        <span class="eyebrow">什么时候 IESDA 一步也删不动？</span>
        <p class="fine">点击下方两个按钮，对照“严格劣势剔除”与“纳什均衡”在这个 3×3 博弈中的表现。</p>
        <div class="button-row preset-row">
          <button class="outline" id="p12-check-dom" aria-pressed="${game.p12Checked}">${game.p12Checked ? '✓ 已检验严格劣势' : '检验是否存在可删行动'}</button>
          <button class="secondary" id="p12-show-ne" aria-pressed="${game.p12ShowNE}">${game.p12ShowNE ? '✓ 已高亮唯一纯 NE' : '高亮唯一纯策略 NE'}</button>
          <button class="outline" id="p12-reset">重置演练</button>
        </div>
        ${game.p12Checked ? `<div class="feedback warn" role="status"><strong>结论：0 个行动可被剔除！（anyDominated = ${p12Info.anyDominated ? 'true' : 'false'}）</strong><p>玩家 1 的 U、M、D 分别是面对 L、M、R 时的唯一严格最佳应对（均得 1）；玩家 2 的 L、M、R 分别是面对 M、U、D 时的唯一严格最佳应对（均得 1）。因此<strong>不存在任何严格（或弱）劣势策略</strong>，IESDA 一步都删不动！</p></div>` : ''}
        ${game.p12ShowNE ? '<div class="feedback" role="status"><strong>唯一纯策略纳什均衡：(D, R)，收益 (1, 1)</strong><p>尽管存在唯一纯策略纳什均衡 (D, R)，IESDA 却只能保留全部 9 个格子——这说明 IESDA 的预测力有时比纳什均衡弱得多。</p></div>' : ''}
      </div>
    </div>
  </section>`;

  const curU = pathU.steps[game.weakU];
  const curD = pathD.steps[game.weakD];
  content += `<section class="mixed-lab">
    <h3>陷阱 ③：弱劣势剔除的「顺序陷阱」双路径分叉实验</h3>
    <p class="fine">在下方矩阵中，玩家 1 的 <strong>M 同时弱占优 U 和 D</strong>（对 L 均得 1 ≥ 1 / 0；对 R 得 2 &gt; 0 / ≥ 2）。请分别走完左侧「先删 U」与右侧「先删 D」两条路径，亲眼看看为什么弱劣势剔除依赖顺序！</p>
    <div class="ch4-branch-grid">
      <div class="panel">
        <span class="eyebrow">路径 A · 先删弱劣势的 U</span>
        ${staticMatrix(p13.rows, p13.cols, p13.payoffs, '路径 A（先删 U → 再删 L）', {
          activeRows: curU.activeRows,
          activeCols: curU.activeCols,
          survivors: game.weakU === 2 ? [[1, 1], [2, 1]] : []
        })}
        <div class="button-row preset-row">
          <button class="${game.weakU === 0 ? 'primary' : 'outline'}" id="weak-u-1" ${game.weakU >= 1 ? 'disabled' : ''}>${game.weakU >= 1 ? '✓ 1. 已删 U' : '1. 删去 U（被 M 弱占优）'}</button>
          <button class="${game.weakU === 1 ? 'primary' : 'outline'}" id="weak-u-2" ${game.weakU !== 1 ? 'disabled' : ''}>${game.weakU >= 2 ? '✓ 2. 已删 L' : '2. 删去 L（被 R 弱占优）'}</button>
          <button class="outline" id="weak-u-reset">重置 A</button>
        </div>
        <p class="fine">${game.weakU === 0 ? '初始：{U, M, D} × {L, R}。点击先删去被 M 弱占优的 U。' : game.weakU === 1 ? '删去 U 后剩下 {M, D} × {L, R}。此时对玩家 2，R 得 [1, 1] 弱占优 L 的 [1, 0]！' : '<strong>路径 A 终止：</strong>幸存 (M, R) 与 (D, R)，双方收益均为 <strong>(2, 1)</strong>！'}</p>
      </div>
      <div class="panel">
        <span class="eyebrow">路径 B · 先删弱劣势的 D</span>
        ${staticMatrix(p13.rows, p13.cols, p13.payoffs, '路径 B（先删 D → 再删 R）', {
          activeRows: curD.activeRows,
          activeCols: curD.activeCols,
          survivors: game.weakD === 2 ? [[0, 0], [1, 0]] : []
        })}
        <div class="button-row preset-row">
          <button class="${game.weakD === 0 ? 'primary' : 'outline'}" id="weak-d-1" ${game.weakD >= 1 ? 'disabled' : ''}>${game.weakD >= 1 ? '✓ 1. 已删 D' : '1. 删去 D（被 M 弱占优）'}</button>
          <button class="${game.weakD === 1 ? 'primary' : 'outline'}" id="weak-d-2" ${game.weakD !== 1 ? 'disabled' : ''}>${game.weakD >= 2 ? '✓ 2. 已删 R' : '2. 删去 R（被 L 弱占优）'}</button>
          <button class="outline" id="weak-d-reset">重置 B</button>
        </div>
        <p class="fine">${game.weakD === 0 ? '初始：{U, M, D} × {L, R}。点击先删去被 M 弱占优的 D。' : game.weakD === 1 ? '删去 D 后剩下 {U, M} × {L, R}。此时对玩家 2，L 得 [1, 1] 弱占优 R 的 [0, 1]！' : '<strong>路径 B 终止：</strong>幸存 (U, L) 与 (M, L)，双方收益均为 <strong>(1, 1)</strong>！'}</p>
      </div>
    </div>
    ${game.weakDoneU && game.weakDoneD ? '<div class="feedback" role="status"><strong>✓ 同屏对照证明：弱劣势重复剔除依赖删除顺序！</strong><p>同一张矩阵，先删 U 得到收益 <strong>(2, 1)</strong>，先删 D 却得到收益 <strong>(1, 1)</strong>。因为删去弱劣势行动可能顺带破坏对方原本用来区分策略的唯一关键情景；而严格劣势剔除（IESDA）绝不会受顺序影响。</p></div>' : ''}
  </section>`;

  content += `<div class="mixed-checks" id="ch4-iesda-checks">
    <span>${game.p10Done ? '✓' : '○'} 完成 3×2 三步 IESDA 演练得 (M, R)</span>
    <span>${game.p12Checked && game.p12ShowNE ? '✓' : '○'} 核验 3×3 局限反例与唯一纯 NE (D, R)</span>
    <span>${game.weakDoneU && game.weakDoneD ? '✓' : '○'} 走完弱劣势路径 A (2,1) 与路径 B (1,1)</span>
  </div>`;

  $('#lesson-body').innerHTML = `<div class="mixed-lesson ch4-lesson">${content}</div>`;

  const checkDone = () => {
    if (game.p10Done && game.p12Checked && game.p12ShowNE && game.weakDoneU && game.weakDoneD) {
      complete('rat-iesda');
    }
  };

  $('#iesda-del-d').onclick = () => { game.step = 1; game.wrongHint = ''; renderRatIesda(ctx); };
  $('#iesda-del-l').onclick = () => {
    if (game.step === 0) {
      game.wrongHint = '第 1 轮还不能删 L！因为玩家 1 的 D 还在，对手选 D 时 L 得 1 > R 的 0。请先用混合策略 (1/2, 1/2, 0) 剔除 D。';
      renderRatIesda(ctx);
      return;
    }
    game.step = 2; game.wrongHint = ''; renderRatIesda(ctx);
  };
  $('#iesda-del-u').onclick = () => {
    if (game.step < 2) {
      game.wrongHint = '现在还不能删 U！因为玩家 2 的 L 还在，对手选 L 时 U 得 3 > M 的 0。请按顺序先剔除 D 和 L。';
      renderRatIesda(ctx);
      return;
    }
    game.step = 3; game.wrongHint = ''; game.p10Done = true; checkDone(); renderRatIesda(ctx);
  };
  $('#iesda-reset').onclick = () => { game.step = 0; game.wrongHint = ''; renderRatIesda(ctx); };

  $('#p12-check-dom').onclick = () => { game.p12Checked = true; checkDone(); renderRatIesda(ctx); };
  $('#p12-show-ne').onclick = () => { game.p12ShowNE = true; checkDone(); renderRatIesda(ctx); };
  $('#p12-reset').onclick = () => { game.p12Checked = false; game.p12ShowNE = false; renderRatIesda(ctx); };

  $('#weak-u-1').onclick = () => { game.weakU = 1; renderRatIesda(ctx); };
  $('#weak-u-2').onclick = () => { game.weakU = 2; game.weakDoneU = true; checkDone(); renderRatIesda(ctx); };
  $('#weak-u-reset').onclick = () => { game.weakU = 0; renderRatIesda(ctx); };

  $('#weak-d-1').onclick = () => { game.weakD = 1; renderRatIesda(ctx); };
  $('#weak-d-2').onclick = () => { game.weakD = 2; game.weakDoneD = true; checkDone(); renderRatIesda(ctx); };
  $('#weak-d-reset').onclick = () => { game.weakD = 0; renderRatIesda(ctx); };
  checkDone();
}

const beliefLevels = [
  { level: 1, eng: 'Every player is rational.', zh: '第 1 层：每位参与者都是理性的', desc: '每个人都会基于自己对他人行动的信念，选择期望收益最大的最佳应对，绝不选择严格劣势行动。' },
  { level: 2, eng: 'Every player thinks that every player is rational.', zh: '第 2 层：每个人都认为所有人是理性的', desc: '因为我知道对手也是理性的，我的信念不会把正概率放在对手的严格劣势行动上——这对应第 2 轮淘汰。' },
  { level: 3, eng: 'Every player thinks that every player thinks that every player is rational.', zh: '第 3 层：每个人都认为别人认为所有人是理性的', desc: '我知道对手也在排除我的劣势策略，因此对手的合理行动集合进一步缩小，我的信念支撑集也跟着收紧。' },
  { level: 4, eng: '… Common Knowledge of Rationality', zh: '第 ∞ 层：理性成为共同知识', desc: '无限层递推到达自我支撑的集合 Zⱼ：每个行动都能由“支撑在对方合理集合 Z₋ⱼ 上的信念”辩护。注意：不要求大家的信念彼此猜对！' }
];

const beliefQuiz = [
  {
    id: 'q1',
    prompt: '1. 相比纳什均衡，可理性化（Rationalizability）放宽了哪项假设？',
    options: [
      '允许参与者不追求期望收益最大化',
      '不要求参与者对彼此策略的信念必须正确，只需符合理性共同知识',
      '禁止参与者采用混合策略或概率信念'
    ],
    answer: 1,
    explain: '可理性化只要求信念受理性约束，不假设大家一定猜对对方真实会选什么，因此是比纳什均衡更宽泛（weaker）的解概念。'
  },
  {
    id: 'q2',
    prompt: '2. 根据 Pearce (1984) 命题，在两人有限策略博弈中，可理性化行动集合等价于什么？',
    options: [
      '纯策略纳什均衡集合',
      '重复剔除严格劣势策略（IESDA）的幸存集合',
      '重复剔除弱劣势策略的幸存集合'
    ],
    answer: 1,
    explain: 'Pearce (1984) 证明：在两人博弈中，一个行动是可理性化的，当且仅当它在严格劣势策略重复剔除（IESDA）中幸存。'
  },
  {
    id: 'q3',
    prompt: '3. 关于纳什均衡与可理性化的关系，下列哪项表述正确？',
    options: [
      '有限博弈中，任何纳什均衡里以正概率使用的行动都是可理性化的，但可理性化的结果不一定是纳什均衡',
      '所有可理性化的策略组合都一定是纳什均衡',
      '严格劣势策略只要有合适信念也可以成为可理性化行动'
    ],
    answer: 0,
    explain: '由上述引理，纳什均衡支撑集一定属于可理性化集合；反之不成立（下一节的 BoS (B, S) 就是经典反例）。'
  }
];

function relationDiagramSvg() {
  return `<svg class="br-svg ch4-diagram-svg" viewBox="0 0 640 264" role="img" aria-label="定理关系图谱：纳什均衡支撑集包含于可理性化集合，可理性化集合包含于 IESDA 幸存集；在两人博弈中可理性化与 IESDA 重合等价">
    <rect x="12" y="12" width="616" height="240" rx="8" fill="#fff6da" stroke="#bd7e30" stroke-width="2.5" />
    <rect x="30" y="28" width="580" height="208" rx="14" fill="#f7dca0" stroke="#934015" stroke-width="2.5" stroke-dasharray="7 4" />
    <text x="320" y="52" text-anchor="middle" font-size="14" font-weight="800" fill="#7a3210">IESDA 幸存集合（重复剔除严格劣势策略）</text>
    <text x="320" y="71" text-anchor="middle" font-size="12" font-weight="700" fill="#8b421c">一般博弈：Rationalizable ⊆ IESDA</text>
    <rect x="64" y="84" width="512" height="136" rx="12" fill="#e6edd0" stroke="#365d40" stroke-width="2.5" />
    <text x="320" y="108" text-anchor="middle" font-size="14" font-weight="800" fill="#2c4e35">可理性化集合（Rationalizable）</text>
    <text x="320" y="127" text-anchor="middle" font-size="12" font-weight="700" fill="#3b6344">Pearce (1984)：两人博弈中与外框完全重合（=）</text>
    <rect x="108" y="142" width="424" height="62" rx="10" fill="#ffcf77" stroke="#84400c" stroke-width="2.5" />
    <text x="320" y="168" text-anchor="middle" font-size="14" font-weight="800" fill="#542b10">纳什均衡支撑集（Nash Equilibrium）</text>
    <text x="320" y="189" text-anchor="middle" font-size="12" font-weight="700" fill="#6d431d">理性 + 信念彼此正确（Lemma：必为可理性化子集）</text>
  </svg>`;
}

function renderRatBelief(ctx) {
  const { $, $$, state, complete, story } = ctx;
  const game = state.ch4.belief;

  let content = story('★', '把视线从单次收益矩阵转向层层嵌套的信念推理：如果每个人都理性，也相信别人理性，但彼此并不保证猜对对方究竟出哪一招，哪些行动仍然站得住脚？');
  content += '<p class="mission">小任务 · 逐层点亮「理性共同知识」阶梯，研读信念与定理关系图谱，并答对全部 3 道自检题。</p>';

  const cur = beliefLevels[game.level - 1];
  content += `<section class="panel">
    <span class="eyebrow">理性共同知识的多层递推</span>
    <h3>为什么可理性化比纳什均衡更宽泛？</h3>
    <div class="mixed-tabs" role="tablist" aria-label="理性共同知识层级">
      ${beliefLevels.map(item => `<button class="outline ${item.level === game.level ? 'active-tab' : ''}" role="tab" aria-selected="${item.level === game.level}" data-belief-level="${item.level}">${game.seenLevels.has(item.level) ? '✓ ' : ''}第 ${item.level === 4 ? '∞' : item.level} 层</button>`).join('')}
    </div>
    <article class="definition-panel ch4-level-card">
      <h4>${cur.zh}</h4>
      <blockquote>${cur.eng}</blockquote>
      <p>${cur.desc}</p>
    </article>
    <div class="feedback" role="status">
      <strong>核心区别：</strong>可理性化<strong>不假设参与者的信念一定正确</strong>（beliefs are not assumed to be correct），只要求信念受理性共同知识约束。因此它的解集更大、约束更弱（weaker than Nash equilibrium）。
    </div>
  </section>`;

  content += `<section class="ch4-defs">
    <div class="theorem-box">
      <h4>Definition · 信念（Belief）</h4>
      <p>参与者 <span class="math">i</span> 关于其他参与者策略的<strong>信念（belief）</strong>，是对手策略组合空间 <span class="math">A<sub>−i</sub> = ×<sub>j∈N\\{i}</sub> A<sub>j</sub></span> 上的一个<strong>概率测度</strong>（probability measure）<span class="math">μ<sub>i</sub></span>。</p>
    </div>
    <div class="theorem-box lemma-box">
      <h4>Definition · 可理性化行动（Rationalizable Action）</h4>
      <p>在策略博弈 <span class="math">⟨N, (A<sub>i</sub>), (u<sub>i</sub>)⟩</span> 中，行动 <span class="math">a<sub>i</sub> ∈ A<sub>i</sub></span> 是<strong>可理性化的</strong>，如果对每位参与者 <span class="math">j ∈ N</span> 存在子集 <span class="math">Z<sub>j</sub> ⊆ A<sub>j</sub></span>，使得：</p>
      <ul class="mixed-list ch4-box-list">
        <li><span class="math">a<sub>i</sub> ∈ Z<sub>i</sub></span>；</li>
        <li>对每个 <span class="math">a<sub>j</sub> ∈ Z<sub>j</sub></span>，都存在参与者 <span class="math">j</span> 的一个信念 <span class="math">μ<sub>j</sub>(a<sub>j</sub>)</span>，其支撑集 <span class="math">supp(μ<sub>j</sub>(a<sub>j</sub>)) ⊆ Z<sub>−j</sub></span>，且 <span class="math">a<sub>j</sub></span> 是对 <span class="math">μ<sub>j</sub>(a<sub>j</sub>)</span> 的<strong>最佳应对</strong>。</li>
      </ul>
    </div>
  </section>`;

  content += `<section class="mixed-lab">
    <h3>定理关系图谱：纳什均衡、可理性化与 IESDA</h3>
    ${relationDiagramSvg()}
    <div class="ch4-branch-grid">
      <div class="theorem-box">
        <h4>Lemma · 纳什均衡与可理性化</h4>
        <p>有限策略博弈中，在任意纳什均衡里以<strong>正概率</strong>被参与者使用的每一个行动，都是<strong>可理性化的</strong>。</p>
      </div>
      <div class="theorem-box lemma-box">
        <h4>Proposition · Pearce (1984) 两人等价命题</h4>
        <p>在<strong>两人策略博弈</strong>中，<strong>可理性化（Rationalizability）</strong>与<strong>严格劣势策略的重复剔除（IESDA）</strong>完全等价！</p>
      </div>
    </div>
  </section>`;

  const correctCount = beliefQuiz.filter(q => game.answers[q.id] === q.answer).length;
  content += `<section class="mixed-lab">
    <h3>概念自检（答对 3 / 3 题完成本节）</h3>
    <div class="ch4-quiz-list">
      ${beliefQuiz.map(q => {
        const picked = game.answers[q.id];
        const isCorrect = picked === q.answer;
        return `<div class="panel ch4-quiz-item">
          <p class="ch4-quiz-q"><strong>${q.prompt}</strong></p>
          <div class="quiz-options">
            ${q.options.map((opt, idx) => `<button class="choice ${picked === idx ? (idx === q.answer ? 'correct' : 'incorrect') : ''}" data-quiz-id="${q.id}" data-quiz-idx="${idx}">${['A', 'B', 'C'][idx]}. ${opt}</button>`).join('')}
          </div>
          ${picked !== undefined ? `<div class="feedback ${isCorrect ? '' : 'warn'}" role="status"><strong>${isCorrect ? '✓ 回答正确！' : '再想一想：'}</strong> ${q.explain}</div>` : ''}
        </div>`;
      }).join('')}
    </div>
    <div class="mixed-checks">
      <span>${game.seenLevels.size === beliefLevels.length ? '✓' : '○'} 已浏览理性共同知识递推（${game.seenLevels.size} / 4 层）</span>
      <span>${correctCount === beliefQuiz.length ? '✓' : '○'} 概念自检答对（${correctCount} / 3 题）</span>
    </div>
  </section>`;

  $('#lesson-body').innerHTML = `<div class="mixed-lesson ch4-lesson">${content}</div>`;

  const checkDone = () => {
    const ok = beliefQuiz.filter(q => game.answers[q.id] === q.answer).length === beliefQuiz.length;
    if (game.seenLevels.size === beliefLevels.length && ok) complete('rat-belief');
  };

  $$('[data-belief-level]').forEach(btn => btn.onclick = () => {
    game.level = Number(btn.dataset.beliefLevel);
    game.seenLevels.add(game.level);
    checkDone();
    renderRatBelief(ctx);
  });
  $$('[data-quiz-id]').forEach(btn => btn.onclick = () => {
    game.answers[btn.dataset.quizId] = Number(btn.dataset.quizIdx);
    checkDone();
    renderRatBelief(ctx);
  });
  checkDone();
}

function renderRatBos(ctx) {
  const { $, state, complete, story, control, number } = ctx;
  const game = state.ch4.bos;
  const labels = ['Bach', 'Stravinsky'];
  const cournot = cournotIesdaBounds(12, 0, 5);

  let content = story('♫', '回到经典的 Bach 与 Stravinsky 博弈：在第二、三章中，(Bach, Stravinsky) 双方都得 0 分，绝不是纳什均衡——但它为什么却是一个可理性化的结果？亲手构造双方的“错位信念”吧！');
  content += '<p class="mission">小任务 · 在信念构造实验中验证 (Bach, Stravinsky) 可理性化但非纳什均衡，并确认阅读拓展手记卡。</p>';

  content += `<div class="game-columns">
    <div class="game-board">
      <div id="ch4-bos-matrix"></div>
      <div class="matrix-legend"><span class="player-blue">玩家 1 偏爱 Bach</span><span class="player-orange">玩家 2 偏爱 Stravinsky</span></div>
      <div class="panel ch4-bos-summary">
        <span class="eyebrow">BoS 的三类解对照</span>
        <ul class="mixed-list">
          <li><strong>纯策略纳什均衡</strong>：(B, B) 与 (S, S)</li>
          <li><strong>非退化混合均衡</strong>：((2/3, 1/3), (1/3, 2/3))</li>
          <li><strong>可理性化行动集</strong>：Z₁ = {B, S}，Z₂ = {B, S}（因此 <strong>(B, S) 也是可理性化的</strong>，尽管它不是纳什均衡！）</li>
        </ul>
      </div>
    </div>
    <div class="panel">
      <h3>「错位合理性」信念构造实验</h3>
      <p class="fine">分别设定两位玩家内心对彼此的信念（不要求猜对对方！），观察双方各自的最佳应对组合成什么结果。</p>
      ${control('ch4-bos-mu1', '玩家 1 的信念 μ₁(B)：认为玩家 2 去 Bach 的概率', 0, 1, game.mu1, '', .05)}
      ${control('ch4-bos-mu2', '玩家 2 的信念 μ₂(B)：认为玩家 1 去 Bach 的概率', 0, 1, game.mu2, '', .05)}
      <div class="button-row preset-row">
        <button class="primary" id="ch4-bos-mismatch">构造 (B, S) 错位信念 (μ₁=1, μ₂=0)</button>
        <button class="outline" id="ch4-bos-ne-bb">一致信念 (μ₁=1, μ₂=1)</button>
        <button class="outline" id="ch4-bos-ne-mix">混合均衡信念 (1/3, 2/3)</button>
      </div>
      <div id="ch4-bos-result"></div>
    </div>
  </div>`;

  content += `<section class="mixed-lab">
    <h3>理论边界与拓展手记卡</h3>
    <div class="ch4-ext-grid">
      <article class="panel">
        <span class="eyebrow">拓展 1 · 多人博弈中的包含关系</span>
        <h4>可理性化 ⊆ IESDA 幸存集</h4>
        <p class="fine">一般而言，可理性化策略集合包含于严格劣势策略重复剔除（IESDA）的幸存集合之中。在<strong>两人博弈</strong>中二者完全相等（Pearce 1984）；但在<strong>三人及以上博弈</strong>中，若要求参与者对其他多位对手的信念相互独立（乘积分布），可理性化集合可能严格小于 IESDA 幸存集。</p>
      </article>
      <article class="panel">
        <span class="eyebrow">拓展 2 · 古诺竞争中的重复剔除</span>
        <h4>Cournot Competition 产量区间收敛</h4>
        <p class="fine">双寡头市场 <span class="math">P = 12 − (q<sub>1</sub> + q<sub>2</sub>)</span>（成本 c = 0），最优产量反应为 <span class="math">BR(q<sub>−i</sub>) = (12 − q<sub>−i</sub>)/2</span>。即使不知道均衡，反复剔除严格劣势产量也会把合理区间步步收紧并收敛到唯一古诺均衡 <span class="math">q* = 4</span>：</p>
        <table class="compare-table ch4-mini-table"><thead><tr><th>剔除轮次</th><th>幸存产量区间</th></tr></thead><tbody>
          ${cournot.bounds.map(b => `<tr><td>第 ${b.round} 轮</td><td>[${number(b.low)}, ${number(b.high)}]</td></tr>`).join('')}
        </tbody></table>
      </article>
      <article class="panel">
        <span class="eyebrow">拓展 3 · 概率与统计</span>
        <h4>信念即概率测度</h4>
        <p class="fine">可理性化把“猜测对手”形式化为对手策略空间上的概率分布 <span class="math">μ<sub>i</sub></span>，用期望效用衡量决策质量；与统计决策论、贝叶斯推断一脉相承，也是后续第五章研究“知识与信息”的数学桥梁。</p>
      </article>
      <article class="panel">
        <span class="eyebrow">拓展 4 · 机器学习与人工智能</span>
        <h4>策略剪枝与多智能体推理</h4>
        <p class="fine">在多智能体强化学习（MARL）与博弈求解器中，先做严格劣势策略剔除（IESDA）能显著压缩动作空间；而围绕“对手建模（Opponent Modeling）”与迭代最佳应对的算法，正呼应了可理性化中的信念推理框架。</p>
      </article>
    </div>
    <div class="button-row">
      <button class="primary" id="ch4-bos-ext-read" ${game.extensionsRead ? 'disabled' : ''}>${game.extensionsRead ? '✓ 已读完第四章拓展手记' : '我已读完本章拓展总结'}</button>
    </div>
  </section>`;

  content += '<div class="mixed-checks" id="ch4-bos-checks"></div>';

  $('#lesson-body').innerHTML = `<div class="mixed-lesson ch4-lesson">${content}</div>`;

  const updateChecks = () => {
    $('#ch4-bos-checks').innerHTML = `<span>${game.verifiedBS ? '✓' : '○'} 构造错位信念并验证 (Bach, Stravinsky) 可理性化但非纳什均衡</span><span>${game.extensionsRead ? '✓' : '○'} 阅读并确认第四章拓展手记卡</span>`;
    if (game.verifiedBS && game.extensionsRead) complete('rat-bos');
  };

  const updateBos = () => {
    const res = evaluateBosBelief(game.mu1, game.mu2);
    $('#ch4-bos-mu1-value').textContent = formatFrac(game.mu1, number);
    $('#ch4-bos-mu2-value').textContent = formatFrac(game.mu2, number);
    const highlights = [];
    if (res.supportsBB) highlights.push([0, 0]);
    if (res.supportsBS) highlights.push([0, 1]);
    if (res.supportsSB) highlights.push([1, 0]);
    if (res.supportsSS) highlights.push([1, 1]);
    const badges = {};
    if (res.supportsBS) badges['0,1'] = '可理性化 · 非 NE';
    if (res.supportsSB) badges['1,0'] = '可理性化 · 非 NE';
    if (res.supportsBB) badges['0,0'] = '纯策略 NE';
    if (res.supportsSS) badges['1,1'] = '纯策略 NE';
    $('#ch4-bos-matrix').innerHTML = staticMatrix(labels, labels, matrices.bos, 'BoS 收益矩阵（高亮当前信念支撑的最佳应对组合）', {
      highlights,
      survivors: [[0, 0], [1, 1]],
      badges
    });

    if (res.supportsBS) game.verifiedBS = true;
    const feedbackClass = res.supportsBS ? '' : 'warn';
    let headline = '调整信念，观察双方各自的最佳应对';
    let explain = '';
    if (res.supportsBS && !res.supportsBB && !res.supportsSS) {
      headline = '✓ 成功验证：(Bach, Stravinsky) 是可理性化的，但不是纳什均衡！';
      explain = `玩家 1 认为玩家 2 大概率去 Bach（μ₁(B) = ${formatFrac(game.mu1, number)} ≥ 1/3），因此选 <strong>Bach</strong> 是最佳应对（${number(res.player1.bach)} ≥ ${number(res.player1.stravinsky)}）；同时玩家 2 认为玩家 1 大概率去 Stravinsky（μ₂(B) = ${formatFrac(game.mu2, number)} ≤ 2/3），因此选 <strong>Stravinsky</strong> 是最佳应对（${number(res.player2.stravinsky)} ≥ ${number(res.player2.bach)}）。两人都完全理性，且各自的信念都支撑在 Z = {B, S} 上——只因彼此猜错了对方，最终落在了收益 (0, 0) 的非纳什均衡格！`;
    } else if (res.supportsBS) {
      headline = '✓ 处于无差异边界：所有 4 种组合（含 (Bach, Stravinsky)）均被信念支撑！';
      explain = '当 μ₁(B) = 1/3 且 μ₂(B) = 2/3 时，双方对 Bach 和 Stravinsky 完全无差异，对应非退化混合均衡 ((2/3,1/3),(1/3,2/3))；它也说明 B 和 S 都在均衡支撑集中，因而都是可理性化行动，组合 (B, S) 同样可理性化！';
    } else if (res.supportsSB) {
      headline = '构造出了另一组错位组合 (Stravinsky, Bach)！';
      explain = '这同样是可理性化但非纳什均衡的错位结果。试试点击「构造 (B, S) 错位信念」，直接验证经典的 (Bach, Stravinsky) 案例。';
    } else {
      headline = `双方信念一致：落在了纯策略纳什均衡 ${res.supportsBB ? '(Bach, Bach)' : '(Stravinsky, Stravinsky)'}`;
      explain = '当双方恰好猜对对方时，可理性化就收束到了纳什均衡。试试把 μ₁(B) 调高（≥ 1/3）同时把 μ₂(B) 调低（≤ 2/3），体验「错位合理性」！';
    }

    $('#ch4-bos-result').innerHTML = `<table class="compare-table"><thead><tr><th>参与者</th><th>当前信念</th><th>选 Bach 期望</th><th>选 Stravinsky 期望</th><th>理性最佳应对</th></tr></thead><tbody>
      <tr><td>玩家 1</td><td>μ₁(B) = ${formatFrac(game.mu1, number)}</td><td>${number(res.player1.bach)}</td><td>${number(res.player1.stravinsky)}</td><td><strong>${res.player1.best.join(' / ')}</strong></td></tr>
      <tr><td>玩家 2</td><td>μ₂(B) = ${formatFrac(game.mu2, number)}</td><td>${number(res.player2.bach)}</td><td>${number(res.player2.stravinsky)}</td><td><strong>${res.player2.best.join(' / ')}</strong></td></tr>
    </tbody></table>
    <div class="feedback ${feedbackClass}" role="status"><strong>${headline}</strong><p>${explain}</p></div>`;
    updateChecks();
  };

  $('#ch4-bos-mu1').oninput = e => { game.mu1 = Number(e.target.value); updateBos(); };
  $('#ch4-bos-mu2').oninput = e => { game.mu2 = Number(e.target.value); updateBos(); };
  const setBelief = (m1, m2) => {
    game.mu1 = m1;
    game.mu2 = m2;
    $('#ch4-bos-mu1').value = m1;
    $('#ch4-bos-mu2').value = m2;
    updateBos();
  };
  $('#ch4-bos-mismatch').onclick = () => setBelief(1, 0);
  $('#ch4-bos-ne-bb').onclick = () => setBelief(1, 1);
  $('#ch4-bos-ne-mix').onclick = () => setBelief(1 / 3, 2 / 3);
  $('#ch4-bos-ext-read').onclick = () => { game.extensionsRead = true; renderRatBos(ctx); };
  updateBos();
}
