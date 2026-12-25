# SpideyPot Code Guide

### A friendly explanation of every part of the code — written for 8th-grade heroes (and anyone else who is curious)

> **Spoiler warning!** This guide explains how the secret flag is stored, decoded and revealed. If you want the surprise, play the game once first: <https://arisef286-glitch.github.io/spideypot/>

---

## 0. Before we start

You do **not** need to be a computer genius to understand this project. If you know what a file is, what a button is, and you can follow instructions, you can follow along. When a new word appears, it is explained the first time (and there is a [glossary](#14-glossary) at the end).

SpideyPot is built from three normal web languages:

| Language | Job | In one sentence |
| --- | --- | --- |
| **HTML** | Structure | The skeleton: what things exist on the page. |
| **CSS** | Style | The costume: colours, spacing, fonts and animations. |
| **JavaScript** | Behaviour | The brain: game rules, clicks, timers and score. |

Then two extra pieces let the same game leave the browser:

- **Electron** wraps the web game into a real desktop app for Windows, Linux and macOS.
- **GitHub Actions** (the robot builders) build those apps automatically and publish the website.

---

## 1. The big picture: a movie set

Think of SpideyPot as making a comic-book movie. Each file has one job on the set:

```text
                 ┌──────────────────────────────────────────┐
                 │            index.html (the set)          │
                 │  screens, buttons, modals, SVG icons     │
                 └───────────────┬──────────────────────────┘
                                 │
        ┌────────────────────────┼─────────────────────────┐
        │                        │                         │
  styles.css               app.js (the director)      sound.js
  (costume + lights)             │                   (sound machine)
                                 │
                   ┌─────────────┴─────────────┐
                   │                           │
              engine.js                   data.js
              (the rulebook)              (the storybook)
```

| File | Movie-set role | What it really is |
| --- | --- | --- |
| `web/index.html` | The set and props | All the HTML elements. Buttons have `id`s so JavaScript can find them. |
| `web/css/styles.css` | Costume, lights and make-up | All colours, layout, fonts, responsive rules and animations. |
| `web/js/data.js` | The storybook | The six servers, five waves, scoring numbers and flag pieces. Never changes during a round. |
| `web/js/engine.js` | The rulebook (referee) | Pure game logic. Takes a game object, changes numbers, returns results. Knows nothing about pixels or buttons. |
| `web/js/sound.js` | The sound-effect machine | Makes beeps and jingles from math using the Web Audio API. No MP3 files. |
| `web/js/app.js` | The director | Listens for clicks, shows/hides screens, runs the timer, prints the report, launches confetti. |
| `web/sw.js` | The offline lunchbox | A service worker that saves files in the browser cache so the site opens without internet. |
| `web/manifest.webmanifest` | The app's ID card | Tells phones the game's name, colours and icons so it can be installed like an app. |
| `electron/main.cjs` | The box that turns a website into a desktop program | Opens a window and serves the `web/` files safely. |
| `scripts/make-icons.cjs` | The icon factory | Turns one drawing (`build/icon.svg`) into every icon size. |
| `tests/engine.test.js` | The robot referee | Automated checks that the rules always behave correctly. |

### Why split the code into so many files?

Imagine if every rule, every colour and every piece of text lived in one giant file. Changing one thing might break five others. Splitting it up gives us three superpowers:

1. **Easy to change.** Want shorter waves? Change a number in `data.js`, not the whole game.
2. **Easy to test.** `engine.js` does not touch the screen, so a robot can play thousands of games in a fraction of a second.
3. **Easy to reuse.** The web folder works on GitHub Pages, and the exact same folder goes inside the Electron app. One game, four ways to play (web, Windows, Linux, macOS).

---

## 2. The journey of one mission (how the files talk)

Here is what happens, in order, when someone opens SpideyPot:

1. The browser reads **`index.html`**. It builds the skeleton: top bar, four hidden/visible screens, two pop-ups, canvas for confetti and a toast message box.
2. At the bottom of the `<head>` (well, with `defer`), the browser loads four scripts in this exact order:
   ```html
   <script defer src="./js/data.js"></script>
   <script defer src="./js/engine.js"></script>
   <script defer src="./js/sound.js"></script>
   <script defer src="./js/app.js"></script>
   ```
   `defer` means: "download these in the background, then run them in order after the HTML is ready."
3. **`data.js`** puts the story on a global object: `window.SpideyData = { NODES, WAVES, CONFIG, FLAG_PARTS }`.
4. **`engine.js`** reads `SpideyData` and publishes `window.SpideyEngine` — the rule functions.
5. **`sound.js`** publishes `window.SpideySound`.
6. **`app.js`** starts immediately. It runs `init()`:
   - `buildNodes()` draws the six server cards from the data.
   - `el.resultCard.setAttribute('tabindex', '-1')` and a few accessibility settings.
   - `bindEvents()` attaches click/keyboard listeners.
   - `loadPrefs()` reads saved settings from `localStorage`.
   - `showScreen('home')` reveals the home screen.
   - `registerServiceWorker()` enables offline support on the web.

Then the player presses **START MISSION**:

```text
click #start-btn
   → startGame()
       → resetRoundUi()             clean up any old timers/pop-ups
       → Engine.createGame(...)     fresh game object (shield 100, wave 0, score 0)
       → showScreen('game')
       → renderGameFull()           draw clues, HUD, server cards, timer
       → startTimer()               update the countdown every 100 ms
```

During a wave the player clicks cards:

```text
click .node-card
   → handleNodeClick(nodeId)
       → Engine.toggleTrap(game, nodeId)   the rulebook decides: placed? removed? denied?
       → Sound.play('trap') / showToast(...)
       → renderTraps() + renderNodes() + updateControls()
```

When the player presses **SPRING THE WEB**:

```text
click #launch-btn
   → launchWave()
       → Engine.resolveWave(game)   calculates every catch/breach and the new score/shield
       → showResult(report)         reveals each result row with timeouts
       → player presses Continue
           → continueFromResult()
               ├─ waveClear → Engine.advanceWave() → next wave
               ├─ victory   → showVictory() → Engine.getFlag() → revealFlag()
               └─ defeat    → showDefeat()
```

That is the whole game in one diagram. Everything else is details.

---

## 3. `web/index.html` — the skeleton

HTML is made of **elements** (also called tags). A button looks like this:

```html
<button class="btn btn-primary" id="start-btn" type="button">
  <svg class="icon" aria-hidden="true"><use href="#i-play"></use></svg>
  START MISSION
</button>
```

- `class` chooses the costume from `styles.css`. One element can have several classes.
- `id="start-btn"` is a unique name tag. In `app.js`, `$('start-btn')` finds this exact button.
- `aria-hidden="true"` tells screen readers to skip the decorative icon.
- `<use href="#i-play">` stamps a copy of a drawing defined elsewhere.

### 3.1 The head

The `<head>` holds information *about* the page:

- **Viewport meta:** `width=device-width, initial-scale=1` makes phones use their real screen width.
- **CSP meta:** Content Security Policy. Think of it as a bouncer at the door. It says scripts may only come from our own site (`script-src 'self'`), fonts only from our own site, and objects/plugins are banned. This is why the flag animation uses an inline `<style>`-free approach and why no external scripts are loaded.
- **Font preloads:** the two `.woff2` font files start downloading early so text doesn't flash in a boring font.
- **Manifest + icons:** let the site be installed on a phone home screen.
- **Scripts with `defer`:** loaded in dependency order (data → engine → sound → app).

### 3.2 The SVG icon sprite

Right after `<body>` there is a hidden `<svg class="svg-sprite">` containing dozens of `<symbol>` shapes: flask, mail, anchor, bank, book, signal, web, shield, clock, star, copy, lock, and more. A symbol is a reusable stencil. Later, any element can copy it with:

```html
<svg class="icon" aria-hidden="true"><use href="#i-web"></use></svg>
```

This keeps HTML tidy, works offline, stays sharp at any zoom level, and costs almost no file size.

### 3.3 The skip link and top bar

At the very top there is a "Skip to main content" link for keyboard users. Then the top bar (`<header class="topbar">`) holds:

- the brand button (`#brand-home`) that takes you back to the home screen,
- a "BEST" score chip (`#top-best-chip`), hidden until you have a score,
- the sound toggle (`#sound-toggle`),
- the **How to Play** button (`#help-open`).

### 3.4 The four screens

All screens live inside `<main id="main-content">`. Three of them start with the `hidden` class:

| Screen | `id` | Shown when |
| --- | --- | --- |
| Home | `screen-home` | The game loads, or you go back home |
| Game | `screen-game` | You start or continue a mission |
| Victory | `screen-victory` | You survive all five waves |
| Defeat | `screen-defeat` | City shield reaches 0 |

Going between screens is literally just swapping the `hidden` class:

```js
el.screens[key].classList.toggle('hidden', key !== name);
```

### 3.5 The game screen

Inside `#screen-game` there are three layers:

1. **HUD** (`header.hud`): wave number, shield bar, score, streak, pause button.
2. **Main grid** (`.game-grid`):
   - **Intel panel** on the left: wave title/subtitle, threat-feed container (`#threat-feed`, filled by JavaScript from the wave data), trap meter with pips, and a field note tip.
   - **Board** on the right: the timer row (`#timer-row`), the six server cards inside `#node-grid`, and the mission/action bar with `#launch-btn`.
3. **Pause overlay** (`#pause-overlay`): a hidden cover with a Resume button.

Notice that `#threat-feed` and `#node-grid` start **empty**. `app.js` fills them from `data.js` when needed. That way there is only one copy of each server and wave in the code — the data.

### 3.6 The pop-ups

Two `role="dialog"` panels sit at the end of the page:

- **Help modal** (`#help-modal`): the five steps, scoring reminder and a real-world honeypot fact.
- **After-action report** (`#result-modal`): the wave title, a blank `#result-rows` area, a hidden summary (points, shield, streak) and a disabled Continue button until the row animation finishes.

They start with `hidden`, and `app.js` removes that class when needed.

### 3.7 The invisible helpers at the bottom

```html
<canvas class="confetti" id="confetti" aria-hidden="true"></canvas>
<div class="toast" id="toast" role="status" aria-live="polite"></div>
<div class="sr-only" id="sr-announcer" aria-live="assertive"></div>
<noscript>...</noscript>
```

- **Canvas:** an empty drawing board for the confetti.
- **Toast:** the little message bar at the bottom ("Honeypot armed on…").
- **Announcer:** invisible text that screen readers read aloud (`aria-live`).
- **Noscript:** shown only if JavaScript is turned off, because the game cannot run without it.

### 3.8 Accessibility in the HTML

You will see many attributes like:

- `aria-labelledby="hero-title"` — connects a section to the heading that names it.
- `aria-label="Turn sound off"` — readable name for an icon-only button.
- `aria-pressed="true"` — says whether a toggle button is "on".
- `aria-valuemin/max/now` on the timer bar — lets a screen reader say "31 seconds left".

These are small to add and make the game usable by people who cannot see colours or use a mouse.

---

## 4. `web/css/styles.css` — the costume

This file is the longest one, but it is not complicated once you see its pattern. It is organised into numbered sections:

1. **Fonts** — `@font-face` rules that point at the bundled `.woff2` files.
2. **Design tokens** — CSS variables.
3. **Reset + base** — box sizing, body colours, focus rings, helper classes.
4. **Background scene** — glow blobs, moon, stars, webs and the city skyline.
5. **Shell, top bar, footer**
6. **Shared small pieces** — panels, eyebrow labels, buttons.
7. **Home screen**
8. **Game HUD**
9. **Intel panel**
10. **Timer, server cards, action bar**
11. **Victory + defeat screens**
12. **Modals**
13. **Confetti, toast, noscript**
14. **Animations**
15. **Responsive layout**
16. **Reduced motion**

### 4.1 CSS variables (design tokens)

At the top you find:

```css
:root {
  --ink: #050814;
  --navy-900: #0a1130;
  --cream: #f8f2e4;
  --red: #e62429;
  --blue: #1f5bff;
  --yellow: #ffd447;
  --font-display: 'Bangers', Impact, sans-serif;
  --font-body: 'Outfit', system-ui, sans-serif;
}
```

A variable is a named value. If we change `--red` once, every red thing in the game updates. Also notice `--node-color`: JavaScript sets it on each card (`style="--node-color:#59e38b"`), and CSS uses it for that server's glowing accent.

### 4.2 Box sizing and hidden

```css
*, *::before, *::after { box-sizing: border-box; }
[hidden], .hidden { display: none !important; }
```

`border-box` makes width include padding and borders, which prevents lots of "why is this 10 pixels too wide?" headaches. The `.hidden` rule is the switch that `app.js` uses to show and hide screens and pop-ups.

### 4.3 The comic-book look

The style uses a few repeated tricks:

- **Chunky shadows** like `box-shadow: 4px 4px 0 #000` make elements look like stickers with black outlines.
- **Display font:** `Bangers` is used for big titles (`.hero-logo`, `.node-name`, `.wave-title`, `.flag-title`) to feel like comic lettering. `Outfit` is used for readable body text.
- **Layered background:** `.scene` is fixed behind everything. Its children draw the radial glows, stars, rotating web discs and the skyline SVG. A dark gradient (`.scene::before`) and halftone dots (`.scene::after`) sit on top so text stays readable.
- **Panels:** `.panel` gives the dark blue gradient, thin border, rounded corners and soft shadow used by the HUD, intel panel, cards and modals.
- **Sticker labels:** `.float-sticker` (yellow "HIDDEN FLAG" badge on the home screen) and `.crit-tag` (red "CRITICAL") borrow comic cover badges.

### 4.4 Layout with Flexbox and Grid

Two modern layout systems do almost all the positioning:

- **Flexbox** arranges items in one direction. Example: `.topbar` spreads the brand and buttons across one row; `.hud` lines up wave, shield, score, streak and pause.
- **CSS Grid** arranges items in rows *and* columns. Example: `.home` is a two-column grid for text and artwork with a full-width feature strip underneath:

```css
.home {
  display: grid;
  grid-template-columns: minmax(0, 1.08fr) minmax(0, 0.92fr);
  grid-template-areas:
    'copy art'
    'features features';
}
```

The game screen uses `.game-grid` with a `350px` intel column and a flexible board column. The server cards themselves use `.node-grid` — 2 columns by 3 rows on desktop, 1 column on phones.

`minmax(0, 1fr)` is a useful trick: it lets a column shrink smaller than its content if needed, so long text cannot force the page to scroll sideways.

### 4.5 State classes (how JS changes appearance)

JavaScript does not set most colours directly. Instead it adds or removes classes, and CSS reacts:

| Class | Added when | Visual effect |
| --- | --- | --- |
| `.is-trapped` | A card has a honeypot | Red gradient, glowing icon, web pattern fades in, "HONEYPOT ARMED" label appears |
| `.is-locked` | Wave is resolving | Cards are not clickable-looking |
| `.is-full` | All traps are armed | Other cards dim slightly |
| `.is-result-caught` / `.is-result-breached` | During the wave report | Green flash or red shake on the matching card |
| `.is-mid` / `.is-low` on the shield fill | Shield ≤ 60 / ≤ 30 | Bar turns gold, then red |
| `.is-warning` / `.is-danger` on the timer | ≤ 15s / ≤ 8s | Bar turns gold, then red, number pulses |
| `.is-chill` | Chill Mode | Timer shows a green ∞ and "CHILL MODE" |
| `.is-visible` on the toast | A toast message is active | Slides up and fades in |
| `.is-revealed` on the flag | Flag finished decoding | Stamp-pop animation |

This separation is a great habit: CSS owns how things *look*, JavaScript owns *when* they change.

### 4.6 Animations and keyframes

Animations are defined with `@keyframes`, for example:

```css
@keyframes flagPop {
  0%   { transform: scale(0.86); filter: brightness(2); }
  55%  { transform: scale(1.06); }
  100% { transform: scale(1); filter: none; }
}
```

Other keyframes: `pulseDot` (live red dot), `spinSlow` (web disc and victory rays), `floatEmblem` and `floatCard` (home illustration), `threatIn` and `cardIn` (staggered entrances), `rowIn` (report rows), `shakeCard`, `shakeMeter`, `flagPop`.

Staggering is done with a custom property set by JavaScript. For example, each card gets `style="--card-index: 3"`, and CSS delays its entrance:

```css
animation-delay: calc(var(--card-index, 0) * 55ms);
```

### 4.7 Responsive design

The same page must look good on a 360-pixel phone and a 1440-pixel monitor. CSS does this with **media queries**:

- **Below 960px:** the intel panel moves above the server cards and clues become a 2-column grid.
- **Below 860px:** the home screen becomes one column; HUD items wrap onto two rows.
- **Below 700px:** the home page hides decorative extras, cards become one column, buttons become full width.
- **Below 560px:** extra-small text and icon-only How to Play button; the clue feed becomes a horizontal swipeable row so the server cards stay close.
- **Short desktop windows (under 830px tall):** font sizes, paddings and card heights shrink so the whole game still fits on a 1366×768 or 1024×768 screen without scrolling.

### 4.8 Respecting `prefers-reduced-motion`

Some people get dizzy from lots of movement. At the end of the file:

```css
@media (prefers-reduced-motion: reduce) {
  *, *::before, *::after {
    animation-duration: 0.001ms !important;
    transition-duration: 0.001ms !important;
  }
}
```

`app.js` checks the same setting and skips confetti and speeds up the report/flag animations. That is accessibility in action.

---

## 5. `web/js/data.js` — the storybook

This file is one big recipe of facts. It starts with an **IIFE** (immediately invoked function expression):

```js
(function (root) {
  'use strict';
  // ...
  root.SpideyData = { NODES, WAVES, CONFIG, FLAG_PARTS };
})(typeof window !== 'undefined' ? window : globalThis);
```

An IIFE is a function that runs the moment it is defined. It keeps its variables private — only what we attach to `SpideyData` is visible outside. `root` means `window` in a browser, or `globalThis` in Node.js. At the very bottom, three lines let Node's tests load the same file:

```js
if (typeof module !== 'undefined' && module.exports) {
  module.exports = globalThis.SpideyData;
}
```

### 5.1 `NODES` — the six pretend servers

Each object in the `NODES` array is one city server:

```js
{
  id: 'bugle',
  name: 'Daily Bugle',
  role: 'Newsroom mail',
  service: 'SMTP',
  port: 25,
  icon: 'mail',
  color: '#ffd447',
  blurb: 'Mail server for breaking news'
}
```

- `id` is a short nickname used everywhere else (`'bugle'`).
- `name`, `service`, `port` and `blurb` appear on the card.
- `icon` matches a symbol id (`#i-mail`).
- `color` becomes the card's `--node-color`.

Here is the full cast:

| # | `id` | Server | Service | Port | Icon |
| --- | --- | --- | --- | --- | --- |
| 1 | `oscorp` | Oscorp Lab | SSH | 22 | flask |
| 2 | `bugle` | Daily Bugle | SMTP | 25 | mail |
| 3 | `docks` | Harbor Dock | FTP | 21 | anchor |
| 4 | `bank` | Midtown Bank | HTTPS | 443 | bank |
| 5 | `library` | Queens Library | HTTP | 80 | book |
| 6 | `subway` | Subway Grid | DNS | 53 | signal |

(Yes, these are real port numbers for those services — that is a tiny bit of real networking knowledge hidden in the game.)

### 5.2 `WAVES` — the five story chapters

Each wave has a title, subtitle, time limit, number of traps, a tip, and an `attacks` array. Each attack looks like:

```js
{
  bot: 'dns_demon',
  clue: 'The subway\u2019s route finder is flooded with lookups on DNS port 53.',
  nodeId: 'subway',
  critical: true
}
```

The `\u2019` is simply a curly apostrophe (`'`). The clue is written for the player; `nodeId` is the secret correct answer; `critical` marks the red alert attack.

The waves:

| Wave | Title | Attacks | Time | Traps | Critical attacks |
| --- | --- | --- | --- | --- | --- |
| 1 | First Webs | 3 | 45s | 3 | none (tutorial) |
| 2 | Password Storm | 3 | 36s | 3 | Midtown Bank (HTTPS 443) |
| 3 | Swarm! | 4 | 34s | 3 | Subway Grid (DNS 53) — one normal attack must get through |
| 4 | Smoke Screen | 3 | 34s | 3 | Midtown Bank (HTTPS 443) |
| 5 | Final Strike | 4 | 36s | 3 | Daily Bugle (SMTP 25) and Subway Grid (DNS 53) — one normal attack must get through |

Every clue mentions its target's service or port, and a unit test enforces that rule. That is why the puzzle is always fair: no guessing, only careful reading.

### 5.3 `CONFIG` — the balance knobs

```js
const CONFIG = {
  startingShield: 100,
  normalDamage: 20,
  criticalDamage: 30,
  baseCatch: 100,
  criticalBonus: 50,
  comboBonus: 25,
  perfectBonus: 150
};
```

Every scoring number lives here so you can re-balance the game by editing one place. If you change `startingShield` to `150`, both the engine and the tests will see it.

### 5.4 `FLAG_PARTS` — the hidden flag (spoilers!)

```js
const FLAG_PARTS = ['VVIg', 'VEhF', 'IFdJTk5FUg=='];
```

The flag is not stored as ordinary text in the source. It is stored as three pieces of **Base64**.

**What is Base64?** Computers store text as numbers (for example, `A` is 65). Base64 takes those numbers and rewrites them using 64 safe characters (`A–Z`, `a–z`, `0–9`, `+`, `/`) so binary data can travel through text-only systems like email or data URLs. It is **encoding**, not **encryption** — it has no password. It hides the message from a quick glance, like writing a note in a simple secret code, not locking it in a safe.

When the three pieces in `FLAG_PARTS` are joined and Base64-decoded, the result is:

> **`UR THE WINNER`**

That exact string is what appears on the victory screen. The plain string never appears in `index.html`, CSS or any JavaScript source; only the Base64 pieces exist. `engine.js` joins and decodes them in `getFlag()`. The README hides the winning screenshot behind a spoiler, and the game's automated test checks the decoded result.

Is this "real security"? No — anyone who reads the code can decode Base64 in ten seconds. It is a **game surprise**, like the answer to a riddle printed upside down. The requirement is that the game only shows it after winning, and that is exactly how `app.js` uses it.

### 5.5 Exports for both worlds

At the bottom:

```js
if (typeof module !== 'undefined' && module.exports) {
  module.exports = globalThis.SpideyData;
}
```

In a browser, `window.SpideyData` is used. In Node.js tests, `require('../web/js/data.js')` returns the same object. One file, two worlds.

---

## 6. `web/js/engine.js` — the rulebook

The engine is the most important file for understanding the game. It is **pure logic**: no `document`, no buttons, no colours, no timers. That is why it can be tested automatically.

It gets its data with:

```js
const DATA = root.SpideyData || (typeof require === 'function' ? require('./data.js') : null);
const CONFIG = DATA.CONFIG;
```

In a browser `root.SpideyData` already exists (loaded first). In Node tests it uses `require`.

### 6.1 The game object

`createGame(options)` returns a plain object that is the entire state of a round:

```js
{
  mode: 'timed',          // 'timed' or 'chill'
  phase: 'planning',      // 'planning' → 'waveClear' / 'victory' / 'defeat'
  waveIndex: 0,           // 0 means wave 1, 1 means wave 2, ...
  shield: 100,
  score: 0,
  combo: 0,               // current streak
  bestCombo: 0,           // highest streak reached
  catches: 0,             // bots trapped this game
  breaches: 0,            // bots that got through
  attacksSeen: 0,         // total attacks resolved so far
  perfectWaves: 0,
  trapped: [],            // server ids that have a honeypot this wave
  lastResult: null,
  history: []             // one entry per completed wave
}
```

Think of it as a scoreboard and a to-do list in one object. Every rule function receives this object and changes it. Nothing is hidden in global variables, so a test can create as many games as it wants without them interfering.

### 6.2 The helper functions

| Function | What it does |
| --- | --- |
| `getWave(game)` | Returns the wave object for the current `waveIndex`. |
| `getNode(nodeId)` | Finds a server in `NODES` by its id. |
| `getTotalAttacks()` | Adds up all attacks across all waves (17). |
| `remainingTraps(game)` | Current wave's trap allowance minus traps placed. |

### 6.3 `toggleTrap(game, nodeId)`

This is the "click a card" rule. It returns a small result object so the screen knows what happened.

```js
function toggleTrap(game, nodeId) {
  if (game.phase !== 'planning') return { ok: false, reason: 'not-planning' };
  if (!getNode(nodeId)) return { ok: false, reason: 'unknown-node' };

  const alreadyTrapped = game.trapped.indexOf(nodeId) !== -1;
  if (alreadyTrapped) {
    game.trapped = game.trapped.filter(id => id !== nodeId);
    return { ok: true, action: 'removed' };
  }

  if (remainingTraps(game) <= 0) return { ok: false, reason: 'no-traps-left' };

  game.trapped.push(nodeId);
  return { ok: true, action: 'placed' };
}
```

Three cases:

1. Already trapped → remove it (you can change your mind freely).
2. No traps left → say no (`no-traps-left`).
3. Otherwise → add it.

Notice the guard clauses at the top: it is much easier to read rules when the "no" answers come first.

### 6.4 `resolveWave(game)` — the big calculation

This is the heart of the game. Let's walk through it step by step.

1. **Guards:** throw an error if the wave is not in `planning`, or if the player placed zero traps. (The screen also prevents this, but the rulebook enforces it anyway. Belt *and* suspenders.)
2. **Prepare:** get the current wave, create an empty `entries` list, set `pointsEarned = 0`, and assume `perfect = true`.
3. **Loop over every attack in the wave:**

   - Find the target server and check whether `attack.nodeId` is in `game.trapped`.
   - **If caught:**
     - `combo += 1` and update `bestCombo`.
     - Points = `baseCatch (100)` + `criticalBonus (50 if critical)` + `(combo − 1) × 25`.
     - Add points to `game.score` and `pointsEarned`, count the catch.
   - **If missed:**
     - `perfect = false`, `combo = 0`, count the breach.
     - Damage is 30 for a critical attack, otherwise 20.
     - Shield drops, but never below 0 (`Math.max(0, ...)`).
   - Push a detailed `entry` into `entries`: bot name, clue, target, service, port, caught?, points, shield before/after, score after, combo after. The report screen uses these details.

4. **Perfect bonus:** if no attack was missed, add `+150` to score and `pointsEarned`, and count the perfect wave.
5. **Bookkeeping:** `attacksSeen += wave.attacks.length`.
6. **Decide the phase, in this order:**
   - shield ≤ 0 → `'defeat'`
   - last wave cleared → `'victory'`
   - otherwise → `'waveClear'`
7. Build and return a `result` object containing `entries`, `bonus`, `pointsEarned`, `perfect`, `shieldAfter`, `scoreAfter`, `phase`, `catches`, `breaches`. Save it as `game.lastResult` and push it into `game.history`.

#### Example: a perfect wave 1

Place traps on library, bugle and subway; the attacks are in that order.

| Attack | Caught? | Combo | Points calculation | Points |
| --- | --- | --- | --- | --- |
| library | yes | 1 | 100 + 0 + (1−1)×25 | 100 |
| bugle | yes | 2 | 100 + 0 + (2−1)×25 | 125 |
| subway | yes | 3 | 100 + 0 + (3−1)×25 | 150 |

Total catches = 375, plus a 150 perfect bonus = **525 points**. That is exactly what the automated test `wave 1 perfect defence` checks.

#### Example: wave 3 with one miss

Suppose you trap subway (critical), bugle and docks, and let library through. The order is library, bugle, subway, docks.

| Attack | Caught? | Combo after | Points | Shield after |
| --- | --- | --- | --- | --- |
| library | no | 0 | 0 | 80 |
| bugle | yes | 1 | 100 | 80 |
| subway (critical) | yes | 2 | 150 + 25 = 175 | 80 |
| docks | yes | 3 | 100 + 50 = 150 | 80 |

Wave points: 425. No perfect bonus because of the breach. The report in the screenshots shows exactly this.

> **Wait — does the streak reset between waves?** No! `combo` only resets when a bot breaks through. After a perfect wave 1 you end at ×3, so the first catch of wave 2 is worth 100 + (4−1)×25 = 175 points. In the smart playthrough, the streak reaches ×6 before a bot gets through in wave 3, resets, climbs back to ×6 in wave 4, and hits ×8 in wave 5 before the final breach. That is why the victory screen can show a best streak of ×8. The tests check that streaks carry across waves too.

### 6.5 `advanceWave(game)`

Only allowed when `phase === 'waveClear'`. It increases `waveIndex`, clears `trapped` (traps do not carry over), clears `lastResult`, sets `phase` back to `'planning'` and returns the next wave. If called at the wrong time it throws an error.

### 6.6 `accuracy(game)` and `getRank(game)`

```js
function accuracy(game) {
  const attempts = game.catches + game.breaches;
  return attempts === 0 ? 0 : Math.round((game.catches / attempts) * 100);
}
```

Accuracy is catches ÷ attempts as a whole-number percentage (0 when nothing has happened yet).

```js
function getRank(game) {
  const percent = accuracy(game);
  if (percent >= 85 && game.shield >= 60) {
    return { title: 'SPECTACULAR', line: 'The city did not even break a sweat.' };
  }
  if (percent >= 70) {
    return { title: 'AMAZING', line: 'Sharp eyes and quick webs. The bots never had a chance.' };
  }
  return { title: 'FRIENDLY NEIGHBORHOOD HERO', line: 'The city is safe because you kept swinging.' };
}
```

`getRank` returns two things: a title for the badge and a friendly sentence for under it.

### 6.7 `decodeBase64` and `getFlag`

```js
function decodeBase64(encoded) {
  if (typeof atob === 'function') {
    return atob(encoded);
  }
  return Buffer.from(encoded, 'base64').toString('utf8');
}

function getFlag() {
  return decodeBase64(DATA.FLAG_PARTS.join(''));
}
```

Browsers have a built-in function called `atob` ("ASCII to binary", which actually decodes Base64 text). Node.js does not have `atob` in older versions, so the engine falls back to `Buffer.from(..., 'base64')`. Either way, the three parts are joined into one Base64 string and decoded to the flag. **`getFlag()` is only called from `showVictory()` in `app.js`.**

### 6.8 The public API

At the bottom the engine exposes only these functions:

```js
const api = {
  createGame, getWave, getNode, getTotalAttacks, remainingTraps,
  toggleTrap, resolveWave, advanceWave, accuracy, getRank, getFlag
};
root.SpideyEngine = api;
```

Everything else stays private inside the IIFE. A clean front door and no clutter.

---

## 7. `web/js/sound.js` — sound made of math

There are no `.mp3` or `.wav` files in this project. Every click, alarm and victory fanfare is generated live by the browser's **Web Audio API**.

### 7.1 The two building blocks

- **Oscillator** — creates a wave (sound) at a chosen frequency (pitch). The shape of the wave (`sine`, `triangle`, `square`, `sawtooth`) changes the "flavour" of the sound.
- **Gain** — controls volume. Fading the gain in and out avoids harsh pops.

`tone(frequency, start, duration, type, volume, endFrequency)` schedules one note:

```js
const oscillator = ctx.createOscillator();
const gain = ctx.createGain();
oscillator.type = type || 'sine';
oscillator.frequency.setValueAtTime(frequency, when);
if (endFrequency) {
  oscillator.frequency.exponentialRampToValueAtTime(endFrequency, when + duration);
}
gain.gain.setValueAtTime(0.0001, when);
gain.gain.exponentialRampToValueAtTime(volume || 0.08, when + 0.012);
gain.gain.exponentialRampToValueAtTime(0.0001, when + duration);
oscillator.connect(gain);
gain.connect(ctx.destination);
oscillator.start(when);
oscillator.stop(when + duration + 0.03);
```

`when` is `ctx.currentTime + start`: a start time in the audio clock. `start` lets a recipe schedule notes one after another.

### 7.2 The recipes

`RECIPES` is an object of mini-songs:

- `click`: a quick 420→300 Hz sine blip.
- `trap`: a rising triangle chirp then a higher sine note ("armed!").
- `untrap`: a falling blip.
- `deny`: two low square notes ("nope").
- `launch`: a rising sawtooth sweep then a triangle ding.
- `catch`: three ascending triangle notes (660, 880, 1320 Hz) — a happy "ding-ding-ding".
- `breach`: descending sawtooth and low square notes — an alarm.
- `tick`: a short 880 Hz square tick.
- `win`: six ascending notes with harmony plus a held final chord.
- `lose`: three descending "sad trombone" notes.

`play(name)` checks whether sound is enabled, finds the recipe and runs it. `setEnabled` just stores a boolean.

### 7.3 Why `unlock()` exists

Modern browsers do not let a website make noise before the user has interacted with it (that would be super annoying). So `sound.js` exposes an `unlock()` function, and `app.js` calls it after a real click or tap:

```js
// inside sound.js
function unlock() {
  if (!audioContext) {
    const AudioCtor = root.AudioContext || root.webkitAudioContext;
    if (!AudioCtor) return null;
    audioContext = new AudioCtor();
  }
  if (audioContext.state === 'suspended') audioContext.resume();
  return audioContext;
}

// inside app.js (bindEvents)
document.addEventListener('pointerdown', function () { Sound.unlock(); }, { once: true });
```

`unlock()` creates the audio context the first time, and resumes it if it is suspended. The app also calls `Sound.unlock()` in button handlers like `startGame()` and `launchWave()`. Settings saved from a previous visit can turn the sound on without breaking this rule, because `setEnabled` only stores a boolean and does not create the context by itself.

The final `stop()` is an empty placeholder for future looping sounds; short notes stop on their own.

---

## 8. `web/js/app.js` — the director

`app.js` is the largest JavaScript file, so let's break it into jobs. Remember: **it never decides game rules** — it asks `Engine` to do that — and **it never picks colours** — it toggles CSS classes.

### 8.1 Small helpers

```js
function $(id) { return document.getElementById(id); }

function formatNumber(value) {
  return Number(value).toLocaleString('en-US');
}

function escapeHtml(value) {
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function icon(name, extraClass) {
  return '<svg class="icon ' + (extraClass || '') + '" aria-hidden="true" focusable="false"><use href="#i-' + name + '"></use></svg>';
}
```

- `$` is a short way to find an element by id.
- `formatNumber` turns `3275` into `"3,275"` for readability.
- `escapeHtml` replaces dangerous characters (`<`, `>`, `&`, quotes) with safe codes before putting text into `innerHTML`. The data is ours and trustworthy, but escaping is a good habit to prevent accidental HTML injection if content ever becomes user-editable.
- `icon` returns the HTML for one of the SVG symbols.

### 8.2 `state` vs `prefs`

```js
const state = {
  screen: 'home', game: null, timeLeft: 0, paused: false,
  helpOpen: false, resultOpen: false, resolving: false,
  resultTimers: [], tickTimer: null, expiredNotified: false,
  // ...timers, focus memory, confetti frame, displayed HUD values
};

const prefs = { sound: true, chill: false, bestScore: 0 };
```

- **`state`** is short-lived: it describes what is happening right now while the page is open.
- **`prefs`** is long-lived: preferences that should survive closing the browser.

`localStorage` only stores strings, so preferences are saved as **JSON**:

```js
function savePrefs() {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(prefs));
  } catch (error) {
    // If storage is blocked, settings simply last until the page closes.
  }
}
```

`loadPrefs()` does the opposite with `JSON.parse`, checking each value's type before trusting it (in case someone edited their storage or an old version saved something different). The `try/catch` matters because private browsing modes can block storage; the game must still work.

The storage key is `spideypot-save-v1`. Bumping to `v2` in the future would be a clean way to ignore old settings if the format changes.

`updateBestScore()` compares the current game score with `prefs.bestScore`, saves if it is bigger, updates the "BEST" displays, and returns `true` when a new record was set (used to choose the victory blurb).

### 8.3 Caching elements

At startup the app collects every element it needs into an object called `el`:

```js
const el = {
  startBtn: $('start-btn'),
  screens: { home: $('screen-home'), game: $('screen-game'), victory: $('screen-victory'), defeat: $('screen-defeat') },
  // ...
};
```

Finding elements in the page takes a little time. Doing it once and reusing the references is faster and avoids typing ids again and again. If an id in `index.html` changes and `app.js` still looks for the old one, this is the first place to check.

### 8.4 Screens, toasts and announcements

`showScreen(name)` hides the other three `<section>`s, shows the chosen one, saves `state.screen`, sets `document.body.dataset.screen = name` (so CSS can style by screen if needed), updates the best chip, and scrolls to the top.

`showToast(message)` puts words in the bottom message bar, adds `.is-visible`, and sets a 2.6-second timer to remove it. Each new toast clears the old timer so messages do not cut each other off too early.

`announce(message)` writes to the visually hidden `#sr-announcer` region so screen-reader users hear what just happened (for example "Honeypot armed on Daily Bugle. 2 traps left.").

### 8.5 `buildNodes()` — drawing the server cards

This runs once at startup. It maps over `DATA.NODES` and creates one `<button>` per server. Look at the key parts:

```js
return (
  '<button type="button" class="node-card" data-node="' + node.id + '" ' +
    'style="--node-color:' + node.color + '; --card-index:' + index + '" ' +
    'aria-pressed="false" aria-label="' + escapeHtml(label) + '">' +
    // ... icon, service:port, name, blurb, REAL SERVER / HONEYPOT ARMED labels
  '</button>'
);
```

- `data-node="bugle"` stores which server this card is. Later `card.dataset.node` reads it back.
- `--node-color` and `--card-index` are CSS variables used by the stylesheet for the glow colour and staggered entrance.
- `aria-pressed` turns the card into a toggle button for assistive tech.
- `aria-label` reads like a full sentence: "Server 2: Daily Bugle, SMTP on port 25. Mail server for breaking news. Press 2 to arm or remove a honeypot."

Because there are two states on each card ("real server" and "honeypot armed"), both label spans exist in the HTML and CSS shows the right one based on `.is-trapped`.

`renderNodes()` then runs whenever the player clicks a card or a wave starts. It toggles `.is-locked`, `.is-full`, `.is-trapped` and updates `aria-pressed` to match `state.game.trapped`.

### 8.6 Rendering the clue feed

`renderThreatFeed(wave)` builds one `<article class="threat">` per attack:

- Adds `.threat--critical` for critical attacks.
- Uses `--delay` (`index * 70ms`) to stagger their slide-in animation.
- Shows a bot tag with the bot's name, then either a red `CRITICAL · −30` tag or a muted `−20 shield if missed` note, then the clue paragraph.
- Each attack gets its own inline `animation-delay` so the four clues appear one after another.

The clues are plain text placed through `escapeHtml`. No clues contain HTML.

### 8.7 The HUD, traps and timer

`renderHud(values)` updates:

- wave number (`3/5`) and wave name,
- city shield number and bar width (`width = shield%`),
- `.is-mid` when shield ≤ 60 and `.is-low` when ≤ 30,
- formatted score and `×combo`,
- `.is-hot` on the streak when combo ≥ 3 (glows orange).

It accepts an optional `values` object so the after-action report can show intermediate numbers (shield and score after each attack) before the final values are displayed.

`renderTraps()` draws little web icons for each trap pip, fills them as traps are placed, and updates the two hint lines ("2 armed, 1 left" and the mission bar text).

`updateControls()` decides what is enabled:

- Pause is only allowed while planning and when no modal is open.
- The launch button needs: planning, not resolving, not paused, no help open, and at least one trap armed.
- The pause overlay is shown only when paused during planning.

Disabled buttons are not just a visual thing — the click handlers also check state. That matters because a player can still press keyboard shortcuts while something is animating.

### 8.8 The countdown timer

`startTimer()` resets `timeLeft` to the wave's `timeLimit`, records the start time with `performance.now()` (a precise stopwatch that never jumps when the system clock changes), and starts a `setInterval(tick, 100)`.

`tick()` runs about ten times per second:

```js
const now = performance.now();
const elapsed = (now - state.lastTick) / 1000;
state.lastTick = now;

if (state.paused || state.helpOpen || state.game.mode === 'chill') return;

state.timeLeft = Math.max(0, state.timeLeft - elapsed);
const seconds = Math.ceil(state.timeLeft);
if (seconds !== state.lastSecond) {
  state.lastSecond = seconds;
  if (seconds <= 5 && seconds > 0) Sound.play('tick');
}
renderTimer();

if (state.timeLeft <= 0) {
  if (state.game.trapped.length > 0) {
    launchWave(true);
  } else if (!state.expiredNotified) {
    state.expiredNotified = true;
    Sound.play('deny');
    showToast('Time’s up! Arm one honeypot to spring the web.');
  }
}
```

Key ideas:

- **Measuring elapsed time instead of subtracting 0.1** keeps the clock accurate even if the browser is busy and a `setInterval` tick arrives late.
- **Pausing is free:** while paused the tick function returns early, and `setPaused` resets `lastTick` so resuming does not count the pause as elapsed time.
- **Chill Mode** never decreases `timeLeft`.
- **Ticking sound** plays only during the last 5 seconds.
- **Running out of time** is forgiving: if at least one trap is armed, the wave resolves automatically; if none is armed, the game warns once and waits for the player to arm a trap (then launches on time-out or when they press the button). It does not silently fail them.
- When the last second changes, the timer text only updates once per second, while the bar shrinks smoothly because `renderTimer` also updates the bar width from fractional `timeLeft`.

`renderTimer()` also handles Chill Mode by showing `∞`, a full green bar and an accessible label "No timer in Chill Mode".

### 8.9 Starting a game and arming traps

`startGame()` unlocks audio, resets old UI, creates a new game object, copies the starting values into `state.shown` (the values currently drawn on the HUD), shows the game screen, renders everything fully, starts the timer and announces the wave.

`handleNodeClick(nodeId)` first checks about six conditions: is there a game, are we on the game screen, is it planning, is a wave resolving, is the game paused, is a modal open? If any answer is "yes, busy", it ignores the click. Then:

```js
const result = Engine.toggleTrap(state.game, nodeId);
if (!result.ok) {
  if (result.reason === 'no-traps-left') {
    Sound.play('deny');
    showToast('All web traps are armed. Click an armed server to free one up first!');
    // restart the shake animation on the trap meter
  }
  return;
}
```

On success it plays the trap or untrap sound, shows a toast, announces to screen readers, and re-renders the trap pips, cards and buttons. Notice that the app never modifies `game.trapped` directly — it always asks the engine.

### 8.10 Pause and auto-pause

`setPaused(true)` sets `state.paused`, resets `lastTick`, updates the buttons and overlay, and moves keyboard focus to the Resume button. `setPaused(false)` does the opposite.

Two extra touches:

- Pressing `P` toggles pause; `Esc` also pauses/unpauses during planning (unless a pop-up is open).
- When the browser tab becomes hidden (you switch tabs or minimize the window), `visibilitychange` automatically pauses the timer. No getting attacked while you answer the door.

### 8.11 Springing the web

`launchWave(auto)` is called by the button or automatically by the timer. It refuses if there is no game, wrong phase, already resolving, paused, help open, or zero traps (unless automatic). Then:

1. Stop the countdown interval.
2. Set `state.resolving = true`.
3. Reset `state.shown` to the current HUD numbers (so the report animation starts from before-state).
4. Play the launch sound.
5. Ask the engine: `const report = Engine.resolveWave(state.game);`
6. Update controls and cards, then call `showResult(report)`.

Important: the engine resolves the whole wave **instantly**. The drama is added by `app.js` afterwards, showing the results one row at a time. The final outcome is already decided and stored in `state.game` and `report` — the timeouts only control how quickly the player sees it.

### 8.12 The after-action report animation

`showResult(report)` opens the report modal, sets the title ("WAVE 3 REPORT") and subtitle ("3 trapped, 1 broke through. Here is what happened."), clears the rows, hides the summary, disables the Continue button and focuses the report card.

Then it schedules timeouts:

```js
const step = reduceMotion ? 90 : 600;
const bonusStep = reduceMotion ? 60 : 380;
let delay = reduceMotion ? 60 : 420;

report.entries.forEach(function (entry) {
  const timer = window.setTimeout(function () {
    appendResultRow(entry);
    state.shown = { shield: entry.shieldAfter, score: entry.scoreAfter, combo: entry.comboAfter };
    renderHud(state.shown);
    markNodeResult(entry.nodeId, entry.caught);
    // play catch or breach sound, announce for screen readers
  }, delay);
  state.resultTimers.push(timer);
  delay += step;
});
```

Each timeout:

- adds one row to the report (`appendResultRow`),
- animates the HUD to the numbers after that attack,
- flashes the matching server card green or red (`markNodeResult`),
- plays the catch or breach sound and announces it.

A final timeout fires after the last row plus a small pause (or immediately for reduced motion):

- adds a "PERFECT WAVE BONUS +150" row if there was a bonus (`appendBonusRow`),
- updates the HUD to the final values,
- fills the summary boxes (wave points, city shield, streak),
- shows the summary with a little `is-popping` animation,
- picks the Continue button label:
  - `NEXT WAVE` (or `FACE THE FINAL WAVE` after wave 4),
  - `UNLOCK THE HIDDEN FLAG` after victory,
  - `SEE WHAT HAPPENED` after defeat,
- enables and focuses the Continue button.

Every timer id is stored in `state.resultTimers`. If the player somehow starts a new game or leaves while timers are pending, `clearResultTimers()` cancels them so old callbacks cannot touch the new game. This is a common source of bugs in games, and cleaning up timers carefully prevents them.

`appendResultRow(entry)` builds a row with a check or X icon, the target name and port, the bot name (plus "CRITICAL" when relevant), a `TRAPPED` or `BREACHED` badge, and the points or shield delta. It uses the same `escapeHtml` helper.

### 8.13 Continue: next wave, victory or defeat

`continueFromResult()` checks the button is enabled, clears leftover timers, closes the report, resets `resultOpen` and `resolving`, plays a click and then looks at `state.game.phase`:

- **`waveClear`** → `Engine.advanceWave(game)`, `renderGameFull()`, `startTimer()`, focus the first card, announce the new wave.
- **`victory`** → `showVictory()`.
- **`defeat`** → `showDefeat()`.

### 8.14 The victory screen and the flag reveal

```js
function showVictory() {
  window.clearInterval(state.tickTimer);
  state.tickTimer = null;
  const game = state.game;
  const flag = Engine.getFlag();          // ← decoded only here, only after winning
  const rank = Engine.getRank(game);
  const isNewBest = updateBestScore();

  el.victoryRank.textContent = rank.title;
  // ... fill score, shield, catches, streak, blurb

  showScreen('victory');
  Sound.play('win');
  revealFlag(flag);
  announce('Victory! The hidden flag is ' + flag + '. Rank: ' + rank.title + '.');

  window.clearTimeout(state.confettiTimeout);
  state.confettiTimeout = window.setTimeout(function () {
    launchConfetti(4200);
  }, reduceMotion ? 0 : 250);
}
```

`getFlag()` is called **only** inside `showVictory()`. The HTML element `#flag-text` starts empty in `index.html`; nothing in the page source contains the flag. If the player loses or quits, the victory screen code never runs.

The reveal is a fun little animation in `revealFlag(flag)`:

```js
const noise = '!@#$%&?<>[]{}=+*';
let tickNumber = 0;
el.flagText.textContent = '';

state.flagTimer = window.setInterval(function () {
  tickNumber += 1;
  const revealed = Math.floor(tickNumber * 1.25);
  let text = '';
  for (let i = 0; i < flag.length; i += 1) {
    if (flag[i] === ' ') text += ' ';
    else if (i < revealed) text += flag[i];
    else text += noise[Math.floor(Math.random() * noise.length)];
  }
  el.flagText.textContent = text;

  if (revealed >= flag.length) {
    window.clearInterval(state.flagTimer);
    state.flagTimer = null;
    el.flagText.textContent = flag;
    el.flagText.classList.add('is-revealed');
    launchConfetti(2600);
  }
}, 42);
```

How it works, step by step:

- Every 42 milliseconds, `tickNumber` goes up by 1.
- `revealed` is how many characters from the start should now be real (about 1.25 per tick).
- Spaces stay spaces (so word shape stays readable); letters before `revealed` show the real flag; letters after are replaced by a random symbol from `noise`.
- Once all characters are revealed, the interval stops, the final exact flag is written, the `.is-revealed` CSS pop animation runs, and another round of confetti fires.
- If the player prefers reduced motion, the flag is simply placed all at once with no interval.

`clearFlagReveal()` cancels the interval and timers when leaving the victory screen. `state.flagTimer` is an interval id (cleared with `clearInterval`), while `state.flagTimers` holds cleanup timeouts.

### 8.15 Share result

`shareResult()` builds a message like:

> I defended the city in SPIDEYPOT! Score: 3,275 | Rank: SPECTACULAR | City shield: 60 | Bots trapped: 15/17. Can you unlock the hidden flag? https://arisef286-glitch.github.io/spideypot/

It then copies it with `copyText(text)`. Modern browsers get `navigator.clipboard.writeText`, but that only works on secure pages and may be blocked. If it fails, the function falls back to the classic trick: create an invisible `<textarea>`, select it, run `document.execCommand('copy')`, then remove it. The user sees a toast saying whether it worked.

### 8.16 Confetti on a canvas

The `<canvas id="confetti">` is a blank drawing surface stretched over the whole window with `pointer-events: none`. `launchConfetti(duration)`:

1. Returns immediately if reduced motion is requested.
2. Sizes the canvas to the window (times device pixel ratio, capped at 2, so it stays sharp but not too heavy on high-resolution screens).
3. Creates 70–170 "pieces". Each piece is an object with position (`x`, `y`), speed (`vx`, `vy`), size, rotation, spin speed, a sway phase, a color from `CONFETTI_COLORS`, and a shape — about one in six is a tiny web (circle with spokes), the rest are rectangles.
4. Starts `requestAnimationFrame(frame)`, which runs before the screen paints each frame (about 60 times per second):
   - Each piece moves: `x += vx + Math.sin(...) * 0.8` gives a gentle side-to-side sway; `y += vy` falls downward.
   - If a piece falls below the bottom, it is moved back above the top so the celebration keeps going.
   - `drawConfettiPiece` draws it with `ctx.translate`, `ctx.rotate` and `ctx.fillRect` (or arcs and lines for web pieces).
5. When the duration has passed, the animation stops and the canvas is cleared.

`stopConfetti()` cancels the animation frame, clears the canvas and cancels the start timeout. It is called before starting a new burst or when going home, so two loops never run at once.

### 8.17 Help modal and keyboard focus

`openHelp()` shows the Help modal and remembers which element had focus (`state.lastFocused`) so it can be returned there when the modal closes. `closeHelp()` hides it, restores focus, and plays a click.

The Help modal also pauses the timer while it is open: the tick function returns early when `state.helpOpen` is true, and `openHelp` resets `lastTick` so time does not jump when closing.

Why can't the player arm traps or pause while the help modal is open? Because `handleNodeClick`, `setPaused` and `updateControls` check `state.helpOpen` and `state.resultOpen`. Everything is consistent.

`handleKeydown(event)` handles keys for the whole page:

1. **Escape:** closes Help if open, otherwise pauses/unpauses during planning. Does not close the result report (you should read it).
2. **Tab inside a modal:** focus trap. It gathers every focusable element inside the active modal. If focus is on the last one and the user presses Tab, focus wraps to the first. Shift+Tab on the first wraps to the last. This means keyboard users cannot accidentally tab into the page behind the dimmed overlay.
3. **If a modal is open:** ignore all other shortcuts.
4. **Outside modals on the game screen during planning:**
   - Keys `1`–`6` arm or remove the matching server card (looked up by index in `DATA.NODES`).
   - `p` toggles pause.
   - Shortcuts are ignored if Ctrl, Meta or Alt is held, or if the key is being held down (`event.repeat`).

### 8.18 Wiring events

`bindEvents()` is a list of "when X happens, call Y" lines:

```js
el.brandHome.addEventListener('click', goHome);
el.startBtn.addEventListener('click', startGame);
el.homeHelpBtn.addEventListener('click', openHelp);
el.helpOpen.addEventListener('click', openHelp);
el.helpClose.addEventListener('click', closeHelp);
el.helpGotIt.addEventListener('click', closeHelp);
el.soundToggle.addEventListener('click', toggleSound);
el.chillToggle.addEventListener('change', function () { /* save + toast */ });
el.nodeGrid.addEventListener('click', function (event) {
  const card = event.target.closest('.node-card');
  if (card) handleNodeClick(card.dataset.node);
});
el.launchBtn.addEventListener('click', function () { launchWave(false); });
// ...pause, resume, continue, play again, retry, home, share
document.addEventListener('keydown', handleKeydown);
document.addEventListener('visibilitychange', /* auto-pause */);
document.addEventListener('pointerdown', function () { Sound.unlock(); }, { once: true });
```

A neat trick here is **event delegation** on the node grid: instead of attaching six separate click listeners to the six cards, one listener on the parent catches clicks from any child card. `event.target.closest('.node-card')` walks upward from whatever was clicked (maybe the icon or the name) until it finds the card, then reads `dataset.node`. This keeps working even if cards are rebuilt.

The help modal background closes when clicked because of:

```js
el.helpModal.addEventListener('click', function (event) {
  if (event.target === el.helpModal) closeHelp();
});
```

`event.target === el.helpModal` means the click landed on the dim backdrop itself, not inside the white card.

The `change` event on the checkbox is used instead of `click` because keyboards and labels update checkboxes through `change`, and `prefs.chill` is read from `el.chillToggle.checked` (the true source of truth).

### 8.19 Service worker registration

```js
function registerServiceWorker() {
  if (!('serviceWorker' in navigator)) return;
  if (window.location.protocol !== 'https:' && window.location.protocol !== 'http:') return;
  window.addEventListener('load', function () {
    navigator.serviceWorker.register('./sw.js').catch(function () {
      // Offline support is a bonus. The game still runs if it fails.
    });
  });
}
```

Service workers only work on `https://` or `http://localhost` (not on `file://` or the Electron `app://` scheme). The function checks the protocol, waits for the page `load` event so registration does not slow down the first paint, and quietly ignores errors because offline caching is optional.

### 8.20 `init()` and `window` scope

At the very bottom:

```js
function init() {
  buildNodes();
  el.resultCard.setAttribute('tabindex', '-1');
  el.resultRows.setAttribute('aria-live', 'polite');
  bindEvents();
  loadPrefs();
  showScreen('home');
  registerServiceWorker();
}
init();
```

Everything inside `app.js` lives inside one big IIFE `(function () { 'use strict'; ... })();`, so the app exposes no globals except the three modules it uses. `'use strict'` makes JavaScript catch common mistakes (like assigning to a misspelled variable) instead of silently creating globals.

---

## 9. `web/sw.js` and `web/manifest.webmanifest` — offline powers

### 9.1 The service worker (`sw.js`)

A service worker is a script that the browser runs in the background, separately from the page. It can act like a mini server living inside the browser, intercepting requests and answering from a cache.

First it lists the **app shell** — every file needed to start playing:

```js
const APP_SHELL = [
  './', './index.html', './manifest.webmanifest', './css/styles.css',
  './js/data.js', './js/engine.js', './js/sound.js', './js/app.js',
  './assets/fonts/bangers-latin-400-normal.woff2',
  './assets/fonts/outfit-latin-wght-normal.woff2',
  './assets/icons/favicon.svg', './assets/icons/icon-192.png',
  './assets/icons/icon-512.png', './assets/icons/icon-maskable-512.png',
  './assets/icons/apple-touch-icon.png'
];
```

Lifecycle events:

- **`install`**: opens the cache named `spideypot-v1.0.0`, downloads every app-shell file into it with `cache.addAll`, then calls `self.skipWaiting()` so the new worker does not wait for old tabs to close.
- **`activate`**: deletes any cache whose name is not the current one (cleaning up old versions), then calls `self.clients.claim()` so open pages are controlled right away.
- **`fetch`**: only handles GET requests to our own site (it ignores other origins and other methods).
  - For page navigation requests, it tries the network first (so players get fresh HTML when online), stores a copy of the response as `./index.html`, and if offline falls back to the cached `index.html`.
  - For everything else (CSS, JS, fonts, icons), it uses **cache first**: if the file is in the cache, return it immediately; otherwise fetch it, cache a copy if the response is OK, and return it. If the fetch fails and nothing is cached, it tries the cached `index.html` as a last resort.

Why cache-first for assets? It makes the second load instant and works offline. The cache name includes the version, so when you change files in the future you should bump `CACHE_NAME` (for example to `spideypot-v1.0.1`) so returning players get fresh files.

### 9.2 The manifest

`manifest.webmanifest` is JSON that tells the browser about the app:

- `name` / `short_name`: "SpideyPot — Honeypot Defense Simulator" / "SpideyPot".
- `start_url` and `scope`: `./` so it works from the `/spideypot/` subfolder on GitHub Pages.
- `display: "standalone"`: when installed, it opens without browser address bars.
- `background_color` and `theme_color`: dark navy, so the splash screen matches the game.
- `icons`: 192px and 512px regular icons plus a 512px `maskable` icon for Android, which tells the system it is safe to crop the icon into a circle or squircle.

All paths are **relative** (`./assets/...`), which is important for GitHub Pages project sites that live at `https://username.github.io/spideypot/` instead of the domain root.

---

## 10. `electron/main.cjs` — the desktop box

Electron runs two kinds of processes:

- **Main process** (`main.cjs`): Node.js code that controls the app and creates windows.
- **Renderer process**: a Chromium browser page that displays HTML/CSS/JS inside each window.

Our game is 100% renderer code. The main process only has to open a window and hand it the `web/` files safely.

### 10.1 Security settings

```js
webPreferences: {
  contextIsolation: true,
  nodeIntegration: false,
  sandbox: true,
  devTools: !app.isPackaged
}
```

| Setting | Meaning | Why it matters |
| --- | --- | --- |
| `nodeIntegration: false` | Web page JavaScript cannot use `require`, `fs`, `process` or anything from Node. | Even if someone found a way to inject a script, it could not read or delete files on the computer. |
| `contextIsolation: true` | The page runs in a separate JavaScript world from Electron's preload code. | Prevents page code from tampering with Electron features. |
| `sandbox: true` | The renderer is locked down by the operating system too. | Extra layer of protection. |
| `devTools: !app.isPackaged` | DevTools are only available while developing, not in the released app. | Keeps the release clean. |

The game needs no special privileges (no preload script, no IPC messages), so the most secure options are also the simplest ones.

### 10.2 Why `app://spideypot/` instead of `file://`

Loading fonts and modules from `file://` triggers browser CORS restrictions (we saw this first-hand while testing — fonts were blocked and the page threw console errors). Electron's solution here is a **custom protocol**:

```js
protocol.registerSchemesAsPrivileged([
  { scheme: 'app', privileges: { standard: true, secure: true, supportFetchAPI: true, corsEnabled: true, stream: true } }
]);
```

Before the app is ready, we ask Chromium to treat `app://` like a real secure website address. After `app.whenReady()`, `protocol.handle('app', handleAppRequest)` takes over every `app://` request.

`handleAppRequest(request)` is a tiny file server:

1. Checks the host is `spideypot`; otherwise returns 404.
2. Turns `/` into `/index.html`.
3. Resolves the requested path inside the `web/` folder.
4. **Path traversal guard:** if the resolved file path is not inside `web/`, return 403. This stops a request like `app://spideypot/../../secret.txt` from escaping the game folder.
5. Reads the file with `fs.readFile` and returns a `Response` with the right `Content-Type` from the `MIME_TYPES` lookup table.
6. If anything is missing, returns 404.

The MIME table maps `.html` → `text/html`, `.css` → `text/css`, `.js` → `text/javascript`, `.svg` → `image/svg+xml`, `.woff2` → `font/woff2`, and so on. Without the right `Content-Type`, the browser refuses to apply CSS or load fonts.

Because the game loads from `app://spideypot/index.html`, the CSP `'self'` rules in `index.html` apply cleanly, fonts load, and the renderer thinks it is on a normal secure site.

### 10.3 The window

```js
mainWindow = new BrowserWindow({
  width: 1280, height: 840,
  minWidth: 900, minHeight: 620,
  show: false,
  title: 'SpideyPot — Honeypot Defense Simulator',
  backgroundColor: '#070c20',
  autoHideMenuBar: true,
  icon: path.join(__dirname, '..', 'web', 'assets', 'icons', 'icon-512.png'),
  webPreferences: { /* security settings above */ }
});
mainWindow.once('ready-to-show', function () { mainWindow.show(); });
mainWindow.loadURL('app://spideypot/index.html');
```

- The window starts hidden (`show: false`) and appears on `ready-to-show`, which avoids a white flash while the page loads.
- `backgroundColor` is the same dark navy as the game, so even the brief moment before paint looks right.
- `autoHideMenuBar` and `Menu.setApplicationMenu(null)` remove the File/Edit/View menu bar that a game does not need.
- `minWidth: 900` / `minHeight: 620` stop the window from being shrunk so small that the layout breaks.

Window opening and navigation are locked down too:

```js
mainWindow.webContents.setWindowOpenHandler(function (details) {
  if (/^https?:\/\//i.test(details.url)) shell.openExternal(details.url);
  return { action: 'deny' };
});

mainWindow.webContents.on('will-navigate', function (event, url) {
  const allowedPrefix = 'app://spideypot/';
  if (!url.startsWith(allowedPrefix)) {
    event.preventDefault();
    if (/^https?:\/\//i.test(url)) shell.openExternal(url);
  }
});
```

Any attempt to open a new window inside the app is denied; real `http(s)` links are handed to the user's normal browser with `shell.openExternal`. The game window itself is not allowed to navigate away from `app://spideypot/`. (SpideyPot has no external links inside the page, but these rules are good defense in depth.)

### 10.4 Single-instance lock and lifecycle

```js
const gotSingleInstanceLock = app.requestSingleInstanceLock();
```

If a player double-clicks the app icon twice, only the first copy runs. The second copy immediately quits, and the first copy receives a `second-instance` event, restores its window if minimized, and focuses it. That is the behavior people expect from a desktop app.

On Windows/Linux, closing the last window quits the app (`window-all-closed` → `app.quit()`). On macOS, apps normally stay running with no windows, so we keep that platform's convention and recreate a window when the dock icon is clicked (`activate`).

---

## 11. `scripts/make-icons.cjs` and `build/icon.svg` — the icon factory

`build/icon.svg` is a hand-made vector drawing: a rounded square with red/blue gradient, a bold black outline, a cream spider emblem and a small red diamond in the middle. SVG is text that describes shapes, so it stays sharp at any size.

`scripts/make-icons.cjs` uses the **Sharp** library to turn that one SVG into every icon the project needs:

1. `png(size, outputPath)` reads the SVG at high density and resizes it to a PNG.
2. `build/icon.png` (512px) is used by electron-builder for Linux and macOS.
3. Web icons: `icon-192.png`, `icon-512.png` and `apple-touch-icon.png` (180px) go into `web/assets/icons/`.
4. **Maskable icon:** the art is rendered at 360px and placed in the center of a 512px navy square (`top: 76, left: 76`). This keeps the important spider inside the safe zone that Android may crop into a circle.
5. **Windows `.ico`:** `png-to-ico` packs PNG buffers at 16, 24, 32, 48, 64, 128 and 256 pixels into one `build/icon.ico`. Windows picks the best size for the taskbar, window title and file explorer.

Run `npm run icons` after editing `build/icon.svg`.

---

## 12. `tests/engine.test.js` — the robot referee

The tests use Node's built-in test runner, so there is no extra framework to install.

```js
const test = require('node:test');
const assert = require('node:assert/strict');
const DATA = require('../web/js/data.js');
const Engine = require('../web/js/engine.js');
```

- `test('name', function () { ... })` defines one test.
- `assert.equal(actual, expected)` fails the test if two values are not equal.
- `assert.deepEqual` compares arrays and objects by content.
- `assert.throws(fn, /pattern/)` checks that a function throws an error matching the pattern.

A helper `playWave(game, nodeIds)` places traps, resolves the wave and automatically advances to the next one when appropriate. It keeps the tests short.

The 11 tests:

1. **data: six servers and five balanced waves** — 6 servers with unique ids, 5 waves with attacks `[3, 3, 4, 3, 4]` = 17 total, wave numbers 1–5, every attack points at a real server, every wave targets each server at most once, and **every clue mentions its server's service or port**.
2. **flag: decodes to UR THE WINNER** — exact equality.
3. **setup: new game starts fresh with 100 shield** — checks mode, phase, wave, shield, score, traps and wave title.
4. **setup: chill mode is remembered** — `createGame({ mode: 'chill' })`.
5. **traps: place, remove, limit and reject bad input** — place three, try a fourth (`no-traps-left`), try an unknown server (`unknown-node`), remove one, place another.
6. **resolve: needs at least one trap and a planning phase** — `resolveWave` with no traps throws; `advanceWave` too early throws.
7. **wave 1 perfect defence** — scores `[100, 125, 150]`, bonus 150, total 525, combo 3, shield 100; checks that trap placement is locked after resolving and traps reset on the next wave.
8. **breach: missed attacks cost shield and reset the combo** — only library trapped: catches 1, breaches 2, bonus 0, score 100, shield 60, combo 0, shield after each entry `[100, 80, 60]`.
9. **critical attack: costs 30 shield and breaks the combo chain** — after a perfect wave 1, wave 2 traps oscorp and docks (leaving bank's critical attack open): shield 100 → 70, points `[175, 0, 100]`, combo ends at 1, score 800. This also proves combos carry across waves.
10. **full campaign: smart play survives forced misses and unlocks the flag** — plays all five waves with the optimal trap choice: shield 60, 15 catches, 2 breaches, 17 attacks seen, accuracy 88%, rank SPECTACULAR, flag decoded.
11. **defeat: the city falls when shield reaches zero** — traps the wrong server twice: shield goes 100 → 40 → 0, phase becomes `defeat`, and the rank is not SPECTACULAR.

Why is this powerful? If someone edits `data.js` and accidentally writes a clue without the port, or changes scoring and forgets the combo formula, a test fails immediately and points at the rule that broke. The engine's "pure" design (no browser needed) is what makes these tests fast and simple.

The browser UI and Electron app were additionally tested end to end with Playwright during development: a complete winning run to reveal the flag, a losing run, pause, Chill Mode, Help modal, focus trap, keyboard shortcuts, share/copy, local storage, mobile and tablet layouts, and a check for zero console errors.

---

## 13. The build and release machine

### 13.1 `package.json`

- **`main: "electron/main.cjs"`** tells Electron where to start.
- **`scripts`** are shortcuts typed with `npm run <name>`:
  - `start` → `electron .` (run the desktop app from source)
  - `test` → `node --test tests/engine.test.js` (run the rule tests)
  - `icons` → `node scripts/make-icons.cjs`
  - `pack` → `electron-builder --dir` (unpacked build for quick checks)
  - `dist:win` → `electron-builder --win portable --x64 --publish never`
  - `dist:linux` → `electron-builder --linux --x64 --publish never` (uses the AppImage and tar.gz targets from the build config)
  - `dist:mac` → `electron-builder --mac zip --x64 --arm64 --publish never`
- **`devDependencies`** are tools needed only while developing and building (Electron, electron-builder, Playwright, Sharp, png-to-ico, the font packages used as sources for the bundled `.woff2` files).
- **`build`** is the electron-builder configuration:
  - `appId`: a unique reverse-domain id for the app.
  - `files`: only `electron/**/*`, `web/**/*` and `package.json` go into the app. Source tests, docs and screenshots are left out.
  - `asar: true`: packs the app files into one archive (Electron reads through it transparently).
  - `win`: portable target, x64, icon `build/icon.ico`, artifact name `SpideyPot-1.0.0-windows-portable-x64.exe`.
  - `linux`: AppImage and tar.gz targets, x64, category Game, icon `build/icon.png`.
  - `mac`: zip for x64 and arm64, icon `build/icon.png`.

`--publish never` means the local command only builds files; it never tries to upload anything to GitHub.

### 13.2 GitHub Pages workflow (`.github/workflows/pages.yml`)

- **Trigger:** a push to `main` that touches `web/**` (or the workflow file), or a manual run.
- **Permissions:** `contents: read`, `pages: write`, `id-token: write` — the minimum needed to deploy Pages.
- **Jobs:** checkout → `actions/configure-pages` → `actions/upload-pages-artifact` with `path: ./web` → `actions/deploy-pages`.
- **Concurrency:** a `pages` group with `cancel-in-progress: true` so two quick pushes do not fight over the deployment.

No build step is needed because `web/` is already plain HTML, CSS and JavaScript.

### 13.3 Desktop build workflow (`.github/workflows/build-desktop.yml`)

- **Trigger:** pushing a tag like `v1.0.0`, or manual `workflow_dispatch`.
- **Build job matrix:**

  | Name | Runner | Command | Files uploaded |
  | --- | --- | --- | --- |
  | Windows | `windows-latest` | `npm run dist:win` | `release/*.exe` |
  | Linux | `ubuntu-latest` | `npm run dist:linux` | `release/*.AppImage`, `release/*.tar.gz` |
  | macOS | `macos-26-intel` | `npm run dist:mac` | `release/*.zip` |

  The macOS jobs use the Intel label (`macos-26-intel`) instead of `macos-latest`. In late 2026 GitHub's `macos-latest` is an Apple Silicon runner that is frequently cancelled before it starts because of capacity limits. An Intel Mac runner can still package both `x64` and `arm64` Electron apps as `.zip` files, so both downloads are produced either way.

- Each job: checkout → Node 22 → `npm ci` (clean install from `package-lock.json`) → `node node_modules/electron/install.js` (safety net in case npm skipped Electron's binary download) → `npm test` → the build command with `CSC_IDENTITY_AUTO_DISCOVERY: 'false'` (do not look for an Apple signing certificate) → `actions/upload-artifact@v4`.
- **`fail-fast: false`** means if one OS build fails, the other two still finish so you can see every problem at once.
- **Release job:** runs only when the ref is a `v*` tag and only after all builds succeed. It downloads all artifacts into `dist/`, lists them, and runs `softprops/action-gh-release@v2` with `files: dist/*` to create (or update) the GitHub Release with the installers attached and a nice download table in the description.

A **workflow** is a recipe GitHub's servers follow. **Matrix** means "run this same job once for each entry in the list". **Artifacts** are files a workflow saves so another job (or you) can download them. This is how one tag push produces installers for three operating systems even though no single computer can natively build all three.

---

## 14. Glossary

| Term | Simple meaning |
| --- | --- |
| **HTML element / tag** | A building block of a web page, like `<button>` or `<p>`. |
| **Attribute** | Extra information inside a tag, like `id="start-btn"` or `aria-label="..."`. |
| **CSS class** | A label used to apply styles. JavaScript can add/remove classes to change how things look. |
| **CSS variable** | A named value (`--red: #e62429`) that can be reused everywhere. |
| **DOM** | The browser's live model of the page. JavaScript changes the DOM to make the page react. |
| **JavaScript function** | A named block of instructions that runs when called. |
| **Callback** | A function given to something else to run later (for example on a click or after a timeout). |
| **Event listener** | Code that waits for something to happen (click, key press, change) and then runs a function. |
| **Event delegation** | Putting one listener on a parent instead of many listeners on children. |
| **Array** | An ordered list, written with square brackets: `['a', 'b', 'c']`. |
| **Object** | A bundle of named values, written with curly braces: `{ name: 'SpideyPot', score: 100 }`. |
| **JSON** | A text format for storing objects and arrays as a string (`JSON.stringify` / `JSON.parse`). |
| **Template literal** | A string with backticks that can include `${variables}`. (This code mostly uses `+` to join strings, which is just as valid.) |
| **IIFE** | A function written to run immediately, used here to keep code private. |
| **`'use strict'`** | A mode that turns silent mistakes into visible errors. |
| **`setTimeout` / `setInterval`** | Schedule a function to run once after a delay / repeatedly every N milliseconds. |
| **`requestAnimationFrame`** | Ask the browser to call a function before the next screen repaint (about 60 times per second). |
| **`localStorage`** | A small storage box in the browser that survives page reloads. It only stores strings. |
| **Base64** | An encoding that turns data into letters/numbers so it can travel safely as text. Not encryption. |
| **`atob`** | The browser's built-in Base64 decoder. |
| **PWA** | Progressive Web App: a website that can be installed, use a manifest and work offline with a service worker. |
| **Service worker** | A background script that can intercept requests and serve cached files. |
| **Cache** | Saved copies of files kept for fast or offline use. |
| **SVG** | A picture described by vector shapes (lines, curves, circles) instead of pixels; sharp at any size. |
| **Canvas** | A pixel drawing board in the page that JavaScript can paint on. |
| **CSP** | Content Security Policy: browser rules that restrict where scripts, fonts and images may load from. |
| **Web Audio API** | Browser tools for generating and controlling sound with code. |
| **Electron** | A toolkit that puts a website inside its own desktop app window and bundles a copy of Chromium and Node.js. |
| **Main process / renderer** | In Electron, the Node.js controller of the app vs. the browser page that displays the game. |
| **Custom protocol** | A made-up address scheme (`app://`) registered with Electron so the game is served like a secure website. |
| **MIME type** | A label that tells the browser what kind of file it is (`text/css`, `image/png`, `font/woff2`). |
| **DevTools** | The browser/Electron panel with console, inspector and debugging tools. |
| **npm** | Node Package Manager: downloads libraries (`npm install`) and runs scripts (`npm run test`). |
| **`npm ci`** | A clean, exact install from `package-lock.json`, used by automated builders. |
| **Node.js** | A program that runs JavaScript outside the browser (on a computer or server). |
| **Git** | A version-control tool that saves snapshots ("commits") of a project. |
| **Tag** | A named snapshot in Git, usually a version like `v1.0.0`. |
| **GitHub Actions / workflow** | Automated jobs that GitHub runs on its servers when something happens (push, tag, manual click). |
| **Matrix** | A workflow feature that repeats one job for several values (here: three operating systems). |
| **Artifact** | A file produced by a workflow and saved for download. |
| **Release** | A GitHub page for a version with downloadable files attached. |
| **Playwright** | A tool that drives a real browser or Electron app automatically for end-to-end testing. |
| **Accessibility (a11y)** | Making the game usable by people with different abilities: keyboard, screen readers, reduced motion, good contrast. |
| **Honeypot** | A decoy computer system that looks real to attackers, used to waste their time and study their tricks. |
| **Port** | A numbered "door" on a computer that a network service listens on (HTTP is 80, HTTPS is 443, SSH is 22, and so on). |
| **Web server** | A program that sends website files to browsers when they ask for them. |

---

## 15. Try it yourself: practice challenges

Always run `npm test` after changing game rules, and open the game with `npm start` or a local web server to see your changes.

### Warm-up (safe and quick)

1. **Make the city tougher.** In `web/js/data.js`, change `CONFIG.startingShield` from `100` to `120`. Run `npm test` — which tests fail, and why? (Hint: several tests check exact shield numbers like 60 and 0.) Update the tests to match, then play.
2. **Give the player more time.** Change wave 1's `timeLimit` to `60`. Notice the engine does not care about time at all — time is run by `app.js` using the data.
3. **Write a new wave tip.** Change `tip` or `subtitle` on wave 2. This is pure story text.
4. **Rename a server.** Change the `name` or `blurb` in `NODES`. Keep the `id` the same so attacks still find it. Watch the longer blurb get truncated on the card (`text-overflow: ellipsis`).
5. **Change a colour.** Edit `--yellow` in `:root` in `styles.css` to `#7dffcf` and see how many places change from one line.
6. **Add a sound effect.** In `sound.js`, add a recipe called `combo` that plays three rising notes, then call `Sound.play('combo')` somewhere in `app.js` (for example when a wave ends with a streak of 3 or more).

### Medium (you will have to think)

7. **Change the scoring formula.** Make the streak bonus `+15` instead of `+25` (update `CONFIG.comboBonus`). Update the tests that check exact points: wave 1 becomes `[100, 115, 130]` plus 150 = 495. Look at `wave 1 perfect defence` and `critical attack` tests. What does the full campaign score become?
8. **Make a normal attack critical.** Change wave 3's library attack (`glitch_goblin`) to `critical: true`. In the smart playthrough the shield now drops by 30 instead of 20 in wave 3, so the final shield is 50 instead of 60 — below the 60 needed for SPECTACULAR, which drops the rank to AMAZING even though accuracy stays 88%. Which tests fail, and what new expectations should they have? Then decide: is the game still fair with that change?
9. **Add a sixth wave.** Add a new object to `WAVES` with 4 attacks and 3 traps. Then update the test that expects 5 waves and 17 attacks, and the smart-playthrough test to include the new wave. Remember to check the win condition in `engine.js`: it automatically compares `waveIndex` with `DATA.WAVES.length - 1`, so the engine already handles any number of waves! What needs updating in the UI? (`#hud-wave` shows `x/5` from `DATA.WAVES.length` automatically too.)
10. **Make a Hard Mode.** Add a `hardMode` boolean to `prefs` (saved in `localStorage`), a switch on the home screen, and let the player start a game with `createGame({ mode, hard: true })`. In the engine, you could apply 1.25× damage or give only 2 traps. Which files need to change? (HTML for the switch, CSS maybe reusing `.switch`, `data.js`? no, `engine.js` for the rule, `app.js` for saving and passing the option, `tests` for the new rule.)

### Stretch (real software engineering)

11. **Show the correct target on a breach.** The wave report already shows the server that was breached. Could the game explain *why*? Add a short "Next time: trap this card" hint line in the report row for missed attacks, using the clue's service and port. You would only need `entry.service` and `entry.port`, which the engine already includes in each entry.
12. **Add a "review my mistakes" screen.** The engine stores every wave in `game.history`. Design a small summary on the defeat screen listing each missed bot and the wave it appeared in.
13. **Bump the cache version.** Open `sw.js` and change `CACHE_NAME` to `spideypot-v1.0.1`. Explain why returning players need this after you change `styles.css` (hint: cache-first).

---

## 16. Cheat sheet: run and test

```bash
# Install tools
npm install

# If Electron's binary was not downloaded automatically
node node_modules/electron/install.js

# Desktop app from source
npm start

# Rules tests (fast, no browser needed)
npm test

# Web version on your computer
python -m http.server 4173 --directory web
# then open http://127.0.0.1:4173/

# Rebuild icons from build/icon.svg
npm run icons

# Build installers into release/
npm run dist:win      # on Windows: portable .exe
npm run dist:linux    # on Linux: AppImage + .tar.gz
npm run dist:mac      # on macOS: x64 + arm64 .zip
```

---

## 17. Quick file-by-file summary

| File | One-line explanation |
| --- | --- |
| `web/index.html` | Skeleton, SVG icon sprite, 4 screens, 2 modals, accessibility labels. |
| `web/css/styles.css` | Comic-book theme: variables, layout, state classes, keyframes, responsive breakpoints, reduced motion. |
| `web/js/data.js` | Servers, waves, scoring config and Base64 flag pieces. |
| `web/js/engine.js` | Pure game rules and flag decoder; returns results, throws on invalid moves. |
| `web/js/sound.js` | Web Audio oscillator recipes; no sound files. |
| `web/js/app.js` | DOM rendering, timer, input, report animation, flag reveal, confetti, storage, modals. |
| `web/sw.js` | Caches the app shell so the web game works offline. |
| `web/manifest.webmanifest` | PWA metadata and icons. |
| `electron/main.cjs` | Secure desktop window serving `web/` through the `app://spideypot/` protocol. |
| `scripts/make-icons.cjs` | Generates PNG/ICO icons from `build/icon.svg`. |
| `tests/engine.test.js` | 11 automated tests that keep the rules honest. |
| `package.json` | Scripts, dev tools, electron-builder targets. |
| `.github/workflows/pages.yml` | Publishes `web/` to GitHub Pages. |
| `.github/workflows/build-desktop.yml` | Builds Windows/Linux/macOS apps on tags and publishes the release. |

---

*SpideyPot is a fan-made educational game and is not affiliated with or endorsed by Marvel. Every server, bot and attack in the game is pretend — no real networks are touched.*
