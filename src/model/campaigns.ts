// The two campaigns in the bundled campaign guides: their scenarios, chaos bags, campaign-log
// entries and page numbers. The story text itself stays in the guides; the app links to it.
import type { RulesDocument } from './rules';

export type Difficulty = 'easy' | 'standard' | 'hard' | 'expert';
export const DIFFICULTIES: Difficulty[] = ['easy', 'standard', 'hard', 'expert'];
export const DIFFICULTY_TITLE: Record<Difficulty, string> = { easy: 'Easy', standard: 'Standard', hard: 'Hard', expert: 'Expert' };

/** A chaos bag: token key → count. Keys: '+1', '0', '-1' … '-8', and the symbol names. */
export type ChaosBag = Record<string, number>;
export const BAG_ORDER = ['+1', '0', '-1', '-2', '-3', '-4', '-5', '-6', '-7', '-8', 'skull', 'cultist', 'tablet', 'elderThing', 'autoFail', 'elderSign', 'blood'];

export function bag(spec: string): ChaosBag {
  const b: ChaosBag = {};
  for (const raw of spec.trim().split(/\s+/)) {
    const k = /^\d/.test(raw) && raw !== '0' ? `+${raw}` : raw;
    b[k] = (b[k] ?? 0) + 1;
  }
  return b;
}
export const bagSize = (b: ChaosBag) => Object.values(b).reduce((a, n) => a + n, 0);

const SYMBOLS = 'skull skull tablet elderThing autoFail elderSign';
const TRACES_SYMBOLS = 'skull skull cultist cultist tablet tablet elderThing autoFail elderSign';
const CORE_BAGS: Record<Difficulty, string> = {
  easy: `1 1 0 0 0 -1 -1 -1 -2 -2 ${SYMBOLS}`,
  standard: `1 0 0 -1 -1 -1 -2 -2 -3 -4 ${SYMBOLS}`,
  hard: `0 0 0 -1 -1 -2 -2 -3 -3 -4 -5 ${SYMBOLS}`,
  expert: `0 -1 -1 -2 -2 -3 -3 -4 -4 -5 -6 -8 ${SYMBOLS}`,
};

export interface BagChange { label: string; add: Partial<Record<Difficulty, string>> | string; remove?: string }

/** A resolution and what the guide tells you to record for it. The app pre-fills these; the
 *  victory-display experience still has to be counted at the table. */
export interface Resolution {
  id: string;
  label: string;
  page: number;
  /** Campaign log notes this resolution records. */
  records?: string[];
  /** A named note the resolution asks for (e.g. who the harbinger is). */
  named?: string;
  bonusXp?: number;
  /** Shown beside the XP: e.g. "+1 per enemy beneath the act". */
  xpNote?: string;
  physical?: number;
  mental?: number;
  /** optional: a choice the players may make, with the tokens it removes. */
  bag?: { add?: string; remove?: string; optional?: string; optionalRemove?: string };
  /** Story assets someone becomes the bearer of. */
  storyAssets?: string[];
  /** Other instructions to follow, shown as a checklist. */
  also?: string[];
  outcome?: 'win' | 'lose';
  /** The printed sections to read, when they can't be told from the id (see resolutionStory). */
  text?: string[];
  /** Does not continue with the step's shared resolution. */
  noShared?: boolean;
}

export interface CampaignStep {
  id: string;
  kind: 'prologue' | 'scenario' | 'interlude' | 'epilogue';
  title: string;
  /** "I", "II"… for scenarios. */
  numeral?: string;
  page: number;
  setupPage?: number;
  resolutionsPage?: number;
  standalonePage?: number;
  /** Standalone chaos bags printed for this scenario, when the guide has them. */
  standaloneBags?: Partial<Record<Difficulty, string>>;
  /** Short reminders of what the guide asks for before setup. */
  reminders?: string[];
  /** Chaos bag changes the guide makes at the start of this step, applied with one tap. */
  bagChanges?: BagChange[];
  resolutions?: Resolution[];
  /** Shown with the resolutions, e.g. a shared resolution every ending continues with. */
  resolutionNote?: string;
  /** A printed resolution every ending continues with ("Resolution 4"), read after the chosen one. */
  sharedResolution?: string;
}

export interface LogNoteDef {
  id: string;
  /** Step the note is usually recorded in. */
  step: string;
  text: string;
  /** Notes in the same group exclude each other (recording one clears the others). */
  group?: string;
}

export interface CampaignDef {
  id: 'brethren' | 'children' | 'traces';
  title: string;
  box: string;
  blurb: string;
  guide: RulesDocument;
  setupPage: number;
  logPage: number;
  bags: Record<Difficulty, string>;
  difficultyHints: Record<Difficulty, string>;
  steps: CampaignStep[];
  notes: LogNoteDef[];
  /** Choices recorded as "[name] is …", like the harbinger of Elokoss. */
  namedNotes?: { id: string; step: string; label: string; suffix: string; options: string[] }[];
  storyAssets: string[];
  usesBloodTokens?: boolean;
  /** A one-shot scenario (standalone or side-story), offered from its own menu option. */
  oneShot?: boolean;
}

export const CAMPAIGNS: CampaignDef[] = [
  {
    id: 'brethren',
    title: 'Brethren of Ash',
    box: 'Core set',
    blurb: 'Three scenarios: Spreading Flames, Smoke and Mirrors, Queen of Ash.',
    guide: 'brethren',
    setupPage: 2,
    logPage: 15,
    bags: CORE_BAGS,
    difficultyHints: {
      easy: 'I want to experience the story', standard: 'I want a challenge',
      hard: 'I want a true nightmare', expert: 'I want Arkham Horror',
    },
    steps: [
      {
        id: 'spreading-flames', kind: 'scenario', numeral: 'I', title: 'Spreading Flames', page: 3, setupPage: 3, resolutionsPage: 4,
        reminders: ['Each investigator begins play at Your Friend’s Room.'],
        resolutions: [
          { id: 'none', label: 'No resolution (each investigator resigned or was defeated)', page: 4, records: ['mu-burned'], mental: 1, bonusXp: 2 },
          { id: 'r1r2', label: 'Resolution 1, then stay and fight the fire (Resolution 2)', page: 4, records: ['masked-pursuer', 'mu-saved'], bonusXp: 4, physical: 1, storyAssets: ['Dr. Henry Armitage'] },
          { id: 'r1r3', label: 'Resolution 1, then “There’s no time” (Resolution 3)', page: 4, records: ['masked-pursuer', 'mu-burned'], bonusXp: 3, mental: 1, storyAssets: ['Dr. Henry Armitage'] },
        ],
      },
      {
        id: 'smoke-and-mirrors', kind: 'scenario', numeral: 'II', title: 'Smoke and Mirrors', page: 6, setupPage: 6, resolutionsPage: 10,
        reminders: [
          'Check the campaign log: Miskatonic University burned or was saved decides which Miskatonic University to use.',
          'The bearer of Dr. Henry Armitage puts him into play.',
          'Codex entries are on pages 8–9.',
        ],
        bagChanges: [{ label: 'Add 2 Cultist tokens for the rest of the campaign', add: 'cultist cultist' }],
        resolutions: [
          { id: 'none', label: 'No resolution (each investigator resigned or was defeated)', page: 10, named: 'harbinger', xpNote: '+1 for each enemy beneath the act',
            also: ['Draw at random among the Elite enemies and the harbinger: the harbinger means “discovered the cult’s whereabouts”, any other enemy “failed in their search”.', 'If the Servant of Flame is in the victory display, record “killed the Servant of Flame”.'] },
          { id: 'r1', label: 'Resolution 1', page: 10, records: ['whereabouts'], named: 'harbinger', xpNote: '+1 for each enemy beneath the act',
            also: ['If the Servant of Flame is in the victory display, record “killed the Servant of Flame”.', 'If 6 Elite enemies are under the act, record “scoured Arkham for answers”.', 'If 6 Elite enemies are in the victory display, record “stirred up trouble”.'] },
          { id: 'r1r2', label: 'Resolution 1, then Resolution 2 (the Servant of Flame was beneath the act)', page: 10, records: ['whereabouts', 'servant-escaped'], named: 'harbinger', bonusXp: 1, xpNote: '+1 for each enemy beneath the act',
            also: ['If 6 Elite enemies are under the act, record “scoured Arkham for answers”.', 'If 6 Elite enemies are in the victory display, record “stirred up trouble”.'] },
        ],
      },
      {
        id: 'queen-of-ash', kind: 'scenario', numeral: 'III', title: 'Queen of Ash', page: 11, setupPage: 12, resolutionsPage: 13,
        reminders: [
          'Read Intro 2 if the investigators discovered the cult’s whereabouts, otherwise Intro 3.',
          'Check the campaign log for “scoured Arkham for answers”, “stirred up trouble” and the Servant of Flame.',
          'The Codex Φ entry for the Servant of Flame is on page 13.',
        ],
        bagChanges: [{
          label: 'Add the tokens for your difficulty for the rest of the campaign',
          add: { easy: 'elderThing', standard: 'elderThing tablet', hard: 'elderThing tablet skull', expert: 'elderThing tablet cultist skull' },
        }],
        resolutions: [
          { id: 'none', label: 'No resolution (each investigator resigned or was defeated)', page: 13, records: ['reborn'], also: ['Each investigator is killed.'], outcome: 'lose' },
          { id: 'r1', label: 'Resolution 1', page: 13, records: ['defeated-elokoss'], bonusXp: 5, physical: 2, mental: 2, storyAssets: ['Collector (reward)'], outcome: 'win' },
          { id: 'r2', label: 'Resolution 2', page: 14, records: ['stopped-rebirth'], bonusXp: 5, physical: 2, mental: 2, storyAssets: ['Collector (reward)'], outcome: 'win' },
          { id: 'r3', label: 'Resolution 3', page: 14, records: ['flooded'], bonusXp: 3, mental: 3, storyAssets: ['Collector (reward)'],
            also: ['Each investigator who did not resign is killed; only those who resigned earn experience.'], outcome: 'win' },
        ],
      },
    ],
    notes: [
      { id: 'masked-pursuer', step: 'spreading-flames', text: 'The investigators defeated their masked pursuer.' },
      { id: 'mu-burned', step: 'spreading-flames', text: 'Miskatonic University burned.', group: 'mu' },
      { id: 'mu-saved', step: 'spreading-flames', text: 'The investigators saved Miskatonic University.', group: 'mu' },
      { id: 'whereabouts', step: 'smoke-and-mirrors', text: 'The investigators discovered the cult’s whereabouts.', group: 'search' },
      { id: 'failed-search', step: 'smoke-and-mirrors', text: 'The investigators failed in their search.', group: 'search' },
      { id: 'killed-servant', step: 'smoke-and-mirrors', text: 'The investigators killed the Servant of Flame.' },
      { id: 'scoured', step: 'smoke-and-mirrors', text: 'The investigators scoured Arkham for answers.' },
      { id: 'stirred', step: 'smoke-and-mirrors', text: 'The investigators stirred up trouble.' },
      { id: 'servant-escaped', step: 'smoke-and-mirrors', text: 'The Servant of Flame escaped.' },
      { id: 'reborn', step: 'queen-of-ash', text: 'Elokoss was reborn.', group: 'end' },
      { id: 'defeated-elokoss', step: 'queen-of-ash', text: 'The investigators defeated Elokoss and the Brethren of Ash.', group: 'end' },
      { id: 'stopped-rebirth', step: 'queen-of-ash', text: 'The investigators stopped Elokoss’s glorious rebirth.', group: 'end' },
      { id: 'flooded', step: 'queen-of-ash', text: 'The investigators flooded the Brethren of Ash’s summoning ritual.', group: 'end' },
    ],
    namedNotes: [{
      id: 'harbinger', step: 'smoke-and-mirrors', label: 'The harbinger of Elokoss', suffix: 'is the harbinger of Elokoss.',
      options: ['David Renfield', 'Cornelia Akely', 'Naomi O’Bannion', 'Sgt. Earl Monroe', 'Abigail Foreman', 'Margaret Liu'],
    }],
    storyAssets: ['Dr. Henry Armitage', 'Collector (reward)'],
  },
  {
    id: 'children',
    title: 'Children of Blood',
    box: 'Small campaign expansion',
    blurb: 'Prologue, River of Blood, New Horizons, an interlude, Blood Money and the epilogue. Adds blood tokens.',
    guide: 'children',
    setupPage: 5,
    logPage: 34,
    usesBloodTokens: true,
    bags: {
      easy: CORE_BAGS.easy,
      standard: CORE_BAGS.standard,
      hard: `${CORE_BAGS.hard} blood`,
      expert: `${CORE_BAGS.expert} blood blood`,
    },
    difficultyHints: {
      easy: 'I want the brightest day', standard: 'I want the orange light of sunset',
      hard: 'I want the violet skies of twilight', expert: 'I want the darkest night',
    },
    steps: [
      {
        id: 'prologue', kind: 'prologue', title: 'Prologue', page: 6,
        reminders: ['On Hard or Expert, each investigator may begin the campaign with 5 bonus experience.', 'Blood tokens are explained on page 3.'],
        resolutions: [
          { id: 'read', label: 'Begin the campaign', page: 6 },
          { id: 'bonus', label: 'Begin with 5 bonus experience (Hard or Expert only)', page: 6, bonusXp: 5 },
        ],
      },
      {
        id: 'river-of-blood', kind: 'scenario', numeral: 'I', title: 'River of Blood', page: 7, setupPage: 7, resolutionsPage: 10,
        resolutions: [
          { id: 'none', label: 'No resolution (each investigator was defeated)', page: 10, records: ['julia-failed'], bonusXp: 3, bag: { add: 'blood' }, storyAssets: ['The Blood Blight (weakness)'] },
          { id: 'r1', label: 'Resolution 1', page: 10, records: ['julia-spared'], bag: { optional: 'Spend 2 experience in total, as a group, to remove 1 blood token', optionalRemove: 'blood' } },
          { id: 'r2', label: 'Resolution 2', page: 10, records: ['julia-killed'], bag: { remove: 'blood' } },
          { id: 'r3', label: 'Resolution 3', page: 11, records: ['julia-failed'], bonusXp: 2 },
        ],
        sharedResolution: 'Resolution 4',
        resolutionNote: 'Every ending continues with Resolution 4 (page 11): Detective Reynolds joins (story asset), the Fang of Zburamoarte if you found a sacrificial dagger, and The Blood Blight for 3 sealed blood tokens.',
      },
      {
        id: 'new-horizons', kind: 'scenario', numeral: 'II', title: 'New Horizons', page: 12, setupPage: 12, resolutionsPage: 16, standalonePage: 15,
        standaloneBags: {
          easy: `1 0 0 0 -1 -1 -1 -2 -2 -3 ${SYMBOLS} blood blood`,
          standard: `1 0 0 -1 -1 -1 -2 -2 -3 -4 ${SYMBOLS} blood blood blood`,
          hard: `0 -1 -1 -2 -2 -3 -4 -5 -6 ${SYMBOLS} blood blood blood blood blood`,
          expert: `0 -1 -1 -2 -2 -3 -4 -5 -6 ${SYMBOLS} blood blood blood blood blood`,
        },
        reminders: ['Choose as a group: search during the day (Setup v. I) or after dark (Setup v. II, page 14).'],
        bagChanges: [{ label: 'Add 1 blood token for the rest of the campaign', add: 'blood' }],
        resolutions: [
          { id: 'none', label: 'No resolution (each investigator was defeated)', page: 16, bag: { add: 'blood' } },
          { id: 'r1', label: 'Resolution 1', page: 16, records: ['search-incomplete', 'z-alive'], bag: { optional: 'Spend 2 experience in total, as a group, to remove 1 blood token', optionalRemove: 'blood' } },
          { id: 'r2', label: 'Resolution 2', page: 16, records: ['search-complete', 'z-alive'], bag: { optional: 'Spend 2 experience in total, as a group, to remove 1 blood token', optionalRemove: 'blood' } },
          { id: 'r3', label: 'Resolution 3', page: 17, records: ['search-complete', 'z-defeated'], bag: { remove: 'blood' } },
          { id: 'r4', label: 'Resolution 4', page: 17, records: ['mercy'], bag: { add: 'blood blood' }, storyAssets: ['The Blood Blight (weakness)'], also: ['Only investigators without The Blood Blight become its bearer.'] },
        ],
        sharedResolution: 'Resolution 5',
        resolutionNote: 'Every ending continues with Resolution 5 (page 17): Sanguine Song if you found a sheet of arcane symbols, Forged Permit if you found forged permits, and The Blood Blight for 2 sealed blood tokens.',
      },
      {
        id: 'friends-in-low-places', kind: 'interlude', title: 'Interlude: Friends in Low Places', page: 18,
        reminders: ['If there are exactly 12 tokens in the chaos bag, skip to Friends in Low Places 4.'],
        resolutions: [
          { id: 'f2', label: 'Friends in Low Places 2 (“Thanks for the help, Charlie”)', page: 19, bonusXp: 2 },
          { id: 'f4', label: 'Friends in Low Places 4 (12 tokens in the bag)', page: 19, mental: 1 },
          { id: 'f5', label: 'Friends in Low Places 5 (Charlie joins you)', page: 20, text: ['Friends in Low Places 3', 'Friends in Low Places 5'], storyAssets: ['Charlie Kane'] },
          { id: 'f6', label: 'Friends in Low Places 6 (you’re on your own)', page: 20, text: ['Friends in Low Places 3', 'Friends in Low Places 6'] },
        ],
      },
      {
        id: 'blood-money', kind: 'scenario', numeral: 'III', title: 'Blood Money', page: 21, setupPage: 21, resolutionsPage: 29, standalonePage: 24,
        standaloneBags: {
          easy: `1 0 0 0 -1 -1 -1 -2 -2 -3 skull skull cultist tablet elderThing autoFail elderSign blood blood blood`,
          standard: `1 0 0 -1 -1 -1 -2 -2 -3 -4 skull skull cultist tablet elderThing autoFail elderSign blood blood blood blood`,
          hard: `0 -1 -1 -2 -2 -3 -4 -5 -6 skull skull cultist tablet elderThing autoFail elderSign blood blood blood blood blood blood`,
          expert: `0 -1 -1 -2 -2 -3 -4 -5 -6 skull skull cultist tablet elderThing autoFail elderSign blood blood blood blood blood blood`,
        },
        reminders: ['Check the campaign log for Zburamoarte and Julia Stern during setup.', 'Codex entries are on pages 25–28.'],
        bagChanges: [{ label: 'Add 1 blood token for the rest of the campaign', add: 'blood' }],
        resolutions: [
          { id: 'none', label: 'No resolution (each surviving investigator resigned)', page: 29, records: ['failed'], physical: 1, mental: 1,
            also: ['Defeated investigators read Investigator Defeat first: each defeated investigator is killed.'] },
          { id: 'r1', label: 'Resolution 1', page: 30, records: ['stopped'], xpNote: '+1 for each Civilian enemy beneath the scenario reference card',
            also: ['Defeated investigators are killed (Investigator Defeat, page 29).', 'If anyone has The Blood Blight, earn the Chosen of Zburamoarte reward card.'], outcome: 'win' },
          { id: 'r2', label: 'Resolution 2', page: 30, records: ['failed'], physical: 1, mental: 1, xpNote: '+1 for each Civilian enemy beneath the scenario reference card',
            also: ['Defeated investigators are killed (Investigator Defeat, page 29).', 'If anyone has The Blood Blight, earn the Chosen of Zburamoarte reward card.'] },
        ],
      },
      { id: 'epilogue', kind: 'epilogue', title: 'Epilogue', page: 31, reminders: ['The achievement list is on page 32.'] },
    ],
    notes: [
      { id: 'dagger', step: 'river-of-blood', text: 'The investigators found a sacrificial dagger.' },
      { id: 'arcane-symbols', step: 'new-horizons', text: 'The investigators found a sheet of arcane symbols.' },
      { id: 'forged-permits', step: 'new-horizons', text: 'The investigators found forged permits.' },
      { id: 'julia-failed', step: 'river-of-blood', text: 'The investigators failed to stop Julia Stern.', group: 'julia' },
      { id: 'julia-spared', step: 'river-of-blood', text: 'The investigators spared Julia Stern.', group: 'julia' },
      { id: 'julia-killed', step: 'river-of-blood', text: 'The investigators killed Julia Stern.', group: 'julia' },
      { id: 'search-incomplete', step: 'new-horizons', text: 'The investigators did not complete their search.', group: 'search' },
      { id: 'search-complete', step: 'new-horizons', text: 'The investigators completed their search.', group: 'search' },
      { id: 'z-alive', step: 'new-horizons', text: 'The investigators left Zburamoarte alive.', group: 'z' },
      { id: 'z-defeated', step: 'new-horizons', text: 'The investigators defeated Zburamoarte.', group: 'z' },
      { id: 'mercy', step: 'new-horizons', text: 'The investigators were left to the cult’s mercy.' },
      { id: 'stopped', step: 'blood-money', text: 'The investigators stopped the children of blood.', group: 'end' },
      { id: 'failed', step: 'blood-money', text: 'The investigators failed to stop the children of blood.', group: 'end' },
    ],
    storyAssets: ['Detective Reynolds', 'Fang of Zburamoarte', 'Sanguine Song', 'Forged Permit', 'Charlie Kane', 'The Blood Blight (weakness)'],
  },
  {
    id: 'traces',
    title: 'Traces to Nowhere',
    box: 'Scenario pack',
    blurb: 'A mystery scenario: find out who is behind a string of disappearances across Arkham. Standalone, or as a side-story in a campaign (costs each investigator 2 experience).',
    guide: 'traces',
    setupPage: 3,
    logPage: 25,
    oneShot: true,
    bags: {
      easy: `1 1 0 0 0 -1 -1 -2 -3 ${TRACES_SYMBOLS}`,
      standard: `1 0 0 -1 -1 -2 -2 -3 -4 ${TRACES_SYMBOLS}`,
      hard: `0 0 -1 -1 -2 -2 -3 -4 -5 ${TRACES_SYMBOLS}`,
      expert: `0 -1 -2 -2 -3 -3 -4 -5 -7 ${TRACES_SYMBOLS}`,
    },
    difficultyHints: { easy: 'Easy', standard: 'Standard', hard: 'Hard', expert: 'Expert' },
    steps: [
      {
        id: 'traces-to-nowhere', kind: 'scenario', title: 'Traces to Nowhere', page: 7, setupPage: 8, resolutionsPage: 25, standalonePage: 3,
        standaloneBags: {
          easy: `1 1 0 0 0 -1 -1 -2 -3 ${TRACES_SYMBOLS}`,
          standard: `1 0 0 -1 -1 -2 -2 -3 -4 ${TRACES_SYMBOLS}`,
          hard: `0 0 -1 -1 -2 -2 -3 -4 -5 ${TRACES_SYMBOLS}`,
          expert: `0 -1 -2 -2 -3 -3 -4 -5 -7 ${TRACES_SYMBOLS}`,
        },
        reminders: [
          'Abducted cards go facedown beneath the scenario reference card; rescuing draws 1 at random (rules on pages 4–6).',
          'Codex entries are on pages 10–19. Interlude: The Culprit is on page 20.',
          'As a side-story, use the standalone chaos bag and reset it afterwards.',
        ],
        sharedResolution: 'Resolution 5',
        resolutionNote: 'Every ending except “no resolution” continues with Resolution 5 (page 27): the Aziza Steer reward card, and 1 bonus experience for each story asset in the victory display.',
        resolutions: [
          { id: 'none', label: 'No resolution (each investigator was defeated)', page: 25, records: ['failed-case'], outcome: 'lose', noShared: true },
          { id: 'r1', label: 'Resolution 1 (Lina faced her fears)', page: 25, records: ['saved-lina'], xpNote: '+1 for each story asset in the victory display, to an investigator of your choice', storyAssets: ['Aziza Steer (Hardboiled) (reward)'], outcome: 'win' },
          { id: 'r2', label: 'Resolution 2 (Eugene Peel stopped)', page: 26, records: ['stopped-eugene'], xpNote: '+1 for each story asset in the victory display, to an investigator of your choice', storyAssets: ['Aziza Steer (Hardboiled) (reward)'], outcome: 'win' },
          { id: 'r3', label: 'Resolution 3 (Albrecht handed over)', page: 26, records: ['stopped-albrecht'], xpNote: '+1 for each story asset in the victory display, to an investigator of your choice', storyAssets: ['Aziza Steer (Hardboiled) (reward)'], outcome: 'win' },
          { id: 'r4', label: 'Resolution 4 (the Shambler claimed a victim)', page: 26, records: ['at-large'], xpNote: '+1 for each story asset in the victory display, to an investigator of your choice', storyAssets: ['Aziza Steer (Hardboiled) (reward)'], outcome: 'win' },
        ],
      },
    ],
    notes: [
      { id: 'failed-case', step: 'traces-to-nowhere', text: 'The investigators failed to solve the case.', group: 'end' },
      { id: 'saved-lina', step: 'traces-to-nowhere', text: 'The investigators saved Lina Husserl.', group: 'end' },
      { id: 'stopped-eugene', step: 'traces-to-nowhere', text: 'The investigators stopped Eugene Peel.', group: 'end' },
      { id: 'stopped-albrecht', step: 'traces-to-nowhere', text: 'The investigators stopped Albrecht Husserl.', group: 'end' },
      { id: 'at-large', step: 'traces-to-nowhere', text: 'The culprit is still at large.', group: 'end' },
    ],
    storyAssets: ['Aziza Steer (Hardboiled) (reward)'],
  },
];

export const campaignDef = (id: string) => CAMPAIGNS.find((c) => c.id === id)!;

/** Investigators in the core set (Rulebook), plus "Other" for any expansion investigator. */
/** classPage: the class overview in the Rulebook, with the investigator's starter deck list. */
export const CORE_INVESTIGATORS: { name: string; role: string; classPage: number }[] = [
  { name: 'Daniela Reyes', role: 'Guardian · the Mechanic', classPage: 25 },
  { name: 'Joe Diamond', role: 'Seeker · the Private Investigator', classPage: 26 },
  { name: 'Trish Scarborough', role: 'Rogue · the Former Spy', classPage: 27 },
  { name: 'Dexter Drake', role: 'Mystic · the Magician', classPage: 28 },
  { name: 'Isabelle Barnes', role: 'Survivor · the Returned', classPage: 29 },
];

export function applyBagChange(b: ChaosBag, change: BagChange, difficulty: Difficulty, sign: 1 | -1 = 1): ChaosBag {
  const spec = typeof change.add === 'string' ? change.add : change.add[difficulty] ?? '';
  const out = { ...b };
  for (const [k, n] of Object.entries(bag(spec))) out[k] = Math.max(0, (out[k] ?? 0) + sign * n);
  return out;
}
