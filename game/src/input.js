// Keyboard and mouse, in canvas coordinates. One job: tell the game what
// the player's hands are doing right now, and which clicks are still unread.
import { VIEW_W, VIEW_H } from './config.js';

export class Input {
  constructor(canvas) {
    this.canvas = canvas;
    this.keys = new Set();
    this.mouse = { x: VIEW_W / 2, y: VIEW_H / 2, down: false };
    this.clicks = []; // unread click points, canvas coordinates
    this.anyKeyPressed = false;
    this._pressed = new Set(); // keys pressed since last poll, for edge triggers

    window.addEventListener('keydown', (event) => {
      const gameKeys = ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' '];
      if (gameKeys.includes(event.key)) event.preventDefault();
      if (!event.repeat) {
        this._pressed.add(event.code);
        this.anyKeyPressed = true;
      }
      this.keys.add(event.code);
    });
    window.addEventListener('keyup', (event) => {
      this.keys.delete(event.code);
    });
    window.addEventListener('blur', () => {
      this.keys.clear();
    });

    const toCanvas = (clientX, clientY) => {
      const rect = canvas.getBoundingClientRect();
      return {
        x: ((clientX - rect.left) / rect.width) * VIEW_W,
        y: ((clientY - rect.top) / rect.height) * VIEW_H,
      };
    };
    canvas.addEventListener('pointermove', (event) => {
      const p = toCanvas(event.clientX, event.clientY);
      this.mouse.x = p.x;
      this.mouse.y = p.y;
    });
    canvas.addEventListener('pointerdown', (event) => {
      const p = toCanvas(event.clientX, event.clientY);
      this.mouse.x = p.x;
      this.mouse.y = p.y;
      this.mouse.down = true;
      this.clicks.push(p);
    });
    window.addEventListener('pointerup', () => {
      this.mouse.down = false;
    });
  }

  down(code) {
    return this.keys.has(code);
  }

  // True once, on the frame the key went down.
  pressed(code) {
    return this._pressed.has(code);
  }

  // Movement vector from WASD or the arrow keys, normalised.
  moveVector() {
    let x = 0;
    let y = 0;
    if (this.down('KeyA') || this.down('ArrowLeft')) x -= 1;
    if (this.down('KeyD') || this.down('ArrowRight')) x += 1;
    if (this.down('KeyW') || this.down('ArrowUp')) y -= 1;
    if (this.down('KeyS') || this.down('ArrowDown')) y += 1;
    if (x !== 0 && y !== 0) {
      const inv = 1 / Math.hypot(x, y);
      x *= inv;
      y *= inv;
    }
    return { x, y };
  }

  dashHeld() {
    return this.down('ShiftLeft') || this.down('ShiftRight') || this.down('Space');
  }

  // Drain the unread clicks and the edge-triggered keys each frame.
  endFrame() {
    this.clicks.length = 0;
    this._pressed.clear();
    this.anyKeyPressed = false;
  }
}
