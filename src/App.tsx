import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { StoreProvider, useStore } from './store';
import { CampaignProvider, useCampaigns } from './campaignStore';
import { NavContext, type Nav, type Screen } from './nav';
import { UIContext, type UI } from './ui';
import type { RulesTarget } from './model/rules';
import type { GameState } from './model/types';
import { Setup } from './components/Setup';
import { Tracker } from './components/Tracker';
import { Glossary } from './components/Glossary';
import { RulesViewer } from './components/RulesViewer';
import { MainMenu } from './components/campaign/MainMenu';
import { NewGame } from './components/campaign/NewGame';
import { CampaignHub } from './components/campaign/CampaignHub';
import { CampaignLogSheet } from './components/campaign/CampaignLog';
import { ResolutionSheet } from './components/campaign/Resolution';
import { StandaloneBagSheet, StandaloneResolutionsSheet } from './components/campaign/InGame';
import { demoState } from './demo';

function Root() {
  const store = useStore();
  const campaigns = useCampaigns();
  const [screen, setScreen] = useState<Screen>({ name: 'menu' });
  const [glossary, setGlossary] = useState(() => new URLSearchParams(location.search).has('glossary'));
  const [rules, setRules] = useState<RulesTarget | null>(null);
  const [logFor, setLogFor] = useState<string | null>(null);
  const [resolutionFor, setResolutionFor] = useState<string | null>(null);
  const [bagOpen, setBagOpen] = useState(false);
  const [resolutionsOpen, setResolutionsOpen] = useState(false);
  const openRules = useCallback((t?: RulesTarget) => setRules(t ?? { document: 'rulebook', page: 1 }), []);
  const ui = useMemo<UI>(() => ({ openRules, openGlossary: () => setGlossary(true) }), [openRules]);
  const nav = useMemo<Nav>(() => ({
    screen,
    go: setScreen,
    openCampaignLog: setLogFor,
    openResolution: setResolutionFor,
    openStandaloneBag: () => setBagOpen(true),
    openStandaloneResolutions: () => setResolutionsOpen(true),
  }), [screen]);

  // A campaign's scenario is saved in the campaign on every change.
  const state = store.state;
  const { update } = campaigns;
  useEffect(() => {
    if (state?.context?.kind === 'campaign') update(state.context.campaignId, (c) => { c.currentGame = state; });
  }, [state, update]);

  // Leaving a game returns to its campaign, or to the main menu.
  const previous = useRef<GameState | null>(null);
  useEffect(() => {
    const prev = previous.current;
    previous.current = state;
    if (prev && !state) {
      setScreen(prev.context?.kind === 'campaign' ? { name: 'hub', id: prev.context.campaignId } : { name: 'menu' });
    }
  }, [state]);

  let page;
  if (state) page = <Tracker />;
  else if (screen.name === 'quick') page = <Setup />;
  else if (screen.name === 'newCampaign') page = <NewGame key="c" mode="campaign" />;
  else if (screen.name === 'standalone') page = <NewGame key="s" mode="standalone" />;
  else if (screen.name === 'oneShot') page = <NewGame key="o" mode="oneShot" />;
  else if (screen.name === 'hub' && campaigns.get(screen.id)) page = <CampaignHub id={screen.id} />;  // an abandoned campaign falls back to the menu
  else page = <MainMenu />;

  return (
    <UIContext.Provider value={ui}>
      <NavContext.Provider value={nav}>
        {page}
        {logFor && <CampaignLogSheet id={logFor} onClose={() => setLogFor(null)} />}
        {resolutionFor && <ResolutionSheet id={resolutionFor} onClose={() => setResolutionFor(null)} />}
        {bagOpen && <StandaloneBagSheet onClose={() => setBagOpen(false)} />}
        {resolutionsOpen && <StandaloneResolutionsSheet onClose={() => setResolutionsOpen(false)} />}
        {glossary && <Glossary onClose={() => setGlossary(false)} />}
        {rules && <RulesViewer key={`${rules.document}-${rules.page}`} target={rules} onClose={() => setRules(null)} />}
      </NavContext.Provider>
    </UIContext.Provider>
  );
}

export function App() {
  const initial = import.meta.env.DEV ? demoState() : null;
  return (
    <CampaignProvider>
      <StoreProvider initial={initial}>
        <Root />
      </StoreProvider>
    </CampaignProvider>
  );
}
