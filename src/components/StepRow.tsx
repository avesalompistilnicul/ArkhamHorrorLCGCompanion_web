import { forwardRef } from 'react';
import { AlertTriangle, BookOpen, Check, Dice5, EyeOff, Link2, Play, ShieldCheck } from 'lucide-react';
import { useGame, useStore } from '../store';
import { type GameState, type StepID, isPlayerWindow } from '../model/types';
import { STEP_INFO, windowLines } from '../model/stepInfo';
import {
  activeInvestigator, beginTurn, cursorInvestigatorIndex, investigatorsWaitingForTurn, playerOrder, record, startSkillTest,
} from '../model/engine';
import { BulletList, NumberedList, Rich, useUI } from '../ui';
import { ActionPanel } from './ActionPanel';

export type StepStatus = 'done' | 'current' | 'upcoming';

/** One box of the timing chart: teal for framework events, red for player windows.
 *  The current step expands to show what to do and the controls for it. */
export const StepRow = forwardRef<HTMLDivElement, { step: StepID; status: StepStatus; showsContext?: boolean }>(
  function StepRow({ step, status, showsContext = true }, ref) {
    const state = useGame();
    const info = STEP_INFO[step];
    const pw = isPlayerWindow(step);
    const sub = subtitle(step, status, state);
    return (
      <div ref={ref} className={`step ${pw ? 'blood' : 'teal'} ${status}`} aria-current={status === 'current' ? 'step' : undefined}>
        <div className="row gap10" style={{ alignItems: 'flex-start' }}>
          <span className="badge" style={pw ? { fontSize: 13 } : undefined}>{info.code}</span>
          <div className="stack gap4 flex1" style={{ gap: 2 }}>
            <span className="step-title">{info.title}</span>
            {sub && <span className="step-sub"><Rich text={sub} /></span>}
          </div>
          {status === 'done' && <Check size={15} strokeWidth={3} className="check" />}
        </div>
        {status === 'current' && showsContext && <div style={{ marginTop: 10 }}><StepContext step={step} /></div>}
      </div>
    );
  },
);

function subtitle(step: StepID, status: StepStatus, s: GameState): string | null {
  const cur = status === 'current';
  if (step === 'm4' && cur) return `${s.investigators[cursorInvestigatorIndex(s)].name} draws · ${s.cursor + 1} of ${s.investigators.length}`;
  if (step === 'e3' && cur) return `${s.investigators[cursorInvestigatorIndex(s)].name} · ${s.cursor + 1} of ${s.investigators.length}`;
  if (step === 'i21' && cur) {
    const a = activeInvestigator(s);
    return a ? `${a.name} · ${s.actionsRemaining} action${s.actionsRemaining === 1 ? '' : 's'} left` : null;
  }
  if (isPlayerWindow(step)) return cur ? 'Fast cards & ⚡ abilities: any investigator, any number' : 'Fast cards & ⚡ abilities';
  return null;
}

/** Instructions and controls for the step the game is on. */
export function StepContext({ step }: { step: StepID }) {
  const state = useGame();
  const ui = useUI();
  const info = STEP_INFO[step];
  return (
    <div className="ctx stack gap12">
      <Content step={step} state={state} />
      <button className="link-btn" style={{ color: 'rgba(237,228,207,0.9)', textDecoration: 'underline', fontSize: 12 }}
        onClick={() => ui.openRules({ document: 'grimoire', page: info.grimoirePage })}>
        <BookOpen size={14} /> Rules: Arkham Grimoire p. {info.grimoirePage}
      </button>
    </div>
  );
}

function Content({ step, state }: { step: StepID; state: GameState }) {
  const store = useStore();
  if (isPlayerWindow(step)) return <BulletList lines={windowLines(step, activeInvestigator(state)?.name ?? null)} />;
  const detail = <div>{STEP_INFO[step].detail}</div>;
  switch (step) {
    case 'm4': {
      const i = cursorInvestigatorIndex(state);
      const name = state.investigators[i].name;
      return (
        <div className="stack gap10">
          <div>{name} resolves these steps in order:</div>
          <NumberedList lines={[
            'Draw the top card of the encounter deck.',
            `Peril? If so, ${name} resolves it alone: no one else may talk, play cards, trigger abilities or commit cards.`,
            'Resolve its Revelation ability.',
            `Enemy: spawn it as instructed. With no spawn instruction it spawns engaged with ${name}. Treachery: discard it unless told otherwise.`,
            'Surge? Draw another encounter card and start again from step 1.',
          ]} />
          <div className="t-caption" style={{ opacity: 0.85 }}>Does the card call for a test?</div>
          <div className="row gap8">
            <button className="btn-ondark" onClick={() => store.mutate((s) => startSkillTest(s, i, 'Encounter card'))}><Dice5 size={16} /> Skill test</button>
            <button className="btn-ondark" onClick={() => store.mutate((s) => startSkillTest(s, i, 'Peril encounter card', true))}><EyeOff size={16} /> Peril test</button>
          </div>
          {!state.investigators[i].isEngaged && (
            <button className="btn-ondark" onClick={() => store.mutate((s) => { s.investigators[i].isEngaged = true; record(s, `An enemy spawned engaged with ${name}.`); })}>
              <Link2 size={16} /> An enemy spawned engaged with {name}
            </button>
          )}
        </div>
      );
    }
    case 'i2':
      return (
        <div className="stack gap10">
          {detail}
          {investigatorsWaitingForTurn(state).map((i) => (
            <button key={i} className="btn-primary" onClick={() => store.mutate((s) => beginTurn(s, i))}>
              <Play size={16} fill="currentColor" /> Start {state.investigators[i].name}'s turn
            </button>
          ))}
        </div>
      );
    case 'i21':
      return <ActionPanel />;
    case 'e3': {
      const inv = state.investigators[cursorInvestigatorIndex(state)];
      return (
        <div className="stack gap8">
          {detail}
          <div className="row gap8 t-heading" style={{ fontSize: 14, alignItems: 'flex-start' }}>
            {inv.isEngaged ? <AlertTriangle size={16} style={{ flexShrink: 0, marginTop: 1 }} /> : <ShieldCheck size={16} style={{ flexShrink: 0, marginTop: 1 }} />}
            <span>{inv.isEngaged ? `${inv.name} is engaged: resolve each ready enemy's attack.` : `${inv.name} is not engaged, so there are no attacks to resolve.`}</span>
          </div>
          <BulletList lines={['Massive enemies attack every investigator at their location.', "Exhausted enemies don't attack."]} />
        </div>
      );
    }
    case 'u4':
    case 'u5':
      return (
        <div className="stack gap8">
          {detail}
          <div className="t-heading" style={{ fontSize: 14 }}>Player order: {playerOrder(state).map((i) => state.investigators[i].name).join(' → ')}</div>
        </div>
      );
    default:
      return detail;
  }
}
