import { describe, expect, it } from 'vitest';
import { BackupError, describeBackup, makeBackup, parseBackup, restoreBackup, STORAGE_KEYS, type KeyValueStore } from '../src/model/backup';
import { newCampaign } from '../src/model/campaign';
import { newGame } from '../src/model/engine';

const pair = [{ player: 'A', investigator: 'Daniela Reyes' }, { player: 'B', investigator: 'Joe Diamond' }];

function memory(init: Record<string, string> = {}): KeyValueStore & { data: Record<string, string> } {
  const data = { ...init };
  return {
    data,
    getItem: (k) => (k in data ? data[k] : null),
    setItem: (k, v) => { data[k] = String(v); },
    removeItem: (k) => { delete data[k]; },
  };
}

const campaign = (updatedAt: string) => ({ ...newCampaign('brethren', 'standard', pair, 0), updatedAt });

describe('backup', () => {
  it('round-trips every save', () => {
    const c = campaign('2026-12-01T00:00:00Z');
    c.currentGame = newGame(['A', 'B'], 0);
    const game = newGame(['C', 'D'], 1);
    const src = memory({
      [STORAGE_KEYS.campaigns]: JSON.stringify([c]),
      [STORAGE_KEYS.save]: JSON.stringify(game),
      [STORAGE_KEYS.skip]: '1',
    });
    const b = parseBackup(JSON.stringify(makeBackup(src)));
    expect(describeBackup(b)).toBe('1 campaign and a saved game');
    const dst = memory({ [STORAGE_KEYS.save]: JSON.stringify(newGame(['X', 'Y'], 0)) });
    restoreBackup(dst, b, 'replace');
    expect(JSON.parse(dst.data[STORAGE_KEYS.campaigns])).toEqual([c]);
    expect(JSON.parse(dst.data[STORAGE_KEYS.save])).toEqual(game);
    expect(dst.data[STORAGE_KEYS.skip]).toBe('1');
  });

  it('replace with no saved game removes the one here', () => {
    const dst = memory({ [STORAGE_KEYS.save]: JSON.stringify(newGame(['X', 'Y'], 0)) });
    restoreBackup(dst, parseBackup(JSON.stringify(makeBackup(memory()))), 'replace');
    expect(dst.data[STORAGE_KEYS.save]).toBeUndefined();
    expect(dst.data[STORAGE_KEYS.campaigns]).toBe('[]');
  });

  it('merge keeps the copy changed last and the saved game here', () => {
    const old = campaign('2026-12-01T00:00:00Z');
    const newer = { ...old, updatedAt: '2026-12-05T00:00:00Z', notes: ['x'] };
    const other = campaign('2026-12-03T00:00:00Z');
    const mine = newGame(['Mine', 'Too'], 0);
    const dst = memory({ [STORAGE_KEYS.campaigns]: JSON.stringify([newer]), [STORAGE_KEYS.save]: JSON.stringify(mine) });
    const src = memory({ [STORAGE_KEYS.campaigns]: JSON.stringify([old, other]), [STORAGE_KEYS.save]: JSON.stringify(newGame(['Theirs', 'B'], 0)) });
    restoreBackup(dst, parseBackup(JSON.stringify(makeBackup(src))), 'merge');
    const out = JSON.parse(dst.data[STORAGE_KEYS.campaigns]);
    expect(out.map((c: { id: string }) => c.id)).toEqual([newer.id, other.id]);
    expect(out[0].notes).toEqual(['x']);
    expect(JSON.parse(dst.data[STORAGE_KEYS.save]).investigators[0].name).toBe('Mine');
  });

  it('rejects files that are not backups', () => {
    expect(() => parseBackup('not json')).toThrow(BackupError);
    expect(() => parseBackup('{"hello":1}')).toThrow(/isn’t an Arkham Aid backup/);
    expect(() => parseBackup(JSON.stringify({ format: 'arkham-aid-backup', version: 99 }))).toThrow(/newer version/);
    expect(() => parseBackup(JSON.stringify({ format: 'arkham-aid-backup', version: 1, campaigns: [{ id: 'x' }] }))).toThrow(/damaged/);
    expect(() => parseBackup(JSON.stringify({ format: 'arkham-aid-backup', version: 1, campaigns: [], savedGame: { foo: 1 } }))).toThrow(/saved game/);
  });
});
