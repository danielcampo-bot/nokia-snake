// Pure game state. No DOM, no canvas, no input.
// The renderer reads from this; main.js drives it on a tick.

export const COLS = 20;
export const ROWS = 20;

export const DIR = Object.freeze({
  up: { x: 0, y: -1 },
  down: { x: 0, y: 1 },
  left: { x: -1, y: 0 },
  right: { x: 1, y: 0 },
});

const OPPOSITE = { up: "down", down: "up", left: "right", right: "left" };

const START_INTERVAL_MS = 160;
const MIN_INTERVAL_MS = 70;
const SPEEDUP_EVERY = 5; // foods
const SPEEDUP_STEP_MS = 10;

export class Game {
  constructor(cols = COLS, rows = ROWS) {
    this.cols = cols;
    this.rows = rows;
    this.reset();
  }

  reset() {
    const midY = Math.floor(this.rows / 2);
    // length 3, moving right, centered vertically
    this.snake = [
      { x: 5, y: midY },
      { x: 4, y: midY },
      { x: 3, y: midY },
    ];
    this.direction = "right";
    // queued direction lets us press two keys per tick safely
    this.queuedDirection = null;
    this.score = 0;
    this.foodsEaten = 0;
    this.gameOver = false;
    this.intervalMs = START_INTERVAL_MS;
    this.food = this._spawnFood();
    this.justAte = false;
  }

  /** Returns true if the requested direction was accepted (queued). */
  setDirection(next) {
    if (!(next in DIR)) return false;
    // Compare against the *queued* direction if any, else current.
    const baseline = this.queuedDirection ?? this.direction;
    if (next === baseline) return false;
    if (OPPOSITE[baseline] === next) return false; // no reversing
    this.queuedDirection = next;
    return true;
  }

  /**
   * Advance one tick. Returns an event-ish object describing what happened.
   * { moved: boolean, ate: boolean, died: boolean }
   */
  tick() {
    if (this.gameOver) return { moved: false, ate: false, died: false };

    if (this.queuedDirection) {
      this.direction = this.queuedDirection;
      this.queuedDirection = null;
    }

    const head = this.snake[0];
    const delta = DIR[this.direction];
    const next = { x: head.x + delta.x, y: head.y + delta.y };

    // Wall collision
    if (
      next.x < 0 ||
      next.y < 0 ||
      next.x >= this.cols ||
      next.y >= this.rows
    ) {
      this.gameOver = true;
      return { moved: false, ate: false, died: true };
    }

    // Self collision — the tail will move away this tick unless we ate, so
    // we check against the body excluding the current tail when not eating.
    const willEat = next.x === this.food.x && next.y === this.food.y;
    const bodyToCheck = willEat ? this.snake : this.snake.slice(0, -1);
    for (const cell of bodyToCheck) {
      if (cell.x === next.x && cell.y === next.y) {
        this.gameOver = true;
        return { moved: false, ate: false, died: true };
      }
    }

    this.snake.unshift(next);
    if (willEat) {
      this.score += 1;
      this.foodsEaten += 1;
      this.justAte = true;
      this._maybeSpeedUp();
      this.food = this._spawnFood();
    } else {
      this.snake.pop();
      this.justAte = false;
    }

    return { moved: true, ate: willEat, died: false };
  }

  _maybeSpeedUp() {
    if (this.foodsEaten > 0 && this.foodsEaten % SPEEDUP_EVERY === 0) {
      this.intervalMs = Math.max(
        MIN_INTERVAL_MS,
        this.intervalMs - SPEEDUP_STEP_MS
      );
    }
  }

  _spawnFood() {
    // Build a set of occupied cells, pick uniformly from the rest.
    const occupied = new Set(this.snake.map((c) => `${c.x},${c.y}`));
    const free = [];
    for (let y = 0; y < this.rows; y++) {
      for (let x = 0; x < this.cols; x++) {
        if (!occupied.has(`${x},${y}`)) free.push({ x, y });
      }
    }
    if (free.length === 0) {
      // Filled the board — treat as game over via no-food signal.
      this.gameOver = true;
      return { x: -1, y: -1 };
    }
    return free[Math.floor(Math.random() * free.length)];
  }
}
