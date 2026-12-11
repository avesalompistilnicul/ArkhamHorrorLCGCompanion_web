import type { StepID } from './types';

export interface StepInfo { code: string; title: string; detail: string; grimoirePage: number }

/** Text for each framework event and player window, summarised from the Arkham Grimoire timing charts. */
export const STEP_INFO: Record<StepID, StepInfo> = {
  m1: { code: "1.1", title: "Mythos phase begins", detail: "A new round begins. \"At the beginning of the round/mythos phase\" effects resolve now.", grimoirePage: 27 },
  m2: { code: "1.2", title: "Place 1 doom on the current agenda", detail: "Take 1 doom from the token pool and place it on the current agenda.", grimoirePage: 27 },
  m3: { code: "1.3", title: "Check doom threshold", detail: "Count all doom in play (on the agenda and on every other card). If it equals or exceeds the agenda's doom threshold, the agenda advances: remove all doom, flip the agenda, read it and follow its instructions.", grimoirePage: 27 },
  m4: { code: "1.4", title: "Each investigator draws 1 encounter card", detail: "In player order, each investigator draws and resolves the top card of the encounter deck.", grimoirePage: 27 },
  mPW: { code: "◆", title: "Player Window", detail: "", grimoirePage: 27 },
  m5: { code: "1.5", title: "Mythos phase ends", detail: "\"At the end of the mythos phase\" effects resolve now.", grimoirePage: 27 },
  i1: { code: "2.1", title: "Investigation phase begins", detail: "\"At the beginning of the investigation phase\" effects resolve now.", grimoirePage: 28 },
  iPW1: { code: "◆", title: "Player Window", detail: "", grimoirePage: 28 },
  i2: { code: "2.2", title: "Next investigator's turn begins", detail: "The investigators choose together who takes the next turn, in any order. That investigator becomes the active investigator and gains 3 actions.", grimoirePage: 28 },
  iPW2: { code: "◆", title: "Player Window", detail: "", grimoirePage: 28 },
  i21: { code: "2.2.1", title: "Active investigator takes an action", detail: "Choose an action. After each action, return to the player window above. End your turn when you have no actions left or don't want to take more.", grimoirePage: 28 },
  i22: { code: "2.2.2", title: "Investigator's turn ends", detail: "Flip the investigator's mini-card or token to its colorless side. Unused actions are lost. If someone hasn't taken a turn yet, return to 2.2.", grimoirePage: 28 },
  i3: { code: "2.3", title: "Investigation phase ends", detail: "\"At the end of the investigation phase\" effects resolve now.", grimoirePage: 28 },
  e1: { code: "3.1", title: "Enemy phase begins", detail: "\"At the beginning of the enemy phase\" effects resolve now.", grimoirePage: 29 },
  e2: { code: "3.2", title: "Hunter and patrol enemies move", detail: "Each ready, unengaged enemy with Hunter moves one location toward the nearest investigator (following Prey if there is a choice). Each ready, unengaged enemy with Patrol moves one location toward its patrol destination. Enemies that arrive at an investigator's location engage them.", grimoirePage: 29 },
  ePW1: { code: "◆", title: "Player Window", detail: "", grimoirePage: 29 },
  e3: { code: "3.3", title: "Next investigator resolves engaged enemy attacks", detail: "Each ready enemy engaged with this investigator attacks, in the order the investigator chooses: deal its damage and horror at the same time, then exhaust the enemy.", grimoirePage: 29 },
  ePW2: { code: "◆", title: "Player Window", detail: "", grimoirePage: 29 },
  e4: { code: "3.4", title: "Enemy phase ends", detail: "\"At the end of the enemy phase\" effects resolve now.", grimoirePage: 29 },
  u1: { code: "4.1", title: "Upkeep phase begins", detail: "\"At the beginning of the upkeep phase\" effects resolve now.", grimoirePage: 29 },
  uPW: { code: "◆", title: "Player Window", detail: "", grimoirePage: 29 },
  u2: { code: "4.2", title: "Flip mini-cards or tokens", detail: "Flip each investigator's mini-card or token back to its active (colored) side.", grimoirePage: 29 },
  u3: { code: "4.3", title: "Ready exhausted cards", detail: "Ready every exhausted card at the same time, both player cards and scenario cards (including enemies).", grimoirePage: 29 },
  u4: { code: "4.4", title: "Each investigator draws 1 card and gains 1 resource", detail: "In player order, each investigator draws 1 card. Then each investigator gains 1 resource.", grimoirePage: 29 },
  u5: { code: "4.5", title: "Each investigator checks hand size", detail: "In player order, each investigator with more than 8 cards in hand discards down to 8, choosing which cards to discard.", grimoirePage: 29 },
  u6: { code: "4.6", title: "Upkeep phase ends. Round ends.", detail: "\"Until the end of the round\" effects expire. Then the next round begins with the mythos phase.", grimoirePage: 29 },
};
/** What can be played during a player window, tailored to the moment. */
export const WINDOW_UNIVERSAL = [
  'Any investigator may play any number of Fast cards and trigger any number of ⚡ free abilities, one at a time.',
  'The investigators may, as a group, spend the required clues to advance the act.',
];

export function windowLines(step: StepID, active: string | null): string[] {
  const lines = [...WINDOW_UNIVERSAL];
  switch (step) {
    case 'iPW2':
      if (active) lines.push(`Non-Fast assets and events can only be played by ${active}, and only by spending an action at step 2.2.1.`);
      break;
    case 'mPW':
      lines.push('Last chance to act before the mythos phase ends and the investigators take their turns.');
      break;
    case 'ePW1':
      lines.push("Last chance to act before the next investigator's engaged enemies attack. An enemy exhausted or evaded now (with a Fast card or ⚡ ability) won't attack.");
      break;
    case 'ePW2':
      lines.push('All enemy attacks are done. Last chance to act before upkeep.');
      break;
    case 'uPW':
      lines.push("Your cards are still exhausted, so abilities that need exhausting can't be used until 4.3.");
      break;
  }
  lines.push("⟲ Reaction abilities don't use windows: they trigger right after the event they respond to, once per occurrence.");
  return lines;
}

export function skillTestWindowLines(step: 'window1' | 'window2', tester: string, peril: boolean): string[] {
  const lines: string[] = [];
  if (peril) {
    lines.push(`PERIL: Only ${tester} may play cards, trigger abilities or commit cards. The other players can't help and can't talk about the test.`);
  } else {
    lines.push('Any investigator may play any number of Fast cards and trigger any number of ⚡ free abilities, one at a time.');
  }
  if (step === 'window1') lines.push('The skill type is set. Committing cards comes next.');
  else lines.push('Cards are committed and can no longer be added. This is the last chance to boost the test before the chaos token is revealed.');
  return lines;
}
