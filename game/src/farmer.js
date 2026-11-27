// The farmer: patrols his waypoints with a swinging lantern, grows
// suspicious when the turkey crosses his light, chases when he is sure,
// searches where he last saw the bird, then goes back to his rounds.
import {
  LANTERN_RANGE, LANTERN_HALF_ANGLE, SUSPICION_GAIN, SUSPICION_LOSS,
  CHASE_LOSE_SECONDS, SEARCH_SECONDS, HIDE_CLOSE_RANGE,
} from './config.js';
import { bushAt } from './stages.js';

export class Farmer {
  constructor() {
    this.x = 0;
    this.y = 0;
    this.facing = Math.PI / 2;
    this.state = 'patrol'; // patrol | suspicious | chase | search
    this.suspicion = 0;
    this.waypointIndex = 0;
    this.lastSeen = null;
    this.lostTimer = 0;
    this.searchTimer = 0;
    this.sweepPhase = 0;
    this.walkPhase = 0;
    this.wasChasing = false;
  }

  reset(stage) {
    const first = stage.farmerWaypoints[0];
    this.x = first.x;
    this.y = first.y;
    this.facing = Math.PI / 2;
    this.state = 'patrol';
    this.suspicion = 0;
    this.waypointIndex = 1;
    this.lastSeen = null;
    this.lostTimer = 0;
    this.searchTimer = 0;
    this.sweepPhase = 0;
    this.wasChasing = false;
  }

  // Can the farmer see the turkey right now? A hidden turkey in a bush is
  // invisible unless the farmer is almost on top of it.
  canSee(turkey, stage) {
    const dx = turkey.x - this.x;
    const dy = turkey.y - this.y;
    const dist = Math.hypot(dx, dy);
    if (turkey.hidden && dist > HIDE_CLOSE_RANGE) return false;
    if (dist > LANTERN_RANGE) return false;
    let angle = Math.atan2(dy, dx) - this.facing;
    while (angle > Math.PI) angle -= Math.PI * 2;
    while (angle < -Math.PI) angle += Math.PI * 2;
    if (Math.abs(angle) > LANTERN_HALF_ANGLE) return false;
    // Bushes break the line of sight only for a turkey hiding inside one.
    if (turkey.hidden) return dist <= HIDE_CLOSE_RANGE;
    return true;
  }

  update(dt, turkey, stage, audio) {
    this.sweepPhase += dt;
    const sees = this.canSee(turkey, stage);

    if (sees) {
      const dist = Math.hypot(turkey.x - this.x, turkey.y - this.y);
      const gain = SUSPICION_GAIN * (dist < 120 ? 1.6 : 1);
      this.suspicion = Math.min(100, this.suspicion + gain * dt);
      this.lastSeen = { x: turkey.x, y: turkey.y };
      this.lostTimer = 0;
    } else {
      this.suspicion = Math.max(0, this.suspicion - SUSPICION_LOSS * dt);
    }

    if (this.suspicion >= 100 && this.state !== 'chase') {
      this.state = 'chase';
      audio.alertSting();
    }

    let speed = 0;
    let target = null;

    if (this.state === 'patrol') {
      speed = stage.farmerPatrolSpeed;
      target = stage.farmerWaypoints[this.waypointIndex];
      if (this._arrived(target)) {
        this.waypointIndex = (this.waypointIndex + 1) % stage.farmerWaypoints.length;
        target = stage.farmerWaypoints[this.waypointIndex];
      }
      // The lantern swings as he walks his rounds.
      this.facing += Math.sin(this.sweepPhase * 0.9) * 0.12 * dt;
    } else if (this.state === 'suspicious') {
      speed = stage.farmerPatrolSpeed * 1.25;
      target = this.lastSeen;
      if (this.suspicion < 25) this.state = 'patrol';
      if (this.lastSeen && this._arrived(this.lastSeen, 14)) this.state = 'patrol';
    } else if (this.state === 'chase') {
      speed = stage.farmerChaseSpeed;
      target = { x: turkey.x, y: turkey.y };
      if (!sees) {
        this.lostTimer += dt;
        if (this.lostTimer >= CHASE_LOSE_SECONDS) {
          this.state = 'search';
          this.searchTimer = SEARCH_SECONDS;
        }
      }
    } else if (this.state === 'search') {
      speed = stage.farmerPatrolSpeed * 0.9;
      target = this.lastSeen || stage.farmerWaypoints[this.waypointIndex];
      this.searchTimer -= dt;
      // Sweep the lantern wide while he searches.
      this.facing += Math.sin(this.sweepPhase * 2.4) * 0.9 * dt;
      if (this.searchTimer <= 0) {
        this.state = 'patrol';
        this.suspicion = 0;
      }
    }

    // Suspicion without a full chase still pulls him toward the last glimpse.
    if (this.state === 'patrol' && this.suspicion >= 45 && this.lastSeen) {
      this.state = 'suspicious';
    }

    if (target) {
      const dx = target.x - this.x;
      const dy = target.y - this.y;
      const dist = Math.hypot(dx, dy);
      if (dist > 2) {
        const step = Math.min(dist, speed * dt);
        this.x += (dx / dist) * step;
        this.y += (dy / dist) * step;
        if (this.state !== 'search') this.facing = Math.atan2(dy, dx);
        this.walkPhase += dt * 9;
      }
    }
    this.wasChasing = this.state === 'chase';
  }

  _arrived(target, within = 10) {
    if (!target) return true;
    return Math.hypot(target.x - this.x, target.y - this.y) < within;
  }

  // Close enough to grab the turkey?
  catches(turkey) {
    return Math.hypot(turkey.x - this.x, turkey.y - this.y) < 30;
  }
}
