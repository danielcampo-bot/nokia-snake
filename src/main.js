// Bootstraps the game, wires input, runs the tick loop, and handles
// overlays, high score persistence, and the local name + leaderboard.

import { Game } from "./game.js";
import { Renderer } from "./render.js";
import {
  loadEntries,
  normalizeName,
  readLastName,
  recordEntry,
  toRankedList,
  writeLastName,
} from "./leaderboard.js";

const HIGH_SCORE_KEY = "nokia-snake:bestScore";

const canvas = document.getElementById("screen");
const scoreEl = document.getElementById("score");
const bestEl = document.getElementById("best");
const hudPlayer = document.getElementById("hud-player");
const overlay = document.getElementById("overlay");
const overlayScore = document.getElementById("overlay-score");
const overlayBest = document.getElementById("overlay-best");
const overlayHint = document.getElementById("overlay-hint");
const pauseOverlay = document.getElementById("pause-overlay");
const startOverlay = document.getElementById("start-overlay");
const startForm = document.getElementById("start-form");
const playerNameInput = document.getElementById("player-name");
const dpad = document.getElementById("dpad");
const lbList = document.getElementById("lb-list");
const lbNote = document.getElementById("lb-note");

const game = new Game();
const renderer = new Renderer(canvas, game);

let bestScore = readBestScore();
let tickTimer = null;
let paused = false;
let drawStarted = false;
let playing = false;
let playerName = null;

bestEl.textContent = String(bestScore);
playerNameInput.value = readLastName();
refreshLeaderboardUi();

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

function setHudPlayer(name) {
  if (name) {
    hudPlayer.hidden = false;
    hudPlayer.textContent = name;
    hudPlayer.title = `Playing as ${name}`;
  } else {
    hudPlayer.hidden = true;
    hudPlayer.textContent = "";
  }
}

function showOverlay() {
  if (playerName) {
    recordEntry(playerName, game.score);
    refreshLeaderboardUi();
  }
  overlayScore.textContent = String(game.score);
  overlayBest.textContent = String(bestScore);
  overlayHint.textContent = isTouch()
    ? "Tap ● to play again"
    : "Press SPACE to play again";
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

function showStartOverlay() {
  startOverlay.classList.remove("overlay--hidden");
  playerNameInput.focus();
}

function hideStartOverlay() {
  startOverlay.classList.add("overlay--hidden");
}

function scheduleTick() {
  clearTimeout(tickTimer);
  if (!playing || game.gameOver || paused) return;
  tickTimer = setTimeout(runTick, game.intervalMs);
}

function runTick() {
  const ev = game.tick();
  if (ev.died || game.gameOver) {
    updateHud();
    playing = false;
    showOverlay();
    return;
  }
  if (ev.ate) updateHud();
  scheduleTick();
}

function drawLoop() {
  renderer.draw();
  requestAnimationFrame(drawLoop);
}

function ensureDrawLoop() {
  if (!drawStarted) {
    drawLoop();
    drawStarted = true;
  }
}

function beginPlay(name) {
  playerName = name;
  writeLastName(name);
  setHudPlayer(name);
  hideStartOverlay();
  game.reset();
  paused = false;
  hidePauseOverlay();
  hideOverlay();
  updateHud();
  playing = true;
  scheduleTick();
}

function restart() {
  if (!playerName) {
    showStartOverlay();
    return;
  }
  game.reset();
  paused = false;
  hidePauseOverlay();
  hideOverlay();
  updateHud();
  playing = true;
  scheduleTick();
}

function setPaused(next) {
  if (!playing || game.gameOver) return;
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

function refreshLeaderboardUi() {
  const entries = loadEntries();
  const ranked = toRankedList(entries);
  lbNote.textContent =
    ranked.length === 0
      ? "Play to claim the first spot"
      : "Local high scores on this device";
  lbList.innerHTML = "";
  if (ranked.length === 0) {
    const li = document.createElement("li");
    li.className = "lb-empty";
    const span = document.createElement("span");
    span.className = "lb-name";
    span.style.gridColumn = "1 / -1";
    span.textContent = "No scores yet";
    li.append(span);
    lbList.appendChild(li);
    return;
  }
  for (const e of ranked) {
    const li = document.createElement("li");
    if (playerName && e.name.toUpperCase() === playerName.toUpperCase()) {
      li.classList.add("lb-you");
    }
    const rank = document.createElement("span");
    rank.className = "lb-rank";
    rank.textContent = String(e.rank);
    const name = document.createElement("span");
    name.className = "lb-name";
    name.textContent = e.name;
    const score = document.createElement("span");
    score.className = "lb-score";
    score.textContent = String(e.score);
    li.append(rank, name, score);
    lbList.appendChild(li);
  }
}

// ---------- Start form ----------

startForm.addEventListener("submit", (e) => {
  e.preventDefault();
  const name = normalizeName(playerNameInput.value);
  if (!name) {
    playerNameInput.focus();
    playerNameInput.setCustomValidity("Enter a name (letters or numbers)");
    playerNameInput.reportValidity();
    return;
  }
  playerNameInput.setCustomValidity("");
  beginPlay(name);
});

playerNameInput.addEventListener("input", () => {
  playerNameInput.setCustomValidity("");
});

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
    if (!startOverlay.classList.contains("overlay--hidden")) {
      const typingName = document.activeElement === playerNameInput;
      if (e.code === "Enter" && typingName) {
        startForm.requestSubmit();
        e.preventDefault();
      } else if (
        !typingName &&
        (KEY_DIRS[e.code] || e.code === "Space")
      ) {
        // Block WASD / arrows only when not entering a name (W/A/S/D are valid letters).
        e.preventDefault();
      }
      return;
    }
    const dir = KEY_DIRS[e.code];
    if (dir) {
      if (!playing || game.gameOver) return;
      game.setDirection(dir);
      e.preventDefault();
      return;
    }
    if (e.code === "Space") {
      if (game.gameOver) restart();
      else setPaused(!paused);
      e.preventDefault();
    } else if (e.code === "KeyP") {
      if (playing && !game.gameOver) setPaused(!paused);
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

if (isTouch()) ensureDpadVisible();
window.addEventListener(
  "touchstart",
  () => {
    ensureDpadVisible();
  },
  { once: true, passive: true }
);

dpad.addEventListener("click", (e) => {
  if (!startOverlay.classList.contains("overlay--hidden")) return;
  const btn = e.target.closest(".dpad-btn");
  if (!btn) return;
  const dir = btn.dataset.dir;
  if (dir === "action") {
    if (game.gameOver) restart();
    else setPaused(!paused);
    return;
  }
  if (!playing || game.gameOver) return;
  game.setDirection(dir);
});

// ---------- Auto-pause on tab/window blur ----------

document.addEventListener("visibilitychange", () => {
  if (document.hidden) setPaused(true);
});
window.addEventListener("blur", () => setPaused(true));

// ---------- Boot ----------

game.reset();
updateHud();
ensureDrawLoop();
showStartOverlay();
