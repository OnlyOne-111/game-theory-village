// Map coordinates are percentages of each map's native image size.
// Each coordinate anchors the bottom center of its location button.
// Lessons without map/x/y belong to the course catalog without adding map pins.
export const maps = [
  {
    id: 'spring',
    season: '春',
    label: '春',
    seasonHeader: '春季',
    seasonSubtitle: '',
    image: './assets/village.png',
    width: 1672,
    height: 941,
    chapters: [1, 2],
    available: true
  },
  {
    id: 'summer',
    season: '夏',
    label: '夏',
    seasonHeader: '夏季',
    seasonSubtitle: '',
    image: './assets/village-summer.png',
    width: 1024,
    height: 571,
    chapters: [4],
    available: true
  },
  {
    id: 'autumn',
    season: '秋',
    label: '秋',
    seasonHeader: '秋季',
    seasonSubtitle: '',
    image: './assets/village-autumn.png',
    width: 1024,
    height: 571,
    chapters: [5],
    available: true
  },
  {
    id: 'winter',
    season: '冬',
    label: '冬',
    seasonHeader: '冬季',
    seasonSubtitle: '',
    image: './assets/village-winter.png',
    width: 1024,
    height: 571,
    chapters: [6],
    available: true
  }
];

export const chapters = [
  { id: 1, label: '第一章', title: '初识博弈论', map: 'spring' },
  { id: 2, label: '第二章', title: '纳什均衡', map: 'spring' },
  { id: 3, label: '第三章', title: '混合策略纳什均衡', map: null },
  { id: 4, label: '第四章', title: '可理性化', map: 'summer' },
  { id: 5, label: '第五章', title: '知识', map: 'autumn' },
  { id: 6, label: '第六章', title: '完美信息扩展式博弈', map: 'winter' }
];

export const futureChapters = [];

export const lessons = [
  { id: 'intro', chapter: 1, map: 'spring', title: '什么是博弈论', english: 'What is Game Theory?', place: '小镇学堂', x: 50, y: 60, symbol: '▤', mission: '依次读完五句博弈论导入与解释', takeaway: '在策略互动中，我的结果取决于我和其他人的选择。' },
  { id: 'nash', chapter: 2, map: 'spring', title: '纳什均衡', english: 'Nash Equilibrium', place: '约定广场', x: 13, y: 65, symbol: '⚑', mission: '体验长椅选择，比较双方单独改选的收益并阅读原理', takeaway: '固定其他人的策略，每个人都无法仅靠改变自己的策略提高收益。' },
  { id: 'bos', chapter: 2, map: 'spring', title: '音乐会之约 · BoS', english: 'Bach or Stravinsky', place: '森林音乐会', x: 17, y: 32, symbol: '♫', mission: '找到两种纯策略纳什均衡', takeaway: 'BoS 有两个纯策略纳什均衡：(Bach, Bach) 与 (Stravinsky, Stravinsky)。协调成功之后，偏好差异依然存在。' },
  { id: 'dilemma', chapter: 2, map: 'spring', title: '囚徒困境', english: 'Prisoner’s Dilemma', place: '小镇议事厅', x: 83, y: 28, symbol: '⚖', mission: '比较个人激励与共同收益', takeaway: '坦白是双方的严格占优策略。均衡是双方坦白，但双方不坦白能让两个人都获得更高收益。' },
  { id: 'bertrand', chapter: 2, map: 'spring', title: '伯特兰价格竞争', english: 'Bertrand’s Model of Oligopoly', place: '蔬果集市', x: 84, y: 92, symbol: '▥', mission: '观察降价如何改变销量和利润', takeaway: '在同质产品、相同恒定边际成本、无限产能和连续价格的标准模型中，两家企业都以边际成本定价。' },
  { id: 'attrition', chapter: 2, map: 'spring', title: '消耗战', english: 'War of Attrition', place: '河畔钓鱼点', x: 12, y: 94, symbol: '⌛', mission: '算清坚持与退出的代价', takeaway: '消耗战中，双方都承担实际争夺期间的成本。赢得奖品也可能得到负的净收益。' },
  { id: 'first', chapter: 2, map: 'spring', title: '第一价格拍卖', english: 'First-Price Auction', place: '种子拍卖行', x: 84, y: 62, symbol: '♜', mission: '在中标概率与利润间作选择', takeaway: '最高报价者中标，并支付自己的报价。压低报价会改变中标机会与中标后的净收益。' },
  { id: 'second', chapter: 2, map: 'spring', title: '第二价格拍卖', english: 'Second-Price Auction', place: '种子拍卖行', x: 48, y: 95, symbol: '♜', mission: '体验按真实估值出价', takeaway: '在标准私人估值、单物品、无预算约束的第二价格拍卖中，真实出价是弱占优策略。' },
  { id: 'mixed-def', chapter: 3, title: '混合策略纳什均衡的定义', english: 'Mixed Extension & Nash Equilibrium', place: '第一节', symbol: '◈', mission: '读完三张核心定义卡，并在实验室验证支撑集引理', takeaway: '混合策略是纯策略上的概率分布；任意有限策略博弈必有混合策略纳什均衡，且均衡支撑集中的每个纯策略都是最佳应对并具有相等的期望收益。' },
  { id: 'mixed-bos', chapter: 3, title: '混合策略下的 BoS', english: 'Example: Mixed-Strategy BoS', place: '第二节', symbol: '♫', mission: '找齐 BoS 的 3 个混合策略纳什均衡并完成偏离验证', takeaway: 'BoS 共有 3 个混合策略纳什均衡：两个退化纯策略均衡 ((1,0),(1,0))、((0,1),(0,1))，以及非退化均衡 ((2/3,1/3),(1/3,2/3))，后者双方期望收益均为 2/3。' },
  { id: 'mixed-dilemma', chapter: 3, title: '混合策略下的囚徒困境', english: "Example: Mixed-Strategy Prisoner's Dilemma", place: '第三节', symbol: '⚖', mission: '观察期望收益差并验证囚徒困境唯一的退化混合策略均衡', takeaway: '无论对手如何混合，「坦白」的期望收益总比「不坦白」高 1；囚徒困境不存在非退化均衡，仅有唯一退化混合策略纳什均衡 ((0,1),(0,1))。' },
  { id: 'rat-dom', chapter: 4, map: 'summer', title: '劣势策略与混合占优', english: 'Dominated Strategies & Mixed Dominance', place: '向日葵锯木坊', x: 22, y: 41, symbol: '❖', mission: '区分严格劣势与弱劣势，完成三组混合与纯策略占优辨析实验', takeaway: '严格劣势要求存在混合或纯策略在对手任意行动下都严格更优；纯策略可被混合策略占优，混合策略也可被纯策略占优，而完全相等的收益向量不构成弱占优。' },
  { id: 'rat-iesda', chapter: 4, map: 'summer', title: '重复剔除与顺序陷阱', english: 'IESDA & Order Dependence', place: '盛夏瓜果分拣棚', x: 79, y: 45, symbol: '▦', mission: '完成三步 IESDA 演练、验证 3×3 局限反例并对比弱劣势剔除双路径', takeaway: '严格劣势策略的重复剔除（IESDA）结果唯一且不依赖顺序，但有时无法缩小范围；弱劣势策略的重复剔除依赖删除顺序，可能导向不同收益。' },
  { id: 'rat-belief', chapter: 4, map: 'summer', title: '可理性化与信念体系', english: 'Rationalizability & Beliefs', place: '晴夏观星塔', x: 44, y: 95, symbol: '★', mission: '逐层理解理性共同知识与信念定义，并完成定理关系自检题', takeaway: '可理性化基于理性共同知识，不要求参与者信念彼此正确；纳什均衡中以正概率使用的行动均可理性化，两人博弈中可理性化与 IESDA 等价（Pearce 1984）。' },
  { id: 'rat-bos', chapter: 4, map: 'summer', title: 'BoS 对比实验与拓展', english: 'BoS Rationalizability & Extensions', place: '荷塘夏日音乐亭', x: 85, y: 93, symbol: '♫', mission: '构造使 (Bach, Stravinsky) 合理化的错位信念，并阅读理论边界与拓展', takeaway: '在 BoS 中，(Bach, Stravinsky) 可由各自理性的错位信念支撑，因此可理性化但不是纳什均衡；一般博弈中可理性化集合包含于 IESDA 幸存集。' },
  { id: 'know-hats', chapter: 5, map: 'autumn', title: '帽子谜题初探', english: 'The Puzzle of the Hats', place: '红叶圆桌亭', x: 20, y: 45, symbol: '◉', mission: '推演 k=1、k=2 与 2<k<n 的报数过程，理解「无人举手」如何传递新信息', takeaway: '在至少有一顶红帽的共同知识下，k 位戴红帽玩家会在第 k 轮同时举手，其余 n−k 位戴黑帽玩家在看到恰有 k 人举手后于第 k+1 轮补举手（全红 k=n 时全员在第 n 轮同举）。' },
  { id: 'know-part', chapter: 5, map: 'autumn', title: '信息函数与状态划分', english: 'Information Function & Partitions', place: '秋谷分格仓', x: 75, y: 53, symbol: '⊞', mission: '在 n=3 的 7 个状态中探索 Pᵢ¹(ω)，并检验划分公理 P1 与 P2', takeaway: '状态空间 Ω 有 2ⁿ−1 个状态；信息函数 Pᵢ¹(c) 满足 P1（ω ∈ P(ω)）与 P2（一致划分）时形成状态划分，且当他人全黑时 Pᵢ¹(c) = {c}。' },
  { id: 'know-func', chapter: 5, map: 'autumn', title: '知识函数与动态推演', english: 'Knowledge Function & Contraction', place: '落叶推演塔', x: 26, y: 95, symbol: '▲', mission: '完成 Pᵢ¹ → Pᵢ² → Pᵢ³ 集合收缩步进证明，并校验 K1、K2、K3 三条性质', takeaway: '事件 E 是 Ω 的子集，知识函数 K(E) = {ω ∈ Ω : P(ω) ⊆ E} 满足 K1–K3；每轮无人举手都从 Ω 中剔除 Fᵗ，使可行集收缩直至坍缩为单点。' },
  { id: 'know-common', chapter: 5, map: 'autumn', title: '共同知识与骰子实验', english: 'Common Knowledge & Dice Experiment', place: '丰收骰子酒馆与邮驿', x: 82, y: 97, symbol: '⚄', mission: '在骰子实验中对比 {1..5} 与 {1..4} 的多层嵌套知识，并阅读三大拓展手记', takeaway: '共同知识要求真实状态属于 K₁(E)、K₂(E)、K₁(K₂(E))、K₂(K₁(E))… 的全部无穷嵌套；在骰子实验中 {1..5} 是共同知识，而 {1..4} 在 ω=1,2 仅为相互知识，嵌套后坍缩为空集。' },
  { id: 'ext-pirates', chapter: 6, map: 'winter', title: '海盗分金与动态博弈初探', english: 'A Puzzle for Pirates & Dynamic Games', place: '冰封海盗港', x: 22, y: 43, symbol: '⚓', mission: '完成 1 至 5 位海盗的逆向归纳倒推，并核验提案方案与隔板法策略总数', takeaway: '在严格过半与嗜血假设下，从 1 人倒推至 5 人可得海盗 A 的两个最优方案 (97,0,1,0,2) 与 (97,0,1,2,0)；A 的分配方案总数为 C(104,4)=4,598,126。' },
  { id: 'ext-tree', chapter: 6, map: 'winter', title: '博弈树、历史与逆向归纳', english: 'Game Trees, Histories & Backward Induction', place: '雾凇雪松亭', x: 50, y: 47, symbol: '⑂', mission: '演练进入博弈、双层树逆向归纳与无差异变体，体会逆向归纳的局限性', takeaway: '完美信息扩展式博弈由 <N, H, P, (succsim_i)> 定义；逆向归纳自底向上求解，但在后手无差异（如 (In, Fight)=(0,1)）时无法独立给出唯一解。' },
  { id: 'ext-strat', chapter: 6, map: 'winter', title: '扩展式策略与纳什均衡', english: 'Strategies & Nash Equilibrium in Extensive Games', place: '暖炉策略木屋', x: 80, y: 52, symbol: '♟', mission: '完成双层树与三层树的完整策略拼装，并在进入博弈矩阵中找出两个纳什均衡', takeaway: '策略必须为轮到自己行动的每一个历史指定行动（含不会到达的历史）；进入博弈有两个 NE：(In, Acquiesce) 与含不可置信威胁的 (Out, Fight)。' },
  { id: 'ext-spne', chapter: 6, map: 'winter', title: '子博弈与子博弈精炼均衡', english: 'Subgames & Subgame Perfect Equilibrium', place: '冰晶雪塔', x: 15, y: 97, symbol: '❖', mission: '在三棵经典博弈树上框选子博弈并自底向上剪枝，找出全部唯一 SPNE', takeaway: '子博弈数等于非终结历史数；SPNE 要求在每个子博弈均诱导纳什均衡（剔除不可置信威胁），有限完美信息博弈中 SPNE 集合等价于逆向归纳解。' },
  { id: 'ext-stackelberg', chapter: 6, map: 'winter', title: '斯塔克伯格博弈', english: 'Stackelberg Game', place: '冬日蒸汽工坊', x: 50, y: 96, symbol: '⚙', mission: '调出斯塔克伯格博弈最优领导者产量，并与古诺同时竞争定量对比先动优势', takeaway: '序贯产量博弈中，领导者先选 q₁*=(a−c)/2、跟随者反应 q₂*=(a−c)/4，利润 π₁*=(a−c)²/8 > 古诺 (a−c)²/9 > π₂*=(a−c)²/16，体现先动优势。' },
  { id: 'ext-race', chapter: 6, map: 'winter', title: '科研竞赛与动态博弈拓展', english: 'A Race & Dynamic Programming Extensions', place: '冰湖雪原赛道', x: 86, y: 95, symbol: '⚑', mission: '从 G₁(1,1) 逐步推演完至 G₁(4,4) 动态规划网格，并阅读收官拓展卡', takeaway: '科研竞赛 A Race 通过自底向上的动态规划逆向求解每个状态格 (k₁,k₂) 的最优步数，呼应动态规划最优化原理与重复博弈等后续方向。' }
];

export const mixedDefCards = [
  {
    badge: '定义 1 · Mixed Extension',
    title: '混合扩张与期望收益',
    summary: '把纯策略拓展为纯策略上的概率分布，原策略博弈就扩张为“混合扩张”博弈。',
    definitionTitle: 'Definition · 混合扩张',
    definitionBody: '策略博弈 <span class="math">G = ⟨N, (A<sub>i</sub>), (u<sub>i</sub>)⟩</span> 的<strong>混合扩张</strong>是策略博弈 <span class="math">⟨N, (Δ(A<sub>i</sub>)), (U<sub>i</sub>)⟩</span>。其中 <span class="math">Δ(A<sub>i</sub>)</span> 是纯策略集 <span class="math">A<sub>i</sub></span> 上的全部概率分布组成的集合，<span class="math">U<sub>i</sub> : ×<sub>j∈N</sub> Δ(A<sub>j</sub>) → ℝ</span> 将每个混合策略组合 <span class="math">α ∈ ×<sub>j∈N</sub> Δ(A<sub>j</sub>)</span> 映射为它所诱导的行动彩票在 <span class="math">u<sub>i</sub></span> 下的<strong>期望收益</strong>。',
    bullets: [
      '<strong>混合策略（Mixed Strategy）</strong>是纯策略上的一个概率分布：为每个纯策略赋予非负概率，且所有概率之和为 1。',
      '把概率 1 放在单一纯策略 <span class="math">a<sub>i</sub></span> 上的退化分布记为 <span class="math">e(a<sub>i</sub>)</span>，它就对应原来的纯策略。'
    ],
    formulas: [
      { label: '按参与者 i 自身各纯策略的期望加权', expr: 'U<sub>i</sub>(α) = ∑<sub>a<sub>i</sub>∈A<sub>i</sub></sub> α<sub>i</sub>(a<sub>i</sub>) · U<sub>i</sub>(α<sub>−i</sub>, e(a<sub>i</sub>))' },
      { label: '按所有纯策略组合的联合概率展开（各方独立随机化）', expr: 'U<sub>i</sub>(α) = ∑<sub>a∈A</sub> ( ∏<sub>j∈N</sub> α<sub>j</sub>(a<sub>j</sub>) ) · u<sub>i</sub>(a)' }
    ],
    note: '直觉：如果玩家 1 以概率 p 选行动 1、1−p 选行动 2，玩家 2 独立以概率 q 选行动 1、1−q 选行动 2，那么每个格子出现的概率就是二者概率的乘积，期望收益就是各格收益按联合概率加权求和。'
  },
  {
    badge: '定义 2 · Mixed Strategy Nash Equilibrium',
    title: '混合策略纳什均衡的定义',
    summary: '混合策略纳什均衡就是混合扩张中的纳什均衡：任何人都无法通过单方改换概率分布提高期望收益。',
    definitionTitle: 'Definition · 混合策略纳什均衡',
    definitionBody: '策略博弈 <span class="math">G = ⟨N, (A<sub>i</sub>), (u<sub>i</sub>)⟩</span> 的一个<strong>混合策略纳什均衡</strong>，就是其混合扩张 <span class="math">⟨N, (Δ(A<sub>i</sub>)), (U<sub>i</sub>)⟩</span> 的纳什均衡。',
    bullets: [
      '策略博弈 <span class="math">G</span> 的<strong>纯策略纳什均衡集合</strong>，是其<strong>混合策略纳什均衡集合的子集</strong>（纯策略可视为只给一个行动分配概率 1 的退化混合策略）。',
      '当且仅当对每一位参与者 <span class="math">i ∈ N</span>，以及玩家 <span class="math">i</span> 的任意混合策略 <span class="math">α<sub>i</sub> ∈ Δ(A<sub>i</sub>)</span>，均满足下方不等式时，<span class="math">α*</span> 是混合策略纳什均衡：'
    ],
    formulas: [
      { label: '无单方偏离激励条件（∀ i ∈ N，∀ αᵢ ∈ Δ(Aᵢ)）', expr: 'U<sub>i</sub>(α*) ≥ U<sub>i</sub>(α<sub>i</sub>, α*<sub>−i</sub>)' }
    ],
    note: '这里要求抵御的不仅是某几个纯策略偏离，而是任意混合策略 αᵢ 的偏离；不过由于期望收益对概率分布是线性的，只要任何纯策略都无法带来更高收益，所有混合策略也都无法带来更高收益。'
  },
  {
    badge: '命题与引理 · Existence & Support Lemma',
    title: '存在性命题与支撑集引理',
    summary: '有限博弈一定存在混合策略纳什均衡；支撑集引理把“检验无穷多个概率分布”化简为“比较有限个纯策略”。',
    definitionTitle: 'Proposition · 存在性命题（Nash 定理）',
    definitionBody: '<strong>每一个有限策略博弈（finite strategic game）都存在至少一个混合策略纳什均衡。</strong>即使博弈不存在纯策略纳什均衡（例如下方的猜硬币博弈），在混合策略空间里仍必然存在均衡。',
    secondBoxTitle: 'Lemma · 支撑集引理（Support Lemma）',
    secondBoxBody: '设 <span class="math">G = ⟨N, (A<sub>i</sub>), (u<sub>i</sub>)⟩</span> 是有限策略博弈。策略组合 <span class="math">α* ∈ ×<sub>i∈N</sub> Δ(A<sub>i</sub>)</span> 是混合策略纳什均衡，<strong>当且仅当</strong>对每位参与者 <span class="math">i ∈ N</span>，<span class="math">α*<sub>i</sub></span> 的<strong>支撑集</strong>中的每一个纯策略，都是对 <span class="math">α*<sub>−i</sub></span> 的<strong>最佳应对（best response）</strong>。',
    bullets: [
      '<strong>支撑集（Support set）</strong>：参与者以严格正概率选择的纯策略集合，即 <span class="math">supp(α*<sub>i</sub>) = { x ∈ A<sub>i</sub> : α*<sub>i</sub>(x) &gt; 0 }</span>。',
      '<strong>无差异推论</strong>：任意参与者在其均衡混合策略的支撑集中，<strong>所有纯策略给该参与者带来的期望收益都必然相等</strong>（且不低于支撑集之外的任何纯策略）。'
    ],
    formulas: [
      { label: '若 aᵢ, bᵢ ∈ supp(α*ᵢ)，则必有', expr: 'U<sub>i</sub>(α*<sub>−i</sub>, e(a<sub>i</sub>)) = U<sub>i</sub>(α*<sub>−i</sub>, e(b<sub>i</sub>)) = max<sub>x∈A<sub>i</sub></sub> U<sub>i</sub>(α*<sub>−i</sub>, e(x))' }
    ],
    note: '为什么？如果支撑集里某个纯策略的期望收益严格低于另一个纯策略，玩家就会把前者的概率转移到后者以提高期望收益，从而违背均衡定义！'
  }
];

export const definitions = [
  { term: '从人的选择开始', quote: 'Game Theory is “the study of participants’ behavior in strategic situations”.', translation: '博弈论研究参与者在策略情境中的行为。', explanation: '卖家的定价策略会影响顾客的去向，而顾客与竞争对手的反应，也会反过来左右你的决策。' },
  { term: '用模型看懂互动', quote: 'Game Theory is “the study of mathematical models of strategic interactions”.', translation: '博弈论研究策略互动的数学模型。', explanation: '我们会将情境拆解为参与者、策略与收益，并借助清晰的模型对比不同选择。' },
  { term: '游戏需要结构', quote: 'Game is “a structured type of play”.', translation: '游戏是一种有结构的玩乐活动。', explanation: '谁能参与、有哪些可选行动、如何结束，这些规则共同决定了一场游戏如何展开。' },
  { term: '在规则下作选择', quote: 'Game is “a physical or mental competition conducted according to rules with the participants in direct opposition to each other”.', translation: '游戏可以指参与者遵循规则、展开直接较量的体力或智力竞赛。', explanation: '接下来的课程还将探讨合作与协调，以及参与者利益部分重合的情境。' },
  { term: '带着问题去玩', quote: 'Game Theory is about studying how to play!', translation: '博弈论，就是研究如何参与这场游戏！', explanation: '每次作选择时，想一想其他人会怎么选，以及他们为什么会这样选。' }
];
