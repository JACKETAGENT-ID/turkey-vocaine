// The other dangers: the farmhouse oven, whose glow roasts anything that
// lingers in it, and the carving knives that glide back and forth on their
// patrol lines. One job: where the hazards are and whether they touch you.
export class Oven {
  constructor(oven) {
    this.x = oven.x;
    this.y = oven.y;
    this.r = oven.r;
    this.flicker = 0;
  }

  update(dt) {
    this.flicker += dt;
  }
}

export class Knife {
  constructor(def) {
    this.ax = def.ax;
    this.ay = def.ay;
    this.bx = def.bx;
    this.by = def.by;
    this.speed = def.speed;
    this.t = 0;
    this.dir = 1;
    this.x = def.ax;
    this.y = def.ay;
    this.angle = Math.atan2(def.by - def.ay, def.bx - def.ax);
    this.spin = 0;
  }

  update(dt) {
    const length = Math.hypot(this.bx - this.ax, this.by - this.ay);
    if (length === 0) return;
    this.t += (this.dir * this.speed * dt) / length;
    if (this.t >= 1) {
      this.t = 1;
      this.dir = -1;
    } else if (this.t <= 0) {
      this.t = 0;
      this.dir = 1;
    }
    this.x = this.ax + (this.bx - this.ax) * this.t;
    this.y = this.ay + (this.by - this.ay) * this.t;
    this.spin += dt * 3;
  }

  // Close enough to nick the turkey?
  nicks(turkey) {
    return Math.hypot(turkey.x - this.x, turkey.y - this.y) < 26;
  }
}

// Build live hazard objects from a stage definition.
export function buildHazards(stage) {
  return {
    oven: stage.oven ? new Oven(stage.oven) : null,
    knives: stage.knives.map((k) => new Knife(k)),
  };
}
