// Development helper, like the iPad app's DEBUG launch arguments: open the app straight into a state.
//   ?demo=<StepID>          two-player game ("Roland" lead, "Daisy"), Roland's turn, 2 actions left, engaged
//   ?demo=resigned          the Game Over screen
//   ?demo=<st1…st8|window1|window2>  a skill test at that step (add &fight or &evade, &notoken)
//   &extra                  start with 4 actions
import type { GameState, SkillTestStep, StepID } from './model/types';
import { ALL_STEPS, SKILL_TEST_STEPS, phaseOf } from './model/types';
import { beginTurn, newGame, resign, takeAction } from './model/engine';

export function demoState(): GameState | null {
  const q = new URLSearchParams(location.search);
  const target = q.get('demo');
  if (!target) return null;
  const s = newGame(['Roland', 'Daisy'], 0);
  beginTurn(s, 0);
  s.actionsRemaining = q.has('extra') ? 4 : 2;
  s.investigators[0].isEngaged = true;
  if (target === 'resigned') resign(s);
  if ((ALL_STEPS as string[]).includes(target)) {
    s.step = target as StepID;
    if (phaseOf(s.step) !== 'investigation') { s.round = 2; s.activeIndex = null; }
  } else if ((SKILL_TEST_STEPS as string[]).includes(target)) {
    takeAction(s, q.has('fight') ? 'fight' : q.has('evade') ? 'evade' : 'investigate');
    const t = s.skillTest!;
    t.step = target as SkillTestStep;
    t.baseSkill = 3; t.difficulty = 3; t.ownCardsCommitted = 1; t.ownIcons = 2;
    t.token = q.has('notoken') ? null : -1;
  }
  return s;
}
