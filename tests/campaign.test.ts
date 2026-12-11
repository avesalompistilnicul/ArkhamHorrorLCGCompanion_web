import { describe, expect, it } from 'vitest';
import { bag, bagSize, CAMPAIGNS, campaignDef } from '../src/model/campaigns';
import {
  ALL, applyResolution, currentStep, defaultResolutionEntry, migrateCampaigns, newCampaign, recordNote, standaloneBag, toggleBagChange,
} from '../src/model/campaign';
import { migrate, newGame } from '../src/model/engine';

const pair = [{ player: 'A', investigator: 'Daniela Reyes' }, { player: 'B', investigator: 'Joe Diamond' }];

describe('campaign data', () => {
  it('has consistent notes, resolutions and bags', () => {
    for (const def of CAMPAIGNS) {
      const stepIds = def.steps.map((s) => s.id);
      const noteIds = def.notes.map((n) => n.id);
      for (const n of def.notes) expect(stepIds).toContain(n.step);
      for (const s of def.steps) for (const r of s.resolutions ?? []) for (const id of r.records ?? []) expect(noteIds).toContain(id);
      for (const s of def.steps) for (const r of s.resolutions ?? []) if (r.named) expect(def.namedNotes?.map((n) => n.id)).toContain(r.named);
    }
    expect(bagSize(bag(campaignDef('brethren').bags.standard))).toBe(16);
    expect(bag(campaignDef('children').bags.expert).blood).toBe(2);
  });

  it('starts at the first step with the difficulty bag', () => {
    const c = newCampaign('children', 'hard', pair, 1);
    expect(currentStep(c)?.id).toBe('prologue');
    expect(c.bag.blood).toBe(1);
    expect(c.investigators.map((i) => i.investigator)).toEqual(['Daniela Reyes', 'Joe Diamond']);
  });

  it('records exclusive notes and bag changes', () => {
    const c = newCampaign('brethren', 'standard', pair, 0);
    recordNote(c, 'mu-burned');
    recordNote(c, 'mu-saved');
    expect(c.notes).toEqual(['mu-saved']);
    const smoke = campaignDef('brethren').steps[1];
    toggleBagChange(c, smoke, 0);
    expect(c.bag.cultist).toBe(2);
    toggleBagChange(c, smoke, 0);
    expect(c.bag.cultist ?? 0).toBe(0);
  });

  it('applies a resolution and moves on', () => {
    const c = newCampaign('brethren', 'standard', pair, 0);
    const step = currentStep(c)!;
    const r = step.resolutions!.find((x) => x.id === 'r1r2')!;
    const e = defaultResolutionEntry(c, step, r);
    e.xp[c.investigators[0].id] += 2;
    applyResolution(c, e);
    expect(c.notes).toEqual(['masked-pursuer', 'mu-saved']);
    expect(c.investigators[0].xp).toBe(6);
    expect(c.investigators[1].xp).toBe(4);
    expect(c.investigators[0].physical).toBe(1);
    expect(c.investigators[0].storyAssets).toEqual(['Dr. Henry Armitage']);
    expect(currentStep(c)?.id).toBe('smoke-and-mirrors');
    expect(c.history).toHaveLength(1);
  });

  it('gives a weakness to each investigator and changes the bag', () => {
    const c = newCampaign('children', 'standard', pair, 0);
    c.stepIndex = 1;
    const step = currentStep(c)!;
    const e = defaultResolutionEntry(c, step, step.resolutions!.find((x) => x.id === 'none')!);
    expect(e.storyAssets['The Blood Blight (weakness)']).toBe(ALL);
    applyResolution(c, e);
    expect(c.investigators.every((i) => i.storyAssets.includes('The Blood Blight (weakness)'))).toBe(true);
    expect(c.bag.blood).toBe(1);
    expect(c.notes).toContain('julia-failed');
  });

  it('uses printed standalone bags, or the campaign bag with its additions', () => {
    expect(standaloneBag('children', 'blood-money', 'standard')).toMatchObject({ fromGuide: true });
    const q = standaloneBag('brethren', 'queen-of-ash', 'hard');
    expect(q.fromGuide).toBe(false);
    expect(q.bag.cultist).toBe(2);
    expect(q.bag.skull).toBe(3);
  });

  it('keeps the game context through save and load', () => {
    const g = newGame(['A', 'B'], 0, { kind: 'campaign', campaignId: 'x', def: 'brethren', stepId: 'spreading-flames' });
    expect(migrate(JSON.parse(JSON.stringify(g)))?.context).toEqual(g.context);
    expect(migrateCampaigns([{ id: 'a', def: 'brethren' }, null, 3])[0].notes).toEqual([]);
  });
});

describe('story', () => {
  it('belongs to real steps and notes, and has its narration', async () => {
    const { existsSync } = await import('node:fs');
    const { storyFor, conds } = await import('../src/model/story');
    for (const def of CAMPAIGNS) {
      const passages = def.steps.flatMap((s) => [...storyFor(def.id, s.id, 'campaign-start'), ...storyFor(def.id, s.id, 'intro')]);
      expect(passages.length).toBeGreaterThan(0);
      for (const p of passages) {
        expect(p.paragraphs.every((t) => t.length > 10)).toBe(true);
        for (const c of conds(p.when)) expect(def.notes.map((n) => n.id)).toContain(c.note);
        expect(existsSync(`public/${p.audio}`)).toBe(true);
      }
    }
    const { resolutionStory } = await import('../src/model/story');
    for (const def of CAMPAIGNS) for (const s of def.steps) for (const r of s.resolutions ?? []) {
      if (s.kind === 'prologue') continue;
      const texts = resolutionStory(def.id, s.id, r, s.sharedResolution);
      expect(texts.length, `${def.id} ${s.id} ${r.id}`).toBeGreaterThan(0);
      for (const t of texts) expect(existsSync(`public/${t.audio}`), t.audio).toBe(true);
      if (s.sharedResolution && !r.noShared) expect(texts.at(-1)?.head).toBe(s.sharedResolution);
    }
    const queen = (notes: string[]) => storyFor('brethren', 'queen-of-ash', 'intro', notes).map((p) => p.label);
    expect(queen(['whereabouts'])).toEqual(['Intro 1', 'Intro 2']);
    expect(queen([])).toEqual(['Intro 1', 'Intro 3']);
  });
});

describe('scenario setup from the guides', () => {
  it('every scenario has its guide setup, with icons and symbols that exist', async () => {
    const { guideSetup, guideSteps, SETUP_VARIANTS } = await import('../src/model/setup');
    const fs = await import('node:fs');
    for (const def of CAMPAIGNS) {
      for (const step of def.steps.filter((s) => s.kind === 'scenario')) {
        const keys = SETUP_VARIANTS[step.id]?.map((v) => v.key) ?? [step.id];
        for (const key of keys) {
          const setup = guideSetup(def.id, key);
          expect(setup, `${def.id}/${key}`).toBeTruthy();
          const steps = guideSteps(setup!);
          expect(steps[0].text).toMatch(/^Gather/);
          expect(steps[steps.length - 1].text).toMatch(/^You are now ready to begin/);
          for (const b of setup!.blocks!) {
            if (b.kind === 'sets') for (const s of b.sets) expect(s.icon && fs.existsSync(`public/img/sets/${s.icon}.svg`), `${key}: ${s.name}`).toBeTruthy();
            else for (const g of b.text.matchAll(/\{g:([\w-]+)\}/g)) expect(fs.existsSync(`public/img/glyphs/${g[1]}.svg`), g[1]).toBe(true);
          }
        }
      }
    }
  });

  it('points out the lines that apply to this game', async () => {
    const { applies } = await import('../src/model/setup');
    expect(applies('If you are playing on Easy or Standard difficulty, put each Dawn location into play.', { difficulty: 'standard' })).toBe(true);
    expect(applies('If you are playing on Hard or Expert difficulty, put each Dusk location into play.', { difficulty: 'standard' })).toBe(false);
    expect(applies('…exactly 2, spawn 1 Suspicious Guest at the Study and 1 at the Office.', { players: 2 })).toBe(true);
    expect(applies('Additionally, if there are 3 or 4 investigators, gather all cards from the following encounter set:', { players: 2 })).toBe(false);
    expect(applies('If Miskatonic University burned, put Miskatonic University (In Flames) into play.', { notes: ['Miskatonic University burned.'] })).toBe(true);
    expect(applies('Shuffle the remaining encounter cards.', { difficulty: 'easy', players: 2 })).toBeUndefined();
  });
});
