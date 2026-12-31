# Catalogue: [Browse Scripts Website](https://sawyer100.github.io/a-lot-of-violence/)

## Universal Historical Equipment Module for JanitorAI

A reusable, character-agnostic JanitorAI Script providing context-sensitive knowledge of historical, penal, reconstructed, and famous disputed/legendary punishment and torture equipment.

## v0.2 design

The catalogue lives in JavaScript; the LLM never receives the whole database. Each generation the script reads a short recent-message window, scores candidates, and appends only the strongest matches to `context.character.scenario`.

Defaults are deliberately conservative:

```js
HISTORY_DEPTH: 6,
MAX_INJECTED: 4,
MAX_TOKENS: 220,
FULL_SCORE: 14,
SUMMARY_SCORE: 8,
MIN_ACTIVATION_SCORE: 4
```

Entries automatically degrade through **full → summary → bullet** representations as relevance falls or the token budget fills. This follows the adaptive-lorebook approach documented by Tydorius, but uses a much smaller default budget because this module is supplemental equipment knowledge rather than an entire world lorebook.

## Behavior

The module does not make a character cruel, initiate torture, supply a motivation, or rewrite the setting. The character card remains authoritative.

Activation weights the latest user message more strongly than older context while recent messages provide continuity. Direct device mentions receive the strongest bonus. Already-mentioned equipment stays salient. Large/stationary apparatus receives a penalty unless the conversation establishes a collection, dedicated room, workshop, museum/gallery, private dungeon, replica/custom equipment, or directly names the apparatus. This reduces the chance of a room-sized object appearing from nowhere.

Selection is deterministic: there is no random novelty cycling.

## Historical labels

Catalogue entries carry provenance labels such as `documented`, `documented variants`, `mixed provenance`, `disputed`, `legendary/misattributed`, and `generic/reconstruction`. A modern fictional collector can still own replicas of disputed objects without the model presenting them as unquestionably medieval.

## Performance

A larger internal catalogue does not automatically mean a larger model prompt. The main controls are the number of entries injected and the character/token budget. v0.2 scans only six recent messages, uses simple string/array operations, selects at most four entries, and targets about 220 tokens of injected context.

If you need an even smaller footprint:

```js
MAX_INJECTED: 3,
MAX_TOKENS: 150
```

## Installation

1. Add a JanitorAI Script lorebook entry to the character.
2. Paste `historical_equipment.js`.
3. Test with `DEBUG: true` first.
4. In Test Chat, inspect activation score, selected IDs, approximate tokens, and whether access to large equipment was detected.
5. Set `DEBUG: false` for normal use.

The script starts with `"use worker";`, guards writable context fields, reads `context.chat.last_message` / `last_messages`, and only appends with `+=`.

## Files

- `historical_equipment.js` — production module.
- `tests/test-scenarios.md` — behavioral test matrix.
- `docs/DESIGN.md` — selection/token architecture and tuning notes.
- `scene_aftermath.js` — Scene Aftermath module. See `docs/SCENE_AFTERMATH.md`.
- `src/ripper/` and `tools/ripper/cli.mjs` — the Ripper. See `docs/RIPPER.md`.

## Scene Aftermath

`scene_aftermath.js` keeps consequences the story already established (injuries, pain, exhaustion, ruined clothing, a wrecked room) true in later replies, and lets them recover only as fast as narrated time, treatment and rest allow. It never starts violence, invents an injury or worsens one, and it stays silent in a calm chat. It uses at most about 160 tokens, or 100 when Bloodloss or No Clean Fights already added a note. Install it the same way as the other scripts; the website has a guided page for it.

## newer scripts

| file | what it does |
|---|---|
| `hands_off_me.js` | bot stops playing your character |
| `you_werent_there.js` | characters only know what they saw or heard |
| `world_doesnt_wait.js` | stuff still happens when u send two words |
| `talk_like_a_person.js` | no more speeches |
| `raw_cut.js` | cuts purple prose and dash spam |
| `gravity_still_works.js` | full hands, locked doors, things fall |
| `hold_it_there.js` | tension doesnt get solved in one reply |
| `grudge_ledger.js` | people remember what u did |
| `somebody_heard_that.js` | bystanders notice |
| `count_your_bullets.js` | ammo runs out |
| `same_guy_every_time.js` | dominant and sadistic characters stop being the same guy |

the first 7 and the prompts page come from [akkuns prompts](https://asd-58.gitbook.io/akkun-prompts), rewritten.

## message depth

set Message Depth to the `HISTORY_DEPTH` number in the script. the site shows it on every script. max is 10

## is it working

paste `janitor_checkup.js` as an advanced script, send a message in test chat, open the debug panel. it tells u how janitor hands over the chat

## tools

all on the website, nothing gets uploaded

| tool | what it does |
|---|---|
| autopsy | paste a bad reply, see whats wrong and which script fixes it |
| crash test | replays a whole chat thru the scripts and shows which ones fire |
| welder | turns a bunch of scripts into one paste |
| butcher | cuts lore off a big card and makes a script that brings it back when its mentioned |
| forge | make ur own script no code, test it on the page |

code is in `src/lab/`

the tools menu follows the [codrops k72 tutorial](https://tympanus.net/codrops/2021/06/30/how-to-code-the-k72-marquee-hover-animation/)

## The Ripper

A reader that turns script and lorebook data you already have into one clean list of entries: JSON exports, JavaScript lorebooks (read, never run), plain text notes and assembled prompts. It works only on text you give it. It does not log in, fetch anything, or read credentials.

Use it on the website (the Ripper page: paste or choose a file, preview, copy or download clean JSON) or from a terminal:

```sh
npm run rip -- lorebook.json -o clean.json
```

## Tests

```sh
npm test                 # every test file in tests/
npm run test:aftermath   # Scene Aftermath
npm run test:ripper      # the Ripper
npm run test:dialogue    # dialogue modules
```

## Website

A guided installation site for the modules lives in `src/` (React, TypeScript, Vite). Pushing to `main` builds and deploys it to GitHub Pages through `.github/workflows/pages.yml`:

<https://sawyer100.github.io/a-lot-of-violence/>

```sh
npm install
npm run dev      # local preview with live reload
npm run build    # TypeScript checks, then a production build in dist/
```

The site loads `historical_equipment.js` and `action_variety_engine.js` directly from the repository root, so the code a visitor copies is always the file in this repository. Edit the scripts here, never inside `src/`.

To add a module: put the script in the repository root, copy one of the files in `src/data/modules/`, edit its text, and add it to the list in `src/data/modules/index.ts`. The navigation, home page, and installer are generated from that list. The JanitorAI button and menu names used by the install steps are kept in one place, `src/data/janitor.ts`.

## Safety / scope

Catalogue descriptions are identification, provenance, visual/narrative context, and selection metadata. They intentionally avoid operational instructions for injuring a real person.

## Version

**v0.2.0** — adaptive detail, 220-token default budget, stronger latest-message weighting, continuity scoring, access checks for large apparatus, deterministic selection, tests and design documentation.
