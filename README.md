# Arkham Aid (web)

A gameplay aid for *Arkham Horror: The Card Game* (2026 core set), for the browser. It started as the web version of the Arkham Aid iPad app and adds campaigns:

- **Main menu**: continue a campaign or a saved game, start a new campaign, a standalone scenario, or a quick game (just the tracker).
- **Campaigns** for the two campaigns in the bundled guides, *Brethren of Ash* (core set) and *Children of Blood*. Choose the campaign, the difficulty (with its chaos bag) and the investigators (the five core investigators, or any other by name). The campaign page shows the next step with its guide pages and setup reminders, one-tap chaos bag changes, the lead investigator, and Start / Resume scenario. The scenario in play is saved on every change.
- **Campaign log** you can write in: investigators' experience, trauma, killed / insane, story assets and weaknesses; the campaign notes (record and cross out); the harbinger of Elokoss; your own notes; the chaos bag; and every scenario played. The entries the guide asks for at this point are offered as one-tap suggestions.
- **Record resolution**: pick the resolution reached and the app pre-fills what that resolution records (log entries, bonus experience, trauma, story assets, chaos bag changes, extra instructions), ready to adjust before recording. The campaign then moves to the next step.
- **Standalone scenarios** with the standalone chaos bag printed in the guide (or the campaign bag with its additions), and a guide button.
- **Story and narration**: the campaign prologue when a campaign begins, each scenario's intro before setup, and the text of the resolution you choose, shown and narrated (with a stop button). Interludes and epilogues too.
- **Setup guide**: a tick-off checklist of the campaign setup and each scenario's setup, filled in with your investigators, trauma, lead investigator and chaos bag, with page links.
- **One-shot scenario**: Traces to Nowhere, standalone, with its intro and resolutions.
- **The game's own symbols** (action, fast, reaction, skills, chaos tokens, blood) taken from the icon font in the PDFs.
- **Campaign guides** in the rules viewer, opened at the right page from the campaign, the tracker's menu and its top bar.

From the iPad app:

- **Round tracker** that follows the Arkham Grimoire timing charts. Teal boxes are framework events, red boxes are player windows, and the current step expands with what to do and the controls for it. Round 1 skips the Mythos phase.
- **Investigation turns**: choose who goes next, 3 actions shown as pips, the 11 actions, an attack-of-opportunity warning and confirmation when engaged, and "Gain an additional action" (up to 9).
- **Per-investigator steps** in player order: encounter draws (1.4) and enemy attacks (3.3), with an "engaged" toggle for each investigator.
- **Guided skill test**: ST.1 to ST.8 with both player windows, a skill picker with the game's icons, commit limits (the tester commits any number of cards, each other investigator at the same location at most 1, nobody under Peril), a chaos token grid, optional token recording, automatic or manual success, and the result for each action. A "Skip Skill Test Steps" option in the game menu (☰) replaces the walkthrough with a one-card "resolve it at the table" panel.
- **"Where is it on the card?"** for the shroud, fight and evade values, with the rulebook diagrams.
- **Resign** asks twice, then ends the game on a screen that points to the scenario's resign conditions (with Undo Resign).
- **Glossary** with the official wording of all 160 Arkham Grimoire glossary entries, read from the bundled Grimoire PDF in the browser, with search, an All / Keywords / Terms filter, the app's 51 short summaries as a "Quick summary", and a link to each entry's page.
- **Rules viewer** for the Rulebook, the Arkham Grimoire and the two campaign guides, with section bookmarks, zoom, and links from every step.
- **Save** (in the browser's local storage), **Reset** (keep or delete the save), **Undo** (up to 200 steps), and a **game log**.
- **Layouts** for a phone (one column), a portrait tablet (sidebar and chart), and a landscape tablet or desktop (sidebar, chart, and the current step with the skill test inline).
- **Installable** as a Progressive Web App. Once a PDF has been opened it is kept for offline use.

Two-player games are supported, as in the iPad app.

## Run it

Requires Node.js 22 or later.

```sh
npm install
npm run dev        # http://localhost:5173
npm test           # engine logic and the Grimoire glossary parser
npm run build      # static site in dist/
npm run preview    # serve the build
```

`npm run dev` and `npm run build` first copy pdf.js's decoders into `public/pdfjs/` (the PDFs contain JPEG 2000 images that need `openjpeg.wasm`).

During development you can open the app straight into a state, like the iPad app's debug launch arguments: `?demo=i21` (a two-player game at step 2.2.1), `?demo=st3` (a skill test at ST.3, add `&fight`, `&evade` or `&notoken`), `?demo=resigned`, `&extra` (4 actions), or `?glossary`.

## Live site

https://avesalompistilnicul.github.io/ArkhamHorrorLCGCompanion_web/

Every push to `main` redeploys it through the **Deploy to GitHub Pages** workflow. The build uses relative paths, so it also works from any other folder.

## Project layout

```
public/pdfs/        Rulebook, Grimoire and the two campaign guides, bundled with the app
public/img/         skill and chaos token glyphs, card diagrams, app icons
src/model/          game engine (engine.ts), types, step and window texts, glossary summaries,
                    the Grimoire glossary reader (officialGlossary.ts), rules bookmarks,
                    campaign data from the guides (campaigns.ts) and campaign logic (campaign.ts)
src/components/     Setup, Tracker, StepRow, ActionPanel, SkillTest, Glossary, RulesViewer
src/components/campaign/  main menu, new campaign / standalone, campaign page, log, resolution
src/store.tsx       game state, undo history, save/load/reset
src/campaignStore.tsx  campaigns, saved in local storage
tests/              Vitest checks ported from the iPad app's specification
```

## Notes

- To add another campaign guide, follow docs/ADDING_A_CAMPAIGN.md.
- The narration is generated with Kokoro (open-weights TTS) from the guides' text.
- The Rulebook, the Arkham Grimoire and the campaign guides belong to Fantasy Flight Games and are included with permission.
- Undo history isn't saved: after loading a saved game, earlier steps can't be undone.
- The app tracks the flow of the round, not the board: no resources, clues, doom, damage or horror.
