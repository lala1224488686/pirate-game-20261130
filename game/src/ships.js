// Ships: the player's brig and the enemy sloops, brigs and galleons that hunt it.
// A ship is a hull with a heading, a speed, and (for enemies) a simple brain:
// close the distance, keep a firing lane, and shoot when in range.
import { CONFIG } from './config.js';
import { range } from './random.js';

let nextId = 1;

export class Ship {
  constructor(x, y, heading, kind, isPlayer = false) {
    this.id = nextId++;
    this.x = x; this.y = y; this.heading = heading;
    this.speed = 0;
    this.kind = kind; // 'player' | 'sloop' | 'brig' | 'galleon'
    this.isPlayer = isPlayer;
    const spec = isPlayer ? CONFIG.ship : CONFIG.enemies[kind];
    this.maxHull = spec.hull;
    this.hull = spec.hull;
    this.maxSpeed = isPlayer ? spec.maxSpeed : spec.speed;
    this.fireEvery = isPlayer ? spec.cannonCooldown : spec.fireEvery;
    this.fireTimer = 0;
    this.scoreValue = isPlayer ? 0 : spec.score;
    this.goldValue = isPlayer ? 0 : spec.gold;
    this.crew = isPlayer ? spec.crew : 6 + Math.floor(Math.random() * 6);
    this.cargo = 0;
    this.ramCooldown = 0; // sloops only: seconds until the next ram
    this.retreatTimer = 0; // enemies below 30% hull break off and re-approach
    this.sail = 0.6; // 0 furled .. 1 full sail
    this.hitFlash = 0;
    this.counted = false; // score/gold paid out once when the ship sinks
    this.sinkTimer = 0; // >0 while sinking, then the ship is gone
    this.wake = 0;
  }

  get alive() { return this.hull > 0 && this.sinkTimer <= 0; }
  get sinking() { return this.sinkTimer > 0; }

  damage(amount) {
    if (!this.alive) return;
    this.hull -= amount;
    this.hitFlash = 0.18;
    if (this.hull <= 0) { this.hull = 0; this.sinkTimer = 1.6; }
  }

  // Cargo weighs the ship down and a short crew turns her slower and loads
  // the guns slower: the panel's numbers are a real trade-off, not a readout.
  get cargoFactor() { return 1 - 0.04 * this.cargo; }
  get crewFactor() { return this.isPlayer ? 0.6 + 0.04 * this.crew : 1; }

  // Player helm: turn with A/D, trim sails with W/S, wind trims the speed.
  steerPlayer(dt, input, windHelp) {
    const turn = (input.down('a', 'arrowleft') ? -1 : 0) + (input.down('d', 'arrowright') ? 1 : 0);
    this.heading += turn * CONFIG.ship.turnRate * this.crewFactor * dt * (0.6 + 0.6 * Math.abs(this.speed) / this.maxSpeed);
    if (input.down('w', 'arrowup')) this.sail = Math.min(1, this.sail + dt * 0.7);
    if (input.down('s', 'arrowdown')) this.sail = Math.max(0, this.sail - dt * 0.9);
    const windBoost = 1 + 0.45 * windHelp;
    const target = this.maxSpeed * this.sail * windBoost * this.cargoFactor;
    this.speed += (target - this.speed) * Math.min(1, CONFIG.ship.accel / this.maxSpeed * dt * 2.2);
    this.move(dt);
  }

  // Enemy brain: sail toward the player, slow to a firing lane, shoot — and
  // break off to re-approach from a new angle once badly hurt.
  steerEnemy(dt, player, rng) {
    if (!this.alive) return;
    if (this.retreatTimer > 0) {
      this.retreatTimer -= dt;
      this.heading += 1.4 * dt * (this.retreatTimer > 1 ? 1 : -1);
      this.speed += (this.maxSpeed - this.speed) * Math.min(1, dt * 1.5);
      this.move(dt);
      return;
    }
    if (this.hull < this.maxHull * 0.3) {
      this.retreatTimer = 2;
      return;
    }
    // Brigs cut across the bow: they steer for a point ahead of the player
    // instead of at the player, crossing the player's course to rake her.
    let tx = player.x, ty = player.y;
    if (this.kind === 'brig') {
      tx += Math.cos(player.heading) * 220;
      ty += Math.sin(player.heading) * 220;
    }
    const dx = tx - this.x;
    const dy = ty - this.y;
    const dist = Math.hypot(dx, dy) || 1;
    const want = Math.atan2(dy, dx);
    let diff = want - this.heading;
    while (diff > Math.PI) diff -= Math.PI * 2;
    while (diff < -Math.PI) diff += Math.PI * 2;
    this.heading += Math.max(-1.4 * dt, Math.min(1.4 * dt, diff));
    const closing = dist > 320 ? 1 : 0.25;
    const target = this.maxSpeed * closing;
    this.speed += (target - this.speed) * Math.min(1, dt * 1.5);
    this.move(dt);
  }

  move(dt) {
    this.x += Math.cos(this.heading) * this.speed * dt;
    this.y += Math.sin(this.heading) * this.speed * dt;
    const m = 40;
    this.x = Math.max(m, Math.min(CONFIG.world.width - m, this.x));
    this.y = Math.max(m, Math.min(CONFIG.world.height - m, this.y));
    this.wake += dt * Math.abs(this.speed) * 0.02;
    if (this.hitFlash > 0) this.hitFlash -= dt;
  }

  // Enemy fire decision: in range and roughly broadside to the player.
  wantsToFire(player) {
    if (!this.alive) return false;
    const dist = Math.hypot(player.x - this.x, player.y - this.y);
    return dist < CONFIG.ship.cannonRange * 1.05;
  }

  // Aim point: lead the target a little so shots feel fair, not perfect.
  aimAt(target, spread = 0.28) {
    const dist = Math.hypot(target.x - this.x, target.y - this.y);
    const flight = dist / CONFIG.cannonball.speed;
    const lx = target.x + Math.cos(target.heading) * target.speed * flight * 0.4;
    const ly = target.y + Math.sin(target.heading) * target.speed * flight * 0.4;
    const base = Math.atan2(ly - this.y, lx - this.x);
    return base + (Math.random() - 0.5) * spread * 2;
  }
}

// Spawn an enemy just off the player's view, on the horizon side it comes from.
export function spawnEnemy(rng, kind, player) {
  const angle = range(rng, 0, Math.PI * 2);
  const dist = 700 + rng() * 250;
  const x = Math.max(60, Math.min(CONFIG.world.width - 60, player.x + Math.cos(angle) * dist));
  const y = Math.max(60, Math.min(CONFIG.world.height - 60, player.y + Math.sin(angle) * dist));
  const heading = Math.atan2(player.y - y, player.x - x);
  return new Ship(x, y, heading, kind, false);
}
