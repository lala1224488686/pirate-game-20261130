// The charted sea: wind, islands, drifting treasure and the particles that
// make cannon fire and gold feel like something.
import { CONFIG } from './config.js';
import { range, pick } from './random.js';

export class Wind {
  constructor(rng) {
    this.rng = rng;
    this.angle = range(rng, 0, Math.PI * 2);
    this.timer = 0;
  }

  update(dt) {
    this.timer += dt;
    if (this.timer > CONFIG.wind.changeEverySec) {
      this.timer = 0;
      this.angle += range(this.rng, -CONFIG.wind.maxShift, CONFIG.wind.maxShift);
    }
  }

  // How much the wind helps a ship heading `heading`: 1 = full tailwind.
  help(heading) {
    return Math.cos(heading - this.angle);
  }

  label() {
    const dirs = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'];
    // Canvas angle 0 = east, y grows downward; compass bearing flips y.
    const deg = ((-this.angle * 180) / Math.PI + 360) % 360;
    return dirs[Math.round(deg / 45) % 8];
  }
}

export class Island {
  constructor(x, y, r, kind) {
    this.x = x; this.y = y; this.r = r; this.kind = kind; // 'sand' | 'rock'
    this.palms = kind === 'sand' ? 3 : 0;
  }
}

export class Treasure {
  constructor(x, y, kind) {
    this.x = x; this.y = y; this.kind = kind; // 'chest' | 'barrel' | 'cargo'
    this.bob = Math.random() * Math.PI * 2;
    this.taken = false;
  }

  get gold() {
    if (this.kind === 'chest') return CONFIG.treasure.chestGold;
    if (this.kind === 'cargo') return CONFIG.treasure.crateGold;
    return CONFIG.treasure.barrelGold;
  }
}

export class Particles {
  constructor() { this.list = []; }

  burst(x, y, color, count = 14, speed = 120) {
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const v = speed * (0.4 + Math.random() * 0.8);
      this.list.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: 0.5 + Math.random() * 0.5, max: 1, color, r: 2 + Math.random() * 3 });
    }
  }

  splash(x, y) { this.burst(x, y, 'rgba(220,245,255,0.8)', 8, 70); }

  update(dt) {
    for (const p of this.list) {
      p.x += p.vx * dt; p.y += p.vy * dt; p.vx *= 0.96; p.vy *= 0.96; p.life -= dt;
    }
    this.list = this.list.filter((p) => p.life > 0);
  }
}

export class World {
  constructor(seed) {
    this.rng = null; // set by init below (needs mulberry32 from caller)
    this.wind = null;
    this.islands = [];
    this.treasures = [];
    this.particles = new Particles();
    this.time = 0;
    this.onTreasureSpawn = null; // main.js sets this to announce fresh salvage
  }

  init(rng) {
    this.rng = rng;
    this.wind = new Wind(rng);
    const { width, height } = CONFIG.world;
    // Islands stay clear of the centre spawn so the captain starts in open water.
    const spots = [
      [width * 0.16, height * 0.22, 95, 'sand'],
      [width * 0.82, height * 0.18, 80, 'rock'],
      [width * 0.12, height * 0.78, 70, 'rock'],
      [width * 0.85, height * 0.80, 105, 'sand'],
      [width * 0.48, height * 0.10, 60, 'sand'],
      [width * 0.55, height * 0.92, 65, 'rock'],
    ];
    this.islands = spots.map(([x, y, r, kind]) => new Island(x, y, r, kind));
    this.treasures = [];
    for (let i = 0; i < 9; i++) this.spawnTreasure();
  }

  spawnTreasure() {
    const { width, height } = CONFIG.world;
    let x, y, ok = false;
    while (!ok) {
      x = range(this.rng, 120, width - 120);
      y = range(this.rng, 120, height - 120);
      ok = this.islands.every((is) => Math.hypot(x - is.x, y - is.y) > is.r + 90);
    }
    this.treasures.push(new Treasure(x, y, pick(this.rng, ['chest', 'chest', 'barrel', 'cargo', 'cargo'])));
  }

  update(dt) {
    this.time += dt;
    this.wind.update(dt);
    this.particles.update(dt);
    for (const t of this.treasures) t.bob += dt * 2;
    if (this.treasures.filter((t) => !t.taken).length < 6) {
      this.spawnTreasure();
      this.onTreasureSpawn?.();
    }
  }

  // Push a ship out of an island it sailed into; returns true on a bump.
  collideIslands(ship) {
    for (const is of this.islands) {
      const d = Math.hypot(ship.x - is.x, ship.y - is.y);
      const min = is.r + 16;
      if (d < min && d > 0.01) {
        const push = (min - d) / d;
        ship.x += (ship.x - is.x) * push;
        ship.y += (ship.y - is.y) * push;
        ship.speed *= 0.5;
        return true;
      }
    }
    return false;
  }
}
