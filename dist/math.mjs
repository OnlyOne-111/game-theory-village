export const matrices = {
  nash: [[[2, 2], [0, 0]], [[0, 0], [1, 1]]],
  bos: [[[2, 1], [0, 0]], [[0, 0], [1, 2]]],
  dilemma: [[[3, 3], [0, 4]], [[4, 0], [1, 1]]]
};

export function inspectProfile(matrix, row, column) {
  const payoff = matrix[row][column];
  const alternative1 = matrix[1 - row][column][0];
  const alternative2 = matrix[row][1 - column][1];
  return { payoff, alternative1, alternative2, equilibrium: alternative1 <= payoff[0] && alternative2 <= payoff[1] };
}

// Actions use zero-based bench indices; player 1 always owns the row/payoff[0].
export function benchProfile(role, playerAction, systemAction) {
  const [row, column] = role === 0 ? [playerAction, systemAction] : [systemAction, playerAction];
  return matrixProfile(matrices.nash, row, column);
}

export function matrixProfile(matrix, row, column) {
  const result = inspectProfile(matrix, row, column);
  return { row, column, ...result, payoff: [...result.payoff] };
}

export function deviateProfile(matrix, original, player) {
  return matrixProfile(matrix, player === 0 ? 1 - original.row : original.row,
    player === 1 ? 1 - original.column : original.column);
}

export function mixedBos(p, q) {
  return { player1Bach: 2 * q, player1Stravinsky: 1 - q, player2Bach: p, player2Stravinsky: 2 * (1 - p) };
}

export const mixedLabMatrix = [[[1, -1], [-1, 1]], [[-1, 1], [1, -1]]];

export function bestResponseSet(payoffFirst, payoffSecond, eps = 1e-9) {
  if (payoffFirst > payoffSecond + eps) return { kind: 'one', set: '{1}' };
  if (payoffSecond > payoffFirst + eps) return { kind: 'zero', set: '{0}' };
  return { kind: 'all', set: '[0, 1]' };
}

export function inspectMixed2x2(matrix, p, q, eps = 1e-9) {
  const joint = [
    [p * q, p * (1 - q)],
    [(1 - p) * q, (1 - p) * (1 - q)]
  ];
  const u1First = q * matrix[0][0][0] + (1 - q) * matrix[0][1][0];
  const u1Second = q * matrix[1][0][0] + (1 - q) * matrix[1][1][0];
  const u1Expected = p * u1First + (1 - p) * u1Second;
  const u1Best = Math.max(u1First, u1Second);
  const p1Support = [];
  if (p > eps) p1Support.push(0);
  if (1 - p > eps) p1Support.push(1);
  const p1BestResponse = Math.abs(u1Expected - u1Best) <= eps;

  const u2First = p * matrix[0][0][1] + (1 - p) * matrix[1][0][1];
  const u2Second = p * matrix[0][1][1] + (1 - p) * matrix[1][1][1];
  const u2Expected = q * u2First + (1 - q) * u2Second;
  const u2Best = Math.max(u2First, u2Second);
  const p2Support = [];
  if (q > eps) p2Support.push(0);
  if (1 - q > eps) p2Support.push(1);
  const p2BestResponse = Math.abs(u2Expected - u2Best) <= eps;

  return {
    p,
    q,
    joint,
    player1: {
      pure: [u1First, u1Second],
      expected: u1Expected,
      best: u1Best,
      support: p1Support,
      bestResponse: p1BestResponse,
      bestResponseSet: bestResponseSet(u1First, u1Second, eps)
    },
    player2: {
      pure: [u2First, u2Second],
      expected: u2Expected,
      best: u2Best,
      support: p2Support,
      bestResponse: p2BestResponse,
      bestResponseSet: bestResponseSet(u2First, u2Second, eps)
    },
    equilibrium: p1BestResponse && p2BestResponse,
    nonDegenerate: p1Support.length === 2 && p2Support.length === 2
  };
}

export function bosBestResponse(opponentProb, player, eps = 1e-9) {
  const threshold = player === 0 ? 1 / 3 : 2 / 3;
  if (opponentProb < threshold - eps) return { kind: 'zero', set: '{0}' };
  if (opponentProb > threshold + eps) return { kind: 'one', set: '{1}' };
  return { kind: 'all', set: '[0, 1]' };
}

export function mixedDilemma(p, q, eps = 1e-9) {
  const result = inspectMixed2x2(matrices.dilemma, p, q, eps);
  return {
    ...result,
    player1Gap: result.player1.pure[1] - result.player1.pure[0],
    player2Gap: result.player2.pure[1] - result.player2.pure[0]
  };
}

export function bertrand(p1, p2, cost = 4, demand = 100, reservation = 20) {
  if (Math.min(p1, p2) > reservation) return { quantities: [0, 0], profits: [0, 0] };
  const quantities = p1 === p2 ? [demand / 2, demand / 2] : p1 < p2 ? [demand, 0] : [0, demand];
  return { quantities, profits: quantities.map((quantity, i) => quantity * ([p1, p2][i] - cost)) };
}

export function attrition(t1, t2, value = 10, costRate = 1) {
  const duration = Math.min(t1, t2);
  const cost = duration * costRate;
  const rewards = t1 === t2 ? [value / 2, value / 2] : t1 > t2 ? [value, 0] : [0, value];
  return { duration, cost, profits: rewards.map(reward => reward - cost), winner: t1 === t2 ? null : t1 > t2 ? 0 : 1 };
}

export function auction(bids, value, format, tieDraw = Math.random()) {
  const highest = Math.max(...bids);
  const tied = bids.map((bid, i) => bid === highest ? i : -1).filter(i => i >= 0);
  const winner = tied[Math.min(tied.length - 1, Math.floor(tieDraw * tied.length))];
  const sorted = [...bids].sort((a, b) => b - a);
  const price = format === 'first' ? highest : sorted[1];
  return { winner, price, paid: winner === 0 ? price : 0, profit: winner === 0 ? value - price : 0, tied: tied.length > 1 };
}

export function expectedAuctionProfit(bid, highestOtherBid, value, format, tiedOpponents = 1) {
  if (bid < highestOtherBid) return 0;
  const winningProfit = value - (format === 'first' ? bid : highestOtherBid);
  return bid === highestOtherBid ? winningProfit / (tiedOpponents + 1) : winningProfit;
}

// Chapter 4 (Rationalizability) verified matrices from 4_Rationalizability.pdf.
export const ch4Matrices = {
  p6: {
    rows: ['U', 'M', 'D'],
    cols: ['L', 'R'],
    payoffs: [
      [[2, 0], [-1, 0]],
      [[0, 0], [0, 0]],
      [[-1, 0], [2, 0]]
    ]
  },
  p7: {
    rows: ['Y', 'N'],
    cols: ['Y', 'N'],
    payoffs: [
      [[1, 1], [0, 1]],
      [[1, 0], [0, 0]]
    ]
  },
  p8: {
    rows: ['U', 'M', 'D'],
    cols: ['L', 'R'],
    payoffs: [
      [[1, 3], [-2, 0]],
      [[-2, 0], [1, 3]],
      [[0, 1], [0, 1]]
    ]
  },
  p10: {
    rows: ['U', 'M', 'D'],
    cols: ['L', 'R'],
    payoffs: [
      [[3, 0], [0, 1]],
      [[0, 0], [3, 1]],
      [[1, 1], [1, 0]]
    ]
  },
  p12: {
    rows: ['U', 'M', 'D'],
    cols: ['L', 'M', 'R'],
    payoffs: [
      [[1, -2], [-2, 1], [0, 0]],
      [[-2, 1], [1, -2], [0, 0]],
      [[0, 0], [0, 0], [1, 1]]
    ]
  },
  p13: {
    rows: ['U', 'M', 'D'],
    cols: ['L', 'R'],
    payoffs: [
      [[1, 1], [0, 0]],
      [[1, 1], [2, 1]],
      [[0, 0], [2, 1]]
    ]
  }
};

export function mixedRowPayoffs(payoffs, weights, colIndices = null) {
  const cols = colIndices || payoffs[0].map((_, c) => c);
  return cols.map(c => weights.reduce((sum, w, r) => sum + w * payoffs[r][c][0], 0));
}

export function mixedColPayoffs(payoffs, weights, rowIndices = null) {
  const rows = rowIndices || payoffs.map((_, r) => r);
  return rows.map(r => weights.reduce((sum, w, c) => sum + w * payoffs[r][c][1], 0));
}

export function compareDominance(challengerPayoffs, targetPayoffs, eps = 1e-9) {
  const diffs = challengerPayoffs.map((val, i) => val - targetPayoffs[i]);
  const allGreater = diffs.every(d => d > eps);
  const allGreaterOrEqual = diffs.every(d => d >= -eps);
  const someGreater = diffs.some(d => d > eps);
  return {
    diffs,
    allGreater,
    allGreaterOrEqual,
    someGreater,
    strictlyDominates: allGreater,
    weaklyDominates: allGreaterOrEqual && someGreater
  };
}

export function pureNashEquilibria(payoffs, eps = 1e-9) {
  const result = [];
  for (let r = 0; r < payoffs.length; r++) {
    for (let c = 0; c < payoffs[r].length; c++) {
      const bestRow = Math.max(...payoffs.map(row => row[c][0]));
      const bestCol = Math.max(...payoffs[r].map(cell => cell[1]));
      if (payoffs[r][c][0] >= bestRow - eps && payoffs[r][c][1] >= bestCol - eps) {
        result.push([r, c]);
      }
    }
  }
  return result;
}

export function isStrictlyBestResponseToSomePure(payoffs, player, actionIndex, activeRows = null, activeCols = null, eps = 1e-9) {
  const rows = activeRows || payoffs.map((_, r) => r);
  const cols = activeCols || payoffs[0].map((_, c) => c);
  if (player === 0) {
    return cols.some(c => rows.every(r => r === actionIndex || payoffs[actionIndex][c][0] > payoffs[r][c][0] + eps));
  }
  return rows.some(r => cols.every(c => c === actionIndex || payoffs[r][actionIndex][1] > payoffs[r][c][1] + eps));
}

export function evaluateP6Mix(p, eps = 1e-9) {
  const mix = mixedRowPayoffs(ch4Matrices.p6.payoffs, [p, 0, 1 - p]);
  const pureM = mixedRowPayoffs(ch4Matrices.p6.payoffs, [0, 1, 0]);
  return { p, weights: [p, 0, 1 - p], mixPayoffs: mix, targetPayoffs: pureM, ...compareDominance(mix, pureM, eps) };
}

export function evaluateP8Mix(p, eps = 1e-9) {
  const pureD = mixedRowPayoffs(ch4Matrices.p8.payoffs, [0, 0, 1]);
  const mix = mixedRowPayoffs(ch4Matrices.p8.payoffs, [p, 1 - p, 0]);
  return { p, weights: [p, 1 - p, 0], challengerPayoffs: pureD, mixPayoffs: mix, ...compareDominance(pureD, mix, eps) };
}

export function evaluateIesdaP10() {
  const { payoffs } = ch4Matrices.p10;
  const round1 = compareDominance(
    mixedRowPayoffs(payoffs, [.5, .5, 0], [0, 1]),
    mixedRowPayoffs(payoffs, [0, 0, 1], [0, 1])
  );
  const round2 = compareDominance(
    mixedColPayoffs(payoffs, [0, 1], [0, 1]),
    mixedColPayoffs(payoffs, [1, 0], [0, 1])
  );
  const round3 = compareDominance(
    mixedRowPayoffs(payoffs, [0, 1, 0], [1]),
    mixedRowPayoffs(payoffs, [1, 0, 0], [1])
  );
  return {
    steps: [
      { round: 0, activeRows: [0, 1, 2], activeCols: [0, 1], eliminated: null },
      { round: 1, activeRows: [0, 1], activeCols: [0, 1], eliminated: { player: 0, index: 2, label: 'D' }, witness: round1 },
      { round: 2, activeRows: [0, 1], activeCols: [1], eliminated: { player: 1, index: 0, label: 'L' }, witness: round2 },
      { round: 3, activeRows: [1], activeCols: [1], eliminated: { player: 0, index: 0, label: 'U' }, witness: round3 }
    ],
    survivor: [1, 1],
    survivorPayoff: payoffs[1][1]
  };
}

export function inspectP12Limitation() {
  const { payoffs } = ch4Matrices.p12;
  const rowsProtected = [0, 1, 2].map(r => isStrictlyBestResponseToSomePure(payoffs, 0, r));
  const colsProtected = [0, 1, 2].map(c => isStrictlyBestResponseToSomePure(payoffs, 1, c));
  return {
    pureNE: pureNashEquilibria(payoffs),
    rowsProtected,
    colsProtected,
    anyDominated: !(rowsProtected.every(Boolean) && colsProtected.every(Boolean))
  };
}

export function evaluateWeakOrderP13(path) {
  const { payoffs } = ch4Matrices.p13;
  if (path === 'U') {
    const step1 = compareDominance(
      mixedRowPayoffs(payoffs, [0, 1, 0], [0, 1]),
      mixedRowPayoffs(payoffs, [1, 0, 0], [0, 1])
    );
    const step2 = compareDominance(
      mixedColPayoffs(payoffs, [0, 1], [1, 2]),
      mixedColPayoffs(payoffs, [1, 0], [1, 2])
    );
    return {
      path: 'U',
      steps: [
        { activeRows: [0, 1, 2], activeCols: [0, 1] },
        { activeRows: [1, 2], activeCols: [0, 1], eliminated: 'U', witness: step1 },
        { activeRows: [1, 2], activeCols: [1], eliminated: 'L', witness: step2 }
      ],
      survivingOutcomes: [[1, 1], [2, 1]],
      payoff: payoffs[1][1]
    };
  }
  const step1 = compareDominance(
    mixedRowPayoffs(payoffs, [0, 1, 0], [0, 1]),
    mixedRowPayoffs(payoffs, [0, 0, 1], [0, 1])
  );
  const step2 = compareDominance(
    mixedColPayoffs(payoffs, [1, 0], [0, 1]),
    mixedColPayoffs(payoffs, [0, 1], [0, 1])
  );
  return {
    path: 'D',
    steps: [
      { activeRows: [0, 1, 2], activeCols: [0, 1] },
      { activeRows: [0, 1], activeCols: [0, 1], eliminated: 'D', witness: step1 },
      { activeRows: [0, 1], activeCols: [0], eliminated: 'R', witness: step2 }
    ],
    survivingOutcomes: [[0, 0], [1, 0]],
    payoff: payoffs[0][0]
  };
}

export function evaluateBosBelief(beliefP1Bach, beliefP2Bach, eps = 1e-9) {
  const u1Bach = 2 * beliefP1Bach;
  const u1Strav = 1 - beliefP1Bach;
  const u1Max = Math.max(u1Bach, u1Strav);
  const p1Best = [];
  if (u1Bach >= u1Max - eps) p1Best.push('Bach');
  if (u1Strav >= u1Max - eps) p1Best.push('Stravinsky');

  const u2Bach = beliefP2Bach;
  const u2Strav = 2 * (1 - beliefP2Bach);
  const u2Max = Math.max(u2Bach, u2Strav);
  const p2Best = [];
  if (u2Bach >= u2Max - eps) p2Best.push('Bach');
  if (u2Strav >= u2Max - eps) p2Best.push('Stravinsky');

  return {
    beliefP1Bach,
    beliefP2Bach,
    player1: { bach: u1Bach, stravinsky: u1Strav, best: p1Best },
    player2: { bach: u2Bach, stravinsky: u2Strav, best: p2Best },
    supportsBS: p1Best.includes('Bach') && p2Best.includes('Stravinsky'),
    supportsSB: p1Best.includes('Stravinsky') && p2Best.includes('Bach'),
    supportsBB: p1Best.includes('Bach') && p2Best.includes('Bach'),
    supportsSS: p1Best.includes('Stravinsky') && p2Best.includes('Stravinsky')
  };
}

export function cournotIesdaBounds(a = 12, c = 0, rounds = 5) {
  const span = a - c;
  const bounds = [{ round: 0, low: 0, high: span }];
  for (let t = 1; t <= rounds; t++) {
    const prev = bounds[t - 1];
    bounds.push({
      round: t,
      low: Math.max(0, (span - prev.high) / 2),
      high: (span - prev.low) / 2
    });
  }
  return { equilibrium: span / 3, bounds };
}

// Chapter 5 (Knowledge) pure set-theoretic & epistemic logic computations.
export function simulateHatPuzzle(n, k) {
  const rounds = [];
  for (let t = 1; t < k; t++) {
    rounds.push({
      round: t,
      redRaised: 0,
      blackRaised: 0,
      totalRaised: 0,
      lowerBoundBefore: t,
      lowerBoundAfter: t + 1,
      allDone: false
    });
  }
  rounds.push({
    round: k,
    redRaised: k,
    blackRaised: 0,
    totalRaised: k,
    lowerBoundBefore: k,
    lowerBoundAfter: k,
    allDone: k === n
  });
  if (k < n) {
    rounds.push({
      round: k + 1,
      redRaised: 0,
      blackRaised: n - k,
      totalRaised: n - k,
      lowerBoundBefore: k,
      lowerBoundAfter: k,
      allDone: true
    });
  }
  return {
    n,
    k,
    redSeesRed: k - 1,
    blackSeesRed: k < n ? k : null,
    redRaiseRound: k,
    blackRaiseRound: k < n ? k + 1 : null,
    allRaisedRound: k < n ? k + 1 : k,
    rounds
  };
}

export function hatStates(n = 3) {
  const list = [];
  const total = 1 << n;
  for (let mask = 1; mask < total; mask++) {
    let s = '';
    for (let i = 0; i < n; i++) s += (mask & (1 << (n - 1 - i))) ? 'R' : 'B';
    list.push(s);
  }
  // Order by red count ascending (F^1, F^2, ..., all-R) for intuitive display.
  const redCount = s => [...s].filter(ch => ch === 'R').length;
  return list.sort((a, b) => redCount(a) - redCount(b) || b.localeCompare(a));
}

export function hatInitialPartition(n, playerIndex) {
  const states = hatStates(n);
  const byObs = new Map();
  for (const state of states) {
    const obs = state.slice(0, playerIndex) + '_' + state.slice(playerIndex + 1);
    if (!byObs.has(obs)) byObs.set(obs, []);
    byObs.get(obs).push(state);
  }
  const map = {};
  const blocks = [...byObs.values()];
  for (const block of blocks) {
    for (const state of block) map[state] = [...block];
  }
  return { states, map, blocks };
}

export function checkPartitionalAxioms(states, partitionMap) {
  let p1 = true;
  let p2 = true;
  for (const w of states) {
    const cell = partitionMap[w];
    if (!Array.isArray(cell) || !cell.includes(w)) p1 = false;
    const key = [...(cell || [])].sort().join('|');
    for (const wp of cell || []) {
      const otherKey = [...(partitionMap[wp] || [])].sort().join('|');
      if (otherKey !== key) p2 = false;
    }
  }
  return { p1, p2, partitional: p1 && p2 };
}

export function knowledgeOperator(states, partitionMap, event) {
  const eventSet = new Set(event);
  return states.filter(w => {
    const cell = partitionMap[w];
    return Array.isArray(cell) && cell.length > 0 && cell.every(item => eventSet.has(item));
  });
}

export function verifyKnowledgeProperties(states, partitionMap, eventE, eventF) {
  const setEqual = (a, b) => a.length === b.length && a.every((v, i) => v === b[i]);
  const kOmega = knowledgeOperator(states, partitionMap, states);
  const k1Holds = setEqual(kOmega, states);

  const fSet = new Set(eventF);
  const eSubsetF = eventE.every(item => fSet.has(item));
  const kE = knowledgeOperator(states, partitionMap, eventE);
  const kF = knowledgeOperator(states, partitionMap, eventF);
  const kFSet = new Set(kF);
  const kESubsetKF = kE.every(item => kFSet.has(item));

  const eInterF = states.filter(w => eventE.includes(w) && fSet.has(w));
  const kEInterKF = states.filter(w => kE.includes(w) && kFSet.has(w));
  const kOfInter = knowledgeOperator(states, partitionMap, eInterF);
  const k3Holds = setEqual(kEInterKF, kOfInter);

  return {
    kOmega,
    k1Holds,
    eSubsetF,
    kE,
    kF,
    k2Holds: !eSubsetF || kESubsetKF,
    eInterF,
    kEInterKF,
    kOfInter,
    k3Holds
  };
}

export function hatContractionStages(n = 3) {
  const all = hatStates(n);
  const redCount = s => [...s].filter(ch => ch === 'R').length;
  const initialMaps = Array.from({ length: n }, (_, i) => hatInitialPartition(n, i).map);
  const stages = [];
  let remaining = [...all];
  for (let stage = 1; stage <= n; stage++) {
    const remSet = new Set(remaining);
    const partitions = initialMaps.map(baseMap => {
      const m = {};
      for (const state of remaining) m[state] = baseMap[state].filter(x => remSet.has(x));
      return m;
    });
    const eliminated = remaining.filter(state => redCount(state) === stage);
    const whoKnows = {};
    for (const state of remaining) {
      whoKnows[state] = partitions.map((m, i) => {
        const colors = new Set(m[state].map(s => s[i]));
        return colors.size === 1;
      });
    }
    stages.push({ stage, remaining: [...remaining], partitions, eliminated, whoKnows });
    const elimSet = new Set(eliminated);
    remaining = remaining.filter(state => !elimSet.has(state));
  }
  return stages;
}

export const diceKnowledgeModel = (() => {
  const states = [1, 2, 3, 4, 5, 6];
  const p1Blocks = [[1, 2], [3, 4, 5], [6]];
  const p2Blocks = [[1], [2, 3, 4], [5], [6]];
  const toMap = blocks => {
    const map = {};
    for (const block of blocks) for (const w of block) map[w] = [...block];
    return map;
  };
  return { states, p1Blocks, p2Blocks, p1Map: toMap(p1Blocks), p2Map: toMap(p2Blocks) };
})();

export function evaluateDiceCommonKnowledge(event, depth = 4) {
  const { states, p1Map, p2Map } = diceKnowledgeModel;
  const k1 = set => knowledgeOperator(states, p1Map, set);
  const k2 = set => knowledgeOperator(states, p2Map, set);

  const chainFrom1 = [];
  let cur1 = [...event];
  const labels1 = ['K₁(E)', 'K₂(K₁(E))', 'K₁(K₂(K₁(E)))', 'K₂(K₁(K₂(K₁(E))))'];
  for (let step = 0; step < depth; step++) {
    cur1 = step % 2 === 0 ? k1(cur1) : k2(cur1);
    chainFrom1.push({ step: step + 1, label: labels1[step] || `步 ${step + 1}`, states: cur1 });
  }

  const chainFrom2 = [];
  let cur2 = [...event];
  const labels2 = ['K₂(E)', 'K₁(K₂(E))', 'K₂(K₁(K₂(E)))', 'K₁(K₂(K₁(K₂(E))))'];
  for (let step = 0; step < depth; step++) {
    cur2 = step % 2 === 0 ? k2(cur2) : k1(cur2);
    chainFrom2.push({ step: step + 1, label: labels2[step] || `步 ${step + 1}`, states: cur2 });
  }

  // Exact fixed point for common knowledge: repeatedly apply E -> K1(E) ∩ K2(E).
  let ck = [...event];
  while (true) {
    const a = k1(ck);
    const bSet = new Set(k2(ck));
    const next = a.filter(w => bSet.has(w));
    if (next.length === ck.length) break;
    ck = next;
  }

  const k1E = chainFrom1[0].states;
  const k2E = chainFrom2[0].states;
  const k2ESet = new Set(k2E);
  const mutual = k1E.filter(w => k2ESet.has(w));

  return { event: [...event], k1E, k2E, mutual, chainFrom1, chainFrom2, commonKnowledge: ck };
}

export function inspectDiceState(event, omega, depth = 4) {
  const analysis = evaluateDiceCommonKnowledge(event, depth);
  const inEvent = analysis.event.includes(omega);
  const p1Knows = analysis.k1E.includes(omega);
  const p2Knows = analysis.k2E.includes(omega);
  const isMutual = analysis.mutual.includes(omega);
  const isCommon = analysis.commonKnowledge.includes(omega);
  const firstFail1 = analysis.chainFrom1.find(item => !item.states.includes(omega)) || null;
  const firstFail2 = analysis.chainFrom2.find(item => !item.states.includes(omega)) || null;
  return { omega, inEvent, p1Knows, p2Knows, isMutual, isCommon, firstFail1, firstFail2, analysis };
}

// Chapter 6 (Extensive Games with Perfect Information) verified solvers.
export function binomial(n, k) {
  if (k < 0 || k > n) return 0;
  const r = Math.min(k, n - k);
  let res = 1;
  for (let i = 1; i <= r; i++) res = (res * (n - r + i)) / i;
  return Math.round(res);
}

export function solvePirateGame(coins = 100) {
  return {
    coins,
    proposalCountA: binomial(coins + 4, 4),
    stages: [
      {
        count: 1,
        pirates: ['E'],
        neededVotes: 1,
        proposer: 'E',
        passes: true,
        plans: [[coins]],
        votes: { E: '赞成（独吞全部金币）' },
        summary: `仅剩 1 人时，E 提议 (${coins}) 并投赞成票（1/1 > 50%），独得全部 ${coins} 金币。`
      },
      {
        count: 2,
        pirates: ['D', 'E'],
        neededVotes: 2,
        proposer: 'D',
        passes: false,
        plans: [],
        continuation: { D: null, E: coins },
        votes: { D: '赞成（求生）', E: '反对（扔 D 下海即可独吞 100 且满足嗜血偏好）' },
        summary: `严格过半（>50%）要求 2 人全票通过。即便 D 给 E 全部 ${coins} 枚，E 收益相同但更愿把 D 扔下海，因此 D 必死、E 得 ${coins}。`
      },
      {
        count: 3,
        pirates: ['C', 'D', 'E'],
        neededVotes: 2,
        proposer: 'C',
        passes: true,
        plans: [[coins, 0, 0]],
        votes: { C: '赞成（独得 100）', D: '赞成（若否决 C，2 人局中 D 必死；保命优先！）', E: '反对（得 0 无法阻止）' },
        summary: `C 只需拉拢 1 票。D 若投反对票就会落入 2 人必死局，所以只要给 D 0 金币，D 仍会为保命投赞成！C 独得 (${coins}, 0, 0)。`
      },
      {
        count: 4,
        pirates: ['B', 'C', 'D', 'E'],
        neededVotes: 3,
        proposer: 'B',
        passes: true,
        plans: [[coins - 2, 0, 1, 1]],
        votes: { B: '赞成', C: '反对（3 人局能拿 100）', D: '赞成（1 > 3 人局的 0）', E: '赞成（1 > 3 人局的 0）' },
        summary: `4 人局严格过半需 3 票。若否决 B，3 人局中 D 和 E 均得 0；B 各给 D、E 1 金币即可买通（1 > 0），B 得 (${coins - 2}, 0, 1, 1)。`
      },
      {
        count: 5,
        pirates: ['A', 'B', 'C', 'D', 'E'],
        neededVotes: 3,
        proposer: 'A',
        passes: true,
        plans: [[coins - 3, 0, 1, 0, 2], [coins - 3, 0, 1, 2, 0]],
        votes: { A: '赞成', B: '反对（4 人局拿 98）', C: '赞成（1 > 4 人局的 0）', D: '给 2 票赞成 / 给 0 票反对', E: '给 2 票赞成 / 给 0 票反对' },
        summary: `5 人局严格过半需 3 票。4 人局中 C 得 0、D 得 1、E 得 1；受嗜血规则约束，买通 C 需 1 金币，买通 D 或 E 至少需 2 金币！故存在两个对称最优解：(${coins - 3}, 0, 1, 0, 2) 与 (${coins - 3}, 0, 1, 2, 0)。`
      }
    ]
  };
}

export function evaluatePirateProposal(proposal, coins = 100) {
  const names = ['A', 'B', 'C', 'D', 'E'];
  const next4 = { B: coins - 2, C: 0, D: 1, E: 1 };
  const votes = names.map((name, i) => {
    if (i === 0) return { name, offer: proposal[i], nextPayoff: null, yes: true, reason: '提案者自投赞成' };
    const nextVal = next4[name];
    const yes = proposal[i] > nextVal;
    return {
      name,
      offer: proposal[i],
      nextPayoff: nextVal,
      yes,
      reason: yes
        ? `给 ${proposal[i]} > 4 人局的 ${nextVal}，投赞成`
        : proposal[i] === nextVal
          ? `给 ${proposal[i]} = 4 人局的 ${nextVal}，收益无差异时嗜血偏好扔 A 下海，投反对`
          : `给 ${proposal[i]} < 4 人局的 ${nextVal}，投反对`
    };
  });
  const yesCount = votes.filter(v => v.yes).length;
  return { proposal, votes, yesCount, passes: yesCount > 2.5 };
}

export const ch6Trees = {
  entry: {
    id: 'entry',
    title: '市场进入博弈（Entry Game）',
    players: ['挑战者 (Challenger)', '在位者 (Incumbent)'],
    subgames: ['∅', 'In'],
    p1Strategies: ['In', 'Out'],
    p2Strategies: ['Acquiesce', 'Fight'],
    outcome(s1, s2) {
      if (s1 === 'Out') return { history: '(Out)', payoff: [1, 2] };
      return s2 === 'Acquiesce'
        ? { history: '(In, Acquiesce)', payoff: [2, 1] }
        : { history: '(In, Fight)', payoff: [0, 0] };
    },
    spne: [['In', 'Acquiesce']]
  },
  entryVariant: {
    id: 'entryVariant',
    title: '进入博弈无差异变体',
    players: ['挑战者 (Challenger)', '在位者 (Incumbent)'],
    subgames: ['∅', 'In'],
    p1Strategies: ['In', 'Out'],
    p2Strategies: ['Acquiesce', 'Fight'],
    outcome(s1, s2) {
      if (s1 === 'Out') return { history: '(Out)', payoff: [1, 2] };
      return s2 === 'Acquiesce'
        ? { history: '(In, Acquiesce)', payoff: [2, 1] }
        : { history: '(In, Fight)', payoff: [0, 1] };
    },
    spne: [['In', 'Acquiesce'], ['Out', 'Fight']]
  },
  twoStage: {
    id: 'twoStage',
    title: '双层对称博弈树',
    players: ['玩家 1', '玩家 2'],
    subgames: ['∅', 'C', 'D'],
    p1Strategies: ['C', 'D'],
    p2Strategies: ['EG', 'EH', 'FG', 'FH'],
    outcome(s1, s2) {
      const atC = s2[0];
      const atD = s2[1];
      if (s1 === 'C') {
        return atC === 'E' ? { history: '(C, E)', payoff: [2, 1] } : { history: '(C, F)', payoff: [3, 0] };
      }
      return atD === 'G' ? { history: '(D, G)', payoff: [0, 2] } : { history: '(D, H)', payoff: [1, 3] };
    },
    spne: [['C', 'EH']]
  },
  threeStage: {
    id: 'threeStage',
    title: '三层博弈树',
    players: ['玩家 1', '玩家 2'],
    subgames: ['∅', 'C', '(C, E)'],
    p1Strategies: ['CG', 'CH', 'DG', 'DH'],
    p2Strategies: ['E', 'F'],
    outcome(s1, s2) {
      const rootAct = s1[0];
      const ceAct = s1[1];
      if (rootAct === 'D') return { history: '(D)', payoff: [2, 0] };
      if (s2 === 'F') return { history: '(C, F)', payoff: [3, 1] };
      return ceAct === 'G' ? { history: '(C, E, G)', payoff: [1, 2] } : { history: '(C, E, H)', payoff: [0, 0] };
    },
    spne: [['DG', 'E']]
  }
};

export function evaluateTreeStrategicForm(treeId) {
  const tree = ch6Trees[treeId];
  const payoffs = tree.p1Strategies.map(s1 =>
    tree.p2Strategies.map(s2 => tree.outcome(s1, s2).payoff)
  );
  const neIndices = pureNashEquilibria(payoffs);
  const neProfiles = neIndices.map(([r, c]) => [tree.p1Strategies[r], tree.p2Strategies[c]]);
  return {
    tree,
    payoffs,
    subgameCount: tree.subgames.length,
    neIndices,
    neProfiles,
    spneProfiles: tree.spne
  };
}

export function evaluateStackelberg(q1, a = 12, c = 2) {
  const margin = Math.max(0, a - c);
  const q2 = q1 <= margin ? (margin - q1) / 2 : 0;
  const totalQ = q1 + q2;
  const price = Math.max(0, a - totalQ);
  const pi1 = q1 * (price - c);
  const pi2 = q2 * (price - c);

  const q1Star = margin / 2;
  const q2Star = margin / 4;
  const priceStar = (a + 3 * c) / 4;
  const pi1Star = (margin * margin) / 8;
  const pi2Star = (margin * margin) / 16;

  const qCournot = margin / 3;
  const priceCournot = (a + 2 * c) / 3;
  const piCournot = (margin * margin) / 9;

  return {
    a, c, margin, q1, q2, totalQ, price, pi1, pi2,
    stackelberg: { q1: q1Star, q2: q2Star, totalQ: q1Star + q2Star, price: priceStar, pi1: pi1Star, pi2: pi2Star },
    cournot: { q1: qCournot, q2: qCournot, totalQ: 2 * qCournot, price: priceCournot, pi1: piCournot, pi2: piCournot }
  };
}

export function solveRaceGrid({ maxK = 4, v1 = 5, v2 = 5, c1 = 1, c2 = 3 } = {}) {
  const v = { 1: v1, 2: v2 };
  const stepCost = { 0: 0, 1: c1, 2: c2 };
  const memo = new Map();
  const keyOf = (turn, k1, k2, prevZero) => `${turn},${k1},${k2},${prevZero ? 1 : 0}`;

  for (let total = 2; total <= 2 * maxK; total++) {
    for (let k1 = 1; k1 <= maxK; k1++) {
      const k2 = total - k1;
      if (k2 < 1 || k2 > maxK) continue;
      for (const prevZero of [true, false]) {
        for (const turn of [1, 2]) {
          const options = {};
          for (const step of [0, 1, 2]) {
            let val;
            if (step === 0) {
              val = prevZero ? [0, 0] : memo.get(keyOf(3 - turn, k1, k2, true)).payoff;
            } else {
              const nk1 = turn === 1 ? k1 - step : k1;
              const nk2 = turn === 2 ? k2 - step : k2;
              if (nk1 <= 0) {
                val = [v[1] - stepCost[step], 0];
              } else if (nk2 <= 0) {
                val = [0, v[2] - stepCost[step]];
              } else {
                const sub = memo.get(keyOf(3 - turn, nk1, nk2, false)).payoff;
                val = [
                  sub[0] - (turn === 1 ? stepCost[step] : 0),
                  sub[1] - (turn === 2 ? stepCost[step] : 0)
                ];
              }
            }
            options[step] = val;
          }
          const idx = turn - 1;
          const bestU = Math.max(options[0][idx], options[1][idx], options[2][idx]);
          const bestSteps = [0, 1, 2].filter(s => Math.abs(options[s][idx] - bestU) < 1e-9);
          // Natural least-effort tie-breaker (smallest step among equally optimal actions).
          const chosen = bestSteps[0];
          memo.set(keyOf(turn, k1, k2, prevZero), {
            turn, k1, k2, prevZero,
            bestStep: chosen,
            bestSteps,
            hasTie: bestSteps.length > 1,
            payoff: options[chosen],
            options
          });
        }
      }
    }
  }

  const g1 = {};
  const g2 = {};
  for (let k1 = 1; k1 <= maxK; k1++) {
    g1[k1] = {};
    g2[k1] = {};
    for (let k2 = 1; k2 <= maxK; k2++) {
      g1[k1][k2] = memo.get(keyOf(1, k1, k2, false));
      g2[k1][k2] = memo.get(keyOf(2, k1, k2, false));
    }
  }
  const pptStages = [
    { label: '第 1 批：终点前 1 步', cells: [[1, 1]] },
    { label: '第 2 批：近终点区（≤2 步）', cells: [[2, 1], [1, 2], [2, 2]] },
    { label: '第 3 批：单方领先区（含 (2,3)、(2,4) 等）', cells: [[1, 3], [2, 3], [1, 4], [2, 4], [3, 1], [3, 2], [4, 1], [4, 2]] },
    { label: '第 4 批：深水区（(3,3) 至 (4,4)）', cells: [[3, 3], [3, 4], [4, 3], [4, 4]] }
  ];
  return { maxK, v1, v2, c1, c2, g1, g2, pptStages };
}
