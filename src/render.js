// Canvas drawing of the play field. Reads from a Game instance.
// Logical coords are integer cells (0..cols-1, 0..rows-1).

const COLOR_BG = "#9bbc0f";
const COLOR_BG_SOFT = "#8bac0f";
const COLOR_INK = "#0f380f";
const COLOR_INK_SOFT = "#306230";

export class Renderer {
  constructor(canvas, game) {
    this.canvas = canvas;
    this.ctx = canvas.getContext("2d");
    this.game = game;
    // Logical pixel size per cell — canvas attrs are 320x320 → 16px/cell at 20x20.
    this.cell = Math.floor(canvas.width / game.cols);
  }

  draw() {
    const { ctx, game, cell } = this;
    const w = game.cols * cell;
    const h = game.rows * cell;

    // Background
    ctx.fillStyle = COLOR_BG;
    ctx.fillRect(0, 0, w, h);

    // Faint grid dots to evoke the LCD pixel matrix
    ctx.fillStyle = COLOR_BG_SOFT;
    const dot = Math.max(1, Math.floor(cell / 8));
    for (let y = 0; y < game.rows; y++) {
      for (let x = 0; x < game.cols; x++) {
        ctx.fillRect(
          x * cell + (cell - dot) / 2,
          y * cell + (cell - dot) / 2,
          dot,
          dot
        );
      }
    }

    // Food — slightly inset solid square
    if (game.food && game.food.x >= 0) {
      this._drawCell(game.food.x, game.food.y, COLOR_INK, 0.18);
    }

    // Snake body (skip head — drawn last so it sits on top)
    for (let i = 1; i < game.snake.length; i++) {
      const s = game.snake[i];
      this._drawCell(s.x, s.y, COLOR_INK, 0.12);
    }

    // Head — slightly larger / darker
    const head = game.snake[0];
    if (head) {
      this._drawCell(head.x, head.y, COLOR_INK, 0.06);
      // tiny "eye" pixel pointing in direction
      const eye = Math.max(1, Math.floor(cell / 6));
      const cx = head.x * cell + cell / 2;
      const cy = head.y * cell + cell / 2;
      const offset = cell * 0.22;
      const dir = game.direction;
      let ex = cx;
      let ey = cy;
      if (dir === "right") ex = cx + offset;
      else if (dir === "left") ex = cx - offset;
      else if (dir === "up") ey = cy - offset;
      else if (dir === "down") ey = cy + offset;
      ctx.fillStyle = COLOR_BG;
      ctx.fillRect(Math.floor(ex - eye / 2), Math.floor(ey - eye / 2), eye, eye);
    }

    // Subtle border ink
    ctx.strokeStyle = COLOR_INK_SOFT;
    ctx.lineWidth = 1;
    ctx.strokeRect(0.5, 0.5, w - 1, h - 1);
  }

  _drawCell(x, y, color, insetRatio = 0.1) {
    const { ctx, cell } = this;
    const inset = Math.max(1, Math.floor(cell * insetRatio));
    ctx.fillStyle = color;
    ctx.fillRect(
      x * cell + inset,
      y * cell + inset,
      cell - inset * 2,
      cell - inset * 2
    );
  }
}
