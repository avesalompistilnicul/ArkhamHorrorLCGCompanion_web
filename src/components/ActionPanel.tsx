import { useState } from 'react';
import {
  AlertTriangle, ArrowRightCircle, CircleDollarSign, CircleHelp, DoorOpen, Footprints, Hand, Layers, MessagesSquare, PlusCircle, Users,
} from 'lucide-react';
import { useGame, useStore } from '../store';
import { ACTIONS, ACTION_SUMMARY, ACTION_TITLE, type ActionKind, SKILL_TITLE, provokesAoO, testedSkill } from '../model/types';
import { gainAction, resign, takeAction } from '../model/engine';
import { ActionPips, Dialog, Glyph, Rich, SkillIcon, useRoomy } from '../ui';
import { ActionDetails } from './ActionDetails';

const ICON: Partial<Record<ActionKind, typeof Hand>> = {
  move: Footprints, draw: Layers, resource: CircleDollarSign, play: Hand, activate: ArrowRightCircle,
  engage: Users, parley: MessagesSquare, resign: DoorOpen,
};

/** Step 2.2.1: the active investigator picks an action. */
export function ActionPanel() {
  const state = useGame();
  const store = useStore();
  const roomy = useRoomy();
  // Every action opens its details first and is only taken on Confirm. Resigning ends the game, so it asks once more.
  const [selected, setSelected] = useState<ActionKind | null>(null);
  const [confirmResign, setConfirmResign] = useState(false);
  const [showHelp, setShowHelp] = useState(false);
  if (state.activeIndex == null) return null;
  const inv = state.investigators[state.activeIndex];
  const none = state.actionsRemaining === 0;

  const confirm = (a: ActionKind) => {
    setSelected(null);
    if (a === 'resign') setConfirmResign(true);
    else store.mutate((s) => takeAction(s, a));
  };
  const actionIcon = (a: ActionKind, size: number) => {
    const skill = testedSkill(a);
    const Icon = ICON[a];
    return skill ? <SkillIcon skill={skill} size={size + 4} /> : a === 'activate' ? <Glyph name="action" size={size} /> : Icon && <Icon size={size} />;
  };

  return (
    <div className="stack" style={{ gap: roomy ? 14 : 10 }}>
      <div className="row gap8">
        <span className="t-heading" style={{ fontSize: roomy ? 20 : 15 }}>Actions left</span>
        <ActionPips remaining={state.actionsRemaining} light size={roomy ? 14 : 9} />
        <span className="spacer" />
        {!roomy && (
          <button className="link-btn" style={{ color: 'var(--parchment)', fontSize: 12 }} onClick={() => setShowHelp((h) => !h)}>
            <CircleHelp size={14} /> {showHelp ? 'Hide help' : 'What do they do?'}
          </button>
        )}
      </div>

      {inv.isEngaged && (
        <div className="warning-box"><AlertTriangle size={16} style={{ flexShrink: 0 }} />
          <span>{inv.name} is engaged. Any action except Fight, Evade, Parley or Resign provokes attacks of opportunity.</span></div>
      )}
      {none && <div className="t-heading" style={{ fontSize: 15 }}>No actions left. End {inv.name}'s turn, or gain an action if a card grants one.</div>}

      <button className="btn-ondark" disabled={state.actionsRemaining >= 9} onClick={() => store.mutate(gainAction)}
        title={`Use when a card, ability or other effect gives ${inv.name} an extra action`}>
        <PlusCircle size={16} /> Gain an additional action
      </button>

      <div className="action-grid" style={none ? { opacity: 0.45 } : undefined}>
        {ACTIONS.map((a) => {
          const skill = testedSkill(a);
          const Icon = ICON[a];
          const aoo = inv.isEngaged && provokesAoO(a);
          const iconSize = roomy ? 34 : 22;
          return (
            <button key={a} className="action-btn" disabled={none} onClick={() => setSelected(a)} title={ACTION_SUMMARY[a]}>
              <span style={{ width: iconSize, display: 'inline-flex', justifyContent: 'center', flexShrink: 0 }}>
                {skill ? <SkillIcon skill={skill} size={iconSize} /> : a === 'activate' ? <Glyph name="action" size={roomy ? 28 : 19} /> : Icon && <Icon size={roomy ? 28 : 19} />}
              </span>
              <span className="stack flex1" style={{ minWidth: 0, gap: roomy ? 3 : 0 }}>
                <span className="a-title">{ACTION_TITLE[a]}</span>
                {skill && <span className="a-sub">{SKILL_TITLE[skill]} test</span>}
                {roomy && <span className="a-sum"><Rich text={ACTION_SUMMARY[a]} /></span>}
              </span>
              {aoo && <AlertTriangle size={roomy ? 16 : 12} className="aot" fill="currentColor" stroke="var(--parchment)" />}
            </button>
          );
        })}
      </div>

      {showHelp && (
        <div className="stack gap6" style={{ padding: 10, borderRadius: 8, background: 'rgba(0,0,0,0.15)', fontSize: 13 }}>
          {ACTIONS.map((a) => <div key={a}><b>{ACTION_TITLE[a]}: </b><Rich text={ACTION_SUMMARY[a]} /></div>)}
        </div>
      )}

      <div className="t-caption" style={{ opacity: 0.85 }}>Fast cards and <Rich text="⚡" /> abilities don't cost an action. Use them in the player window above.</div>

      {selected && (
        <ActionDetails action={selected} investigator={inv.name} actionsRemaining={state.actionsRemaining}
          provokes={inv.isEngaged && provokesAoO(selected)} icon={actionIcon(selected, 24)}
          onConfirm={() => confirm(selected)} onCancel={() => setSelected(null)} />
      )}
      {confirmResign && (
        <Dialog title="Are you sure?"
          message={`${inv.name} resigns and the game ends here. Next you'll check the scenario's resign conditions in the campaign guide.`}
          actions={[{ label: 'Yes, End the Game', role: 'destructive', onSelect: () => store.mutate(resign) }, { label: 'Keep Playing', role: 'cancel' }]}
          onClose={() => setConfirmResign(false)} />
      )}
    </div>
  );
}
