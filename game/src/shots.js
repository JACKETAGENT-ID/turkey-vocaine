// Deterministic screenshot scenes: each ?shot= name stages one exact,
// repeatable frame of the game — no randomness, no waiting on gameplay.
// The cover shows every brief element in a single frame: the turkey, the
// farmer chasing it, the oven, the carving knife and the HUD.
import { makeRng } from './rng.js';

export function stageShot(name, game) {
  game.shotMode = true;
  const rng = makeRng(20261127);

  if (name === 'cover') {
    game.startRun();
    game.stageIntroTimer = 0;
    game.score = 120;
    game.lives = 3;
    game.pickupsTaken = 4;
    game.elapsed = 41;
    // A few treats already eaten, so the score reads as earned.
    game.stage.pickups[0].taken = true;
    game.stage.pickups[1].taken = true;
    game.stage.pickups[3].taken = true;
    game.stage.pickups[8].taken = true;
    // The turkey mid-field, dashing away from the farmhouse.
    game.turkey.x = 560;
    game.turkey.y = 330;
    game.turkey.facing = Math.PI / 4;
    game.turkey.stamina = 72;
    game.turkey.stepPhase = 1.2;
    game.turkey.moving = true;
    // The farmer right behind it, lantern raised, mid-chase.
    game.farmer.x = 498;
    game.farmer.y = 388;
    game.farmer.state = 'chase';
    game.farmer.suspicion = 100;
    game.farmer.facing = Math.atan2(330 - 388, 560 - 498);
    game.farmer.walkPhase = 2.1;
    // The knife glides between the picnic tables, the oven glows at the
    // farmhouse door: both visible in the same frame as the chase.
    const knife = game.hazards.knives[0];
    knife.t = 0.55;
    knife.x = knife.ax + (knife.bx - knife.ax) * knife.t;
    knife.y = knife.ay;
    knife.spin = 1.4;
    if (game.hazards.oven) game.hazards.oven.flicker = 0.6;
    void rng;
    return;
  }

  if (name === 'title') {
    game.state = 'title';
    return;
  }

  if (name === 'end') {
    game.startRun();
    game.loadStage(2);
    game.stageIntroTimer = 0;
    game.score = 1240;
    game.pickupsTaken = 14;
    game.elapsed = 187;
    game.state = 'escaped';
    game.turkey.x = 480;
    game.turkey.y = 60;
    game.turkey.facing = -Math.PI / 2;
    return;
  }

  if (name === 'forest') {
    game.startRun();
    game.loadStage(1);
    game.stageIntroTimer = 0;
    game.score = 340;
    game.lives = 2;
    game.pickupsTaken = 7;
    game.elapsed = 96;
    game.stage.pickups[0].taken = true;
    game.stage.pickups[2].taken = true;
    game.stage.pickups[4].taken = true;
    // The turkey slips between the pines, half-hidden at a bush's edge.
    game.turkey.x = 452;
    game.turkey.y = 392;
    game.turkey.facing = -Math.PI / 2;
    game.turkey.stamina = 55;
    game.turkey.stepPhase = 0.7;
    game.turkey.moving = true;
    // The farmer sweeps the trail below; one knife crosses the clearing.
    game.farmer.x = 400;
    game.farmer.y = 262;
    game.farmer.state = 'patrol';
    game.farmer.suspicion = 52;
    game.farmer.facing = Math.PI / 3;
    game.farmer.walkPhase = 0.9;
    const knife = game.hazards.knives[0];
    knife.t = 0.4;
    knife.x = knife.ax;
    knife.y = knife.ay + (knife.by - knife.ay) * knife.t;
    knife.spin = 2.2;
    return;
  }

  // Unknown shot name: fall back to the title screen.
  game.state = 'title';
}
