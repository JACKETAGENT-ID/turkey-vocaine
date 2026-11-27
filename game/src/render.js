// Everything the eye sees: the farm, the forest, the riverbank, the
// turkey, the farmer and his lantern, the oven, the knives, the HUD and
// every screen. One job: draw the current game state onto the canvas.
import { VIEW_W, VIEW_H, PALETTE, LANTERN_RANGE, LANTERN_HALF_ANGLE } from './config.js';

function groundColors(ground) {
  if (ground === 'forest') return [PALETTE.groundForest, PALETTE.groundForestDark];
  if (ground === 'river') return [PALETTE.groundRiver, PALETTE.groundRiverDark];
  return [PALETTE.groundFarm, PALETTE.groundFarmDark];
}

export class Renderer {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.time = 0;
  }

  resize(cssWidth, cssHeight, dpr) {
    const scale = Math.min(cssWidth / VIEW_W, cssHeight / VIEW_H);
    const w = Math.round(VIEW_W * scale);
    const h = Math.round(VIEW_H * scale);
    this.canvas.width = Math.round(w * dpr);
    this.canvas.height = Math.round(h * dpr);
    this.canvas.style.width = `${w}px`;
    this.canvas.style.height = `${h}px`;
    this.canvas.style.left = `${Math.round((cssWidth - w) / 2)}px`;
    this.canvas.style.top = `${Math.round((cssHeight - h) / 2)}px`;
    this.offsetX = (cssWidth - w) / 2;
    this.offsetY = (cssHeight - h) / 2;
    this.scale = scale;
    this.dpr = dpr;
  }

  draw(game) {
    const ctx = this.ctx;
    this.time += 1 / 60;
    // The canvas element itself is centred by CSS (style.left/top); the
    // backing store starts at the element's own top-left corner, so the
    // transform translates by nothing.
    ctx.setTransform(this.dpr * this.scale, 0, 0, this.dpr * this.scale, 0, 0);
    ctx.clearRect(0, 0, VIEW_W, VIEW_H);

    if (game.state === 'title') {
      this.drawTitle(game);
      return;
    }
    if (game.state === 'escaped' || game.state === 'caught') {
      this.drawWorld(game);
      this.drawEnd(game);
      return;
    }
    this.drawWorld(game);
    if (game.state === 'paused') this.drawPaused(game);
  }

  drawWorld(game) {
    const ctx = this.ctx;
    const stage = game.stage;
    const [ground, groundDark] = groundColors(stage.def.ground);

    // Ground with a soft patchwork.
    ctx.fillStyle = ground;
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    ctx.fillStyle = groundDark;
    for (let i = 0; i < 26; i++) {
      const px = ((i * 173) % 940) + 10;
      const py = ((i * 97) % 560) + 20;
      ctx.globalAlpha = 0.25;
      ctx.beginPath();
      ctx.ellipse(px, py, 46 + (i % 3) * 12, 22 + (i % 2) * 8, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    // Fence along the far side, with the exit gap glowing.
    this.drawFence(stage);

    // The river and its log bridges (stage 3).
    if (stage.river) {
      ctx.fillStyle = PALETTE.water;
      ctx.fillRect(stage.river.x, stage.river.y, stage.river.w, stage.river.h);
      ctx.fillStyle = PALETTE.waterDark;
      for (let i = 0; i < 8; i++) {
        const wy = stage.river.y + 14 + i * 8;
        ctx.globalAlpha = 0.5;
        ctx.fillRect(20 + ((i * 137) % 700), wy, 120, 3);
      }
      ctx.globalAlpha = 1;
      for (const b of stage.bridges) {
        ctx.fillStyle = PALETTE.log;
        ctx.fillRect(b.x, b.y, b.w, b.h);
        ctx.strokeStyle = '#5a4225';
        ctx.lineWidth = 2;
        for (let i = 1; i < 4; i++) {
          ctx.beginPath();
          ctx.moveTo(b.x, b.y + (b.h / 4) * i);
          ctx.lineTo(b.x + b.w, b.y + (b.h / 4) * i);
          ctx.stroke();
        }
      }
    }

    // Obstacles: house, tables, hay, trees, logs, driftwood.
    for (const o of stage.obstacles) this.drawObstacle(stage, o);

    // Bushes: thick cover to hide in.
    for (const b of stage.bushes) this.drawBush(b);

    // Pickups.
    for (const p of stage.pickups) {
      if (!p.taken) this.drawPickup(p);
    }

    // The oven glows in the farmhouse kitchen doorway.
    if (game.hazards.oven) this.drawOven(game.hazards.oven);

    // The lantern cone is drawn under the farmer so it feels like light.
    this.drawLanternCone(game.farmer);

    // Knives, farmer, turkey.
    for (const k of game.hazards.knives) this.drawKnife(k);
    this.drawFarmer(game.farmer);
    this.drawTurkey(game.turkey, game);

    if (game.state === 'play' || game.state === 'paused') this.drawHud(game);
    if (game.state === 'play' && game.stageIntroTimer > 0) this.drawStageIntro(game);
  }

  drawFence(stage) {
    const ctx = this.ctx;
    const e = stage.exit;
    ctx.fillStyle = PALETTE.fence;
    ctx.fillRect(0, 0, e.x, 10);
    ctx.fillRect(e.x + e.w, 0, VIEW_W - e.x - e.w, 10);
    ctx.fillStyle = '#6b4f30';
    for (let x = 8; x < VIEW_W; x += 32) {
      if (x > e.x - 8 && x < e.x + e.w + 8) continue;
      ctx.fillRect(x, 0, 5, 16);
    }
    // The exit gap: a warm glow and a sign.
    const glow = ctx.createLinearGradient(e.x, 0, e.x + e.w, 0);
    glow.addColorStop(0, 'rgba(255, 214, 130, 0)');
    glow.addColorStop(0.5, 'rgba(255, 214, 130, 0.55)');
    glow.addColorStop(1, 'rgba(255, 214, 130, 0)');
    ctx.fillStyle = glow;
    ctx.fillRect(e.x - 10, 0, e.w + 20, 34);
    ctx.fillStyle = '#f2e8c9';
    ctx.font = 'bold 11px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(stage.exitLabel, e.x + e.w / 2, 46);
  }

  drawObstacle(stage, o) {
    const ctx = this.ctx;
    const ground = stage.def.ground;
    if (ground === 'farm' && o.y < 140 && o.w > 200) {
      // The farmhouse: walls, roof, and a kitchen window lit warm.
      ctx.fillStyle = PALETTE.houseWall;
      ctx.fillRect(o.x, o.y, o.w, o.h);
      ctx.fillStyle = PALETTE.houseRoof;
      ctx.beginPath();
      ctx.moveTo(o.x - 8, o.y + 26);
      ctx.lineTo(o.x + o.w / 2, o.y - 22);
      ctx.lineTo(o.x + o.w + 8, o.y + 26);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = PALETTE.kitchenGlow;
      ctx.fillRect(o.x + 30, o.y + 44, 44, 40);
      ctx.fillRect(o.x + 150, o.y + 44, 44, 40);
      ctx.strokeStyle = '#5a3a22';
      ctx.lineWidth = 3;
      ctx.strokeRect(o.x + 30, o.y + 44, 44, 40);
      ctx.strokeRect(o.x + 150, o.y + 44, 44, 40);
      ctx.fillStyle = '#3a2a1a';
      ctx.fillRect(o.x + 104, o.y + 58, 30, 50);
      return;
    }
    if (ground === 'farm' && o.w === 128) {
      // Picnic table with benches.
      ctx.fillStyle = PALETTE.tableDark;
      ctx.fillRect(o.x - 6, o.y + 8, o.w + 12, 10);
      ctx.fillRect(o.x - 6, o.y + o.h - 18, o.w + 12, 10);
      ctx.fillStyle = PALETTE.table;
      ctx.fillRect(o.x, o.y, o.w, o.h);
      ctx.strokeStyle = '#5a4225';
      ctx.lineWidth = 2;
      ctx.strokeRect(o.x + 4, o.y + 4, o.w - 8, o.h - 8);
      return;
    }
    if (ground === 'farm') {
      // Hay bale: golden rounds.
      ctx.fillStyle = PALETTE.hay;
      ctx.beginPath();
      ctx.ellipse(o.x + o.w / 2, o.y + o.h / 2, o.w / 2, o.h / 2, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = PALETTE.hayDark;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.ellipse(o.x + o.w / 2, o.y + o.h / 2, o.w / 2 - 10, o.h / 2 - 8, 0, 0, Math.PI * 2);
      ctx.stroke();
      return;
    }
    if (ground === 'forest' && o.w === 150) {
      // Fallen log.
      ctx.fillStyle = PALETTE.log;
      ctx.fillRect(o.x, o.y, o.w, o.h);
      ctx.fillStyle = '#8a6a42';
      ctx.beginPath();
      ctx.arc(o.x + 6, o.y + o.h / 2, o.h / 2 - 2, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#5a4225';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(o.x + 6, o.y + o.h / 2, o.h / 2 - 8, 0, Math.PI * 2);
      ctx.stroke();
      return;
    }
    if (ground === 'forest') {
      // Pine cluster: trunk and layered boughs.
      ctx.fillStyle = PALETTE.treeTrunk;
      ctx.fillRect(o.x + o.w / 2 - 7, o.y + o.h - 26, 14, 26);
      ctx.fillStyle = PALETTE.treeTop;
      ctx.beginPath();
      ctx.moveTo(o.x + o.w / 2, o.y - 6);
      ctx.lineTo(o.x - 6, o.y + o.h * 0.55);
      ctx.lineTo(o.x + o.w + 6, o.y + o.h * 0.55);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = PALETTE.treeTopLight;
      ctx.beginPath();
      ctx.moveTo(o.x + o.w / 2, o.y + 8);
      ctx.lineTo(o.x + 10, o.y + o.h * 0.5);
      ctx.lineTo(o.x + o.w - 10, o.y + o.h * 0.5);
      ctx.closePath();
      ctx.fill();
      return;
    }
    // Driftwood on the riverbank.
    ctx.fillStyle = PALETTE.log;
    ctx.fillRect(o.x, o.y, o.w, o.h);
    ctx.fillStyle = '#8a6a42';
    ctx.fillRect(o.x + 8, o.y + 6, o.w - 16, 6);
  }

  drawBush(b) {
    const ctx = this.ctx;
    ctx.fillStyle = PALETTE.bush;
    ctx.beginPath();
    ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = PALETTE.bushLight;
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2 + b.x * 0.01;
      ctx.beginPath();
      ctx.arc(b.x + Math.cos(a) * b.r * 0.45, b.y + Math.sin(a) * b.r * 0.45, b.r * 0.32, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.strokeStyle = 'rgba(255,255,255,0.12)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(b.x, b.y, b.r - 2, 0, Math.PI * 2);
    ctx.stroke();
  }

  drawPickup(p) {
    const ctx = this.ctx;
    const bob = Math.sin(this.time * 3 + p.x) * 2;
    ctx.save();
    ctx.translate(p.x, p.y + bob);
    if (p.kind === 'corn') {
      ctx.fillStyle = '#e8b73a';
      ctx.beginPath();
      ctx.ellipse(0, 0, 7, 11, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#5a8a3a';
      ctx.beginPath();
      ctx.moveTo(-6, 8);
      ctx.lineTo(0, 2);
      ctx.lineTo(6, 8);
      ctx.closePath();
      ctx.fill();
    } else if (p.kind === 'acorn') {
      ctx.fillStyle = '#8a5a2e';
      ctx.beginPath();
      ctx.ellipse(0, 2, 7, 8, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#6b4423';
      ctx.beginPath();
      ctx.arc(0, -4, 7, Math.PI, 0);
      ctx.fill();
      ctx.strokeStyle = '#4a2f1a';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(0, -10);
      ctx.lineTo(3, -15);
      ctx.stroke();
    } else {
      ctx.fillStyle = '#c94a6b';
      ctx.beginPath();
      ctx.arc(-4, 0, 5, 0, Math.PI * 2);
      ctx.arc(4, 2, 5, 0, Math.PI * 2);
      ctx.arc(0, -5, 5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#7a2a3a';
      ctx.beginPath();
      ctx.arc(-4, 0, 2, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  drawOven(oven) {
    const ctx = this.ctx;
    const flicker = 0.75 + Math.sin(oven.flicker * 9) * 0.15 + Math.sin(oven.flicker * 23) * 0.1;
    // Heat glow on the ground.
    const glow = ctx.createRadialGradient(oven.x, oven.y, 6, oven.x, oven.y, oven.r + 26);
    glow.addColorStop(0, `rgba(255, 122, 26, ${0.5 * flicker})`);
    glow.addColorStop(1, 'rgba(255, 122, 26, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(oven.x, oven.y, oven.r + 26, 0, Math.PI * 2);
    ctx.fill();
    // The oven itself: a brick box with a glowing door.
    ctx.fillStyle = PALETTE.ovenBody;
    ctx.fillRect(oven.x - 30, oven.y - 24, 60, 48);
    ctx.fillStyle = '#5e5e68';
    ctx.fillRect(oven.x - 30, oven.y - 24, 60, 8);
    ctx.fillStyle = `rgba(255, ${Math.round(110 + 60 * flicker)}, 20, 1)`;
    ctx.fillRect(oven.x - 20, oven.y - 12, 40, 28);
    ctx.strokeStyle = '#2e2e34';
    ctx.lineWidth = 3;
    ctx.strokeRect(oven.x - 20, oven.y - 12, 40, 28);
    ctx.beginPath();
    ctx.moveTo(oven.x - 20, oven.y + 2);
    ctx.lineTo(oven.x + 20, oven.y + 2);
    ctx.stroke();
    ctx.fillStyle = '#f2e8c9';
    ctx.font = 'bold 10px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('OVEN · HOT!', oven.x, oven.y - 32);
  }

  drawLanternCone(farmer) {
    const ctx = this.ctx;
    ctx.save();
    ctx.translate(farmer.x, farmer.y);
    ctx.rotate(farmer.facing);
    const gradient = ctx.createRadialGradient(0, 0, 10, 0, 0, LANTERN_RANGE);
    gradient.addColorStop(0, 'rgba(255, 200, 110, 0.34)');
    gradient.addColorStop(1, 'rgba(255, 200, 110, 0)');
    ctx.fillStyle = gradient;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.arc(0, 0, LANTERN_RANGE, -LANTERN_HALF_ANGLE, LANTERN_HALF_ANGLE);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  drawKnife(k) {
    const ctx = this.ctx;
    const glint = 0.5 + Math.sin(k.spin * 2) * 0.5;
    ctx.save();
    ctx.translate(k.x, k.y);
    ctx.rotate(k.angle + Math.sin(k.spin) * 0.25);
    // Blade.
    ctx.fillStyle = '#d9dee6';
    ctx.beginPath();
    ctx.moveTo(-18, -3);
    ctx.lineTo(14, -4);
    ctx.lineTo(24, 0);
    ctx.lineTo(14, 4);
    ctx.lineTo(-18, 3);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = `rgba(255,255,255,${0.5 + glint * 0.5})`;
    ctx.fillRect(-12, -2, 22, 2);
    // Handle.
    ctx.fillStyle = '#3a2a1a';
    ctx.fillRect(-30, -4, 13, 8);
    ctx.restore();
    // A faint dotted patrol line so the danger reads before it arrives.
    ctx.strokeStyle = 'rgba(255, 107, 74, 0.35)';
    ctx.setLineDash([4, 8]);
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(k.ax, k.ay);
    ctx.lineTo(k.bx, k.by);
    ctx.stroke();
    ctx.setLineDash([]);
  }

  drawFarmer(farmer) {
    const ctx = this.ctx;
    const bob = Math.sin(farmer.walkPhase) * 1.5;
    ctx.save();
    ctx.translate(farmer.x, farmer.y + bob * 0.3);
    // Shadow.
    ctx.fillStyle = 'rgba(0,0,0,0.25)';
    ctx.beginPath();
    ctx.ellipse(0, 14, 16, 6, 0, 0, Math.PI * 2);
    ctx.fill();
    // Legs and overalls.
    ctx.fillStyle = PALETTE.farmerOveralls;
    ctx.fillRect(-8, 2, 7, 13);
    ctx.fillRect(1, 2, 7, 13);
    ctx.fillRect(-9, -8, 18, 12);
    // Shirt and arms.
    ctx.fillStyle = PALETTE.farmerShirt;
    ctx.fillRect(-11, -14, 22, 10);
    ctx.fillRect(-15, -13, 5, 12);
    ctx.fillRect(10, -13, 5, 12);
    // Head and straw hat.
    ctx.fillStyle = '#e8b88a';
    ctx.beginPath();
    ctx.arc(0, -20, 9, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = PALETTE.farmerHat;
    ctx.beginPath();
    ctx.ellipse(0, -24, 15, 5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillRect(-7, -32, 14, 8);
    // The lantern swings from his hand.
    const lanternX = 16;
    const lanternY = -6 + Math.sin(farmer.sweepPhase * 2) * 2;
    ctx.strokeStyle = '#2e2e34';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(12, -10);
    ctx.lineTo(lanternX, lanternY);
    ctx.stroke();
    ctx.fillStyle = PALETTE.kitchenGlow;
    ctx.beginPath();
    ctx.arc(lanternX, lanternY, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#6b4a1a';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(lanternX - 5, lanternY - 7, 10, 14);
    ctx.restore();

    // Suspicion: a rising "!" over his head, and SPOTTED when he chases.
    if (farmer.state === 'chase') {
      this.drawAlertBadge(farmer.x, farmer.y - 48, '!', PALETTE.hudDanger);
    } else if (farmer.suspicion > 30) {
      this.drawAlertBadge(farmer.x, farmer.y - 48, '?', PALETTE.hudWarn);
    }
  }

  drawAlertBadge(x, y, mark, color) {
    const ctx = this.ctx;
    const pulse = 1 + Math.sin(this.time * 8) * 0.12;
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(pulse, pulse);
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(0, 0, 11, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#20180e';
    ctx.font = 'bold 14px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(mark, 0, 1);
    ctx.restore();
  }

  drawTurkey(turkey, game) {
    const ctx = this.ctx;
    if (turkey.hidden && game.state === 'play') {
      // A hidden turkey is a rustle in the bush: two leaves and an eye.
      ctx.fillStyle = PALETTE.bushLight;
      ctx.beginPath();
      ctx.ellipse(turkey.x - 6, turkey.y - 4, 8, 4, -0.5, 0, Math.PI * 2);
      ctx.ellipse(turkey.x + 6, turkey.y + 3, 8, 4, 0.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#20180e';
      ctx.beginPath();
      ctx.arc(turkey.x + 2, turkey.y - 2, 2, 0, Math.PI * 2);
      ctx.fill();
      return;
    }
    const bob = turkey.moving ? Math.sin(turkey.stepPhase) * 1.6 : Math.sin(this.time * 2) * 0.8;
    const blink = turkey.invuln > 0 && Math.floor(this.time * 10) % 2 === 0;
    ctx.save();
    ctx.translate(turkey.x, turkey.y + bob * 0.4);
    if (blink) ctx.globalAlpha = 0.35;
    // Shadow.
    ctx.fillStyle = 'rgba(0,0,0,0.25)';
    ctx.beginPath();
    ctx.ellipse(0, 13, 15, 5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.rotate(turkey.facing + Math.PI / 2);
    // Tail fan.
    ctx.fillStyle = PALETTE.turkeyDark;
    for (let i = -2; i <= 2; i++) {
      ctx.save();
      ctx.rotate(i * 0.32);
      ctx.beginPath();
      ctx.ellipse(0, -22, 5, 14, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    // Body.
    ctx.fillStyle = PALETTE.turkeyBody;
    ctx.beginPath();
    ctx.ellipse(0, 0, 13, 15, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = PALETTE.turkeyLight;
    ctx.beginPath();
    ctx.ellipse(0, 4, 8, 9, 0, 0, Math.PI * 2);
    ctx.fill();
    // Wing.
    ctx.fillStyle = PALETTE.turkeyDark;
    ctx.beginPath();
    ctx.ellipse(-9, 2, 4, 9, 0.3, 0, Math.PI * 2);
    ctx.fill();
    // Head, beak and wattle.
    ctx.fillStyle = '#c9a06a';
    ctx.beginPath();
    ctx.arc(0, -16, 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#e8a33a';
    ctx.beginPath();
    ctx.moveTo(-3, -18);
    ctx.lineTo(6, -15);
    ctx.lineTo(-3, -12);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#c94a4a';
    ctx.beginPath();
    ctx.ellipse(1, -9, 2.5, 4, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#20180e';
    ctx.beginPath();
    ctx.arc(-3, -18, 1.4, 0, Math.PI * 2);
    ctx.arc(3, -18, 1.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  drawHud(game) {
    const ctx = this.ctx;
    const turkey = game.turkey;
    ctx.fillStyle = PALETTE.hudBack;
    ctx.fillRect(0, 0, VIEW_W, 34);
    ctx.fillStyle = PALETTE.hudText;
    ctx.font = 'bold 15px sans-serif';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(`SCORE ${game.score}`, 14, 18);
    ctx.fillText(`${game.stage.name}`, 210, 18);
    // Distance: how far up the stage the turkey has come.
    const progress = Math.max(0, Math.min(1, (game.stage.start.y - turkey.y) / (game.stage.start.y - 40)));
    ctx.fillStyle = '#3a4030';
    ctx.fillRect(430, 11, 130, 12);
    ctx.fillStyle = '#e8b73a';
    ctx.fillRect(430, 11, 130 * progress, 12);
    ctx.strokeStyle = PALETTE.hudText;
    ctx.lineWidth = 1;
    ctx.strokeRect(430, 11, 130, 12);
    ctx.fillStyle = PALETTE.hudText;
    ctx.fillText(`DIST ${Math.round(progress * 100)}%`, 570, 18);
    // Lives as hearts.
    for (let i = 0; i < 3; i++) {
      const hx = 700 + i * 24;
      ctx.fillStyle = i < game.lives ? '#ff6b6b' : 'rgba(255,255,255,0.18)';
      ctx.beginPath();
      ctx.arc(hx - 4, 15, 5, 0, Math.PI * 2);
      ctx.arc(hx + 4, 15, 5, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(hx - 9, 16);
      ctx.lineTo(hx, 26);
      ctx.lineTo(hx + 9, 16);
      ctx.closePath();
      ctx.fill();
    }
    // Stamina bar.
    ctx.fillStyle = '#3a4030';
    ctx.fillRect(790, 11, 110, 12);
    ctx.fillStyle = turkey.stamina < 30 ? PALETTE.hudDanger : '#7ac74f';
    ctx.fillRect(790, 11, 110 * (turkey.stamina / 100), 12);
    ctx.strokeStyle = PALETTE.hudText;
    ctx.strokeRect(790, 11, 110, 12);
    ctx.fillStyle = PALETTE.hudText;
    ctx.font = '11px sans-serif';
    ctx.fillText('DASH', 906, 18);
    // (The stage name on the left already says which stage this is.)

    // Warnings.
    if (game.farmer.state === 'chase') {
      const flash = Math.floor(this.time * 4) % 2 === 0;
      ctx.fillStyle = flash ? PALETTE.hudDanger : '#ff9a7a';
      ctx.font = 'bold 20px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('SPOTTED! RUN!', VIEW_W / 2, 62);
      ctx.textAlign = 'left';
    } else if (game.farmer.state === 'suspicious' || game.farmer.suspicion > 30) {
      ctx.fillStyle = PALETTE.hudWarn;
      ctx.font = 'bold 16px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('He saw something… hide!', VIEW_W / 2, 60);
      ctx.textAlign = 'left';
    }
    if (turkey.heat > 0) {
      ctx.fillStyle = `rgba(255, 122, 26, ${0.25 + turkey.heat / 200})`;
      ctx.fillRect(0, 0, VIEW_W, VIEW_H);
      ctx.fillStyle = PALETTE.hudWarn;
      ctx.font = 'bold 16px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('TOO HOT — GET AWAY FROM THE OVEN!', VIEW_W / 2, VIEW_H - 22);
      ctx.textAlign = 'left';
    }
    if (turkey.hidden) {
      ctx.fillStyle = '#b8d98a';
      ctx.font = 'bold 14px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('Hidden in the bushes…', VIEW_W / 2, VIEW_H - 22);
      ctx.textAlign = 'left';
    }
  }

  drawStageIntro(game) {
    const ctx = this.ctx;
    ctx.fillStyle = 'rgba(20, 24, 16, 0.78)';
    ctx.fillRect(120, 190, VIEW_W - 240, 150);
    ctx.strokeStyle = PALETTE.kitchenGlow;
    ctx.lineWidth = 2;
    ctx.strokeRect(120, 190, VIEW_W - 240, 150);
    ctx.fillStyle = PALETTE.hudText;
    ctx.font = 'bold 26px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(game.stage.name, VIEW_W / 2, 232);
    ctx.font = '15px sans-serif';
    this.wrapText(game.stage.intro, VIEW_W / 2, 262, VIEW_W - 300, 22);
    ctx.font = 'bold 14px sans-serif';
    ctx.fillStyle = PALETTE.hudWarn;
    ctx.fillText('Reach the far fence — do not get caught.', VIEW_W / 2, 322);
    ctx.textAlign = 'left';
  }

  wrapText(text, x, y, maxWidth, lineHeight) {
    const ctx = this.ctx;
    const words = text.split(' ');
    let line = '';
    let cy = y;
    for (const word of words) {
      const test = line ? `${line} ${word}` : word;
      if (ctx.measureText(test).width > maxWidth && line) {
        ctx.fillText(line, x, cy);
        line = word;
        cy += lineHeight;
      } else {
        line = test;
      }
    }
    ctx.fillText(line, x, cy);
  }

  drawTitle(game) {
    const ctx = this.ctx;
    // Dusk sky over the farm.
    const sky = ctx.createLinearGradient(0, 0, 0, VIEW_H);
    sky.addColorStop(0, '#3a2e4a');
    sky.addColorStop(0.55, '#8a5a3a');
    sky.addColorStop(1, '#c98a4a');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    ctx.fillStyle = '#2e4630';
    ctx.beginPath();
    ctx.moveTo(0, 430);
    ctx.quadraticCurveTo(240, 380, 480, 420);
    ctx.quadraticCurveTo(720, 460, 960, 400);
    ctx.lineTo(960, 600);
    ctx.lineTo(0, 600);
    ctx.closePath();
    ctx.fill();
    // The farmhouse with its kitchen light on.
    ctx.fillStyle = PALETTE.houseWall;
    ctx.fillRect(90, 300, 220, 130);
    ctx.fillStyle = PALETTE.houseRoof;
    ctx.beginPath();
    ctx.moveTo(78, 306);
    ctx.lineTo(200, 250);
    ctx.lineTo(322, 306);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = PALETTE.kitchenGlow;
    ctx.fillRect(130, 340, 44, 40);
    ctx.fillRect(226, 340, 44, 40);
    // A little turkey silhouette on the hill.
    ctx.fillStyle = '#20180e';
    ctx.beginPath();
    ctx.ellipse(700, 420, 26, 30, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(700, 378, 14, 0, Math.PI * 2);
    ctx.fill();

    ctx.textAlign = 'center';
    ctx.fillStyle = '#f2e8c9';
    ctx.font = 'bold 54px sans-serif';
    ctx.fillText('THE LONG WAY HOME', VIEW_W / 2, 110);
    ctx.font = 'italic 20px sans-serif';
    ctx.fillStyle = '#ffd694';
    ctx.fillText('A turkey escape in three stages — Thanksgiving is coming.', VIEW_W / 2, 148);
    ctx.font = '15px sans-serif';
    ctx.fillStyle = '#f2e8c9';
    ctx.fillText('The farmer hunts you with his lantern. The oven is hot. The carving knife is loose.', VIEW_W / 2, 196);
    ctx.fillText('Cross the farmyard, the autumn forest and the riverbank — and do not get caught.', VIEW_W / 2, 220);

    ctx.font = 'bold 15px sans-serif';
    ctx.fillText('WASD / ARROWS — run      SHIFT / SPACE — dash (stamina)', VIEW_W / 2, 268);
    ctx.fillText('MOUSE — click to walk there      Stand still in a bush to hide', VIEW_W / 2, 292);
    ctx.fillText('P — pause      M — mute      R — restart', VIEW_W / 2, 316);

    const pulse = 0.7 + Math.sin(this.time * 3) * 0.3;
    ctx.fillStyle = `rgba(255, 214, 130, ${pulse})`;
    ctx.font = 'bold 22px sans-serif';
    ctx.fillText('Click or press ENTER to run', VIEW_W / 2, 380);
    ctx.font = '13px sans-serif';
    ctx.fillStyle = 'rgba(242, 232, 201, 0.75)';
    ctx.fillText('Score for corn, acorns and berries — a stage cleared is 250 points.', VIEW_W / 2, 520);
    ctx.fillText('Three lives. Caught by the farmer, nicked by a knife or roasted by the oven costs one.', VIEW_W / 2, 544);
    ctx.textAlign = 'left';
  }

  drawEnd(game) {
    const ctx = this.ctx;
    ctx.fillStyle = 'rgba(16, 20, 12, 0.72)';
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    ctx.textAlign = 'center';
    if (game.state === 'escaped') {
      ctx.fillStyle = '#ffd694';
      ctx.font = 'bold 52px sans-serif';
      ctx.fillText('ESCAPED!', VIEW_W / 2, 180);
      ctx.fillStyle = '#f2e8c9';
      ctx.font = '20px sans-serif';
      ctx.fillText('You made it home — no Thanksgiving dinner this year.', VIEW_W / 2, 224);
    } else {
      ctx.fillStyle = '#ff6b4a';
      ctx.font = 'bold 52px sans-serif';
      ctx.fillText('CAUGHT!', VIEW_W / 2, 180);
      ctx.fillStyle = '#f2e8c9';
      ctx.font = '20px sans-serif';
      ctx.fillText('The farmer found you. Dinner is served…', VIEW_W / 2, 224);
    }
    ctx.font = 'bold 22px sans-serif';
    ctx.fillText(`FINAL SCORE  ${game.score}`, VIEW_W / 2, 290);
    ctx.font = '16px sans-serif';
    ctx.fillText(`Reached stage ${Math.min(game.stageIndex + 1, 3)} of 3 · ${game.pickupsTaken} treats eaten · ${Math.round(game.elapsed)} seconds on the run`, VIEW_W / 2, 326);
    if (game.state === 'escaped') {
      ctx.fillStyle = '#b8d98a';
      ctx.font = '16px sans-serif';
      ctx.fillText('The long way home — and worth every step.', VIEW_W / 2, 360);
    }
    const pulse = 0.7 + Math.sin(this.time * 3) * 0.3;
    ctx.fillStyle = `rgba(255, 214, 130, ${pulse})`;
    ctx.font = 'bold 20px sans-serif';
    ctx.fillText('Press R or click to run again', VIEW_W / 2, 420);
    ctx.textAlign = 'left';
  }

  drawPaused() {
    const ctx = this.ctx;
    ctx.fillStyle = 'rgba(16, 20, 12, 0.6)';
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    ctx.fillStyle = '#f2e8c9';
    ctx.font = 'bold 40px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('PAUSED', VIEW_W / 2, 290);
    ctx.font = '16px sans-serif';
    ctx.fillText('Press P to keep running', VIEW_W / 2, 326);
    ctx.textAlign = 'left';
  }
}
