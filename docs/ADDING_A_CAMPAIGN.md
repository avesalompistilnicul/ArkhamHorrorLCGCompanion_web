# Adding a campaign guide

How to add a new campaign (for example a new campaign expansion's guide) to the app. Follow the
steps in order. Brethren of Ash and Children of Blood were added this way, so their files are the
examples to copy.

## 0. Get the PDF

Copy the campaign guide PDF into `public/pdfs/<CampaignName>.pdf` (no spaces). Cioli keeps the
guides in `ArkhamAid-iPad/ArkhamAid/Resources` on their Mac and has permission to bundle them.

Tools: `pip install pymupdf fonttools kokoro-onnx soundfile`, `ffmpeg`, `pdftotext` (poppler).

```sh
pdftotext -layout public/pdfs/<CampaignName>.pdf /tmp/guide.txt   # page breaks are \f
```

## 1. Rules viewer (`src/model/rules.ts`)

- Add an id to `RulesDocument` (short, lower case, e.g. `'dunwich'`).
- Add it to `DOCS`: `title`, `short` (one word for the segmented control), `url`, and `bookmarks`
  (campaign setup, each scenario, each resolutions page, interludes, epilogue, campaign log).

## 2. Campaign data (`src/model/campaigns.ts`)

Add a `CampaignDef` to `CAMPAIGNS` and its id to `CampaignDef['id']`. Read the whole guide; take
every number from it, never from memory:

- `setupPage`, `logPage`; `bags` per difficulty (the guide's campaign setup lists them; symbol
  tokens show as blanks in extracted text, so check the page image) and `difficultyHints`.
- `steps`: prologue / scenarios (numeral I, II…) / interludes / epilogue, each with `page`,
  `setupPage`, `resolutionsPage`, `standalonePage` + `standaloneBags` where the guide prints
  standalone mode, short `reminders` (what to check in the log at setup, where the codex is),
  and `bagChanges` the scenario makes at setup.
- `resolutions` for each scenario (and for prologues or interludes that are choices): what each
  one records (`records` = note ids), `named` notes, `bonusXp`, `xpNote`, `physical` / `mental`
  trauma, `bag` changes (`add` / `remove` / `optional` + `optionalRemove`), `storyAssets`
  (weaknesses with "(weakness)" go to each investigator, "(reward)" to the card pool), `also`
  (other instructions), and `outcome: 'win' | 'lose'` where the campaign ends. Use
  `resolutionNote` for a shared resolution every ending continues with.
  Find them with: grep for `record`, `earns`, `trauma`, `bearer`, `chaos bag` on the resolution pages.
- `notes`: every "In your campaign log, record …" entry, with the step it belongs to, and a
  `group` for entries that exclude each other. Also add entries that cards record during play.
- `namedNotes` for "[name] is …" entries; `storyAssets`; `usesBloodTokens`-style flags for new
  token types.

Run `npm test`: `tests/campaign.test.ts` checks that every resolution's `records` and `named`
refer to real notes. Add a test for anything new.

## 3. Story text and narration

1. List the story blocks: `python3 scripts/campaigns/pdf_blocks.py public/pdfs/<Guide>.pdf 2,3,7`
   (story text is italic; "Intro 1:" passages start in bold).
2. Write `scripts/campaigns/<id>.story.json` (copy `brethren.story.json`): one passage per
   prologue (`kind: "campaign-start"`, shown when the campaign begins) and per scenario intro
   (`kind: "intro"`, shown before setup). Paragraphs are block references `"page:n"`, with
   `strip` / `drop_prefix` to clean headings that run into the text. Conditional intros get
   `"when": { "note": "<note id>", "recorded": true|false }` and a `label`.
   Resolutions, interlude choices and epilogues come from `"sections"`: list the pages with
   `python3 scripts/campaigns/pdf_sections.py public/pdfs/<Guide>.pdf 4,10` (it splits on
   "Resolution 1:", "If no resolution was reached…:", "Friends in Low Places 2:", "Epilogue 1:"),
   then add `{"step": "<id>", "pages": "4"}` (kind `resolution`, read after that resolution is
   chosen) or `{"kind": "intro", "only": {"Epilogue 1": {"when": [...]}}}` for story read on
   its own. In `campaigns.ts`, a resolution's text is found from its id (`none`, `r1`, `r1r2`,
   `f5`) or from `text: [heads]`; `sharedResolution: "Resolution 4"` is read after every
   ending unless the resolution has `noShared`. A test checks every resolution finds its text.
3. `python3 scripts/campaigns/build_story.py scripts/campaigns/<id>.story.json` writes
   `src/data/story/<id>.json`. Read it once to check the text.
4. Import it in `src/model/story.ts` (`ALL`).
5. Narrate: download kokoro-onnx `model-files-v1.0` (`kokoro-v1.0.onnx`, `voices-v1.0.bin`) from
   github.com/thewh1teagle/kokoro-onnx releases into `~/tts`, then
   `python3 scripts/campaigns/narrate.py src/data/story/<id>.json --models ~/tts`.
   It writes `public/audio/<id>/*.mp3` with Cioli's chosen voice (bm_fable, deeper, no echo; the
   recipe is in the script). About 1 minute of CPU per passage.

## 3b. Scenario setup, step by step

The setup guide shows the guide's own "Setup" section one step at a time, with the encounter-set icons.

1. For each scenario, run
   `python3 scripts/campaigns/extract_setup.py public/pdfs/<Guide>.pdf <setup pages> --step <step ids>`
   and compare the printout with the page: Æ lines are steps, = lines sub-steps, `|` lines notes,
   `[sets]` the encounter-set grid. Every set should have an icon (no "NO ICON").
2. Add `--write <campaign id>` to write `src/data/setup/<id>.json` and the icons in
   `public/img/sets/`. Import the JSON in `src/model/setup.ts` (`DATA`).
3. A scenario with two setups (New Horizons: v. I by day, v. II after dark) gets one key per setup
   (`new-horizons`, `new-horizons:v2`) and an entry in `SETUP_VARIANTS`.
4. A new symbol inside setup text is written as `u<codepoint>.svg`: look at it and name it in
   `GLYPH_NAMES` in the script (f263 = per investigator, f25c = cultist token).
5. `npm test` checks that every scenario has its setup, icons and symbols.

## One-shot scenarios

A standalone scenario pack (like Traces to Nowhere) is a `CampaignDef` with `oneShot: true` and
one scenario step with `standaloneBags`. It appears under "One-shot scenario" in the main menu
instead of the campaign lists. Everything else (story, resolutions, narration) is the same.

## 4. Symbols

If the guide introduces a new symbol (like the blood token), run
`python3 scripts/campaigns/extract_glyphs.py --sheet`, open `/tmp/glyph-sheet.html`, find its
glyph index, add it to `GLYPHS` in that script, and run it without `--sheet`. Use it with
`<Glyph name="…" />`; for a chaos token also add it to `BAG_ORDER` and `TOKEN_NAME`
(`src/components/campaign/common.tsx`).

## 5. Check and ship

- `npx tsc --noEmit && npm test && npm run build`
- Walk through it in a browser at phone, tablet and desktop sizes: new campaign → prologue →
  start scenario → intro → setup guide → tracker → record resolution → next step; and the
  standalone version of each scenario.
- Update the README's feature list, `git pull --rebase`, commit, push. Pages redeploys on push.
