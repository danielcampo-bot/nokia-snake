// Bootstraps the game, wires input, runs the tick loop, and handles
// overlays, high score persistence, and the stubbed leaderboard.

import { Game } from "./game.js";
import { Renderer } from "./render.js";

const HIGH_SCORE_KEY = "nokia-snake:bestScore";

const FALLBACK_LEADERBOARD = {
  label: "Demo leaderboard — not live",
  entries: [
    { rank: 1, name: "NOK", score: 312 },
    { rank: 2, name: "ADA", score: 287 },
    { rank: 3, name: "LIN", score: 244 },
    { rank: 4, name: "GRC", score: 221 },
    { rank: 5, name: "TUR", score: 198 },
    { rank: 6, name: "RIT", score: 176 },
    { rank: 7, name: "HOP", score: 151 },
    { rank: 8, name: "KAY", score: 134 },
    { rank: 9, name: "BEN", score: 121 },
    { rank: 10, name: "GAB", score: 104 },
  ],
};

const canvas = document.getElementById("screen");
const scoreEl = document.getElementById("score");
const bestEl = document.getElementById("best");
const overlay = document.getElementById("overlay");
const overlayScore = document.getElementById("overlay-score");
const overlayBest = document.getElementById("overlay-best");
const overlayHint = document.getElementById("overlay-hint");
const pauseOverlay = document.getElementById("pause-overlay");
const dpad = document.getElementById("dpad");
const lbList = document.getElementById("lb-list");
const lbNote = document.getElementById("lb-note");

const game = new Game();
const renderer = new Renderer(canvas, game);

let bestScore = readBestScore();
let tickTimer = null;
let paused = false;
let rafHandle = null;
let started = false;

bestEl.textContent = String(bestScore);

function readBestScore() {
  try {
    const raw = localStorage.getItem(HIGH_SCORE_KEY);
    const n = raw == null ? 0 : parseInt(raw, 10);
    return Number.isFinite(n) && n >= 0 ? n : 0;
  } catch {
    return 0;
  }
}

function writeBestScore(n) {
  try {
    localStorage.setItem(HIGH_SCORE_KEY, String(n));
  } catch {
    /* private mode etc — silently ignore */
  }
}

function updateHud() {
  scoreEl.textContent = String(game.score);
  if (game.score > bestScore) {
    bestScore = game.score;
    bestEl.textContent = String(bestScore);
    writeBestScore(bestScore);
  }
}

function showOverlay() {
  overlayScore.textContent = String(game.score);
  overlayBest.textContent = String(bestScore);
  overlayHint.textContent = isTouch()
    ? "Tap ● to restart"
    : "Press SPACE to restart";
  overlay.classList.remove("overlay--hidden");
}

function hideOverlay() {
  overlay.classList.add("overlay--hidden");
}

function showPauseOverlay() {
  pauseOverlay.classList.remove("overlay--hidden");
}

function hidePauseOverlay() {
  pauseOverlay.classList.add("overlay--hidden");
}

function scheduleTick() {
  clearTimeout(tickTimer);
  if (game.gameOver || paused) return;
  tickTimer = setTimeout(runTick, game.intervalMs);
}

function runTick() {
  const prevInterval = game.intervalMs;
  const ev = game.tick();
  if (ev.died) {
    updateHud();
    showOverlay();
    return;
  }
  if (ev.ate) updateHud();
  // intervalMs may have changed — schedule next tick with the new value.
  void prevInterval; // (kept for clarity if we later want to detect change)
  scheduleTick();
}

function drawLoop() {
  renderer.draw();
  rafHandle = requestAnimationFrame(drawLoop);
}

function startLoops() {
  if (!started) {
    drawLoop();
    started = true;
  }
  scheduleTick();
}

function restart() {
  game.reset();
  paused = false;
  hidePauseOverlay();
  hideOverlay();
  updateHud();
  scheduleTick();
}

function setPaused(next) {
  if (game.gameOver) return; // no pausing the game-over screen
  if (paused === next) return;
  paused = next;
  if (paused) {
    clearTimeout(tickTimer);
    showPauseOverlay();
  } else {
    hidePauseOverlay();
    scheduleTick();
  }
}

// ---------- Input: keyboard ----------

const KEY_DIRS = {
  ArrowUp: "up",
  ArrowDown: "down",
  ArrowLeft: "left",
  ArrowRight: "right",
  KeyW: "up",
  KeyS: "down",
  KeyA: "left",
  KeyD: "right",
};

window.addEventListener(
  "keydown",
  (e) => {
    if (e.repeat) return;
    const dir = KEY_DIRS[e.code];
    if (dir) {
      if (game.gameOver) return;
      game.setDirection(dir);
      e.preventDefault();
      return;
    }
    if (e.code === "Space") {
      if (game.gameOver) restart();
      else setPaused(!paused);
      e.preventDefault();
    } else if (e.code === "KeyP") {
      if (!game.gameOver) setPaused(!paused);
      e.preventDefault();
    }
  },
  { passive: false }
);

// ---------- Input: on-screen D-pad ----------

function isTouch() {
  return (
    "ontouchstart" in window ||
    (window.matchMedia && window.matchMedia("(pointer: coarse)").matches)
  );
}

function ensureDpadVisible() {
  dpad.hidden = false;
}

// Show D-pad eagerly on coarse-pointer devices; otherwise the first touch
// anywhere on the document reveals it.
if (isTouch()) ensureDpadVisible();
window.addEventListener(
  "touchstart",
  () => {
    ensureDpadVisible();
  },
  { once: true, passive: true }
);

dpad.addEventListener("click", (e) => {
  const btn = e.target.closest(".dpad-btn");
  if (!btn) return;
  const dir = btn.dataset.dir;
  if (dir === "action") {
    if (game.gameOver) restart();
    else setPaused(!paused);
    return;
  }
  if (game.gameOver) return;
  game.setDirection(dir);
});

// ---------- Auto-pause on tab/window blur ----------

document.addEventListener("visibilitychange", () => {
  if (document.hidden) setPaused(true);
});
window.addEventListener("blur", () => setPaused(true));

// ---------- Stubbed leaderboard ----------

async function loadLeaderboard() {
  try {
    const res = await fetch("./src/data/leaderboard.json", { cache: "no-store" });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return await res.json();
  } catch {
    // Likely opened via file:// — fall back to the embedded copy so the UI
    // is still useful without a local server.
    return FALLBACK_LEADERBOARD;
  }
}

function renderLeaderboard(data) {
  if (data && typeof data.label === "string") lbNote.textContent = data.label;
  const entries = (data && Array.isArray(data.entries) ? data.entries : []).slice(
    0,
    10
  );
  lbList.innerHTML = "";
  for (const e of entries) {
    const li = document.createElement("li");
    const rank = document.createElement("span");
    rank.className = "lb-rank";
    rank.textContent = String(e.rank ?? "");
    const name = document.createElement("span");
    name.className = "lb-name";
    name.textContent = String(e.name ?? "???").slice(0, 8);
    const score = document.createElement("span");
    score.className = "lb-score";
    score.textContent = String(e.score ?? 0);
    li.append(rank, name, score);
    lbList.appendChild(li);
  }
}

// ---------- Boot ----------

updateHud();
startLoops();
loadLeaderboard().then(renderLeaderboard);
