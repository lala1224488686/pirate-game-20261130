// Demo scenes: fixed setups so screenshots are reproducible.
// This is tooling, not game logic — main.js calls it once at startup when
// the page carries ?scene=title|battle|treasure|victory. It returns the
// enemy fleet the scene wants, or null to keep the wave's own fleet.
import { CONFIG } from './config.js';
import { Ship } from './ships.js';
import { Treasure } from './world.js';

export function applyDemoScene(ctx) {
  const { state, world, player, demo, startGame } = ctx;
  const scene = demo.scene;
  if (!scene) return null;
  startGame();
  state.toast = ''; state.toastTimer = 0; // scenes set their own mood, no stale wave toast
  if (scene === 'title') {
    state.screen = 'title';
    return null;
  }
  if (scene === 'battle') {
    player.x = 1150; player.y = 800; player.heading = -0.4; player.speed = 150; player.sail = 0.85;
    player.hull = 78;
    state.score = 640; state.gold = 310; state.sunk = 3; state.wave = 2;
    const brig = new Ship(1500, 640, Math.PI * 0.9, 'brig');
    const sloop = new Ship(1560, 980, Math.PI * 1.1, 'sloop');
    const galleon = new Ship(820, 560, 0.3, 'galleon');
    brig.hull = 34; sloop.hull = 18; galleon.hull = 90;
    // No forced mouse position: with the mouse untouched the aim falls back
    // to the nearest enemy, so the arc points at the brig.
    return { enemies: [brig, sloop, galleon] };
  }
  if (scene === 'treasure') {
    player.x = 1290; player.y = 800; player.heading = 0.1; player.speed = 120; player.sail = 0.7;
    player.hull = 92;
    state.score = 1180; state.gold = 620; state.sunk = 5; state.wave = 3;
    world.treasures = [];
    // A chest right ahead of the bow, a heavy crate and a rum barrel beside it.
    world.treasures.push(new Treasure(1470, 815, 'chest'));
    world.treasures.push(new Treasure(1420, 900, 'cargo'));
    world.treasures.push(new Treasure(1180, 920, 'barrel'));
    world.particles.burst(1470, 815, CONFIG.palette.gold, 16, 120);
    return { enemies: [new Ship(1700, 620, Math.PI, 'sloop')] };
  }
  if (scene === 'victory') {
    state.screen = 'victory';
    state.winReason = 'waves';
    state.score = 2680; state.gold = 1450; state.sunk = 11; state.wave = 5;
    player.hull = 64;
    world.particles.burst(player.x, player.y - 40, CONFIG.palette.gold, 26, 180);
    return { enemies: [] }; // no foemen left on the victory screen
  }
  if (scene === 'defeat') {
    // For testing the sink animation only (not one of the four screenshots).
    player.x = 1300; player.y = 800; player.heading = 0.2;
    player.hull = 5;
    state.score = 840; state.gold = 420; state.sunk = 4; state.wave = 3;
    player.damage(10); // hull 0: the sink plays out, then the defeat screen
    return { enemies: [new Ship(1600, 700, Math.PI, 'brig')] };
  }
  return null;
}
