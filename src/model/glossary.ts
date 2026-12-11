// Short summaries of the Arkham Grimoire glossary entries (ported from Glossary.swift).
// The full official wording is read at runtime from the bundled Grimoire PDF.

export type GlossaryCategory = 'Keywords' | 'Terms' | 'Abilities & Timing' | 'Deckbuilding';
export interface GlossaryEntry { term: string; category: GlossaryCategory; text: string; page: number | null }

export const GLOSSARY: GlossaryEntry[] = [
  { term: "Alert", category: "Keywords", text: "If you fail a test to evade a ready Alert enemy, it attacks you after the test's results are applied. It does not exhaust after this attack.", page: 4 },
  { term: "Aloof", category: "Keywords", text: "This enemy does not engage investigators at its location on its own and spawns unengaged. You must engage it (action or card effect) before you can fight it.", page: 4 },
  { term: "Doomed", category: "Keywords", text: "When this enemy is defeated, place 1 doom on the current agenda. This can make the agenda advance. Discarding it is not defeating it.", page: 9 },
  { term: "Elusive", category: "Keywords", text: "When a ready Elusive enemy attacks or is attacked, afterwards it disengages from everyone, moves to a connecting location (one with no investigators if possible) and exhausts.", page: 10 },
  { term: "Fast", category: "Keywords", text: "Playing a Fast card does not cost an action. Fast assets and events can be played in any player window, or as their card text says, even outside your turn.", page: 12 },
  { term: "Hidden", category: "Keywords", text: "A Hidden encounter card goes secretly into your hand. It works as if it were in your threat area, counts toward your hand size and can only be discarded as the card describes.", page: 13 },
  { term: "Hunter", category: "Keywords", text: "In step 3.2 of the enemy phase, each ready, unengaged Hunter enemy moves one location toward the nearest investigator and engages them if it reaches their location.", page: 14 },
  { term: "Massive", category: "Keywords", text: "A ready Massive enemy counts as engaged with every investigator at its location, attacks each of them in the enemy phase, and is never placed in a threat area.", page: 16 },
  { term: "Patrol", category: "Keywords", text: "In step 3.2 of the enemy phase, each ready, unengaged Patrol enemy moves one location toward the destination named in parentheses.", page: 18 },
  { term: "Peril", category: "Keywords", text: "While you resolve a Peril encounter card, you can't talk to the other players about it, and they can't play cards, trigger abilities or commit cards to your tests.", page: 18 },
  { term: "Prey", category: "Keywords", text: "When an enemy must choose between investigators (to engage or move toward), it picks the one that best matches its Prey instruction, such as \"highest fight\".", page: 19 },
  { term: "Researched", category: "Keywords", text: "You can only add this upgraded card to your deck if the task described on its lower-level version has been recorded in the Campaign Log.", page: 19 },
  { term: "Retaliate", category: "Keywords", text: "If you fail a test to attack a ready Retaliate enemy, it attacks you after the test's results are applied. It does not exhaust after this attack.", page: 20 },
  { term: "Seal", category: "Keywords", text: "Take the named chaos token out of the chaos bag and place it on the card. It can't be revealed while sealed. It returns to the bag when released or when the card leaves play.", page: 20 },
  { term: "Starting", category: "Keywords", text: "After drawing your opening hand and mulliganing, you may search your deck for one Starting card and add it to your hand.", page: 22 },
  { term: "Surge", category: "Keywords", text: "After resolving an encounter card with Surge, draw another encounter card.", page: 22 },
  { term: "Uses (X)", category: "Keywords", text: "When this card enters play, place X of the named tokens on it (ammo, charges, secrets…). Abilities spend them. A card with no uses left stays in play unless its text says otherwise.", page: 24 },
  { term: "Victory X", category: "Keywords", text: "When this card is defeated (enemy) or left clue-free at the end of the game (location), it goes to the victory display. It is worth X experience at the end of the scenario.", page: 24 },
  { term: "Haunted", category: "Keywords", text: "If you fail a test while investigating this location, after applying the results you must resolve its \"Haunted –\" abilities.", page: 13 },
  { term: "Act Deck", category: "Terms", text: "Shows the investigators' progress. In any player window, the investigators may spend the required clues together to advance it.", page: 3 },
  { term: "Agenda Deck", category: "Terms", text: "Shows the forces working against you. Doom is added each mythos phase, and the agenda advances when the doom in play reaches its threshold.", page: 4 },
  { term: "Attack of Opportunity", category: "Terms", text: "If you take any action other than Fight, Evade, Parley or Resign while engaged with enemies, each ready engaged enemy attacks you after you pay the action's cost. These attacks don't exhaust the enemy.", page: 5 },
  { term: "Chaos Token", category: "Terms", text: "Drawn at random from the chaos bag during every skill test. It modifies your skill value or triggers a symbol effect from the scenario reference card or your investigator card.", page: 7 },
  { term: "Clues", category: "Terms", text: "Discovered by investigating locations. Spent as a group to advance the act deck.", page: 7 },
  { term: "Commit", category: "Terms", text: "During step ST.2 of a skill test, put cards with matching skill icons from your hand into the test, without paying their cost. The tester may commit any number of cards. Each other investigator at the same location may commit 1.", page: 30 },
  { term: "Damage & Health", category: "Terms", text: "When an investigator has damage equal to their health, they are defeated and suffer 1 physical trauma. Damage can be assigned to assets that have health.", page: 13 },
  { term: "Defeat", category: "Terms", text: "A defeated investigator is eliminated from the scenario. An enemy is defeated when its damage reaches its health.", page: 8 },
  { term: "Doom", category: "Terms", text: "Counts toward the current agenda's doom threshold, whether it's on the agenda or on any other card in play.", page: 9 },
  { term: "Engaged", category: "Terms", text: "An enemy engaged with you sits in your threat area, moves with you, and attacks you during the enemy phase. Ready enemies engage an investigator at their location automatically.", page: 11 },
  { term: "Exhaust / Ready", category: "Terms", text: "An exhausted card is turned sideways and can't exhaust again until it's readied. Exhausted enemies don't attack or move. Everything readies in step 4.3.", page: 11 },
  { term: "Horror & Sanity", category: "Terms", text: "When an investigator has horror equal to their sanity, they are defeated and suffer 1 mental trauma. Horror can be assigned to assets that have sanity.", page: 20 },
  { term: "Lead Investigator", category: "Terms", text: "Chosen at setup. Breaks ties and makes decisions for the group when players disagree. Player order starts with them and goes clockwise.", page: 15 },
  { term: "Limbo", category: "Terms", text: "While an event or treachery resolves, or a skill card is committed to a test, the card is not in play, in hand or in a discard pile.", page: 15 },
  { term: "Player Window", category: "Terms", text: "A moment in the round (red boxes on the timing charts) when any player may play Fast cards and trigger ⚡ free abilities.", page: 27 },
  { term: "Shroud", category: "Terms", text: "A location's difficulty for Investigate tests.", page: 14 },
  { term: "Spawn", category: "Terms", text: "Where an encounter enemy enters play. With no spawn instruction, it spawns engaged with the investigator who drew it.", page: 21 },
  { term: "Threat Area", category: "Terms", text: "The area in front of an investigator for engaged enemies and treacheries placed there.", page: 23 },
  { term: "Trauma", category: "Terms", text: "Lasting damage (physical) or horror (mental) carried between scenarios. Each point starts every scenario on your investigator.", page: 23 },
  { term: "Weakness", category: "Terms", text: "A harmful card in your deck. When drawn, resolve its revelation. Weaknesses drawn in your opening hand are set aside and replaced.", page: 25 },
  { term: "➡ Action Ability", category: "Abilities & Timing", text: "An ability marked with the action icon. Using it costs one of your actions during your turn.", page: 23 },
  { term: "⚡ Free Ability", category: "Abilities & Timing", text: "A triggered ability that costs no action. It can be used in any player window, as often as you can pay its cost.", page: 23 },
  { term: "⟲ Reaction", category: "Abilities & Timing", text: "A triggered ability that responds to a specific event. It can be used right after that event, once per occurrence. It doesn't need a player window.", page: 23 },
  { term: "Forced", category: "Abilities & Timing", text: "A mandatory ability that resolves automatically whenever its condition happens.", page: 12 },
  { term: "Revelation", category: "Abilities & Timing", text: "Resolves when the card is drawn. For weaknesses and treacheries, this is their main effect.", page: 20 },
  { term: "Constant Ability", category: "Abilities & Timing", text: "An ability with no trigger icon. It is active as long as the card is in play.", page: 7 },
  { term: "Skill Test", category: "Abilities & Timing", text: "Base skill + committed icons + chaos token + modifiers, compared with the difficulty. You succeed if your total is equal or higher.", page: 21 },
  { term: "Exceptional", category: "Deckbuilding", text: "Costs twice its level in experience. Only one copy (by title) per deck.", page: 11 },
  { term: "Exile", category: "Deckbuilding", text: "An exiled card is removed from the game. A card with a level above 0 must be bought again with experience to return it to your deck.", page: 11 },
  { term: "Myriad", category: "Deckbuilding", text: "Up to three copies allowed instead of two. Buying one lets you add up to two more copies of the same level for free.", page: 17 },
  { term: "Permanent", category: "Deckbuilding", text: "Starts every game in play, can't leave play, and doesn't count toward your deck size.", page: 18 },
  { term: "Reward", category: "Deckbuilding", text: "A campaign reward card. It can't be used until the campaign unlocks it for you.", page: 20 },
];

/** Grimoire heading that holds the full rule for each short summary, when the names differ (null: no entry). */
export const OFFICIAL_HEADINGS: Record<string, string | null> = {
  "Act Deck": "Act Cards",
  "Agenda Deck": "Agenda Cards",
  "Chaos Token": "Chaos Tokens",
  "Commit": "Skill Tests",
  "Damage & Health": "Health and Damage",
  "Engaged": "Engage Action",
  "Exhaust / Ready": "Exhaust, Exhausted",
  "Horror & Sanity": "Sanity and Horror",
  "Shroud": "Investigate Action",
  "➡ Action Ability": "Triggered Abilities",
  "⚡ Free Ability": "Triggered Abilities",
  "⟲ Reaction": "Triggered Abilities",
  "Forced": "Forced Ability",
  "Skill Test": "Skill Tests",
  "Player Window": null,
};

export function officialHeadingFor(e: GlossaryEntry): string | null {
  return e.term in OFFICIAL_HEADINGS ? OFFICIAL_HEADINGS[e.term] : e.term;
}

export const summariesForHeading = (heading: string) => GLOSSARY.filter((e) => officialHeadingFor(e) === heading);
export const summariesWithoutOfficialEntry = () => GLOSSARY.filter((e) => officialHeadingFor(e) === null);
