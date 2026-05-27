# Snake (Nokia 3310 Clone) — PRD

**Status:** Draft
**Owner:** Daniel
**Last updated:** 2026-05-27
**Source of truth:** [Planning for SDLC Workshop (Notion)](https://www.notion.so/Planning-for-SDLC-Workshop-36dda74ef04580ceaebcc6b55790fe5a?pvs=21)

## 1. Summary

Build a faithful, browser-based clone of the classic **Snake** game from the Nokia 3310 (circa 2000). Players steer a snake on a fixed grid, eating "food" pellets to grow longer. The game ends when the snake hits a wall or itself.

The project is intentionally small and **public / open source (MIT)**, with **no external API calls** — anything that would normally require an API (e.g. an online leaderboard) is **stubbed with local data** and clearly labeled as a demo.

## 2. Goals

- Recreate the look and feel of Nokia 3310 Snake: monochrome LCD palette, blocky pixels, grid-based motion, ramping speed.
- Run entirely in the browser with **zero backend**.
- Playable on desktop (keyboard) and mobile (on-screen D-pad) on first load.
- Small enough to read end-to-end in one sitting (target: under ~500 lines of source).

## 3. Non-goals

- Online multiplayer or networking of any kind.
- Real server-side scoreboards or accounts.
- Authentication, analytics, or third-party SDKs.
- A build pipeline / bundler — vanilla HTML/JS/CSS only.

## 4. Target users

- Web visitors who want a quick nostalgic Snake fix on a public page.
- Reviewers / mentors who want to skim a small, idiomatic codebase.

## 5. Success metrics (qualitative; nothing is reported off-device)

- Cold load to playable in < 1 s on a modern laptop.
- Smooth 60 FPS render loop on a modern laptop and mid-range phone.
- Total source under ~500 lines of vanilla code.

## 6. Gameplay requirements

### 6.1 Core loop

- 20×20 grid centered inside a "phone screen" frame.
- Snake starts at length 3, moving right.
- Arrow keys / WASD / on-screen D-pad turn the snake; reversing into itself is rejected.
- Each tick the snake advances one cell in the current direction.
- Eating food: snake grows by 1, score increments, a new food pellet spawns in a random empty cell.
- Speed increases (tick interval shortens) every 5 foods eaten, up to a floor.

### 6.2 Game over

- Wall collision **or** self collision ends the game.
- Show a "GAME OVER" overlay with final score and "Press SPACE to restart".

### 6.3 Scoring & high score

- Current score in the top-left of the screen frame.
- High score persisted client-side via `localStorage` — no backend.

### 6.4 Stubbed "online leaderboard"

- A faux "Top 10" panel is shown below the game, populated from a **hard-coded JSON file** (`src/data/leaderboard.json`).
- This stands in for what would otherwise be an API call.
- It is **clearly labeled "Demo leaderboard — not live"** so users understand it is static.

## 7. UX requirements

- **Palette:** pale green background (`#9bbc0f`) with dark green pixels (`#0f380f`), reminiscent of a Game Boy / Nokia LCD.
- **Type:** pixelated/blocky font for score and "GAME OVER".
- **Responsiveness:** scales to the viewport while preserving 1:1 cell aspect ratio.
- **Touch controls:** on-screen D-pad visible only on touch devices.
- **Pause:** auto-pause when the tab/window loses focus.

## 8. Technical requirements

### 8.1 Stack

- **Vanilla HTML/CSS/JS.** No framework, no build step, no package manager required to run.
- Single `index.html` plus a flat `src/` and `styles/` layout.
- Render with `<canvas>`; input via `keydown` + on-screen buttons.

### 8.2 File layout

```
nokia-snake/
├── index.html
├── prd.md
├── README.md
├── LICENSE              # MIT
├── src/
│   ├── main.js          # bootstrap + input wiring
│   ├── game.js          # state, tick, collisions
│   ├── render.js        # canvas drawing
│   └── data/
│       └── leaderboard.json   # stubbed top-10 (clearly marked as demo)
└── styles/
    └── styles.css
```

### 8.3 Constraints

- **No external API calls**, no remote fonts, no remote images, no CDNs.
- **All data — including the "leaderboard" — is bundled locally** and clearly marked as stubbed where it stands in for live data.
- **License: MIT.** Project is intended to be public / open source.

## 9. Milestones

1. **M1 — Playable core (Day 1):** grid, snake, food, input, collisions, score.
2. **M2 — Look & feel (Day 2):** color palette, phone frame UI, pixel font, GAME OVER overlay.
3. **M3 — Polish (Day 3):** speed ramping, high score (localStorage), stubbed leaderboard, touch controls, responsive layout, auto-pause.

## 10. Open questions

- Sound effects? Default: **no**, to keep it self-contained.
- Difficulty settings (starting speed, grid size)? Default: **no**, single fixed difficulty for v1.
