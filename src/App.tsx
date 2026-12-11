import { useCallback, useMemo, useState } from 'react';
import { StoreProvider, useStore } from './store';
import { UIContext, type UI } from './ui';
import type { RulesTarget } from './model/rules';
import { Setup } from './components/Setup';
import { Tracker } from './components/Tracker';
import { Glossary } from './components/Glossary';
import { RulesViewer } from './components/RulesViewer';
import { Cards } from './components/Cards';
import { demoState } from './demo';

function Root() {
  const store = useStore();
  const [glossary, setGlossary] = useState(() => new URLSearchParams(location.search).has('glossary'));
  const [cards, setCards] = useState(() => new URLSearchParams(location.search).has('cards'));
  const [rules, setRules] = useState<RulesTarget | null>(null);
  const openRules = useCallback((t?: RulesTarget) => setRules(t ?? { document: 'rulebook', page: 1 }), []);
  const ui = useMemo<UI>(() => ({ openRules, openGlossary: () => setGlossary(true), openCards: () => setCards(true) }), [openRules]);
  return (
    <UIContext.Provider value={ui}>
      {store.state ? <Tracker /> : <Setup />}
      {glossary && <Glossary onClose={() => setGlossary(false)} />}
      {cards && <Cards onClose={() => setCards(false)} />}
      {rules && <RulesViewer key={`${rules.document}-${rules.page}`} target={rules} onClose={() => setRules(null)} />}
    </UIContext.Provider>
  );
}

export function App() {
  const initial = import.meta.env.DEV ? demoState() : null;
  return (
    <StoreProvider initial={initial}>
      <Root />
    </StoreProvider>
  );
}
