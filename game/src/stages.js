// Stage construction: turn a STAGES definition into a live, mutable world
// for one run — obstacles, bushes, pickups, oven, knives, waypoints, river.
import { STAGES, VIEW_W, VIEW_H } from './config.js';

function cloneRect(r) { return { x: r.x, y: r.y, w: r.w, h: r.h }; }

export function buildStage(index) {
  const def = STAGES[index];
  const stage = {
    index,
    def,
    name: def.name,
    intro: def.intro,
    start: { x: def.start.x, y: def.start.y },
    exit: cloneRect(def.exit),
    exitLabel: def.exitLabel,
    obstacles: def.obstacles.map(cloneRect),
    bushes: def.bushes.map((b) => ({ x: b.x, y: b.y, r: b.r })),
    pickups: def.pickups.map((p) => ({ x: p.x, y: p.y, kind: p.kind, taken: false })),
    oven: def.oven ? { x: def.oven.x, y: def.oven.y, r: def.oven.r } : null,
    knives: def.knives.map((k) => ({
      ax: k.ax, ay: k.ay, bx: k.bx, by: k.by,
      speed: k.speed, t: 0, dir: 1, x: k.ax, y: k.ay, angle: Math.atan2(k.by - k.ay, k.bx - k.ax),
    })),
    river: def.river ? cloneRect(def.river) : null,
    bridges: (def.bridges || []).map(cloneRect),
    farmerWaypoints: def.farmerWaypoints.map((w) => ({ x: w.x, y: w.y })),
    farmerPatrolSpeed: def.farmerPatrolSpeed,
    farmerChaseSpeed: def.farmerChaseSpeed,
  };
  return stage;
}

// Solid test: is this point (with a circle of the given radius) inside any
// obstacle, the river (unless on a bridge), or outside the yard?
export function hitsSolid(stage, x, y, radius) {
  if (x - radius < 8 || x + radius > VIEW_W - 8 || y - radius < 30 || y + radius > VIEW_H - 8) return true;
  for (const o of stage.obstacles) {
    if (circleHitsRect(x, y, radius, o)) return true;
  }
  if (stage.river) {
    const inRiver = circleHitsRect(x, y, radius, stage.river);
    if (inRiver) {
      const onBridge = stage.bridges.some((b) => circleHitsRect(x, y, radius, b));
      if (!onBridge) return true;
    }
  }
  return false;
}

export function circleHitsRect(cx, cy, r, rect) {
  const nearestX = Math.max(rect.x, Math.min(cx, rect.x + rect.w));
  const nearestY = Math.max(rect.y, Math.min(cy, rect.y + rect.h));
  const dx = cx - nearestX;
  const dy = cy - nearestY;
  return dx * dx + dy * dy < r * r;
}

// The bush the point is standing in, if any.
export function bushAt(stage, x, y) {
  for (const b of stage.bushes) {
    const dx = x - b.x;
    const dy = y - b.y;
    if (dx * dx + dy * dy < b.r * b.r) return b;
  }
  return null;
}
