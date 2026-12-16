import { useEffect, useState, type CSSProperties } from 'react';
import {
  BookOpen, Check, ChevronLeft, ClipboardList, Crown, Flag, Play, RotateCcw, ScrollText, Skull, Trash2, Trophy, Volume2,
} from 'lucide-react';
import { useStore } from '../../store';
import { useCampaigns } from '../../campaignStore';
import { useNav } from '../../nav';
import { BulletList, Dialog, Ornament, useUI } from '../../ui';
import { bagSize, campaignDef, DIFFICULTY_TITLE, type CampaignStep } from '../../model/campaigns';
import { completeStep, currentStep, investigatorLabel, isFinished, toggleBagChange, type Campaign } from '../../model/campaign';
import { BagView, GuideLink, SectionTitle } from './common';
import { storyFor } from '../../model/story';
import { StorySheet } from './Story';
import { SetupGuideSheet, type SetupInfo } from './SetupGuide';
import { CAMPAIGN_ART, CAMPAIGN_ART_FOCUS } from '../../art';

const KIND_TITLE: Record<CampaignStep['kind'], string> = { prologue: 'Prologue', scenario: 'Scenario', interlude: 'Interlude', epilogue: 'Epilogue' };
export const stepBadge = (s: CampaignStep) => s.numeral ?? KIND_TITLE[s.kind].slice(0, 3);

export function CampaignHub({ id }: { id: string }) {
  const campaigns = useCampaigns();
  const c = campaigns.get(id);
  const nav = useNav();
  if (!c) {
    return (
      <div className="screen parchment-bg">
        <div className="center-col stack gap16" style={{ maxWidth: 480, padding: 40 }}>
          <div className="t-heading">This campaign no longer exists.</div>
          <button className="btn-primary" onClick={() => nav.go({ name: 'menu' })}>Main menu</button>
        </div>
      </div>
    );
  }
  return <Hub c={c} />;
}

function Hub({ c }: { c: Campaign }) {
  const campaigns = useCampaigns();
  const store = useStore();
  const nav = useNav();
  const ui = useUI();
  const def = campaignDef(c.def);
  const cur = currentStep(c);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [confirmRestart, setConfirmRestart] = useState(false);
  const selected = def.steps.find((s) => s.id === selectedId) ?? cur;
  const isCurrent = !!selected && selected.id === cur?.id;
  const finished = isFinished(c);
  const update = (f: (c: Campaign) => void) => campaigns.update(c.id, f);
  const active = c.investigators.filter((i) => i.status === 'active');
  const lead = Math.min(c.leadIndex, Math.max(0, active.length - 1));

  const [flow, setFlow] = useState<null | 'prologue' | 'story' | 'setup' | 'storyOnly' | 'setupOnly'>(null);
  const prologue = storyFor(def.id, def.steps[0].id, 'campaign-start');
  useEffect(() => {
    if (!c.prologueShown && prologue.length) setFlow('prologue');
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const intro = selected ? storyFor(def.id, selected.id, 'intro', c.notes) : [];
  const stepStory = selected ? [...storyFor(def.id, selected.id, 'campaign-start'), ...intro] : [];
  const setupInfo: SetupInfo = {
    def: def.id, step: selected, difficulty: c.difficulty, bag: c.bag, campaignPlay: true, notes: c.notes,
    campaignSetup: !c.history.some((h) => def.steps.find((s) => s.id === h.stepId)?.kind === 'scenario'),
    investigators: active.map((i) => ({ name: investigatorLabel(i), physical: i.physical, mental: i.mental })),
    lead: active[lead] ? investigatorLabel(active[lead]) : undefined,
  };
  const begin = () => {
    if (!selected) return;
    setFlow(null);
    store.start(active.map(investigatorLabel), lead, { kind: 'campaign', campaignId: c.id, def: c.def, stepId: selected.id });
  };
  const start = () => setFlow(intro.length ? 'story' : 'setup');
  const resume = () => c.currentGame && store.resume(c.currentGame);

  return (
    <div className="screen parchment-bg">
      <header className="topbar">
        <div className="side"><button className="icon-btn" onClick={() => nav.go({ name: 'menu' })} aria-label="Main menu"><ChevronLeft size={22} /> Menu</button></div>
        <div className="title"><div className="main">{def.title}</div><div className="sub">{DIFFICULTY_TITLE[c.difficulty]} · Campaign</div></div>
        <div className="side right">
          <button className="icon-btn" aria-label="Campaign guide" title="Campaign guide (PDF)" onClick={() => ui.openRules({ document: def.guide, page: selected?.page ?? 1 })}><BookOpen size={21} /></button>
          <button className="icon-btn" aria-label="Campaign log" title="Campaign log" onClick={() => nav.openCampaignLog(c.id)}><ScrollText size={21} /></button>
        </div>
      </header>
      <main className="scroll flex1">
        <div className="center-col stack gap18" style={{ maxWidth: 760, padding: '16px 18px 40px' }}>
          <div className="campaign-banner" aria-hidden style={{ backgroundImage: `url(${CAMPAIGN_ART[def.id]})`, '--focus': CAMPAIGN_ART_FOCUS[def.id] } as CSSProperties} />
          {finished && (
            <div className="framed row gap12">
              {c.outcome === 'lose' ? <Skull size={30} color="var(--blood)" /> : <Trophy size={30} color="var(--gold)" />}
              <div className="flex1">
                <div className="t-heading" style={{ fontSize: 19 }}>{c.outcome === 'lose' ? 'The investigators lost the campaign' : 'The campaign is complete'}</div>
                <div className="t-caption soft">The campaign log stays here to read and edit.</div>
              </div>
            </div>
          )}

          {selected && (
            <section className="framed stack gap12" aria-label="Current step">
              <div className="row gap8">
                <span className="tl-badge">{stepBadge(selected)}</span>
                <div className="flex1">
                  <div className="t-caption soft">{isCurrent ? 'Up next' : c.completed.includes(selected.id) ? 'Played' : 'Later'} · {KIND_TITLE[selected.kind]}</div>
                  <div className="t-title" style={{ fontSize: 22 }}>{selected.title}</div>
                </div>
              </div>
              <div className="row gap14" style={{ flexWrap: 'wrap' }}>
                <GuideLink def={def.id} page={selected.page}>Read in the guide (p. {selected.page})</GuideLink>
                {selected.setupPage && selected.setupPage !== selected.page && <GuideLink def={def.id} page={selected.setupPage}>Setup (p. {selected.setupPage})</GuideLink>}
                {selected.resolutionsPage && <GuideLink def={def.id} page={selected.resolutionsPage}>Resolutions (p. {selected.resolutionsPage})</GuideLink>}
              </div>
              {selected.reminders && <BulletList lines={selected.reminders} />}
              {(stepStory.length > 0 || selected.kind === 'scenario') && (
                <div className="row gap14" style={{ flexWrap: 'wrap' }}>
                  {stepStory.length > 0 && <button className="link-btn" onClick={() => setFlow('storyOnly')}><Volume2 size={14} /> {selected.kind === 'scenario' ? 'Read the intro' : 'Read the story'}</button>}
                  {selected.kind === 'scenario' && <button className="link-btn" onClick={() => setFlow('setupOnly')}><ClipboardList size={14} /> Setup guide</button>}
                </div>
              )}

              {isCurrent && !finished && selected.bagChanges?.map((ch, i) => {
                const on = c.appliedBagChanges.includes(`${selected.id}:${i}`);
                return (
                  <button key={i} className={'choice' + (on ? ' on' : '')} aria-pressed={on} onClick={() => update((d) => toggleBagChange(d, selected, i))}>
                    <span className={'checkbox' + (on ? ' on' : '')}>{on && <Check size={14} strokeWidth={3} />}</span>
                    <span className="flex1"><div className="c-title" style={{ fontSize: 15 }}>{ch.label}</div><div className="c-sub">{on ? 'Added to the chaos bag. Tap to undo.' : 'Tap when you set up the scenario.'}</div></span>
                  </button>
                );
              })}

              {isCurrent && !finished && selected.kind === 'scenario' && (
                <>
                  <div className="stack gap6">
                    <div className="sidebar-heading">Lead investigator</div>
                    <div className="row gap8" style={{ flexWrap: 'wrap' }}>
                      {active.map((inv, i) => (
                        <button key={inv.id} className={'chip' + (lead === i ? ' on' : '')} aria-pressed={lead === i}
                          onClick={() => update((d) => { d.leadIndex = i; })}>
                          <Crown size={13} fill={lead === i ? 'currentColor' : 'none'} style={{ verticalAlign: '-2px', marginRight: 4 }} />{investigatorLabel(inv)}
                        </button>
                      ))}
                    </div>
                    {active.length !== 2 && <div className="t-caption" style={{ color: 'var(--blood)' }}>The round tracker needs two investigators. Replace a killed or insane investigator in the campaign log.</div>}
                  </div>
                  {c.currentGame ? (
                    <div className="stack gap8">
                      <button className="btn-primary" onClick={resume}><Play size={18} fill="currentColor" /> Resume scenario · Round {c.currentGame.round}</button>
                      <div className="row gap8">
                        <button className="btn-secondary flex1" onClick={() => nav.openResolution(c.id)}><Flag size={16} /> Record resolution</button>
                        <button className="btn-secondary blood flex1" onClick={() => setConfirmRestart(true)}><RotateCcw size={16} /> Restart</button>
                      </div>
                    </div>
                  ) : (
                    <div className="stack gap8">
                      <button className="btn-primary" disabled={active.length !== 2} onClick={start}><Play size={18} fill="currentColor" /> Start scenario</button>
                      <button className="btn-secondary" onClick={() => nav.openResolution(c.id)}><Flag size={16} /> Played without the tracker? Record the resolution</button>
                    </div>
                  )}
                </>
              )}
              {isCurrent && !finished && selected.kind !== 'scenario' && (
                selected.resolutions
                  ? <button className="btn-primary" onClick={() => nav.openResolution(c.id)}><Flag size={18} /> Record the outcome</button>
                  : <button className="btn-primary" onClick={() => update((d) => completeStep(d, selected.id))}><Check size={18} /> Done reading, continue</button>
              )}
              {!isCurrent && !finished && (
                <button className="btn-secondary" onClick={() => { update((d) => { d.stepIndex = def.steps.findIndex((s) => s.id === selected.id); }); setSelectedId(null); }}>
                  Make this the next step
                </button>
              )}
            </section>
          )}

          <section className="stack gap8" aria-label="Chaos bag">
            <SectionTitle right={<button className="link-btn" onClick={() => nav.openCampaignLog(c.id)}>Edit</button>}>Chaos bag · {bagSize(c.bag)} tokens</SectionTitle>
            <BagView bag={c.bag} />
          </section>

          <section className="stack gap8" aria-label="Investigators">
            <SectionTitle right={<button className="link-btn" onClick={() => nav.openCampaignLog(c.id)}>Campaign log</button>}>Investigators</SectionTitle>
            <div className="stack gap8">
              {c.investigators.map((inv) => (
                <div key={inv.id} className={'inv-block row gap10' + (inv.status !== 'active' ? ' out' : '')}>
                  <div className="flex1">
                    <div className="t-heading" style={{ fontSize: 16 }}>{investigatorLabel(inv)}{inv.player && <span className="soft" style={{ fontWeight: 500 }}> · {inv.player}</span>}</div>
                    <div className="t-caption soft">{inv.xp} XP unspent · Physical trauma {inv.physical} · Mental trauma {inv.mental}{inv.storyAssets.length ? ` · ${inv.storyAssets.join(', ')}` : ''}</div>
                  </div>
                  {inv.status !== 'active' && <span className="tag blood">{inv.status === 'killed' ? 'Killed' : 'Insane'}</span>}
                </div>
              ))}
            </div>
          </section>

          <section className="stack gap8" aria-label="Campaign steps">
            <SectionTitle>Campaign</SectionTitle>
            <div className="timeline">
              {def.steps.map((s) => {
                const done = c.completed.includes(s.id);
                const now = s.id === cur?.id;
                return (
                  <button key={s.id} className={'tl-item' + (now ? ' current' : '') + (done ? ' done' : '') + (selected?.id === s.id && !now ? ' sel' : '')}
                    onClick={() => setSelectedId(s.id)} aria-current={now ? 'step' : undefined}>
                    <span className="tl-badge">{stepBadge(s)}</span>
                    <span className="flex1" style={{ fontWeight: now ? 700 : 500 }}>{s.title}</span>
                    {done && <Check size={18} color="var(--teal)" />}
                    {now && c.currentGame && <span className="tag">In play</span>}
                  </button>
                );
              })}
            </div>
          </section>

          <div style={{ padding: '0 60px' }}><Ornament /></div>
          <button className="btn-secondary blood" onClick={() => setConfirmDelete(true)}><Trash2 size={16} /> Abandon campaign</button>
        </div>
      </main>
      {flow === 'prologue' && (
        <StorySheet def={def.id} passages={prologue} heading="The Campaign Begins" continueLabel="Begin" autoPlay
          onClose={() => { update((d) => { d.prologueShown = true; }); setFlow(null); }}
          onContinue={() => { update((d) => { d.prologueShown = true; }); setFlow(null); }} />
      )}
      {flow === 'story' && <StorySheet def={def.id} passages={intro} heading="Scenario Intro" continueLabel="Continue to setup" autoPlay onClose={() => setFlow(null)} onContinue={() => setFlow('setup')} />}
      {flow === 'storyOnly' && <StorySheet def={def.id} passages={stepStory} heading={selected?.title ?? 'Story'} onClose={() => setFlow(null)} />}
      {flow === 'setup' && <SetupGuideSheet info={setupInfo} onClose={() => setFlow(null)} onBegin={begin} />}
      {flow === 'setupOnly' && <SetupGuideSheet info={setupInfo} onClose={() => setFlow(null)} />}
      {confirmDelete && (
        <Dialog title="Abandon this campaign?" message="The campaign log and any scenario in progress will be deleted. This can’t be undone."
          actions={[
            { label: 'Abandon Campaign', role: 'destructive', onSelect: () => { nav.go({ name: 'menu' }); campaigns.remove(c.id); } },
            { label: 'Cancel', role: 'cancel' },
          ]} onClose={() => setConfirmDelete(false)} />
      )}
      {confirmRestart && (
        <Dialog title="Restart the scenario?" message="The scenario in progress will be discarded. The campaign log is kept."
          actions={[
            { label: 'Restart Scenario', role: 'destructive', onSelect: () => update((d) => { d.currentGame = null; }) },
            { label: 'Cancel', role: 'cancel' },
          ]} onClose={() => setConfirmRestart(false)} />
      )}
    </div>
  );
}
