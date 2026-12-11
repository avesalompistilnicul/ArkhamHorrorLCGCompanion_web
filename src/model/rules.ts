export type RulesDocument = 'rulebook' | 'grimoire';

export interface RulesTarget { document: RulesDocument; page: number }

export const DOCS: Record<RulesDocument, { title: string; url: string; bookmarks: [string, number][] }> = {
  rulebook: {
    title: 'Rulebook',
    url: 'pdfs/Rulebook.pdf',
    bookmarks: [['Contents', 2], ['Fundamental Concepts', 4], ['Investigation Phase', 11], ['Actions', 12],
      ['Skill Tests', 15], ['Enemy & Upkeep', 17], ['Mythos Phase', 18], ['Glossary', 38], ['Quick Reference', 48]],
  },
  grimoire: {
    title: 'Arkham Grimoire',
    url: 'pdfs/Grimoire.pdf',
    bookmarks: [['Contents', 2], ['Glossary', 3], ['Timing: Mythos', 27], ['Timing: Investigation', 28],
      ['Timing: Enemy & Upkeep', 29], ['Skill Test Timing', 30], ['Initiation & Setup', 31], ['Quick Reference', 47]],
  },
};

/** Shows where the tested value is printed on the card (Rulebook pp. 13–14). */
export type CardValueGuide = 'investigate' | 'fight' | 'evade';

export const CARD_GUIDE: Record<CardValueGuide, { image: string; valueName: string; title: string; rulebookPage: number; explanation: string }> = {
  investigate: {
    image: 'img/card-investigate.jpg', valueName: 'shroud value', title: 'Location Shroud Value', rulebookPage: 13,
    explanation: "On the revealed side of a location, the shroud value is the number in the circle on the left, beside the word LOCATION. That's the difficulty of your Intellect test to investigate. The number on the right, with the investigator icon, is the clue value, not the shroud.",
  },
  fight: {
    image: 'img/card-fight.jpg', valueName: 'fight value', title: 'Enemy Fight Value', rulebookPage: 14,
    explanation: "Under the enemy's name is a bar with three numbers. The fight value is the one on the left, next to the fist icon. That's the difficulty of your Fight test. The middle number is the enemy's health.",
  },
  evade: {
    image: 'img/card-evade.jpg', valueName: 'evade value', title: 'Enemy Evade Value', rulebookPage: 14,
    explanation: "Under the enemy's name is a bar with three numbers. The evade value is the one on the right, next to the winged boot icon. That's the difficulty of your Agility test to evade.",
  },
};
