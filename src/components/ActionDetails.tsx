import { Fragment, useEffect, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { AlertTriangle, BookOpen, DoorOpen } from 'lucide-react';
import { ACTION_SUMMARY, ACTION_TITLE, type ActionKind, SKILL_TITLE, testedSkill } from '../model/types';
import type { OfficialEntry } from '../model/officialGlossary';
import { ActionPips, Glyph, Rich, useUI } from '../ui';

/** The Grimoire glossary entry that holds each action's full rule. */
const OFFICIAL_HEADING: Record<ActionKind, string> = {
  investigate: 'Investigate Action', move: 'Move Action', draw: 'Draw Action', resource: 'Resource Action',
  play: 'Play Action', activate: 'Activate Action', fight: 'Fight Action', engage: 'Engage Action',
  evade: 'Evade, Evade Action', parley: 'Parley', resign: 'Resign',
};

/** The game icons the glossary reader writes as [name]. */
const ICON_GLYPH: Record<string, string> = {
  action: 'action', free: 'fast', reaction: 'reaction', willpower: 'skill-willpower', intellect: 'skill-intellect',
  fight: 'skill-fight', agility: 'skill-agility', wild: 'skill-wild', 'per investigator': 'per-investigator', unique: 'unique',
  skull: 'token-skull', cultist: 'token-cultist', tablet: 'token-tablet', 'elder thing': 'token-elderThing',
  'elder sign': 'token-elderSign', 'auto-fail': 'token-autoFail',
};

function OfficialText({ text }: { text: string }) {
  const parts = text.split(/\[([a-z -]+)\]/);
  return <>{parts.map((p, i) => {
    if (i % 2 === 0) return <Fragment key={i}>{p}</Fragment>;
    const g = ICON_GLYPH[p];
    return g
      ? <span key={i} role="img" aria-label={p} style={{ display: 'inline-flex', verticalAlign: '-0.15em', margin: '0 1px' }}><Glyph name={g} size="1.05em" /></span>
      : <Fragment key={i}>[{p}]</Fragment>;
  })}</>;
}

export interface ActionDetailsProps {
  action: ActionKind;
  investigator: string;
  actionsRemaining: number;
  /** The investigator is engaged and this action provokes attacks of opportunity. */
  provokes: boolean;
  icon: ReactNode;
  onConfirm: () => void;
  onCancel: () => void;
}

/** Step 2.2.1, before an action is taken: what the action does, from the app's summary and the
 *  Arkham Grimoire's own wording, with Confirm and Cancel. Nothing changes until Confirm. */
export function ActionDetails({ action, investigator, actionsRemaining, provokes, icon, onConfirm, onCancel }: ActionDetailsProps) {
  const ui = useUI();
  const [entry, setEntry] = useState<OfficialEntry | null | undefined>(undefined);
  const skill = testedSkill(action);
  const title = ACTION_TITLE[action];
  const resign = action === 'resign';

  useEffect(() => {
    let live = true;
    import('../pdf').then(({ loadOfficialGlossary }) => loadOfficialGlossary())
      .then((all) => { if (live) setEntry(all.find((e) => e.heading === OFFICIAL_HEADING[action]) ?? null); })
      .catch(() => { if (live) setEntry(null); });
    return () => { live = false; };
  }, [action]);

  useEffect(() => {
    const on = (e: KeyboardEvent) => { if (e.key === 'Escape') onCancel(); };
    window.addEventListener('keydown', on);
    return () => window.removeEventListener('keydown', on);
  }, [onCancel]);

  const after = resign ? null : actionsRemaining - 1;
  const openGrimoire = (page: number) => { onCancel(); ui.openRules({ document: 'grimoire', page }); };

  // Portalled to <body>: the action panel sits inside a transformed card, which would trap a fixed overlay.
  return createPortal(
    <div className="dialog-backdrop" onMouseDown={(e) => { if (e.target === e.currentTarget) onCancel(); }}>
      <div className="dialog action-details" role="dialog" aria-modal="true" aria-labelledby="action-details-title">
        <header className={'ad-head' + (resign ? ' blood' : '')}>
          <span className="ad-icon">{icon}</span>
          <span className="stack" style={{ minWidth: 0 }}>
            <span id="action-details-title" className="ad-title">{title} action</span>
            <span className="ad-sub">{investigator}{skill ? ` · ${SKILL_TITLE[skill]} test` : ''}</span>
          </span>
        </header>

        <div className="ad-body scroll">
          <p className="ad-summary"><Rich text={ACTION_SUMMARY[action]} /></p>

          <div className="ad-facts">
            {resign ? (
              <div className="row gap8"><DoorOpen size={16} style={{ flexShrink: 0 }} /><span>{investigator} leaves the scenario and the game ends here.</span></div>
            ) : (
              <div className="row gap8">
                <ActionPips remaining={Math.max(0, after ?? 0)} size={9} />
                <span>Costs 1 action. {investigator} will have {after} left.</span>
              </div>
            )}
            {skill && <div className="row gap8"><Glyph name={`skill-${skill === 'combat' ? 'fight' : skill}`} size={16} /><span>Next, the skill test guide walks you through the {SKILL_TITLE[skill]} test.</span></div>}
          </div>

          {provokes && (
            <div className="ad-warning"><AlertTriangle size={16} style={{ flexShrink: 0, marginTop: 2 }} />
              <span><b>Attack of opportunity.</b> {investigator} is engaged. After paying this action's cost, each ready enemy engaged with them attacks (damage and horror). These attacks don't exhaust the enemies. Then the {title} action resolves.</span>
            </div>
          )}

          <section className="ad-official">
            <div className="ad-official-head">From the Arkham Grimoire{entry ? `, p. ${entry.page}` : ''}</div>
            {entry === undefined ? (
              <div className="row gap8 soft"><div className="spinner small" /> Reading the Grimoire…</div>
            ) : entry ? (
              <>
                {entry.paragraphs.map((p, i) => <p key={i} className={p.startsWith('•') ? 'bullet' : ''}><OfficialText text={p.replace(/^•\s*/, '')} /></p>)}
                <button className="link-btn frame" onClick={() => openGrimoire(entry.page)}><BookOpen size={14} /> Open in the Grimoire</button>
              </>
            ) : (
              <div className="soft">The Grimoire couldn't be read on this device. The summary above still applies.</div>
            )}
          </section>
        </div>

        <div className="ad-actions">
          <button className="btn-secondary" onClick={onCancel}>Cancel</button>
          <button className={'btn-primary' + (resign ? ' blood' : '')} onClick={onConfirm} autoFocus>
            {resign ? 'Resign' : 'Confirm'}
          </button>
        </div>
      </div>
    </div>,
    document.body,
  );
}
