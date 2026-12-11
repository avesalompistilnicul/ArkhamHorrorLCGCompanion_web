// Campaign and standalone options inside the round tracker.
import { useState } from 'react';
import { BookOpen, Flag, ScrollText, ShoppingBag } from 'lucide-react';
import { resolutionStory } from '../../model/story';
import { StorySheet } from './Story';
import { useStore } from '../../store';
import { useNav } from '../../nav';
import { Sheet, useUI } from '../../ui';
import { bagSize, campaignDef, DIFFICULTY_TITLE } from '../../model/campaigns';
import type { GameState } from '../../model/types';
import { BagEditor, BagView, GuideLink, SectionTitle } from './common';

export function gameScenario(state: GameState) {
  const ctx = state.context;
  if (!ctx) return null;
  const def = campaignDef(ctx.def);
  const step = def.steps.find((s) => s.id === ctx.stepId) ?? null;
  return { ctx, def, step };
}

/** A strip naming the scenario, with the guide, log / bag and resolution a tap away. */
export function ScenarioBanner({ state }: { state: GameState }) {
  const info = gameScenario(state);
  const nav = useNav();
  const ui = useUI();
  if (!info) return null;
  const { ctx, def, step } = info;
  return (
    <div className="campaign-banner stack gap6" style={{ alignItems: 'stretch' }}>
      <div>
        <div style={{ fontWeight: 700 }}>{step?.numeral ? `${step.numeral}. ` : ''}{step?.title}</div>
        <div style={{ fontSize: 12, opacity: 0.85 }}>{def.title} · {ctx.kind === 'campaign' ? 'Campaign' : `Standalone, ${DIFFICULTY_TITLE[ctx.difficulty]}`}</div>
      </div>
      <div className="row gap12" style={{ flexWrap: 'wrap' }}>
        <button className="link-btn" onClick={() => ui.openRules({ document: def.guide, page: step?.setupPage ?? step?.page ?? 1 })}><BookOpen size={14} /> Guide</button>
        {ctx.kind === 'campaign' ? (
          <>
            <button className="link-btn" onClick={() => nav.openCampaignLog(ctx.campaignId)}><ScrollText size={14} /> Log & bag</button>
            <button className="link-btn" onClick={() => nav.openResolution(ctx.campaignId)}><Flag size={14} /> Resolution</button>
          </>
        ) : (
          <>
            <button className="link-btn" onClick={nav.openStandaloneBag}><ShoppingBag size={14} /> Chaos bag ({bagSize(ctx.bag)})</button>
            {step?.resolutions && <button className="link-btn" onClick={nav.openStandaloneResolutions}><Flag size={14} /> Resolutions</button>}
          </>
        )}
      </div>
    </div>
  );
}

/** The chaos bag of a standalone game, kept with the game. */
export function StandaloneBagSheet({ onClose }: { onClose: () => void }) {
  const store = useStore();
  const info = store.state ? gameScenario(store.state) : null;
  if (!info || info.ctx.kind !== 'standalone') return null;
  const { ctx, def, step } = info;
  return (
    <Sheet onClose={onClose} medium label="Chaos bag">
      <header className="topbar">
        <div className="side" />
        <div className="title"><div className="main">Chaos Bag</div><div className="sub">{step?.title} · {DIFFICULTY_TITLE[ctx.difficulty]}</div></div>
        <div className="side right"><button className="text-btn" onClick={onClose}>Done</button></div>
      </header>
      <div className="scroll">
        <div className="stack gap14" style={{ padding: 16 }}>
          <BagView bag={ctx.bag} />
          {step?.standalonePage && <GuideLink def={def.id} page={step.standalonePage}>Standalone rules (p. {step.standalonePage})</GuideLink>}
          <SectionTitle>{bagSize(ctx.bag)} tokens</SectionTitle>
          <BagEditor bag={ctx.bag} blood={def.usesBloodTokens} onChange={(b) => store.mutate((s) => { if (s.context?.kind === 'standalone') s.context.bag = b; })} />
        </div>
      </div>
    </Sheet>
  );
}

/** For a standalone game: pick the resolution reached, then read it (narrated). Nothing is recorded. */
export function StandaloneResolutionsSheet({ onClose }: { onClose: () => void }) {
  const store = useStore();
  const info = store.state ? gameScenario(store.state) : null;
  const [chosen, setChosen] = useState<string | null>(null);
  if (!info?.step?.resolutions) return null;
  const { def, step } = info;
  const r = step.resolutions!.find((x) => x.id === chosen);
  if (r) {
    return <StorySheet def={def.id} passages={resolutionStory(def.id, step.id, r, step.sharedResolution)} heading={r.label.split(' (')[0]} autoPlay
      onClose={() => setChosen(null)} />;
  }
  return (
    <Sheet onClose={onClose} medium label="Resolutions">
      <header className="topbar">
        <div className="side" />
        <div className="title"><div className="main">Which resolution?</div><div className="sub">{step.title}</div></div>
        <div className="side right"><button className="text-btn" onClick={onClose}>Close</button></div>
      </header>
      <div className="scroll">
        <div className="stack gap8" style={{ padding: 16 }}>
          {step.resolutions!.map((x) => (
            <button key={x.id} className="choice" onClick={() => setChosen(x.id)}>
              <span className="radio" />
              <span className="flex1"><div className="c-title" style={{ fontSize: 15 }}>{x.label}</div><div className="c-sub">Page {x.page} · read and narrate</div></span>
            </button>
          ))}
          {step.resolutionsPage && <GuideLink def={def.id} page={step.resolutionsPage} />}
        </div>
      </div>
    </Sheet>
  );
}
