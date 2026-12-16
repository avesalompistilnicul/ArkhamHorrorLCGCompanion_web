import { useState } from 'react';
import { ChevronLeft, Crown, Flame, Info, Map as MapIcon, Swords } from 'lucide-react';
import { useStore } from '../../store';
import { useCampaigns } from '../../campaignStore';
import { useNav } from '../../nav';
import {
  bag, bagSize, CAMPAIGNS, campaignDef, CORE_INVESTIGATORS, DIFFICULTIES, DIFFICULTY_TITLE, type CampaignDef, type Difficulty,
} from '../../model/campaigns';
import { newCampaign, standaloneBag } from '../../model/campaign';
import { BagView, GuideLink } from './common';
import { storyFor } from '../../model/story';
import { StorySheet } from './Story';
import { SetupGuideSheet } from './SetupGuide';
import { CAMPAIGN_ART } from '../../art';

const OTHER = '__other';
/** The round tracker handles two investigators for now. */
const PLAYERS = 2;

interface Pick { investigator: string; other: string; player: string }
const nameOf = (p: Pick) => (p.investigator === OTHER ? p.other.trim() : p.investigator);

/** New campaign (choose campaign → difficulty → investigators) or new standalone scenario
 *  (choose scenario → difficulty → investigators). */
export function NewGame({ mode: kind }: { mode: 'campaign' | 'standalone' | 'oneShot' }) {
  const mode = kind === 'campaign' ? 'campaign' : 'standalone';
  const list = CAMPAIGNS.filter((c) => !!c.oneShot === (kind === 'oneShot'));
  const nav = useNav();
  const store = useStore();
  const campaigns = useCampaigns();
  const [page, setPage] = useState(0);
  const [defId, setDefId] = useState<CampaignDef['id'] | null>(null);
  const [stepId, setStepId] = useState<string | null>(null);
  const [difficulty, setDifficulty] = useState<Difficulty>('standard');
  const [picks, setPicks] = useState<Pick[]>(() => CORE_INVESTIGATORS.slice(0, PLAYERS).map((i) => ({ investigator: i.name, other: '', player: '' })));
  const [lead, setLead] = useState(0);

  const def = defId ? campaignDef(defId) : null;
  const step = def && stepId ? def.steps.find((s) => s.id === stepId) ?? null : null;
  const pages = ['choose', 'difficulty', 'investigators'] as const;
  const names = picks.map(nameOf);
  const duplicate = names.some((n, i) => n && names.indexOf(n) !== i);
  const ready = names.every(Boolean) && !duplicate;
  const canNext = page === 0 ? (mode === 'campaign' ? !!def : !!step) : true;

  const back = () => (page === 0 ? nav.go({ name: 'menu' }) : setPage(page - 1));
  const finish = () => {
    if (!def || !ready) return;
    if (mode === 'campaign') {
      const c = newCampaign(def.id, difficulty, picks.map((p) => ({ player: p.player, investigator: nameOf(p) })), lead);
      campaigns.add(c);
      nav.go({ name: 'hub', id: c.id });
    } else if (step) {
      setFlow(storyFor(def.id, step.id, 'intro').length ? 'story' : 'setup');
    }
  };
  const [flow, setFlow] = useState<null | 'story' | 'setup'>(null);
  const beginStandalone = () => {
    if (!def || !step) return;
    store.start(names, lead, { kind: 'standalone', def: def.id, stepId: step.id, difficulty, bag: standaloneBag(def.id, step.id, difficulty).bag });
  };

  const title = kind === 'campaign' ? 'New Campaign' : kind === 'oneShot' ? 'One-Shot Scenario' : 'Standalone Campaign Scenario';
  return (
    <div className="screen parchment-bg">
      <header className="topbar">
        <div className="side"><button className="icon-btn" onClick={back} aria-label="Back"><ChevronLeft size={22} /> {page === 0 ? 'Menu' : 'Back'}</button></div>
        <div className="title"><div className="main">{title}</div><div className="sub">Step {page + 1} of 3</div></div>
        <div className="side right" />
      </header>
      <main className="scroll flex1">
        <div className="center-col stack gap16" style={{ maxWidth: 640, padding: '16px 18px 40px' }}>
          <div className="wizard-steps" aria-hidden>{pages.map((p, i) => <span key={p} className={i <= page ? 'on' : ''} />)}</div>

          {page === 0 && mode === 'campaign' && (
            <section className="stack gap10">
              <div className="t-heading" style={{ fontSize: 21 }}>Choose a campaign</div>
              {list.map((c) => (
                <button key={c.id} className={'choice' + (defId === c.id ? ' on' : '')} aria-pressed={defId === c.id} onClick={() => setDefId(c.id)}>
                  <span className={'radio' + (defId === c.id ? ' on' : '')} />
                  <span className="flex1">
                    <div className="c-title">{c.title}</div>
                    <div className="c-sub">{c.box} · {c.blurb}</div>
                  </span>
                  <img className="choice-art" src={CAMPAIGN_ART[c.id]} alt="" />
                </button>
              ))}
              {def && <div><GuideLink def={def.id} page={def.setupPage}>Read the campaign setup (p. {def.setupPage})</GuideLink></div>}
            </section>
          )}

          {page === 0 && mode === 'standalone' && (
            <section className="stack gap14">
              <div className="t-heading" style={{ fontSize: 21 }}>Choose a scenario</div>
              {list.map((c) => (
                <div className="stack gap8" key={c.id}>
                  {kind !== 'oneShot' && <div className="sidebar-heading">{c.title}</div>}
                  {c.steps.filter((s) => s.kind === 'scenario').map((s) => {
                    const on = defId === c.id && stepId === s.id;
                    return (
                      <button key={s.id} className={'choice' + (on ? ' on' : '')} aria-pressed={on} onClick={() => { setDefId(c.id); setStepId(s.id); }}>
                        <span className={'radio' + (on ? ' on' : '')} />
                        <span className="flex1">
                          <div className="c-title">{s.numeral ? `${s.numeral}. ` : ''}{s.title}</div>
                          <div className="c-sub">{s.standalonePage ? `Standalone rules on page ${s.standalonePage}` : `Setup on page ${s.setupPage ?? s.page}`}</div>
                        </span>
                      </button>
                    );
                  })}
                </div>
              ))}
            </section>
          )}

          {page === 1 && def && (
            <section className="stack gap10">
              <div className="t-heading" style={{ fontSize: 21 }}>Choose difficulty</div>
              {DIFFICULTIES.map((d) => {
                const b = mode === 'campaign' ? bag(def.bags[d]) : standaloneBag(def.id, stepId!, d).bag;
                return (
                  <button key={d} className={'choice' + (difficulty === d ? ' on' : '')} aria-pressed={difficulty === d} onClick={() => setDifficulty(d)}>
                    <span className={'radio' + (difficulty === d ? ' on' : '')} />
                    <span className="flex1 stack gap8">
                      <span><div className="c-title">{DIFFICULTY_TITLE[d]}</div><div className="c-sub italic">“{def.difficultyHints[d]}” · {bagSize(b)} tokens</div></span>
                      <BagView bag={b} size={24} />
                    </span>
                  </button>
                );
              })}
              {mode === 'standalone' && step && (
                <div className="row gap6 t-caption soft"><Info size={14} />
                  {step.standaloneBags ? <>Standalone bag from page {step.standalonePage}.</> : <>Campaign bag with this campaign’s additions up to this scenario. Check the guide for standalone rules.</>}
                </div>
              )}
            </section>
          )}

          {page === 2 && def && (
            <section className="stack gap12">
              <div className="t-heading" style={{ fontSize: 21 }}>Choose investigators</div>
              {picks.map((p, i) => {
                const taken = picks.filter((_, j) => j !== i).map((q) => q.investigator);
                return (
                  <div className="framed stack gap10" key={i}>
                    <div className="row gap8">
                      <button className="crown-btn" onClick={() => setLead(i)} aria-label={lead === i ? 'Lead investigator' : 'Make lead investigator'} aria-pressed={lead === i}>
                        <Crown size={22} color={lead === i ? 'var(--gold)' : 'rgba(42,33,24,0.36)'} fill={lead === i ? 'var(--gold)' : 'none'} />
                      </button>
                      <div className="t-heading flex1">Investigator {i + 1}{lead === i ? ' · lead' : ''}</div>
                    </div>
                    <select className="select-input" aria-label={`Investigator ${i + 1}`} value={p.investigator}
                      onChange={(e) => setPicks((ps) => ps.map((q, j) => (j === i ? { ...q, investigator: e.target.value } : q)))}>
                      {CORE_INVESTIGATORS.map((c) => (
                        <option key={c.name} value={c.name} disabled={taken.includes(c.name)}>{c.name} ({c.role})</option>
                      ))}
                      <option value={OTHER}>Other investigator…</option>
                    </select>
                    {p.investigator === OTHER && (
                      <input className="name-input" placeholder="Investigator name" aria-label={`Investigator ${i + 1} name`} value={p.other} autoCapitalize="words"
                        onChange={(e) => setPicks((ps) => ps.map((q, j) => (j === i ? { ...q, other: e.target.value } : q)))} />
                    )}
                    <input className="name-input" placeholder="Player name (optional)" aria-label={`Player ${i + 1} name`} value={p.player} autoCapitalize="words"
                      onChange={(e) => setPicks((ps) => ps.map((q, j) => (j === i ? { ...q, player: e.target.value } : q)))} />
                  </div>
                );
              })}
              {duplicate && <div className="t-caption" style={{ color: 'var(--blood)' }}>Each investigator can only be chosen once.</div>}
              <div className="row gap6 t-caption soft"><Info size={14} /> Two-investigator games are supported for now. Tap the crown to choose the lead investigator.</div>
            </section>
          )}

          {page < 2 ? (
            <button className="btn-primary" disabled={!canNext} onClick={() => setPage(page + 1)}>Continue</button>
          ) : (
            <button className="btn-primary" disabled={!ready} onClick={finish}>
              {mode === 'campaign' ? <><MapIcon size={18} /> Begin the Campaign</> : <><Swords size={18} /> Begin the Scenario</>}
            </button>
          )}
          {page === 2 && mode === 'standalone' && step && (
            <div className="row gap6 t-caption soft" style={{ justifyContent: 'center' }}><Flame size={14} /> {def?.title}: {step.title}, {DIFFICULTY_TITLE[difficulty]}</div>
          )}
        </div>
      </main>
      {flow === 'story' && def && step && (
        <StorySheet def={def.id} passages={storyFor(def.id, step.id, 'intro')} heading="Scenario Intro" continueLabel="Continue to setup" autoPlay
          onClose={() => setFlow(null)} onContinue={() => setFlow('setup')} />
      )}
      {flow === 'setup' && def && step && (
        <SetupGuideSheet onClose={() => setFlow(null)} onBegin={beginStandalone} info={{
          def: def.id, step, difficulty, standalone: true, bag: standaloneBag(def.id, step.id, difficulty).bag,
          investigators: names.map((n) => ({ name: n })), lead: names[lead],
        }} />
      )}
    </div>
  );
}
