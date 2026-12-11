import { useState } from 'react';
import { Check, Info, Volume2 } from 'lucide-react';
import { resolutionStory } from '../../model/story';
import { StorySheet } from './Story';
import { useCampaigns } from '../../campaignStore';
import { useStore } from '../../store';
import { BulletList, Sheet, ValueStepper } from '../../ui';
import { campaignDef, type Resolution } from '../../model/campaigns';
import {
  ALL, applyResolution, currentStep, defaultResolutionEntry, investigatorLabel, type Campaign, type ResolutionEntry,
} from '../../model/campaign';
import { GuideLink, SectionTitle, tokenName } from './common';

/** Records the end of the current step: the resolution, experience, trauma, story assets and
 *  the campaign log entries the guide asks for, pre-filled from the chosen resolution. */
export function ResolutionSheet({ id, onClose }: { id: string; onClose: () => void }) {
  const campaigns = useCampaigns();
  const c = campaigns.get(id);
  const step = c ? currentStep(c) : null;
  if (!c || !step) return null;
  return (
    <Sheet onClose={onClose} label="Record resolution">
      <Form c={c} onClose={onClose} />
    </Sheet>
  );
}

const OTHER: Resolution = { id: 'other', label: 'Something else (fill in by hand)', page: 0 };

function Form({ c, onClose }: { c: Campaign; onClose: () => void }) {
  const campaigns = useCampaigns();
  const store = useStore();
  const def = campaignDef(c.def);
  const step = currentStep(c)!;
  const options = [...(step.resolutions ?? []), OTHER];
  const [entry, setEntry] = useState<ResolutionEntry | null>(null);
  const [reading, setReading] = useState(false);
  const r = entry?.resolution ?? null;
  const set = (f: (e: ResolutionEntry) => void) => setEntry((e) => { if (!e) return e; const d = structuredClone(e); f(d); return d; });
  const stepNotes = def.notes.filter((n) => n.step === step.id);
  const named = (def.namedNotes ?? []).filter((n) => n.id === r?.named || (r === OTHER && n.step === step.id));
  const isScenario = step.kind === 'scenario';

  const record = () => {
    if (!entry) return;
    const e = { ...entry, resolution: entry.resolution === OTHER ? null : entry.resolution };
    campaigns.update(c.id, (d) => applyResolution(d, e));
    if (store.state?.context?.kind === 'campaign' && store.state.context.campaignId === c.id) store.reset(false);
    onClose();
  };

  const per = (title: string, key: 'xp' | 'physical' | 'mental', max: number) => (
    <div className="on-light stack gap4">
      {c.investigators.map((inv) => (
        <ValueStepper key={inv.id} title={`${investigatorLabel(inv)}${title}`} value={entry![key][inv.id] ?? 0} min={0} max={max}
          onChange={(v) => set((d) => { d[key][inv.id] = v; })} />
      ))}
    </div>
  );

  return (
    <>
      <header className="topbar">
        <div className="side"><button className="text-btn" onClick={onClose}>Cancel</button></div>
        <div className="title"><div className="main">{isScenario ? 'Record Resolution' : 'Record Outcome'}</div><div className="sub">{step.title}</div></div>
        <div className="side right"><button className="text-btn" disabled={!entry} onClick={record}>Record</button></div>
      </header>
      <div className="scroll flex1">
        <div className="center-col stack gap22" style={{ maxWidth: 680, padding: '16px 16px 40px' }}>
          <section className="stack gap8">
            <SectionTitle right={step.resolutionsPage ? <GuideLink def={def.id} page={step.resolutionsPage} /> : <GuideLink def={def.id} page={step.page} />}>
              {isScenario ? 'Which resolution did you reach?' : 'What happened?'}
            </SectionTitle>
            {options.map((o) => {
              const on = r?.id === o.id;
              return (
                <button key={o.id} className={'choice' + (on ? ' on' : '')} aria-pressed={on} onClick={() => { setEntry(defaultResolutionEntry(c, step, o)); if (o !== OTHER && resolutionStory(def.id, step.id, o, step.sharedResolution).length) setReading(true); }}>
                  <span className={'radio' + (on ? ' on' : '')} />
                  <span className="flex1">
                    <div className="c-title" style={{ fontSize: 15 }}>{o.label}</div>
                    {o.page > 0 && <div className="c-sub">Page {o.page}{o.outcome === 'win' ? ' · the investigators win the campaign' : o.outcome === 'lose' ? ' · the investigators lose the campaign' : ''}</div>}
                  </span>
                </button>
              );
            })}
            {step.resolutionNote && <div className="row gap6 t-caption soft" style={{ alignItems: 'flex-start' }}><Info size={14} style={{ flexShrink: 0, marginTop: 1 }} /> {step.resolutionNote}</div>}
          </section>

          {entry && (
            <>
              {r && r !== OTHER && r.page > 0 && (
                <div className="row gap14" style={{ flexWrap: 'wrap' }}>
                  {resolutionStory(def.id, step.id, r, step.sharedResolution).length > 0 && (
                    <button className="link-btn" onClick={() => setReading(true)}><Volume2 size={14} /> Read and narrate this resolution</button>
                  )}
                  <GuideLink def={def.id} page={r.page}>Guide p. {r.page}</GuideLink>
                </div>
              )}
              {r?.also && (
                <section className="stack gap8">
                  <SectionTitle>Also from the guide</SectionTitle>
                  <BulletList lines={r.also} />
                </section>
              )}

              {(stepNotes.length > 0 || named.length > 0) && (
                <section className="stack gap6" aria-label="Campaign log entries">
                  <SectionTitle>Record in the campaign log</SectionTitle>
                  {stepNotes.map((n) => {
                    const on = entry.notes.includes(n.id) || (c.notes.includes(n.id) && !entry.notes.includes(`-${n.id}`));
                    const already = c.notes.includes(n.id);
                    return (
                      <button key={n.id} className={'log-note' + (on ? ' rec' : '')} aria-pressed={on}
                        onClick={() => set((d) => {
                          const turnOff = (id: string) => {
                            d.notes = d.notes.filter((x) => x !== id);
                            if (c.notes.includes(id) && !d.notes.includes(`-${id}`)) d.notes.push(`-${id}`);
                          };
                          if (on) { turnOff(n.id); return; }
                          d.notes = d.notes.filter((x) => x !== `-${n.id}`);
                          if (!already) d.notes.push(n.id);
                          // Notes in the same group exclude each other.
                          if (n.group) stepNotes.filter((x) => x.group === n.group && x.id !== n.id).forEach((x) => turnOff(x.id));
                        })}>
                        <span className={'checkbox' + (on ? ' on' : '')}>{on && <Check size={14} strokeWidth={3} />}</span>
                        <span className="txt flex1">{n.text}{already && <span className="t-caption soft"> (already recorded)</span>}</span>
                      </button>
                    );
                  })}
                  {named.map((nn) => (
                    <label key={nn.id} className={'log-note' + (entry.named[nn.id] ? ' rec' : '')} style={{ alignItems: 'center', flexWrap: 'wrap' }}>
                      <select className="select-input" style={{ fontSize: 15, padding: 6 }} value={entry.named[nn.id] ?? ''} aria-label={nn.label}
                        onChange={(e) => set((d) => { d.named[nn.id] = e.target.value; })}>
                        <option value="">[name]</option>
                        {nn.options.map((o) => <option key={o} value={o}>{o}</option>)}
                      </select>
                      <span className="txt">{nn.suffix}</span>
                    </label>
                  ))}
                </section>
              )}

              {(isScenario || r?.bonusXp || r === OTHER) && (
                <section className="stack gap6" aria-label="Experience">
                  <SectionTitle>Experience earned</SectionTitle>
                  <div className="t-caption soft">
                    {isScenario ? 'Add the victory X value of each card in the victory display. ' : ''}
                    {r?.bonusXp ? `Includes ${r.bonusXp} bonus experience. ` : ''}{r?.xpNote ? `${r.xpNote}.` : ''}
                  </div>
                  {per('', 'xp', 40)}
                </section>
              )}

              {(isScenario || r?.physical || r?.mental || r === OTHER) && (
                <section className="stack gap6" aria-label="Trauma">
                  <SectionTitle>Trauma suffered</SectionTitle>
                  {per(' · physical', 'physical', 10)}
                  {per(' · mental', 'mental', 10)}
                </section>
              )}

              {Object.keys(entry.storyAssets).length > 0 && (
                <section className="stack gap6" aria-label="Story assets">
                  <SectionTitle>Story assets & weaknesses</SectionTitle>
                  {Object.keys(entry.storyAssets).map((a) => (
                    <label key={a} className="row gap8" style={{ flexWrap: 'wrap' }}>
                      <span className="t-heading flex1" style={{ fontSize: 15 }}>{a}</span>
                      <select className="select-input" style={{ fontSize: 15, padding: 7 }} value={entry.storyAssets[a]} aria-label={`Bearer of ${a}`}
                        onChange={(e) => set((d) => { d.storyAssets[a] = e.target.value; })}>
                        <option value="">{a.includes('(reward)') ? 'Added to the card pool' : 'Nobody'}</option>
                        <option value={ALL}>Each investigator</option>
                        {c.investigators.map((inv) => <option key={inv.id} value={inv.id}>{investigatorLabel(inv)}</option>)}
                      </select>
                    </label>
                  ))}
                </section>
              )}

              {(r?.bag || r === OTHER) && (
                <section className="stack gap6" aria-label="Chaos bag">
                  <SectionTitle>Chaos bag</SectionTitle>
                  {(r?.bag?.add || r?.bag?.remove) && (
                    <CheckRow on={entry.applyBag} onToggle={() => set((d) => { d.applyBag = !d.applyBag; })}
                      label={r.bag.add ? `Add ${describe(r.bag.add)} for the rest of the campaign` : `Remove ${describe(r.bag.remove!)}`} />
                  )}
                  {r?.bag?.optional && (
                    <CheckRow on={entry.optionalBag} onToggle={() => set((d) => { d.optionalBag = !d.optionalBag; })}
                      label={r.bag.optional} sub="Take the 2 experience off the investigators above." />
                  )}
                  {r === OTHER && <div className="t-caption soft">Change the bag in the campaign log.</div>}
                </section>
              )}

              {(isScenario || step.kind !== 'prologue') && (
                <section className="stack gap6" aria-label="Status">
                  <SectionTitle>Killed or insane?</SectionTitle>
                  {c.investigators.map((inv) => (
                    <div key={inv.id} className="row gap8">
                      <span className="flex1 t-heading" style={{ fontSize: 15 }}>{investigatorLabel(inv)}</span>
                      <div className="segmented" style={{ minWidth: 220 }} role="radiogroup" aria-label={`${investigatorLabel(inv)} status`}>
                        {(['active', 'killed', 'insane'] as const).map((s) => (
                          <button key={s} role="radio" aria-checked={entry.status[inv.id] === s} className={entry.status[inv.id] === s ? 'on' : ''}
                            onClick={() => set((d) => { d.status[inv.id] = s; })}>{s === 'active' ? 'Fine' : s === 'killed' ? 'Killed' : 'Insane'}</button>
                        ))}
                      </div>
                    </div>
                  ))}
                </section>
              )}

              <section className="stack gap6">
                <SectionTitle>Anything else to record?</SectionTitle>
                <textarea className="text-area" placeholder="Optional note for the campaign log" value={entry.customNote} aria-label="Extra note"
                  onChange={(e) => { const v = e.target.value; set((d) => { d.customNote = v; }); }} />
              </section>

              <button className="btn-primary" onClick={record}><Check size={18} /> Record and continue</button>
            </>
          )}
        </div>
      </div>
      {reading && r && r !== OTHER && (
        <StorySheet def={def.id} passages={resolutionStory(def.id, step.id, r, step.sharedResolution)} heading={r.label.split(' (')[0]}
          continueLabel="Continue to the campaign log" autoPlay onClose={() => setReading(false)} onContinue={() => setReading(false)} />
      )}
    </>
  );
}

function describe(spec: string) {
  const parts = spec.split(/\s+/);
  const counts = new Map<string, number>();
  for (const p of parts) counts.set(p, (counts.get(p) ?? 0) + 1);
  return [...counts].map(([k, n]) => `${n} ${tokenName(k)} token${n > 1 ? 's' : ''}`).join(', ');
}

function CheckRow({ on, onToggle, label, sub }: { on: boolean; onToggle: () => void; label: string; sub?: string }) {
  return (
    <button className={'choice' + (on ? ' on' : '')} aria-pressed={on} onClick={onToggle}>
      <span className={'checkbox' + (on ? ' on' : '')}>{on && <Check size={14} strokeWidth={3} />}</span>
      <span className="flex1"><div className="c-title" style={{ fontSize: 15 }}>{label}</div>{sub && <div className="c-sub">{sub}</div>}</span>
    </button>
  );
}
