# SpideyPot

### Trap the bots. Save the city. Unlock the hidden flag.

**SpideyPot** is a comic-book themed **honeypot defense simulator** you can play in your browser or as a desktop app on Windows, Linux and macOS. You are the friendly neighborhood defender of a city whose six servers are being probed by mischievous bots. Read the clues, arm fake servers (honeypots), spring the web and keep the city shield above zero for all five waves.

- **Play in your browser (no install):** https://arisef286-glitch.github.io/spideypot/
- **Download desktop builds:** https://github.com/arisef286-glitch/spideypot/releases/latest
- **Learn how the code works (written for 8th graders):** [docs/CODE-GUIDE.md](docs/CODE-GUIDE.md)

![SpideyPot gameplay: four bot clues, six server cards and three armed honeypots](docs/screenshots/gameplay.png)

---

## What is a honeypot?

A **honeypot** is a fake computer or fake server that looks real to an attacker. Real security teams use them to waste an attacker's time, detect attacks and learn what the bad guys are trying to do — while the real computers stay safe.

SpideyPot turns that real cybersecurity idea into a puzzle game. Every server, bot and attack in the game is **pretend**. The game never touches a real network.

---

## How to play

1. **Read the threat feed.** Each bot's clue points to one city server. Clues always mention a port number (like `port 80`) or a service (like `SMTP`).
2. **Find the matching server card.** All six servers show their service and port on the card.
3. **Arm your honeypots.** Click or tap a card to place a trap on it. You get three traps each wave. Click again to remove one.
4. **Spring the web.** Press **SPRING THE WEB** (or `Enter` / `Space` while the button is focused). Caught bots earn points; missed bots damage the city shield.
5. **Survive five waves.** If the city shield reaches 0, the city goes dark. Keep it above 0 through wave 5 and the hidden flag is revealed.

### Scoring

| Event | Points / effect |
| --- | --- |
| Catch a normal attack | **+100 points** |
| Catch a CRITICAL attack | **+150 points** (100 + 50 bonus) |
| Streak bonus | **+25 points** for every extra step in your streak |
| Perfect wave (all attacks caught) | **+150 points** |
| Miss a normal attack | **−20 city shield**, streak resets |
| Miss a CRITICAL attack | **−30 city shield**, streak resets |
| City shield | Starts at **100** |

Your streak carries over from wave to wave until a bot breaks through. The waves have 3, 3, 4, 3 and 4 attacks (17 total), so in the 4-attack waves you must decide which one target to let through.

### Ranks

- **SPECTACULAR** — catch at least 85% of bots AND finish with at least 60 city shield
- **AMAZING** — catch at least 70% of bots
- **FRIENDLY NEIGHBORHOOD HERO** — you kept the city safe, and that counts

### Controls

| Action | Mouse / touch | Keyboard |
| --- | --- | --- |
| Arm or remove a honeypot | Click / tap a server card | `1`–`6` (matches the card number) |
| Spring the web | Click **SPRING THE WEB** | Focus the button and press `Enter` or `Space` |
| Pause / resume the timer | Pause button in the HUD | `P` or `Esc` |
| Close a pop-up | Click the `×` or button | `Esc` |
| How to Play | Button in the top bar | `Tab` to it, then `Enter` |

### Modes and saving

- **Timed mode** — each wave has a countdown (45, 36, 34, 34 and 36 seconds). If time runs out and you have armed at least one trap, the wave resolves automatically.
- **Chill Mode** — flip the switch on the home screen to remove the timer and think as long as you like.
- **Sound** — every sound effect is synthesized in your browser with the Web Audio API. No audio files are downloaded. Toggle it with the speaker button.
- **Offline web play** — the website is an installable PWA. After the first visit, a service worker caches the files so it can start without internet.
- Your sound setting, Chill Mode setting and best score are saved in `localStorage` on your device.

---

## Download and install

Grab a build from the [latest release](https://github.com/arisef286-glitch/spideypot/releases/latest):

| System | File | Notes |
| --- | --- | --- |
| **Windows 10/11** (64-bit) | [`SpideyPot-1.0.0-windows-portable-x64.exe`](https://github.com/arisef286-glitch/spideypot/releases/download/v1.0.0/SpideyPot-1.0.0-windows-portable-x64.exe) | Portable app: double-click it, nothing to install. |
| **Linux** (64-bit) | [`SpideyPot-1.0.0-linux-x86_64.AppImage`](https://github.com/arisef286-glitch/spideypot/releases/download/v1.0.0/SpideyPot-1.0.0-linux-x86_64.AppImage) | Run `chmod +x SpideyPot-1.0.0-linux-x86_64.AppImage` first, then double-click or run it from a terminal. |
| **Linux** (alternative) | [`SpideyPot-1.0.0-linux-x64.tar.gz`](https://github.com/arisef286-glitch/spideypot/releases/download/v1.0.0/SpideyPot-1.0.0-linux-x64.tar.gz) | Extract it, then run the `SpideyPot` executable inside. |
| **macOS** (Intel) | [`SpideyPot-1.0.0-mac-x64.zip`](https://github.com/arisef286-glitch/spideypot/releases/download/v1.0.0/SpideyPot-1.0.0-mac-x64.zip) | Unzip and open `SpideyPot.app`. |
| **macOS** (Apple Silicon) | [`SpideyPot-1.0.0-mac-arm64.zip`](https://github.com/arisef286-glitch/spideypot/releases/download/v1.0.0/SpideyPot-1.0.0-mac-arm64.zip) | Unzip and open `SpideyPot.app`. |

> **Unsigned builds:** These are free, unsigned builds (no paid developer certificate), so your OS may ask for confirmation the first time.
> - **macOS:** right-click `SpideyPot.app` → **Open**, or allow it under **System Settings → Privacy & Security**.
> - **Windows:** if SmartScreen appears, choose **More info → Run anyway**.
> - **Linux AppImage:** if FUSE is missing, install `libfuse2` (Ubuntu/Debian) or use the `.tar.gz` build instead.

The desktop apps are built with [Electron](https://www.electronjs.org/). They load the exact same game files from a private `app://spideypot/` address, with Node.js integration disabled, context isolation on and the renderer sandboxed. The app never needs an internet connection.

---

## Screenshots

| Home | After-action report |
| --- | --- |
| ![SpideyPot home screen](docs/screenshots/home.png) | ![Wave 3 report showing trapped and breached bots](docs/screenshots/report.png) |

| How to Play | Mobile |
| --- | --- |
| ![How to Play modal](docs/screenshots/how-to-play.png) | ![SpideyPot on a phone](docs/screenshots/mobile-gameplay.png) |

<details>
<summary><strong>Spoiler: winning screen (click to reveal the hidden flag)</strong></summary>

![Victory screen with the hidden flag revealed and confetti falling](docs/screenshots/victory-spoiler.png)

The flag is stored only as Base64 pieces in `web/js/data.js`. It is decoded by `Engine.getFlag()` and typed out letter by letter on the victory screen — it is never written into `index.html`.

</details>

---

## Features

- Comic-book visual style with original SVG artwork, halftone dots, city skyline, web patterns and custom animations (all original — no Marvel images or logos).
- Two font families (Bangers + Outfit) bundled locally so the game looks right offline.
- 6 fake city servers, 5 waves, 17 bot attacks and a fair clue on every attack.
- Score, streak combos, perfect-wave bonuses, ranks and a saved best score.
- Timed mode and Chill Mode, pause support, auto-pause when you switch tabs.
- Keyboard shortcuts, focus trapping in pop-ups, live regions for screen readers and `prefers-reduced-motion` support.
- Sound effects synthesized with the Web Audio API (zero audio files).
- Canvas confetti, animated after-action report and a flag reveal animation.
- PWA manifest + service worker for offline play and install-to-home-screen on the web.
- Desktop builds for Windows, Linux and macOS from the same code.
- Automated tests for all game rules using Node's built-in test runner.

---

## Run it locally

You need [Node.js](https://nodejs.org/) 22 or newer (developed with Node 26) and npm.

```bash
# 1. Get the code
git clone https://github.com/arisef286-glitch/spideypot.git
cd spideypot

# 2. Install tools (Electron, Electron Builder, Playwright, Sharp...)
npm install

# If your npm skips Electron's download step, run this once:
node node_modules/electron/install.js

# 3. Play the desktop app in development
npm start
```

### Web version without installing anything

The `web/` folder is a complete static website. Serve it with any static server:

```bash
# Python 3
python -m http.server 4173 --directory web

# or Node
npx serve web
```

Then open <http://127.0.0.1:4173/>. Opening `web/index.html` directly with `file://` also works in most browsers, but browsers block the custom fonts and service worker on `file://`; a local server matches the real website.

### Useful commands

| Command | What it does |
| --- | --- |
| `npm start` | Open the game as an Electron desktop app |
| `npm test` | Run the 11 game-rule tests in `tests/engine.test.js` |
| `npm run icons` | Rebuild every PNG/ICO icon from `build/icon.svg` |
| `npm run dist:win` | Build the Windows portable `.exe` into `release/` |
| `npm run dist:linux` | Build the Linux AppImage and `.tar.gz` into `release/` |
| `npm run dist:mac` | Build the macOS `.zip` builds (run on macOS) into `release/` |
| `npm run pack` | Unpacked build for quick local testing |

The desktop builds are created with [electron-builder](https://www.electron.build/). On Windows, `npm run dist:win` works directly. Linux and macOS builds are produced by the GitHub Actions workflow on their native runners.

---

## Project structure

```text
spideypot/
├── web/                          # The complete playable website (GitHub Pages serves this)
│   ├── index.html                # Page skeleton, SVG icon sprite, four screens, two modals
│   ├── manifest.webmanifest      # PWA name, colours and icons
│   ├── sw.js                     # Service worker: caches files for offline play
│   ├── css/
│   │   └── styles.css            # The "costume": colours, layout, comic shadows, responsive rules
│   ├── js/
│   │   ├── data.js               # Storybook: servers, waves, scoring numbers, flag pieces
│   │   ├── engine.js             # Rulebook: pure game logic + flag decoder
│   │   ├── sound.js              # Web Audio sound-effect recipes
│   │   └── app.js                # Director: screens, timer, UI, report, confetti, saving
│   └── assets/
│       ├── fonts/                # Bangers + Outfit (.woff2) and their OFL licenses
│       └── icons/                # Favicon, PWA icons, Apple touch icon
├── electron/
│   └── main.cjs                  # Desktop wrapper: window, app:// protocol, security settings
├── build/
│   ├── icon.svg                  # Original source drawing of the SpideyPot emblem
│   ├── icon.png                  # 512px desktop icon
│   └── icon.ico                  # Multi-size Windows icon
├── scripts/
│   └── make-icons.cjs            # Turns icon.svg into every PNG/ICO the project needs
├── tests/
│   └── engine.test.js            # 11 automated tests for the game rules
├── docs/
│   ├── CODE-GUIDE.md             # Friendly, line-by-line explanation for 8th-grade readers
│   └── screenshots/              # Pictures used in this README and the guide
├── .github/workflows/
│   ├── pages.yml                 # Deploys web/ to GitHub Pages
│   └── build-desktop.yml         # Builds Windows/Linux/macOS apps and publishes releases
├── package.json                  # Scripts, dev tools and electron-builder settings
├── LICENSE                       # MIT license
└── README.md                     # This file
```

Want to know what each file actually does inside? Read **[docs/CODE-GUIDE.md](docs/CODE-GUIDE.md)** — it explains every part of the code in plain language, with analogies, small examples and practice challenges.

---

## Testing

```bash
npm test
```

The tests use Node's built-in `node:test` and `node:assert` modules, no test framework needed. They check:

- the data has 6 servers, 5 waves, 17 attacks and fair clues
- the hidden flag pieces decode to the right message
- a new game starts with 100 shield and 3 traps
- traps can be placed, removed, capped and reject unknown servers
- a wave cannot resolve with no traps
- scoring, combo bonuses and perfect-wave bonuses are exact
- missed normal and critical attacks deal the right damage and reset the streak
- a full smart playthrough wins with the flag, and careless play loses when shield hits 0

The browser UI was also tested end to end with Playwright (Edge/Chromium and the Electron app): full win path, defeat path, pause, Chill Mode, Help modal, keyboard shortcuts, share button, local storage and zero console errors.

---

## Deploying and releasing (for the repo owner)

- **Web:** Every push to `main` that changes `web/**` triggers `.github/workflows/pages.yml`, which uploads `web/` as a GitHub Pages artifact. In the repository settings, **Pages → Build and deployment → Source** must be set to **GitHub Actions**.
- **Desktop:** Push a version tag such as `v1.0.0`. `.github/workflows/build-desktop.yml` runs tests and builds on `windows-latest`, `ubuntu-latest` and `macos-26-intel`, then a single release job downloads every artifact and publishes the GitHub Release. (The workflow uses the Intel macOS label because GitHub's Apple Silicon `macos-latest` runners are often never assigned during capacity crunches. Electron Builder still builds both the x64 and arm64 `.zip` files from the Intel runner.)

```bash
git tag v1.0.0
git push origin v1.0.0
```

You can also run the **Build Desktop Apps** workflow manually from the Actions tab; the installers will be available as workflow artifacts without creating a release.

---

## A note on safety and fairness

- SpideyPot is **100% offline**. It makes no network requests, runs no real servers and attacks nobody. All IPs, bots and servers are fictional.
- No game assets were copied from Marvel or any other company. The emblem, icon, web patterns, skyline and characters are original drawings made from SVG, CSS and code.
- This is a **fan-made educational game**. It is not affiliated with, sponsored by or endorsed by Marvel or the owners of Spider-Man.

## Credits

- **Fonts:** [Bangers](https://fonts.google.com/specimen/Bangers) and [Outfit](https://fonts.google.com/specimen/Outfit), both under the SIL Open Font License 1.1 (license files are in `web/assets/fonts/`).
- **Built with:** HTML, CSS, vanilla JavaScript, Electron, electron-builder, Playwright, Sharp and png-to-ico.
- **Created by:** [arisef286-glitch](https://github.com/arisef286-glitch)

## License

The code and original artwork in this project are released under the [MIT License](LICENSE).
