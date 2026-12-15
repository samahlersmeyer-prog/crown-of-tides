# Crown of Tides

Original Sierra-style point-and-click adventure (inspired by King's Quest VI). Plain HTML/CSS/JS, no build step, hosted on GitHub Pages.

## Skills (check these first)
- Any coding task → `.claude/skills/ponytail` (trim with ponytail-review / ponytail-audit)
- New feature → `brainstorming` → `writing-plans` → `executing-plans`
- Any bug → `systematic-debugging`
- Before saying done → `verification-before-completion`
- UI work → `impeccable`
- Props or vehicles that turn (fake-3D pixel art from four views) → `sprite-stacking`. Fit stacks into the existing 320×200 canvas in `js/art.js`/`js/engine.js`; never add a second canvas or render loop

## Model routing
The main session runs on Sonnet (`.claude/settings.json`). Hand work to the subagents in `.claude/agents/`:
- Searching, reading, lookups → **scout** (Haiku)
- Building and fixing → **builder** (Sonnet)
- Design, mystery bugs, auth/payments/security → **architect** (Opus) first, then **builder**

## Layout
- `js/game.js` — story, rooms, hotspots, puzzle logic (pure, runs in Node)
- `js/art.js` — every scene, sprite and item icon, drawn on a 320×200 canvas
- `js/engine.js` — render loop, walking, icon bar, cursors, portraits, choices, sea chart, intro, save slots
- `js/vga.js` — painted textures (fbm noise) and the VGA finish: per-scene 256-colour palette + ordered dither
- `js/painted.js` — painted backgrounds from `assets/bg/*.jpg` plus live overlays (pickups, state changes, light)
- `tools/import_bg.py` — turns a captured painting into a 320×200 background
- `js/music.js` — chiptune sequencer, one original theme per island
- `assets/voice/*.mp3` — recorded voice for every line, named by a hash of speaker and text. After changing any game text run `node tools/voice_corpus.js` then `python3 tools/voice_build.py <dir of Piper models>` (cast list is in that script); lines without a clip fall back to the device's speech. The corpus also takes the engine's own narrator lines (intro, Help cards, save messages) and keeps lines from earlier runs, so run it a few times to cover the puzzles that differ per game. Character lines are ElevenLabs: after Piper, run `ELEVEN_API_KEY=... python3 tools/voice_build_eleven.py` (cast in that script; narrator stays Piper unless you pass `narrator`)
- `test/walkthrough.test.js` — plays both endings (long = 428/428) and checks deaths, exits, walk boxes

- `guide.html` — the hint guide (every hint folded shut, plus the full solution). Generated: run `node tools/hint_book.js` after changing puzzles or hints
- `js/board.js` + `tools/scoreboard.gs` — family scoreboard (Apps Script web app)
- `test/stuck.test.js` — random play, then proves the game can still be won (no dead ends)
- `test/e2e.browser.js` — plays the whole long ending in a real browser at phone size through real taps (needs Playwright and `python3 -m http.server 8765`); run it before merging anything that touches the engine or art

Deploys: bump the `?v=` on every script and stylesheet tag in `index.html`, or returning players mix new HTML with cached old code.

Run tests: `node test/walkthrough.test.js && node test/stuck.test.js`. Keep characters, story and art original — no Sierra assets or characters.
