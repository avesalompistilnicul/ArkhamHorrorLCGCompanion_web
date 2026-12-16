import { createContext, useCallback, useContext, useMemo, useRef, useState, type ReactNode } from 'react';
import type { GameState } from './model/types';
import type { GameContext } from './model/campaign';
import { migrate, newGame } from './model/engine';
import { STORAGE_KEYS } from './model/backup';

const SAVE_KEY = STORAGE_KEYS.save;
const SKIP_KEY = STORAGE_KEYS.skip;
const MAX_HISTORY = 200;

export function readSave(): GameState | null {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    return raw ? migrate(JSON.parse(raw)) : null;
  } catch {
    return null;
  }
}

export interface Store {
  state: GameState | null;
  canUndo: boolean;
  hasSavedGame: boolean;
  /** With skill test steps skipped, the player can still ask for the full walkthrough of the current test. */
  walkThroughCurrentTest: boolean;
  setWalkThroughCurrentTest: (v: boolean) => void;
  skipSkillTestSteps: boolean;
  setSkipSkillTestSteps: (v: boolean) => void;
  start: (names: string[], leadIndex: number, context?: GameContext) => void;
  /** Opens a game kept elsewhere (a campaign's scenario in progress). */
  resume: (game: GameState) => void;
  /** Applies a change to a copy of the state, keeping the previous state so it can be undone. */
  mutate: (change: (s: GameState) => void) => void;
  undo: () => void;
  save: () => boolean;
  loadSavedGame: () => void;
  /** Back to the setup screen. The saved game stays available unless `deleteSave` is set. */
  reset: (deleteSave: boolean) => void;
}

const Ctx = createContext<Store | null>(null);

export function StoreProvider({ children, initial }: { children: ReactNode; initial?: GameState | null }) {
  const [state, setState] = useState<GameState | null>(initial ?? null);
  const history = useRef<GameState[]>([]);
  const [historyLength, setHistoryLength] = useState(0);
  const [hasSavedGame, setHasSavedGame] = useState(() => readSave() != null);
  const [walkThroughCurrentTest, setWalkThroughCurrentTest] = useState(false);
  const [skipSkillTestSteps, setSkip] = useState(() => localStorage.getItem(SKIP_KEY) === '1');
  const stateRef = useRef(state);
  stateRef.current = state;

  const setHistory = (h: GameState[]) => {
    history.current = h;
    setHistoryLength(h.length);
  };

  const mutate = useCallback((change: (s: GameState) => void) => {
    const before = stateRef.current;
    if (!before) return;
    const draft = structuredClone(before);
    change(draft);
    if (JSON.stringify(draft) === JSON.stringify(before)) return;
    const h = [...history.current, before];
    if (h.length > MAX_HISTORY) h.shift();
    setHistory(h);
    stateRef.current = draft;
    setState(draft);
    if (!draft.skillTest) setWalkThroughCurrentTest(false);
  }, []);

  const store = useMemo<Store>(() => ({
    state,
    canUndo: historyLength > 0,
    hasSavedGame,
    walkThroughCurrentTest,
    setWalkThroughCurrentTest,
    skipSkillTestSteps,
    setSkipSkillTestSteps: (v) => {
      localStorage.setItem(SKIP_KEY, v ? '1' : '0');
      setSkip(v);
    },
    start: (names, leadIndex, context) => {
      setHistory([]);
      setWalkThroughCurrentTest(false);
      setState(newGame(names, leadIndex, context));
    },
    resume: (game) => {
      setHistory([]);
      setWalkThroughCurrentTest(false);
      setState(migrate(structuredClone(game)));
    },
    mutate,
    undo: () => {
      const h = [...history.current];
      const prev = h.pop();
      if (!prev) return;
      setHistory(h);
      stateRef.current = prev;
      setState(prev);
    },
    save: () => {
      if (!state) return false;
      // Campaign games are saved in their campaign on every change.
      if (state.context?.kind === 'campaign') return true;
      try {
        localStorage.setItem(SAVE_KEY, JSON.stringify(state));
        setHasSavedGame(true);
        return true;
      } catch {
        return false;
      }
    },
    loadSavedGame: () => {
      const saved = readSave();
      if (!saved) { setHasSavedGame(false); return; }
      setHistory([]);
      setState(saved);
    },
    reset: (deleteSave) => {
      setState(null);
      setHistory([]);
      setWalkThroughCurrentTest(false);
      if (deleteSave) {
        localStorage.removeItem(SAVE_KEY);
        setHasSavedGame(false);
      }
    },
  }), [state, historyLength, hasSavedGame, walkThroughCurrentTest, skipSkillTestSteps, mutate]);

  return <Ctx.Provider value={store}>{children}</Ctx.Provider>;
}

export function useStore(): Store {
  const s = useContext(Ctx);
  if (!s) throw new Error('useStore outside StoreProvider');
  return s;
}

/** The state of a running game. Only call where a game exists. */
export function useGame(): GameState {
  const s = useStore().state;
  if (!s) throw new Error('No game');
  return s;
}
