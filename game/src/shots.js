// Cannonballs: volleys, arcs, splashes and the damage they deal on impact.
import { CONFIG } from './config.js';

export class Cannonballs {
  constructor() { this.list = []; }

  // A broadside: `count` balls fanned across a small spread around `angle`.
  // Galleons fire a wide 5-ball spread; sloops and brigs fire tighter volleys.
  fire(x, y, angle, count, fromPlayer, spread = 0.09) {
    const speed = CONFIG.cannonball.speed;
    for (let i = 0; i < count; i++) {
      const offset = (i - (count - 1) / 2) * spread;
      const a = angle + offset;
      this.list.push({
        x: x + Math.cos(a) * 26, y: y + Math.sin(a) * 26,
        vx: Math.cos(a) * speed, vy: Math.sin(a) * speed,
        life: CONFIG.cannonball.life, fromPlayer,
        damage: fromPlayer ? CONFIG.cannonball.damage : CONFIG.cannonball.enemyDamage,
      });
    }
  }

  update(dt, ships, world, onHit) {
    for (const b of this.list) {
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      b.life -= dt;
      if (b.life <= 0) { world.particles.splash(b.x, b.y); continue; }
      for (const s of ships) {
        if (!s.alive) continue;
        if (b.fromPlayer === s.isPlayer) continue;
        if (Math.hypot(b.x - s.x, b.y - s.y) < 30) {
          s.damage(b.damage);
          world.particles.burst(b.x, b.y, '#ffb347', 10, 140);
          onHit(s, b);
          b.life = 0;
          break;
        }
      }
      for (const is of world.islands) {
        if (b.life > 0 && Math.hypot(b.x - is.x, b.y - is.y) < is.r) {
          world.particles.burst(b.x, b.y, '#c9b18a', 8, 90);
          b.life = 0;
        }
      }
    }
    this.list = this.list.filter((b) => b.life > 0);
  }
}

// The dotted cannon arc the player aims with: where a ball fired now would fly.
export function aimArcPoints(ship, angle, steps = 14) {
  const pts = [];
  const speed = CONFIG.cannonball.speed;
  const step = 0.09;
  for (let i = 1; i <= steps; i++) {
    const t = i * step;
    pts.push({ x: ship.x + Math.cos(angle) * speed * t, y: ship.y + Math.sin(angle) * speed * t });
  }
  return pts;
}
