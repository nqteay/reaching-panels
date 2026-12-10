# Reaching Panels

<sub>**Art source:** *Reaching* by **@samdape**, from [neverblinks/backdrops](https://github.com/neverblinks/backdrops#reaching) (`plugins/reaching`). It's downloaded from there by `get-artwork.sh` and never included in this repository.</sub>

A backdrop mod for [Claude Code](https://claude.com/claude-code). It shows the **Reaching** artwork behind your chat:
the two hands from Michelangelo's *Creation of Adam*, drawn by **@samdape** in dots that turn to ASCII as a wave
passes. In the top right corner, it adds a column of **live pixel-art panels**:
- how full your context is;
- a turn timer;
- what the session has cost;
- a candle chart of how fast you're spending;
- git status;
- your usage limits;
- a summary of the session's work;
- a mini terminal of the last tool calls.

<p align="center">
  <img src="assets/panels.png" alt="The panel column: CTX 21%, a TURN hourglass at 00:50, COST $6.84, a $ANT candle chart, then GIT, USAGE, SESSION and TERMINAL windows" width="260">
</p>
<p align="center"><sub>The panel column, drawn by the mod on plain black. In Claude Code it sits over the Reaching artwork, top right.<br><b><a href="https://github.com/neverblinks/backdrops#reaching">See the artwork, animated, on the artist's page →</a></b></sub></p>

> **The artwork isn't in this repository, and neither are pictures of it.** Its terms let anyone install and use
> it, but not copy it anywhere else, so each person downloads it from the artist's own repository,
> [neverblinks/backdrops](https://github.com/neverblinks/backdrops), with one command (step 2 of [Install](#install)).
> **To see it first,** look at [Reaching on the artist's page](https://github.com/neverblinks/backdrops#reaching),
> where it's shown animated. See [Credits and licenses](#credits-and-licenses).

---

## Contents

- [What you get](#what-you-get)
- [Install](#install)
- [Using it](#using-it)
- [How it works](#how-it-works)
- [Privacy](#privacy)
- [Customizing](#customizing)
- [Development](#development)
- [Credits and licenses](#credits-and-licenses)

---

## What you get

Everything is drawn in a 5×7 pixel font, in a black-and-white palette like a dot-matrix sign, with muted red,
amber and green for status. The column sits under the toolbar in the top right corner and takes about 15% of the
window's width, so it never covers the conversation.

### The four dials

| Dial | What it shows |
|---|---|
| **CTX** | How full the conversation's context window is: a big percentage, the token count under it, and a fill that rises from the bottom as the context grows. |
| **TURN** | While Claude is working, a pixel hourglass that drains and flips, the turn's running time, and **THIS TURN**. Between turns it shows how long the **LAST TURN** took, with a tally mark for every tool call it made. |
| **COST** | What this session has cost so far, in dollars. The digits roll to each new number like an odometer. |
| **$ANT** | Your usage **speed**, in dollars per hour, as a candle chart. See below. |

### $ANT: your usage speed as candles

$ANT treats your spending like a market:
- **The speed**: each time the session's cost goes up, the speed rises by that much. Between costs it eases back with a half-life of one hour.
  - A steady $5 an hour settles at **$5/h**.
  - Stop for an hour and it halves.
  - Time with Claude closed isn't counted at all.
- **The candles**: the speed is recorded as 15-minute candles, kept for a week. Each candle's open, high, low and close are the speed during those 15 minutes.
  - Green candles mean you sped up; red ones mean you eased off.
- **The chart**: it shows the whole week since your 7-day usage limit last reset, zoomed to fit.
  - As the week fills, the candles step through **15M → 30M → 1H → 2H → 4H**, never more than 28 on screen.
  - Once five days have passed, it switches to **1D**.
  - The frame is named in the dial's title (`$ANT 15M`, `$ANT 4H`…).
- **Volume candles**: there are no volume bars. Instead, each candle's **width** is its share of the tool calls, so busy stretches show as wide candles and quiet ones as thin.
- **Live**: the current candle is drawn from its first minute, so you watch it build. A dotted line marks the latest value, with a tag beside it.

### The windows

Each window has a title bar with three colored squares, like a little terminal.

| Window | What it shows |
|---|---|
| **GIT** | Read from the folder the chat runs in:<br>• **BRANCH**: the current branch.<br>• **GITHUB**: commits ahead of and behind the remote: green when level, amber when ahead, red when behind. These are as of your last fetch; the mod never fetches.<br>• **BASE**: how your branch compares with the first of `dev`, `main` or `master` that exists on the remote.<br>• **TREE**: `clean`, or how many files are uncommitted.<br>Outside a git folder it says so. |
| **USAGE / % USED** | Your **7-day** and **5-hour** usage limits as bars, with the percentage used and the time until each resets. Green under 60%, amber from 60%, red from 85%.<br>**IDLE** counts up from the last time Claude did anything. A **WARM** badge turns **COLD** at the moment the prompt cache has likely expired (one hour), with no redraw needed. |
| **SESSION** | How many files this session **edited** (each counted once), the **last** one, how many **tool calls** were made, and how many **failed**. |
| **TERMINAL** | The last four tool calls as shell lines, like `> EDIT PANELS.TS`. The newest is bright, older ones dim, failed ones red. |

### On your phone

The Claude mobile app gets its own slim version: one strip of three tiles across the top of the screen, clear of
the words in the middle and the message box at the bottom.
- **CTX**: the percentage and token count.
- **A mini $ANT**: the speed now, green or red.
- **7D**: your 7-day limit, colored like the desktop bar.

The tiles are drawn bright and big, because the app lays a dark veil over the whole backdrop on phones.

### Two versions

- **clear** (the default): the current Reaching artwork.
- **classic**: the earlier version of Reaching, with its own look.

Switch with `/reaching-panels classic` or `/reaching-panels clear`. Your choice is remembered in new sessions.

---

## Install

You need Claude Code (the terminal app, or the desktop app with a terminal for the commands below), `git`, and
`curl`. macOS and Linux work as shown. On Windows, use Git Bash or WSL, or the manual download in step 2.

### 1. Get the mod

```bash
git clone https://github.com/Nateay0/reaching-panels.git ~/.claude/reaching-panels
```

Any folder works. `~/.claude/reaching-panels` keeps it next to Claude Code's own files.

### 2. Get the artwork from its home

```bash
~/.claude/reaching-panels/get-artwork.sh
```

This downloads the two Reaching pictures (`scene-reaching.js` and `scene-reaching-classic.js`) into the mod's
`hooks/` folder.
- They come straight from the artist's repository, [neverblinks/backdrops](https://github.com/neverblinks/backdrops), at a pinned commit.
- Each file is checked against its SHA-256 fingerprint, so you get exactly the files this mod was tested with.
- Running it again is safe: it skips files that are already there and correct.

**Or by hand:** download these two files and put them in the mod's `hooks/` folder:
- [`scene-reaching.js`](https://raw.githubusercontent.com/neverblinks/backdrops/e71b0ad139eb422bec3714cbd6cc149ed18febce/plugins/reaching/hooks/scene-reaching.js)
- [`scene-reaching-classic.js`](https://raw.githubusercontent.com/neverblinks/backdrops/e71b0ad139eb422bec3714cbd6cc149ed18febce/plugins/reaching/hooks/scene-reaching-classic.js)

### 3. Add it to Claude Code

```bash
claude plugin marketplace add ~/.claude/reaching-panels
claude plugin install reaching-panels@reaching-panels
```

Then start a new session, or run `/reload-plugins` in one that's open. The backdrop appears in the desktop app and on
the phone. Installing from a terminal also covers the desktop app's sessions.

**Why not a one-line install straight from GitHub?** Claude Code installs a plugin from GitHub as a copy it keeps
for itself, and that copy would have no artwork in it. Added as a folder, the mod is read from that folder,
artwork included.

**If Claude Code says** `cannot import "./scene-reaching.js"`, the artwork isn't there yet. Run step 2, then
`/reload-plugins`.

### Updating

```bash
cd ~/.claude/reaching-panels && git pull && ./get-artwork.sh
```

Then run `/reload-plugins`, or start a new session.

### Uninstalling

```bash
claude plugin uninstall reaching-panels@reaching-panels
claude plugin marketplace remove reaching-panels
rm -rf ~/.claude/reaching-panels
```

---

## Using it

It turns itself on in every session. One command controls it:

| Command | What it does |
|---|---|
| `/reaching-panels` | Turns it on with the version you last chose. |
| `/reaching-panels clear` | The current Reaching artwork (the default). |
| `/reaching-panels classic` | The earlier Reaching artwork. |
| `/reaching-panels off` | Turns it off, here and in new sessions, until you run `/reaching-panels` again. |
| `/reaching-panels status` | Reports what's drawn and whether the figures are coming in. See below. |

`status` reports:
- whether the figures and git are being read, with any problem;
- how many $ANT candles there are and the speed now;
- when the panels were last drawn;
- the picture's size against the app's limit (see [How it works](#how-it-works)).

---

## How it works

**One picture, under 131,072 characters.**
- The desktop app keeps a backdrop moving only while it is **a single SVG of fewer than 131,072 characters**. Two stacked pictures freeze it.
- Reaching alone is about 118,000 characters, so `merge.ts` first makes it smaller, with nothing visible changed:
  - each path the artwork draws twice (the same dots, white and then black over it) is defined once and placed twice with `<use>`;
  - its `skewX` transforms become CSS classes;
  - its bare `path{}` style is scoped as `:where(.rp) path{}`, so it can't blank the panels' letters but stays as weak as before.
- The panels are then laid inside Reaching's own picture.
- Pixel glyph ids are one or two characters long to save room. The busiest picture comes to about 129,000 characters.
- If a session is extreme enough to go over, the terminal is left out first, never the whole column. If even that isn't enough, Reaching shows alone.

**Drawn again only when a figure changes.**
- The app shows a redraw as a brief flash, so the picture is rebuilt only when a number on it really changes.
- Everything that keeps time on its own is plain CSS animation set from the moment of drawing, with no redraw needed: the turn timer, the idle counter, the hourglass and the WARM/COLD badge.
- There's no blinking or flashing. With *reduce motion* switched on in your system settings, nothing moves.

**Where the figures come from.**
- **Context, cost and usage limits**: Claude Code's own session figures.
- **The turn timer and tool counts**: the turn and tool-call events.
- **Git**: a few read-only `git` commands in the session's folder.
- **When**: after every tool call and turn, and every 20 seconds.
- The backdrop itself always answers at once from the latest snapshot and never waits on anything.

**$ANT's maths** lives in `hooks/pace.ts`:
- Spending $X raises the speed by X × ln 2 per hour.
- Between readings it eases by e^(−ln 2 × hours), so the half-life is one hour.
- A gap of more than two minutes between readings means Claude was closed, and that time isn't counted.

---

## Privacy

- **Everything stays on your computer.** The mod makes no network requests.
  - The only download is the artwork, by `get-artwork.sh`, which you run yourself.
- **Git is read-only.**
  - It runs `git` locally to read the branch and counts.
  - It never fetches, pushes or asks for credentials, so the ahead/behind numbers are as of your own last fetch.
- **What it remembers between sessions**, in Claude Code's local storage for the mod:
  - `choice`: the version you picked, or off;
  - `pace`: the current speed;
  - `speed-candles`: one week of 15-minute $ANT candles.
- **The terminal window** shows the names of tools and files from your own session, on your own screen.

---

## Customizing

The code is plain TypeScript in `hooks/`. Edit it in your clone, then run `/reload-plugins`.

- **Colors**: `hooks/palette.ts` holds the panel colors. The app's own theme colors (black, white and the status colors) are set in `hooks/register.tsx`.
- **Size and place**: `COLUMN_SHARE` (the share of the window's width, 15%) and `COLUMN_ROOM` (the share of its height it may use, 68%) are at the top of `hooks/panels.ts`.
  - Stay under the size limit. The tests check it (see [Development](#development)).
- **The signature**: the column carries a small, faint `@NATEAY · @NQTEAY` under its bottom right corner.
  - The license lets you change anything. If you share a modified version, keeping the signature and the credits below would be appreciated.

---

## Development

```bash
claude plugin test ~/.claude/reaching-panels       # the tests (they need the artwork from step 2)
claude plugin validate ~/.claude/reaching-panels   # the manifest, the hooks and the types
```

The tests check:
- the size limit and the app's rules for a backdrop picture (no outside links, no scripts, no viewport units…), empty and busy, for both versions and the phone;
- the session box's counting;
- the $ANT candles and the speed maths;
- that the terminal is dropped first and never the whole column;
- the signature.

| File | What it does |
|---|---|
| `hooks/register.tsx` | The entry point: reads the session's figures, decides when to redraw, sets the theme and draws the backdrop. Also the `/reaching-panels` command. |
| `hooks/merge.ts` | Lays the panels into Reaching's picture as one SVG, and makes Reaching smaller first. |
| `hooks/panels.ts` | The column: dials, windows and the signature, and its size and place. |
| `hooks/dials.ts` | The CTX, TURN, COST and $ANT dials, and the candle chart. |
| `hooks/windows.ts` | The GIT, USAGE, SESSION and TERMINAL windows. |
| `hooks/mobile.ts` | The phone strip. |
| `hooks/figures.ts` | The figures the picture is drawn from, and small formatting helpers. |
| `hooks/pace.ts` | $ANT's speed maths. |
| `hooks/pixel.ts` | The 5×7 pixel font, and digit reels that turn with CSS alone. |
| `hooks/palette.ts` | The panel colors. |
| `hooks/gitinfo.ts` | The read-only git figures. |
| `hooks/make-colors.js` | The color helper Claude Code mods use (generated; from neverblinks/backdrops). |
| `hooks/backdrop.test.tsx` | The tests. |
| `get-artwork.sh` | Downloads the artwork from its home. |

---

## Credits and licenses

- **Reaching artwork: @samdape**, used with permission in [neverblinks/backdrops](https://github.com/neverblinks/backdrops). The hands are @samdape's dot rendering of Michelangelo's *Creation of Adam*; the fresco itself is public domain.
  - The artwork is **not** part of this repository and is not covered by its license.
  - You may install and use it for free, but not sell it, share copies of it, or remove its credits.
  - Its full terms are in [`ARTWORK-reaching.md`](ARTWORK-reaching.md).
- **[neverblinks/backdrops](https://github.com/neverblinks/backdrops)**: the Reaching theme this mod is built on, and `make-colors.js`. MIT: [`LICENSE-backdrops`](LICENSE-backdrops).
- **[Spider Terminal](https://github.com/kunal202426/spider-terminal)** by kunal202426: the panel design this column is adapted from. MIT: [`LICENSE-spider-terminal`](LICENSE-spider-terminal).
- **[claude-garden-theme](https://github.com/cktang88/claude-garden-theme)** by cktang88: the idea of dials like these. The drawings here are new.
- **This mod**: by nateay ([@nateay](https://github.com/Nateay0) · @nqteay), MIT. See [`LICENSE`](LICENSE).
