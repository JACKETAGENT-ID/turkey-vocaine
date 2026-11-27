// The Long Way Home: game loop, screens and rules. One job: own the game
// state (title / play / paused / caught / escaped) and step it every frame.
import { VIEW_W, VIEW_H, STAGES, START_LIVES, STAGE_SCORE } from './config.js';
import { buildStage } from './stages.js';
import { Turkey } from './turkey.js';
import { Farmer } from './farmer.js';
import { buildHazards } from './hazards.js';
import { Renderer } from './render.js';
import { Input } from './input.js';
import { AudioEngine } from './audio.js';
import { stageShot } from './shots.js';

const STATUS = {
  title: 'The Long Way Home. Press Enter or click to run.',
  play: 'Running. Reach the far fence.',
  paused: 'Paused.',
  caught: 'Caught! Press R to run again.',
  escaped: 'Escaped! Press R to run again.',
};

export class Game {
  constructor(canvas, statusEl) {
    this.canvas = canvas;
    this.statusEl = statusEl;
    this.input = new Input(canvas);
    this.audio = new AudioEngine();
    this.renderer = new Renderer(canvas);
    this.turkey = new Turkey();
    this.farmer = new Farmer();
    this.state = 'title';
    this.score = 0;
    this.lives = START_LIVES;
    this.stageIndex = 0;
    this.stage = buildStage(0);
    this.hazards = buildHazards(this.stage);
    this.elapsed = 0;
    this.pickupsTaken = 0;
    this.stageIntroTimer = 0;
    this.shotMode = false;
    this._lastTime = 0;
    this._statusSpoken = '';

    this.resize();
    window.addEventListener('resize', () => this.resize());
  }

  resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.renderer.resize(window.innerWidth, window.innerHeight, dpr);
  }

  loadStage(index) {
    this.stageIndex = index;
    this.stage = buildStage(index);
    this.hazards = buildHazards(this.stage);
    this.turkey.reset(this.stage.start.x, this.stage.start.y);
    this.farmer.reset(this.stage);
  }

  startRun() {
    this.score = 0;
    this.lives = START_LIVES;
    this.elapsed = 0;
    this.pickupsTaken = 0;
    this.loadStage(0);
    this.state = 'play';
    this.stageIntroTimer = 3.5;
    this.audio.unlock();
    this.audio.gobble();
    this.announce();
  }

  nextStage() {
    this.score += STAGE_SCORE;
    this.audio.stageClear();
    if (this.stageIndex >= STAGES.length - 1) {
      const timeBonus = Math.max(0, 300 - Math.floor(this.elapsed));
      this.score += timeBonus;
      this.state = 'escaped';
      this.audio.escapedFanfare();
      this.announce();
      return;
    }
    this.loadStage(this.stageIndex + 1);
    this.state = 'play';
    this.stageIntroTimer = 3.5;
  }

  loseLife() {
    this.lives -= 1;
    this.audio.caughtSting();
    if (this.lives <= 0) {
      this.state = 'caught';
      this.announce();
      return;
    }
    this.turkey.reset(this.stage.start.x, this.stage.start.y);
    this.turkey.invuln = 2.0;
    this.farmer.reset(this.stage);
    this.hazards = buildHazards(this.stage);
  }

  announce() {
    const text = STATUS[this.state] || '';
    if (text !== this._statusSpoken) {
      this._statusSpoken = text;
      if (this.statusEl) this.statusEl.textContent = text;
    }
  }

  update(dt) {
    if (this.state === 'play') {
      this.elapsed += dt;
      if (this.stageIntroTimer > 0) this.stageIntroTimer -= dt;

      // Mouse click-to-move: the newest click becomes the destination.
      const clicks = this.input.clicks;
      if (clicks.length > 0) {
        this.turkey.moveTarget = clicks[clicks.length - 1];
      }

      const gained = this.turkey.update(dt, this.input, this.stage, this.audio);
      if (gained > 0) {
        this.score += gained;
        this.pickupsTaken += gained / 10;
        this.audio.pickup();
      }
      this.farmer.update(dt, this.turkey, this.stage, this.audio);
      for (const knife of this.hazards.knives) knife.update(dt);
      if (this.hazards.oven) this.hazards.oven.update(dt);

      if (this.turkey.invuln <= 0) {
        if (this.farmer.catches(this.turkey)) {
          this.loseLife();
        } else if (this.hazards.knives.some((k) => k.nicks(this.turkey))) {
          this.loseLife();
        } else if (this.turkey.heat >= 100) {
          this.loseLife();
        }
      }
      if (this.state === 'play' && this.turkey.reachedExit(this.stage)) {
        this.nextStage();
      }
    }

    // Screen keys.
    if (this.input.pressed('Enter')) {
      if (this.state === 'title') {
        this.audio.unlock();
        this.audio.click();
        this.startRun();
      }
    }
    if (this.input.pressed('KeyR')) {
      if (this.state === 'caught' || this.state === 'escaped') this.startRun();
    }
    if (this.input.pressed('KeyP') || this.input.pressed('Escape')) {
      if (this.state === 'play') {
        this.state = 'paused';
        this.announce();
      } else if (this.state === 'paused') {
        this.state = 'play';
        this.announce();
      }
    }
    if (this.input.pressed('KeyM')) {
      this.audio.unlock();
      this.audio.toggleMute();
    }
    if (this.input.anyKeyPressed) this.audio.unlock();

    // Mouse clicks on the title and end screens start / restart the run.
    if (this.input.clicks.length > 0) {
      if (this.state === 'title') {
        this.audio.unlock();
        this.audio.click();
        this.startRun();
      } else if (this.state === 'caught' || this.state === 'escaped') {
        this.audio.unlock();
        this.audio.click();
        this.startRun();
      }
    }
  }

  frame(timestamp) {
    const dt = Math.min(0.05, (timestamp - this._lastTime) / 1000 || 0.016);
    this._lastTime = timestamp;
    if (!this.shotMode) this.update(dt);
    this.renderer.draw(this);
    this.input.endFrame();
    requestAnimationFrame((t) => this.frame(t));
  }

  run() {
    const params = new URLSearchParams(window.location.search);
    const shot = params.get('shot');
    if (shot) {
      stageShot(shot, this);
    } else {
      this.announce();
    }
    requestAnimationFrame((t) => this.frame(t));
  }
}

const canvas = document.getElementById('game');
const statusEl = document.getElementById('status');
const game = new Game(canvas, statusEl);
// Exposed for playtesting in a headless browser: state, score and lives.
window.__longWayHome = game;
game.run();
