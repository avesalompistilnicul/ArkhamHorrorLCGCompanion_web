import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from 'react';
import { migrateCampaigns, type Campaign } from './model/campaign';
import { STORAGE_KEYS } from './model/backup';

const KEY = STORAGE_KEYS.campaigns;

function read(): Campaign[] {
  try {
    return migrateCampaigns(JSON.parse(localStorage.getItem(KEY) ?? '[]'));
  } catch {
    return [];
  }
}

export interface CampaignStore {
  campaigns: Campaign[];
  get: (id: string) => Campaign | undefined;
  add: (c: Campaign) => void;
  /** Changes a copy of the campaign and saves it. */
  update: (id: string, change: (c: Campaign) => void) => void;
  remove: (id: string) => void;
}

const Ctx = createContext<CampaignStore | null>(null);

export function CampaignProvider({ children }: { children: ReactNode }) {
  const [campaigns, setCampaigns] = useState<Campaign[]>(read);
  const commit = useCallback((next: (cs: Campaign[]) => Campaign[]) => {
    setCampaigns((cs) => {
      const out = next(cs);
      try { localStorage.setItem(KEY, JSON.stringify(out)); } catch { /* storage full: keep in memory */ }
      return out;
    });
  }, []);
  // The actions never change, so effects can depend on them without re-running.
  const actions = useMemo(() => ({
    add: (c: Campaign) => commit((cs) => [c, ...cs]),
    update: (id: string, change: (c: Campaign) => void) => commit((cs) => cs.map((c) => {
      if (c.id !== id) return c;
      const draft = structuredClone(c);
      change(draft);
      draft.updatedAt = new Date().toISOString();
      return draft;
    })),
    remove: (id: string) => commit((cs) => cs.filter((c) => c.id !== id)),
  }), [commit]);
  const store = useMemo<CampaignStore>(() => ({
    campaigns,
    get: (id) => campaigns.find((c) => c.id === id),
    ...actions,
  }), [campaigns, actions]);
  return <Ctx.Provider value={store}>{children}</Ctx.Provider>;
}

export function useCampaigns(): CampaignStore {
  const s = useContext(Ctx);
  if (!s) throw new Error('useCampaigns outside CampaignProvider');
  return s;
}
