// The turkey: movement, dashing, stamina, hiding in bushes, pickups and
// the heat the oven pours on it. One job: the player's body and its state.
import {
  TURKEY_RADIUS, TURKEY_SPEED, DASH_MULTIPLIER, DASH_SECONDS, DASH_COST,
  STAMINA_MAX, STAMINA_REGEN, HIDE_STILL_SECONDS, OVEN_HEAT_GAIN, OVEN_HEAT_LOSS,
  PICKUP_SCORE,
} from './config.js';
import { hitsSolid, bushAt } from './stages.js';

export class Turkey {
  constructor() {
    this.x = 0;
    this.y = 0;
    this.facing = -Math.PI / 2; // up, toward the far fence
    this.stamina = STAMINA_MAX;
    this.heat = 0; // oven heat: full and the turkey is roasted
    this.hidden = false;
    this.stillInBush = 0;
    this.dashTimer = 0;
    this.dashCooldown = 0;
    this.invuln = 0;
    this.moving = false;
    this.stepPhase = 0;
    this.moveTarget = null; // mouse click-to-move destination
  }

  reset(x, y) {
    this.x = x;
    this.y = y;
    this.facing = -Math.PI / 2;
    this.stamina = STAMINA_MAX;
    this.heat = 0;
    this.hidden = false;
    this.stillInBush = 0;
    this.dashTimer = 0;
    this.dashCooldown = 0;
    this.invuln = 0;
    this.moveTarget = null;
  }

  update(dt, input, stage, audio) {
    if (this.invuln > 0) this.invuln -= dt;
    if (this.dashCooldown > 0) this.dashCooldown -= dt;

    // Keyboard movement wins; otherwise walk toward the mouse click target.
    let move = input.moveVector();
    if (move.x === 0 && move.y === 0 && this.moveTarget) {
      const dx = this.moveTarget.x - this.x;
      const dy = this.moveTarget.y - this.y;
      const dist = Math.hypot(dx, dy);
      if (dist < 10) {
        this.moveTarget = null;
      } else {
        move = { x: dx / dist, y: dy / dist };
      }
    }
    this.moving = move.x !== 0 || move.y !== 0;

    // Dash: a short burst, paid for in stamina.
    if (input.dashHeld() && this.dashCooldown <= 0 && this.stamina >= DASH_COST && this.moving) {
      this.dashTimer = DASH_SECONDS;
      this.dashCooldown = DASH_SECONDS + 0.45;
      this.stamina -= DASH_COST;
      audio.dashWhoosh();
    }
    let speed = TURKEY_SPEED;
    if (this.dashTimer > 0) {
      this.dashTimer -= dt;
      speed *= DASH_MULTIPLIER;
    } else if (!input.dashHeld() && this.stamina < STAMINA_MAX) {
      this.stamina = Math.min(STAMINA_MAX, this.stamina + STAMINA_REGEN * dt);
    }

    if (this.moving) {
      this.facing = Math.atan2(move.y, move.x);
      this.stepPhase += dt * (this.dashTimer > 0 ? 22 : 11);
      const nx = this.x + move.x * speed * dt;
      const ny = this.y + move.y * speed * dt;
      // Move one axis at a time so the turkey slides along walls.
      if (!hitsSolid(stage, nx, this.y, TURKEY_RADIUS)) this.x = nx;
      if (!hitsSolid(stage, this.x, ny, TURKEY_RADIUS)) this.y = ny;
    }

    // Hiding: stand still inside a bush and the turkey vanishes from sight.
    const bush = bushAt(stage, this.x, this.y);
    if (bush && !this.moving) {
      this.stillInBush += dt;
      if (this.stillInBush >= HIDE_STILL_SECONDS) this.hidden = true;
    } else {
      this.stillInBush = 0;
      if (this.moving) this.hidden = false;
    }

    // The oven's heat: stand in its glow and the roast meter climbs.
    if (stage.oven) {
      const dx = this.x - stage.oven.x;
      const dy = this.y - stage.oven.y;
      if (dx * dx + dy * dy < stage.oven.r * stage.oven.r) {
        this.heat = Math.min(100, this.heat + OVEN_HEAT_GAIN * dt);
      } else {
        this.heat = Math.max(0, this.heat - OVEN_HEAT_LOSS * dt);
      }
    } else {
      this.heat = Math.max(0, this.heat - OVEN_HEAT_LOSS * dt);
    }

    // Pickups: corn, acorns and berries, each worth points and a little rest.
    let gained = 0;
    for (const p of stage.pickups) {
      if (p.taken) continue;
      const dx = this.x - p.x;
      const dy = this.y - p.y;
      if (dx * dx + dy * dy < (TURKEY_RADIUS + 12) * (TURKEY_RADIUS + 12)) {
        p.taken = true;
        gained += PICKUP_SCORE;
        this.stamina = Math.min(STAMINA_MAX, this.stamina + 8);
      }
    }
    return gained;
  }

  // Has the turkey reached the exit gap in the far fence?
  reachedExit(stage) {
    const e = stage.exit;
    return this.y - TURKEY_RADIUS < e.y + e.h && this.x > e.x && this.x < e.x + e.w;
  }
}
