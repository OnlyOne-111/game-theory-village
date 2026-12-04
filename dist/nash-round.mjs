import { benchProfile } from './math.mjs';

export function createNashState() {
  return {
    mode: 'experience', stage: 'role', role: null, round: 0,
    systemAction: null, playerAction: null, result: null,
    experiment: null, compared: { you: false, system: false }, principleRead: false
  };
}

export function nashReady(game) {
  return Boolean(game.result && game.compared.you && game.compared.system);
}

export function nashComplete(game) {
  return nashReady(game) && game.principleRead;
}

// Only start/replay may draw. Rendering, mode changes and experiments never draw.
export function transitionNash(game, action, random = Math.random) {
  switch (action.type) {
    case 'role':
      return game.stage === 'role' && [0, 1].includes(action.role) ? { ...game, role: action.role } : game;
    case 'start':
    case 'replay':
      if (game.role === null || (action.type === 'start' && game.stage !== 'role') ||
          (action.type === 'replay' && !game.result)) return game;
      return { ...createNashState(), role: game.role, round: game.round + 1,
        stage: 'choose', systemAction: random() < .5 ? 0 : 1 };
    case 'choose':
      return game.stage === 'choose' && [0, 1].includes(action.choice) ? { ...game, playerAction: action.choice } : game;
    case 'submit':
      if (game.stage !== 'choose' || game.playerAction === null) return game;
      return { ...game, stage: 'compare', result: benchProfile(game.role, game.playerAction, game.systemAction) };
    case 'experiment':
      if (!game.result || !['you', 'system'].includes(action.who)) return game;
      return { ...game, experiment: action.who, compared: { ...game.compared, [action.who]: true } };
    case 'restore':
      return { ...game, experiment: null };
    case 'mode':
      return ['experience', 'principle'].includes(action.mode) ? { ...game, mode: action.mode } : game;
    case 'reveal':
      return nashReady(game) ? { ...game, mode: 'principle' } : game;
    case 'read':
      return nashReady(game) && game.mode === 'principle' ? { ...game, principleRead: true, stage: 'complete' } : game;
    case 'change-role':
      return { ...createNashState(), round: game.round };
    default:
      return game;
  }
}
