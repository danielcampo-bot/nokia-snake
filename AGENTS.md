# AGENTS.md

## Cursor Cloud specific instructions

### What this is
`nokia-snake` is a single, static, browser-based Snake game written in vanilla HTML/CSS/JS ES modules. There is **no backend, no build step, no bundler, no package manager, and no automated tests or linters**. See `README.md` and `prd.md` for product details.

### Running it locally
Serve the repo root over HTTP and open it in a browser:

```bash
python3 -m http.server 8000
# open http://localhost:8000/
```

Serving over HTTP (rather than opening `index.html` via `file://`) is required because the app uses ES modules and `fetch()`es `src/data/leaderboard.json`, both of which browsers block under `file://`. High scores persist client-side in `localStorage`.

### Deployment
- Hosted on **GitHub Pages**, live at `https://danielcampo-bot.github.io/nokia-snake/`, served from the `main` branch root.
- `.github/workflows/deploy.yml` publishes the static site to Pages on every push to `main` (and via manual `workflow_dispatch`). Once merged to `main`, this Actions workflow becomes the Pages source (the repo previously used legacy "deploy from branch").
- Check deploy status with: `gh api repos/danielcampo-bot/nokia-snake/pages`.

### Non-obvious caveats
- **`*.github.io` is blocked by this sandbox's egress allowlist.** `github.com` / `githubusercontent.com` are allowed, but the live Pages URL cannot be reached from the VM (neither shell `curl` nor the browser) — it returns connection-reset. Verify gameplay against the local `http.server` instead, and confirm the deployment itself via the `gh api .../pages` status.
- **Real-time gameplay is hard to drive via computer-use.** The game tick is fast (`START_INTERVAL_MS = 160` in `src/game.js`) relative to tool round-trip latency, so the snake usually dies before a key press lands. To demo interactive steering/scoring, either temporarily raise `START_INTERVAL_MS`/`MIN_INTERVAL_MS` in `src/game.js` (revert before committing — this is a demo-only tweak, not a real change), or use the built-in pause-on-blur (opening DevTools blurs the window and pauses the game; `Space` resumes).
