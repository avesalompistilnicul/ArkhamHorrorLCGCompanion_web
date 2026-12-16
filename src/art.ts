// Artwork from the core set Rulebook (scripts/art/extract_art.py). Soft-edged WebP, so each picture
// fades into the parchment on its own.
import arkham from './assets/art/arkham.webp';
import manor from './assets/art/manor.webp';
import attack from './assets/art/attack.webp';
import detectives from './assets/art/detectives.webp';
import lantern from './assets/art/lantern.webp';
import flame from './assets/art/flame.webp';
import gargoyle from './assets/art/gargoyle.webp';
import study from './assets/art/study.webp';
import type { CampaignDef } from './model/campaigns';

export const ART = { arkham, manor, attack, detectives, lantern };

/** Each campaign's banner. */
export const CAMPAIGN_ART: Record<CampaignDef['id'], string> = { brethren: flame, children: gargoyle, traces: study };
/** Where the subject of each banner sits, top to bottom, for a wide crop. */
export const CAMPAIGN_ART_FOCUS: Record<CampaignDef['id'], string> = { brethren: '45%', children: '70%', traces: '55%' };
