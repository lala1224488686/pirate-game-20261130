// All drawing: the charted sea, the ships, the cannon arc, and every panel.
// Nothing here touches game state — it only paints what main.js hands it.
import { CONFIG } from './config.js';

const P = CONFIG.palette;

export class Renderer {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.W = CONFIG.view.width;
    this.H = CONFIG.view.height;
  }

  clear() {
    this.ctx.clearRect(0, 0, this.W, this.H);
  }

  // ---- sea ---------------------------------------------------------------
  drawSea(cam, time, windAngle = 0) {
    const ctx = this.ctx;
    const grad = ctx.createLinearGradient(0, 0, 0, this.H);
    grad.addColorStop(0, P.sea);
    grad.addColorStop(1, P.deep);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, this.W, this.H);

    // Chart lines: a parchment grid and a compass rose, drawn in world space.
    ctx.save();
    ctx.strokeStyle = P.chartLine;
    ctx.lineWidth = 1;
    const step = 130;
    const x0 = -((cam.x % step) + step) % step;
    const y0 = -((cam.y % step) + step) % step;
    ctx.beginPath();
    for (let x = x0; x < this.W; x += step) { ctx.moveTo(x, 0); ctx.lineTo(x, this.H); }
    for (let y = y0; y < this.H; y += step) { ctx.moveTo(0, y); ctx.lineTo(this.W, y); }
    ctx.stroke();
    ctx.restore();

    this.drawCompassRose(cam);
    this.drawSwell(cam, time, windAngle);
  }

  drawCompassRose(cam) {
    const ctx = this.ctx;
    const cx = CONFIG.world.width / 2 - cam.x;
    const cy = CONFIG.world.height / 2 - cam.y;
    if (cx < -160 || cx > this.W + 160 || cy < -160 || cy > this.H + 160) return;
    ctx.save();
    ctx.translate(cx, cy);
    ctx.strokeStyle = 'rgba(255,240,200,0.16)';
    ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.arc(0, 0, 110, 0, Math.PI * 2); ctx.stroke();
    ctx.beginPath(); ctx.arc(0, 0, 70, 0, Math.PI * 2); ctx.stroke();
    for (let i = 0; i < 8; i++) {
      const a = (i * Math.PI) / 4;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * 70, Math.sin(a) * 70);
      ctx.lineTo(Math.cos(a) * 110, Math.sin(a) * 110);
      ctx.stroke();
    }
    ctx.fillStyle = 'rgba(255,240,200,0.22)';
    ctx.font = 'bold 15px Georgia, serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText('N', 0, -88);
    ctx.restore();
  }

  drawSwell(cam, time, windAngle = 0) {
    const ctx = this.ctx;
    ctx.save();
    ctx.strokeStyle = 'rgba(255,255,255,0.07)';
    ctx.lineWidth = 2;
    for (let i = 0; i < 14; i++) {
      const wx = ((i * 397 + time * 12) % (CONFIG.world.width + 200)) - 100;
      const wy = ((i * 271 + time * 7) % (CONFIG.world.height + 200)) - 100;
      const sx = wx - cam.x, sy = wy - cam.y;
      if (sx < -80 || sx > this.W + 80 || sy < -60 || sy > this.H + 60) continue;
      // The swell leans with the wind, so the wind system shows in the sea.
      ctx.beginPath();
      ctx.arc(sx, sy, 26 + (i % 3) * 8, windAngle + 0.15 * Math.PI, windAngle + 0.85 * Math.PI);
      ctx.stroke();
    }
    ctx.restore();
  }

  // ---- islands, treasure ---------------------------------------------------
  drawIslands(cam, islands) {
    const ctx = this.ctx;
    for (const is of islands) {
      const sx = is.x - cam.x, sy = is.y - cam.y;
      if (sx < -is.r - 40 || sx > this.W + is.r + 40 || sy < -is.r - 40 || sy > this.H + is.r + 40) continue;
      ctx.save();
      ctx.translate(sx, sy);
      ctx.fillStyle = is.kind === 'sand' ? P.sand : '#8a8272';
      ctx.beginPath(); ctx.arc(0, 0, is.r, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = is.kind === 'sand' ? '#c9a45e' : '#6a6355';
      ctx.beginPath(); ctx.arc(-is.r * 0.25, -is.r * 0.2, is.r * 0.55, 0, Math.PI * 2); ctx.fill();
      if (is.kind === 'sand') {
        ctx.strokeStyle = P.palm;
        ctx.lineWidth = 3;
        for (let p = 0; p < is.palms; p++) {
          const px = -is.r * 0.4 + p * is.r * 0.4;
          const py = -is.r * 0.1 + (p % 2) * is.r * 0.3;
          ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(px, py - 16); ctx.stroke();
          ctx.beginPath(); ctx.arc(px, py - 20, 9, 0, Math.PI * 2); ctx.fillStyle = P.palm; ctx.fill();
        }
      }
      ctx.strokeStyle = P.foam;
      ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(0, 0, is.r + 5, 0, Math.PI * 2); ctx.stroke();
      ctx.restore();
    }
  }

  drawTreasures(cam, treasures, time) {
    const ctx = this.ctx;
    for (const t of treasures) {
      if (t.taken) continue;
      const sx = t.x - cam.x, sy = t.y - cam.y + Math.sin(t.bob) * 3;
      if (sx < -40 || sx > this.W + 40 || sy < -40 || sy > this.H + 40) continue;
      ctx.save();
      ctx.translate(sx, sy);
      if (t.kind === 'chest') {
        ctx.fillStyle = '#6b4423';
        ctx.fillRect(-13, -8, 26, 16);
        ctx.fillStyle = P.gold;
        ctx.fillRect(-13, -2, 26, 3);
        ctx.fillRect(-2, -8, 4, 16);
        ctx.beginPath(); ctx.arc(0, -2, 4, 0, Math.PI * 2); ctx.fillStyle = '#fff2b0'; ctx.fill();
      } else if (t.kind === 'cargo') {
        // A heavy salvage crate: gold now, slower sailing until sold (C).
        ctx.fillStyle = '#7a5a28';
        ctx.fillRect(-12, -10, 24, 20);
        ctx.strokeStyle = '#4a3517'; ctx.lineWidth = 2;
        ctx.strokeRect(-12, -10, 24, 20);
        ctx.beginPath(); ctx.moveTo(-12, -10); ctx.lineTo(12, 10); ctx.moveTo(12, -10); ctx.lineTo(-12, 10); ctx.stroke();
        ctx.fillStyle = P.gold;
        ctx.font = 'bold 11px Georgia, serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillText('£', 0, 1);
      } else {
        ctx.fillStyle = '#8a6a3b';
        ctx.beginPath(); ctx.arc(0, 0, 10, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = '#5d4423'; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.arc(0, 0, 6, 0, Math.PI * 2); ctx.stroke();
      }
      ctx.restore();
    }
  }

  // ---- ships ---------------------------------------------------------------
  drawShip(cam, ship) {
    const ctx = this.ctx;
    const sx = ship.x - cam.x, sy = ship.y - cam.y;
    if (sx < -90 || sx > this.W + 90 || sy < -90 || sy > this.H + 90) return;
    const sink = ship.sinking ? Math.max(0, 1 - ship.sinkTimer / 1.6) : 0;
    ctx.save();
    ctx.translate(sx, sy + sink * 26);
    ctx.rotate(ship.heading);
    ctx.globalAlpha = 1 - sink * 0.7;
    if (ship.sinking) ctx.scale(1, 1 - sink * 0.45);

    // Wake foam behind the stern.
    ctx.fillStyle = 'rgba(220,245,255,0.35)';
    ctx.beginPath();
    ctx.moveTo(-26, -6); ctx.lineTo(-44 - ship.speed * 0.08, 0); ctx.lineTo(-26, 6);
    ctx.closePath(); ctx.fill();

    // Hull: a longboat silhouette; enemies read darker and broader by kind.
    // A galleon is longer, wider and flies a black pennant — readable at a glance.
    const len = ship.isPlayer ? 52 : ship.kind === 'galleon' ? 72 : ship.kind === 'brig' ? 54 : 46;
    const wid = ship.isPlayer ? 18 : ship.kind === 'galleon' ? 30 : ship.kind === 'brig' ? 22 : 16;
    ctx.fillStyle = ship.isPlayer ? P.hull : CONFIG.enemies[ship.kind].color;
    ctx.beginPath();
    ctx.moveTo(len / 2, 0);
    ctx.quadraticCurveTo(len / 2 - 6, -wid / 2, -len / 2 + 8, -wid / 2);
    ctx.quadraticCurveTo(-len / 2, 0, -len / 2 + 8, wid / 2);
    ctx.quadraticCurveTo(len / 2 - 6, wid / 2, len / 2, 0);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = ship.hitFlash > 0 ? '#ff5a4e' : 'rgba(0,0,0,0.45)';
    ctx.lineWidth = ship.hitFlash > 0 ? 3 : 1.5;
    ctx.stroke();

    // Deck stripe + stern castle for brigs and galleons.
    ctx.fillStyle = 'rgba(255,220,150,0.5)';
    ctx.fillRect(-len / 2 + 10, -2, len - 22, 4);
    // Deck planks: thin lines along the hull so it reads as wood, not plastic.
    ctx.strokeStyle = 'rgba(0,0,0,0.3)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(-len / 2 + 12, -wid / 2 + 4); ctx.lineTo(len / 2 - 10, -wid / 2 + 4);
    ctx.moveTo(-len / 2 + 12, wid / 2 - 4); ctx.lineTo(len / 2 - 10, wid / 2 - 4);
    ctx.stroke();
    // Gun ports: a row of dark dots along each side.
    ctx.fillStyle = 'rgba(0,0,0,0.55)';
    const ports = ship.kind === 'galleon' ? 4 : 3;
    for (let i = 0; i < ports; i++) {
      const px = -len / 2 + 14 + (i * (len - 28)) / Math.max(1, ports - 1);
      ctx.beginPath(); ctx.arc(px, -wid / 2 + 2, 1.8, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(px, wid / 2 - 2, 1.8, 0, Math.PI * 2); ctx.fill();
    }
    // Bowsprit: a spar jutting from the bow.
    ctx.strokeStyle = '#2a1c0e'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(len / 2 - 2, 0); ctx.lineTo(len / 2 + 12, 0); ctx.stroke();
    if (ship.kind === 'brig' || ship.kind === 'galleon') {
      ctx.fillStyle = CONFIG.enemies[ship.kind].color;
      ctx.fillRect(-len / 2, -wid / 2, 12, wid);
    }

    // Masts and sails: the player flies parchment sails, enemies dark ones.
    // Sails are curved (quadratic edges) with seams and a crow's nest, so the
    // ships read as vessels rather than flat triangles.
    const sailColor = ship.isPlayer ? P.sail : P.enemySail;
    const sailShade = ship.isPlayer ? P.sailShade : '#241a12';
    const masts = ship.kind === 'galleon' ? [-20, 6] : [0];
    for (const mx of masts) {
      // A slightly larger shade triangle behind the sail gives it an edge.
      ctx.fillStyle = sailShade;
      ctx.beginPath();
      ctx.moveTo(mx, -wid / 2 - 17);
      ctx.quadraticCurveTo(mx + 7, 0, mx + 13, 0);
      ctx.quadraticCurveTo(mx + 7, 0, mx, wid / 2 + 3);
      ctx.closePath(); ctx.fill();
      ctx.fillStyle = sailColor;
      ctx.beginPath();
      ctx.moveTo(mx, -wid / 2 - 15);
      ctx.quadraticCurveTo(mx + 6, 0, mx + 11, 0);
      ctx.quadraticCurveTo(mx + 6, 0, mx, wid / 2 + 1);
      ctx.closePath(); ctx.fill();
      // Sail seams: two faint lines across the cloth.
      ctx.strokeStyle = 'rgba(0,0,0,0.18)'; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(mx + 1, -wid / 2 - 8); ctx.lineTo(mx + 7, -wid / 2 - 2); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(mx + 1, wid / 2 - 6); ctx.lineTo(mx + 7, wid / 2 - 1); ctx.stroke();
      ctx.strokeStyle = 'rgba(246,234,208,0.6)'; ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(mx, -wid / 2 - 15);
      ctx.quadraticCurveTo(mx + 6, 0, mx + 11, 0);
      ctx.quadraticCurveTo(mx + 6, 0, mx, wid / 2 + 1);
      ctx.closePath(); ctx.stroke();
      // Mast + crow's nest.
      ctx.strokeStyle = '#2a1c0e'; ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.moveTo(mx, -wid / 2 - 18); ctx.lineTo(mx, wid / 2 + 4); ctx.stroke();
      ctx.fillStyle = '#2a1c0e';
      ctx.fillRect(mx - 3, -wid / 2 - 20, 6, 3);
    }

    // A galleon's black pennant marks the biggest threat on the water.
    if (ship.kind === 'galleon') {
      ctx.strokeStyle = '#2a1c0e'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(-20, -wid / 2 - 30); ctx.lineTo(-20, -wid / 2 + 2); ctx.stroke();
      ctx.fillStyle = '#14100c';
      ctx.beginPath(); ctx.moveTo(-20, -wid / 2 - 30); ctx.lineTo(-6, -wid / 2 - 26); ctx.lineTo(-20, -wid / 2 - 22); ctx.closePath(); ctx.fill();
    }

    // Jolly Roger on the player's stern mast, on a pole that reaches the hull.
    if (ship.isPlayer) {
      ctx.strokeStyle = '#2a1c0e'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(-len / 2 - 2, -wid / 2 - 28); ctx.lineTo(-len / 2 - 2, -wid / 2 + 2); ctx.stroke();
      ctx.fillStyle = '#14100c';
      ctx.fillRect(-len / 2 - 16, -wid / 2 - 28, 14, 9);
      ctx.fillStyle = '#f6ead0';
      ctx.beginPath(); ctx.arc(-len / 2 - 9, -wid / 2 - 23, 2.4, 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();

    // Hull bar above the ship.
    const bw = 46;
    ctx.fillStyle = 'rgba(0,0,0,0.5)';
    ctx.fillRect(sx - bw / 2, sy - 52, bw, 5);
    ctx.fillStyle = ship.isPlayer ? '#5ee08a' : '#ff6b5e';
    ctx.fillRect(sx - bw / 2, sy - 52, bw * Math.max(0, ship.hull / ship.maxHull), 5);
  }

  drawCannonballs(cam, balls) {
    const ctx = this.ctx;
    for (const b of balls) {
      const sx = b.x - cam.x, sy = b.y - cam.y;
      ctx.fillStyle = '#1a1a1a';
      ctx.beginPath(); ctx.arc(sx, sy, 4, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = 'rgba(255,180,80,0.8)';
      ctx.beginPath(); ctx.arc(sx - b.vx * 0.006, sy - b.vy * 0.006, 2, 0, Math.PI * 2); ctx.fill();
    }
  }

  drawParticles(cam, particles) {
    const ctx = this.ctx;
    for (const p of particles.list) {
      const sx = p.x - cam.x, sy = p.y - cam.y;
      ctx.globalAlpha = Math.max(0, p.life / p.max);
      ctx.fillStyle = p.color;
      ctx.beginPath(); ctx.arc(sx, sy, p.r, 0, Math.PI * 2); ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  // The dotted cannon arc: the predicted flight of a ball fired toward the aim.
  drawAimArc(cam, ship, angle, arcPts) {
    const ctx = this.ctx;
    ctx.save();
    ctx.strokeStyle = 'rgba(255,209,102,0.9)';
    ctx.lineWidth = 2;
    ctx.setLineDash([4, 8]);
    ctx.beginPath();
    ctx.moveTo(ship.x - cam.x, ship.y - cam.y);
    for (const p of arcPts) ctx.lineTo(p.x - cam.x, p.y - cam.y);
    ctx.stroke();
    ctx.setLineDash([]);
    const last = arcPts[arcPts.length - 1];
    ctx.strokeStyle = 'rgba(255,209,102,0.5)';
    ctx.beginPath(); ctx.arc(last.x - cam.x, last.y - cam.y, 14, 0, Math.PI * 2); ctx.stroke();
    ctx.restore();
  }

  // ---- HUD -----------------------------------------------------------------
  panel(x, y, w, h, title) {
    const ctx = this.ctx;
    ctx.save();
    ctx.fillStyle = 'rgba(10,26,46,0.78)';
    ctx.strokeStyle = 'rgba(246,234,208,0.55)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, 8);
    ctx.fill(); ctx.stroke();
    if (title) {
      ctx.fillStyle = P.parchment;
      ctx.font = 'bold 13px Georgia, serif';
      ctx.textAlign = 'left'; ctx.textBaseline = 'top';
      ctx.fillText(title, x + 12, y + 9);
    }
    ctx.restore();
  }

  drawTopBar(state) {
    const ctx = this.ctx;
    this.panel(12, 12, 660, 54, '');
    ctx.fillStyle = P.parchment;
    ctx.font = 'bold 20px Georgia, serif';
    ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
    ctx.fillText('⚓ BLACK TIDE', 26, 40);
    ctx.font = '15px Georgia, serif';
    ctx.fillStyle = P.gold;
    ctx.fillText(`Gold ${state.gold}`, 210, 40);
    ctx.fillStyle = P.parchment;
    ctx.fillText(`Score ${state.score}`, 330, 40);
    ctx.fillText(`Wave ${state.wave}/${CONFIG.waves.length}`, 450, 40);
    ctx.fillStyle = '#ff9a8a';
    // While the last balls are still flying, the wave is clearing, not empty.
    ctx.fillText(state.clearing ? 'Foemen …' : `Foemen ${state.waveLeft}`, 560, 40);
  }

  drawHullBar(player) {
    const ctx = this.ctx;
    this.panel(12, 74, 260, 44, '');
    ctx.fillStyle = P.parchment;
    ctx.font = '13px Georgia, serif';
    ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
    ctx.fillText('HULL', 24, 96);
    ctx.fillStyle = 'rgba(0,0,0,0.55)';
    ctx.fillRect(76, 88, 180, 14);
    ctx.fillStyle = player.hull > 40 ? '#5ee08a' : '#ff6b5e';
    ctx.fillRect(76, 88, 180 * Math.max(0, player.hull / player.maxHull), 14);
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 12px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText(`${Math.ceil(player.hull)} / ${player.maxHull}`, 166, 96);
  }

  drawWindCompass(wind, heading, x, y) {
    const ctx = this.ctx;
    this.panel(x, y, 150, 96, 'WIND');
    ctx.save();
    ctx.translate(x + 40, y + 58);
    ctx.strokeStyle = P.parchment;
    ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.arc(0, 0, 24, 0, Math.PI * 2); ctx.stroke();
    ctx.fillStyle = P.gold;
    ctx.font = 'bold 11px Georgia, serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText('N', 0, -16);
    ctx.save();
    ctx.rotate(wind.angle);
    ctx.beginPath();
    ctx.moveTo(18, 0); ctx.lineTo(-12, -6); ctx.lineTo(-12, 6);
    ctx.closePath(); ctx.fill();
    ctx.restore();
    ctx.restore();
    // Live readout: how much the wind is helping or hurting right now.
    const help = wind.help(heading);
    const pct = Math.round(Math.abs(help) * 45);
    ctx.fillStyle = P.parchment;
    ctx.font = '14px Georgia, serif';
    ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
    ctx.fillText(`from ${wind.label()}`, x + 78, y + 50);
    if (Math.abs(help) < 0.1) {
      ctx.fillStyle = P.parchment;
      ctx.fillText('crosswind 0%', x + 78, y + 72);
    } else {
      ctx.fillStyle = help >= 0 ? '#5ee08a' : '#ff9a8a';
      ctx.fillText(help >= 0 ? `tailwind +${pct}%` : `headwind ${pct}%`, x + 78, y + 72);
    }
  }

  // Crew & cargo panel: the trading heart — crew, cargo, speed and guns.
  // Cargo slows the ship until sold (C); rum heals when drunk (E).
  drawCrewPanel(player, state) {
    const ctx = this.ctx;
    const x = this.W - 212, y = 12, w = 200, h = 216;
    this.panel(x, y, w, h, 'CREW & CARGO');
    const rows = [
      ['Crew', `${player.crew} sailors`],
      ['Cargo', `${player.cargo} crates`],
      ['Gold', `${state.gold} gold`],
      ['Rum', `${state.rum} barrels (E)`],
      ['Sails', `${Math.round(player.sail * 100)}% unfurled`],
      ['Speed', `${Math.round(Math.abs(player.speed))} kn`],
      ['Guns', `${state.wave >= CONFIG.ship.broadsideLateWave ? CONFIG.ship.broadsideLate : CONFIG.ship.broadside} per volley`],
      ['Foemen sunk', `${state.sunk}`],
    ];
    ctx.font = '14px Georgia, serif';
    ctx.textBaseline = 'middle';
    rows.forEach(([k, v], i) => {
      const ry = y + 40 + i * 21;
      ctx.fillStyle = 'rgba(246,234,208,0.65)';
      ctx.textAlign = 'left';
      ctx.fillText(k, x + 12, ry);
      // A short-handed crew shows red: turning and loading are slower.
      ctx.fillStyle = (k === 'Crew' && player.crew <= 6) ? '#ff6b5e' : P.parchment;
      ctx.textAlign = 'right';
      ctx.fillText(v, x + w - 12, ry);
    });
  }

  drawMinimap(world, player, enemies, cam) {
    const ctx = this.ctx;
    const mw = 190, mh = 117, x = this.W - mw - 12, y = this.H - mh - 12;
    this.panel(x, y, mw, mh, '');
    const sx = (wx) => x + 8 + (wx / CONFIG.world.width) * (mw - 16);
    const sy = (wy) => y + 8 + (wy / CONFIG.world.height) * (mh - 16);
    ctx.fillStyle = 'rgba(20,96,138,0.9)';
    ctx.fillRect(x + 8, y + 8, mw - 16, mh - 16);
    ctx.strokeStyle = 'rgba(255,240,200,0.25)';
    ctx.strokeRect(x + 8, y + 8, mw - 16, mh - 16);
    for (const is of world.islands) {
      ctx.fillStyle = P.sand;
      ctx.beginPath(); ctx.arc(sx(is.x), sy(is.y), Math.max(2, is.r / 40), 0, Math.PI * 2); ctx.fill();
    }
    ctx.fillStyle = P.gold;
    for (const t of world.treasures) if (!t.taken) { ctx.fillRect(sx(t.x) - 1.5, sy(t.y) - 1.5, 3, 3); }
    ctx.fillStyle = '#ff6b5e';
    for (const e of enemies) if (e.alive) { ctx.beginPath(); ctx.arc(sx(e.x), sy(e.y), 3, 0, Math.PI * 2); ctx.fill(); }
    ctx.fillStyle = '#5ee08a';
    ctx.beginPath(); ctx.arc(sx(player.x), sy(player.y), 4, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.6)';
    ctx.strokeRect(sx(cam.x) - 1, sy(cam.y) - 1, this.W / CONFIG.world.width * (mw - 16), this.H / CONFIG.world.height * (mh - 16));
  }

  drawToast(text, alpha) {
    if (!text) return;
    const ctx = this.ctx;
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.font = 'bold 24px Georgia, serif';
    const w = ctx.measureText(text).width + 36;
    ctx.fillStyle = 'rgba(10,26,46,0.82)';
    ctx.strokeStyle = 'rgba(246,234,208,0.5)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.roundRect(this.W / 2 - w / 2, 96, w, 48, 8);
    ctx.fill(); ctx.stroke();
    ctx.fillStyle = P.parchment;
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.shadowColor = '#000'; ctx.shadowBlur = 8;
    ctx.fillText(text, this.W / 2, 121);
    ctx.restore();
  }

  drawCenter(title, lines, accent) {
    const ctx = this.ctx;
    ctx.save();
    ctx.fillStyle = 'rgba(6,18,32,0.58)';
    ctx.fillRect(0, 0, this.W, this.H);
    ctx.fillStyle = accent || P.gold;
    ctx.font = 'bold 64px Georgia, serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.shadowColor = '#000'; ctx.shadowBlur = 16;
    ctx.fillText(title, this.W / 2, this.H / 2 - 90);
    ctx.shadowBlur = 0;
    ctx.fillStyle = P.parchment;
    ctx.font = '20px Georgia, serif';
    lines.forEach((line, i) => ctx.fillText(line, this.W / 2, this.H / 2 - 10 + i * 34));
    ctx.restore();
  }
}
