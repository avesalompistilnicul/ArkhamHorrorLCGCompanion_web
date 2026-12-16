import { migrateCampaigns, type Campaign } from './campaign';
import { CAMPAIGNS } from './campaigns';
import { migrate } from './engine';
import type { GameState } from './types';

/** The localStorage keys a backup covers. The glossary cache is left out: the app rebuilds it from the PDF. */
export const STORAGE_KEYS = {
  save: 'arkham-aid-save',
  campaigns: 'arkham-aid-campaigns',
  skip: 'arkham-aid-skip-skill-test-steps',
} as const;

export const BACKUP_FORMAT = 'arkham-aid-backup';
export const BACKUP_VERSION = 1;

export interface Backup {
  format: typeof BACKUP_FORMAT;
  version: number;
  exportedAt: string;
  /** The saved quick or standalone game, if any. */
  savedGame: GameState | null;
  campaigns: Campaign[];
  settings: { skipSkillTestSteps: boolean };
}

/** The part of localStorage a backup reads and writes, so tests can pass a fake. */
export type KeyValueStore = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>;

function readJSON(store: KeyValueStore, key: string): unknown {
  try {
    const raw = store.getItem(key);
    return raw == null ? null : JSON.parse(raw);
  } catch {
    return null;
  }
}

const knownCampaign = (c: Campaign) => CAMPAIGNS.some((d) => d.id === c.def);

export function makeBackup(store: KeyValueStore, now = new Date()): Backup {
  return {
    format: BACKUP_FORMAT,
    version: BACKUP_VERSION,
    exportedAt: now.toISOString(),
    savedGame: migrate(readJSON(store, STORAGE_KEYS.save)),
    campaigns: migrateCampaigns(readJSON(store, STORAGE_KEYS.campaigns)),
    settings: { skipSkillTestSteps: store.getItem(STORAGE_KEYS.skip) === '1' },
  };
}

/** A file name such as arkham-aid-backup-2026-12-16.json. */
export const backupFileName = (now = new Date()) => {
  const d = (n: number) => String(n).padStart(2, '0');
  return `${BACKUP_FORMAT}-${now.getFullYear()}-${d(now.getMonth() + 1)}-${d(now.getDate())}.json`;
};

export class BackupError extends Error {}

/** Reads a backup file's text, checking that it is one of ours. Throws a BackupError with a message for the player. */
export function parseBackup(text: string): Backup {
  let raw: unknown;
  try {
    raw = JSON.parse(text);
  } catch {
    throw new BackupError('This file isn’t a backup: it couldn’t be read as JSON.');
  }
  if (!raw || typeof raw !== 'object' || (raw as { format?: unknown }).format !== BACKUP_FORMAT) {
    throw new BackupError('This file isn’t an Arkham Aid backup.');
  }
  const b = raw as Partial<Backup>;
  if (typeof b.version !== 'number' || b.version > BACKUP_VERSION) {
    throw new BackupError('This backup was made by a newer version of the app. Reload the app to update it, then try again.');
  }
  if (b.campaigns != null && !Array.isArray(b.campaigns)) throw new BackupError('This backup is damaged: its campaign list can’t be read.');
  const campaigns = migrateCampaigns(b.campaigns ?? []).filter(knownCampaign)
    .map((c) => ({ ...c, currentGame: c.currentGame ? migrate(c.currentGame) : null }));
  const dropped = (b.campaigns?.length ?? 0) - campaigns.length;
  if (dropped > 0) throw new BackupError(`This backup is damaged: ${dropped === 1 ? 'a campaign' : `${dropped} campaigns`} in it can’t be read.`);
  const savedGame = b.savedGame == null ? null : migrate(b.savedGame);
  if (b.savedGame != null && !savedGame) throw new BackupError('This backup is damaged: its saved game can’t be read.');
  return {
    format: BACKUP_FORMAT,
    version: b.version,
    exportedAt: typeof b.exportedAt === 'string' ? b.exportedAt : '',
    savedGame,
    campaigns,
    settings: { skipSkillTestSteps: !!b.settings?.skipSkillTestSteps },
  };
}

/** A line such as "3 campaigns and a saved game". */
export function describeBackup(b: Pick<Backup, 'campaigns' | 'savedGame'>): string {
  const n = b.campaigns.length;
  const parts = [];
  if (n) parts.push(n === 1 ? '1 campaign' : `${n} campaigns`);
  if (b.savedGame) parts.push('a saved game');
  return parts.length ? parts.join(' and ') : 'no saves';
}

export type RestoreMode = 'replace' | 'merge';

/**
 * Writes a backup into storage.
 * replace: the backup's saves become the only saves.
 * merge: campaigns from the backup are added; one already here (same id) keeps whichever copy was changed last.
 *        The backup's saved game is used only when there is none here.
 */
export function restoreBackup(store: KeyValueStore, b: Backup, mode: RestoreMode): void {
  let campaigns = b.campaigns;
  let savedGame = b.savedGame;
  if (mode === 'merge') {
    const here = migrateCampaigns(readJSON(store, STORAGE_KEYS.campaigns));
    const byId = new Map(here.map((c) => [c.id, c]));
    for (const c of b.campaigns) {
      const mine = byId.get(c.id);
      if (!mine || (c.updatedAt ?? '') > (mine.updatedAt ?? '')) byId.set(c.id, c);
    }
    campaigns = [...byId.values()].sort((x, y) => (y.updatedAt ?? '').localeCompare(x.updatedAt ?? ''));
    savedGame = migrate(readJSON(store, STORAGE_KEYS.save)) ?? b.savedGame;
  }
  // Write the campaigns first: they are what a player can least afford to lose half way.
  store.setItem(STORAGE_KEYS.campaigns, JSON.stringify(campaigns));
  if (savedGame) store.setItem(STORAGE_KEYS.save, JSON.stringify(savedGame));
  else store.removeItem(STORAGE_KEYS.save);
  if (mode === 'replace') store.setItem(STORAGE_KEYS.skip, b.settings.skipSkillTestSteps ? '1' : '0');
}
