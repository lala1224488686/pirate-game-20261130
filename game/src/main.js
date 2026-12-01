// Black Tide — Pirate Captain. Entry point: game loop, states, waves,
// collisions, camera and the demo scenes the screenshots are taken from.
import { CONFIG } from './config.js';
import { mulberry32, demoParams } from './random.js';
import { Input } from './input.js';
import { SoundBank } from './audio.js';
import { World } from './world.js';
import { Ship, spawnEnemy } from './ships.js';
import { Cannonballs, aimArcPoints } from './shots.js';
import { Renderer } from './render.js';
import { applyDemoScene } from './demo.js';

const canvas = document.getElementById('game');
const renderer = new Renderer(canvas);
const input = new Input(canvas);
const sounds = new SoundBank();
const demo = demoParams();
let rng = mulberry32(demo.seed); // re-seeded in startGame: replays are reproducible

// ---- state ---------------------------------------------------------------
const state = {
  screen: 'title', // title | playing | paused | victory | defeat
  score: 0,
  gold: 0,
  rum: 2,
  sunk: 0,
  wave: 1,
  waveLeft: 0,
  toast: '',
  toastTimer: 0,
  time: 0,
  shake: 0, // camera shake seconds left after a heavy hit
  defeatSounded: false,
  winReason: '', // 'waves' | 'score' — why the victory screen is showing
  lowCrewWarned: false,
  clearing: false, // last enemy sunk, balls still flying, next wave not yet in
};

const world = new World(demo.seed);
world.init(rng);
world.onTreasureSpawn = () => {
  // Announce fresh salvage in live play only, never in a frozen demo shot.
  if (!demo.freeze && state.screen === 'playing') showToast('Fresh salvage on the chart — check the minimap!');
};
const player = new Ship(CONFIG.world.width / 2, CONFIG.world.height / 2, -Math.PI / 2, 'player', true);
let enemies = [];
let balls = new Cannonballs();
const cam = { x: 0, y: 0 };

function showToast(text, seconds = 2.2) {
  state.toast = text;
  state.toastTimer = seconds;
}

function startWave(n, silent = false) {
  const spec = CONFIG.waves[n - 1];
  if (!spec) return;
  enemies = [];
  state.clearing = false;
  const kinds = [];
  for (let i = 0; i < spec.sloop; i++) kinds.push('sloop');
  for (let i = 0; i < spec.brig; i++) kinds.push('brig');
  for (let i = 0; i < spec.galleon; i++) kinds.push('galleon');
  for (const kind of kinds) {
    const e = spawnEnemy(rng, kind, player);
    // Late waves are tougher, not just more numerous: +10% hull, +5% speed a wave.
    const tier = n - 1;
    e.maxHull = Math.round(e.maxHull * (1 + 0.1 * tier));
    e.hull = e.maxHull;
    e.maxSpeed *= 1 + 0.05 * tier;
    enemies.push(e);
  }
  state.waveLeft = kinds.length;
  if (!silent) showToast(`Wave ${n} — ${kinds.length} sails on the horizon!`);
}

function startGame() {
  state.screen = 'playing';
  sounds.startAmbient(); // first gesture has happened by now, so audio may start
  state.score = 0; state.gold = 0; state.rum = 2; state.sunk = 0; state.wave = 1;
  state.lowCrewWarned = false;
  state.winReason = '';
  state.defeatSounded = false;
  state.clearing = false;
  rng = mulberry32(demo.seed); // replays start from the same chart
  world.init(rng); // a fresh chart every game: new wind, islands, treasure
  player.hull = player.maxHull;
  player.crew = CONFIG.ship.crew;
  player.cargo = 0;
  player.x = CONFIG.world.width / 2; player.y = CONFIG.world.height / 2;
  player.heading = -Math.PI / 2; player.speed = 0; player.sail = 0.6; player.sinkTimer = 0;
  balls = new Cannonballs();
  startWave(1);
}

function playerBroadside() {
  return state.wave >= CONFIG.ship.broadsideLateWave ? CONFIG.ship.broadsideLate : CONFIG.ship.broadside;
}

function firePlayerCannon() {
  if (player.fireTimer > 0) return;
  const aim = aimAngle();
  balls.fire(player.x, player.y, aim, playerBroadside(), true);
  // A short crew loads the guns slower.
  player.fireTimer = CONFIG.ship.cannonCooldown / player.crewFactor;
  sounds.cannon();
}

// Aim follows the mouse; before the mouse has ever moved it leads the
// nearest enemy instead (keyboard-only play).
function aimAngle() {
  if (input.mouse.moved) {
    const wx = input.mouse.x + cam.x;
    const wy = input.mouse.y + cam.y;
    return Math.atan2(wy - player.y, wx - player.x);
  }
  let best = null, bestD = Infinity;
  for (const e of enemies) {
    if (!e.alive) continue;
    const d = Math.hypot(e.x - player.x, e.y - player.y);
    if (d < bestD) { bestD = d; best = e; }
  }
  return best ? Math.atan2(best.y - player.y, best.x - player.x) : player.heading;
}

function onBallHit(ship, ball) {
  if (ship.isPlayer) {
    if (player.sinking) return; // already going down: no more hits count
    sounds.hit();
    state.shake = 0.3; // a heavy hit shakes the camera
    // A hard-hit crew loses sailors; a short crew turns and loads slower.
    if (player.hull < player.maxHull / 2 && player.crew > 4 && Math.random() < 0.25) {
      player.crew--;
      showToast('A sailor is lost overboard!');
    }
      // When hull hits 0, Ship.damage() already started the sink (sinkTimer
    // 1.6); update() plays it out and then shows the defeat screen.
    return;
  }
  sounds.hit();
  if (!ship.alive && ship.sinkTimer > 0 && !ship.counted) {
    ship.counted = true;
    state.sunk++;
    state.score += ship.scoreValue;
    state.gold += ship.goldValue;
    world.particles.burst(ship.x, ship.y, CONFIG.palette.gold, 22, 160);
    showToast(`Sunk! +${ship.scoreValue} points, +${ship.goldValue} gold`);
    sounds.coin();
  }
}

function collectTreasure() {
  for (const t of world.treasures) {
    if (t.taken) continue;
    if (Math.hypot(t.x - player.x, t.y - player.y) < 44) {
      t.taken = true;
      state.gold += t.gold;
      state.score += Math.floor(t.gold / 2);
      world.particles.burst(t.x, t.y, CONFIG.palette.gold, 18, 150);
      sounds.coin();
      if (t.kind === 'barrel') {
        player.hull = Math.min(player.maxHull, player.hull + CONFIG.treasure.rumHeal);
        player.crew = Math.min(CONFIG.ship.crew, player.crew + 1);
        state.rum++;
        showToast(`Rum barrel! Hull +${CONFIG.treasure.rumHeal}, a sailor joins, +${t.gold} gold`);
      } else if (t.kind === 'cargo') {
        // Heavy salvage: gold now, but every crate slows the ship until sold (C).
        player.cargo++;
        showToast(`Salvage crate! +${t.gold} gold — cargo ${player.cargo}, sailing heavier (C to sell)`);
      } else {
        showToast(`Treasure chest! +${t.gold} gold`);
      }
    }
  }
}

// ---- update ---------------------------------------------------------------
function update(dt) {
  state.time += dt;
  world.update(dt);
  if (state.toastTimer > 0) state.toastTimer -= dt;
  if (state.shake > 0) state.shake -= dt;

  if (state.screen === 'title') {
    // The title screen sails itself: a slow drift across the charted sea.
    player.heading += Math.sin(state.time * 0.3) * 0.1 * dt;
    player.speed = 60;
    player.move(dt);
    return;
  }
  if (state.screen !== 'playing') return;

  // The captain is going down: let the sink play out, then show defeat.
  if (player.sinking) {
    if (!state.defeatSounded) { state.defeatSounded = true; sounds.defeat(); }
    player.sinkTimer -= dt;
    if (player.sinkTimer <= 0) state.screen = 'defeat';
    return;
  }

  // Short-handed warning: once, when the crew first drops to six or fewer.
  // It re-arms only once the crew is healthy again (above 8), so the toast
  // doesn't fire on every hit while the crew yo-yos around six.
  if (player.crew <= 6 && !state.lowCrewWarned) {
    state.lowCrewWarned = true;
    showToast('Short-handed! Turning and loading are slower.');
  } else if (player.crew > 8) {
    state.lowCrewWarned = false;
  }

  const windHelp = world.wind.help(player.heading);
  player.steerPlayer(dt, input, windHelp);
  if (player.fireTimer > 0) player.fireTimer -= dt;
  if (world.collideIslands(player)) { player.damage(2); sounds.hit(); }

  if (input.wasPressed(' ')) firePlayerCannon();
  if (input.mouse.down && player.fireTimer <= 0) firePlayerCannon();
  input.consumeClick();

  for (const e of enemies) {
    if (e.sinking) { e.sinkTimer -= dt; continue; }
    e.steerEnemy(dt, player, rng);
    e.fireTimer -= dt;
    // A retreating enemy runs, it doesn't shoot: firing while breaking off
    // would make the retreat read as a fake-out.
    if (e.retreatTimer <= 0 && e.wantsToFire(player) && e.fireTimer <= 0) {
      // Galleons rake with a wide 5-ball spread; others fire tight volleys.
      const count = e.kind === 'galleon' ? 5 : 2;
      const spread = e.kind === 'galleon' ? 0.17 : 0.09;
      balls.fire(e.x, e.y, e.aimAt(player), count, false, spread);
      e.fireTimer = e.fireEvery * (0.8 + Math.random() * 0.4);
      sounds.cannon();
    }
    // Sloops ram: close in and strike the hull, then bounce off to re-approach.
    if (e.kind === 'sloop' && !player.sinking) {
      const d = Math.hypot(player.x - e.x, player.y - e.y);
      if (d < 46 && e.ramCooldown <= 0) {
        e.ramCooldown = 2.5;
        player.damage(8);
        world.particles.burst(player.x, player.y, '#ffb347', 12, 150);
        state.shake = 0.3;
        sounds.hit();
        e.x += ((e.x - player.x) / d) * 30;
        e.y += ((e.y - player.y) / d) * 30;
      }
    }
    if (e.ramCooldown > 0) e.ramCooldown -= dt;
    if (world.collideIslands(e)) e.damage(1);
  }
  enemies = enemies.filter((e) => !(e.sinking && e.sinkTimer <= 0));

  balls.update(dt, [player, ...enemies], world, onBallHit);
  collectTreasure();

  // The score win is reachable mid-wave: hit the mark and the sea surrenders.
  if (state.score >= CONFIG.winScore) {
    state.winReason = 'score';
    state.screen = 'victory';
    sounds.fanfare();
    return;
  }

  // Wave cleared: the next one sails in; clear the last for the win.
  // waveLeft is counted before the branch so startWave's own count survives.
  const alive = enemies.filter((e) => e.alive).length;
  state.waveLeft = alive;
  state.clearing = alive === 0 && balls.list.length > 0;
  // No foemen left: hurry the last balls along so the next wave doesn't
  // keep the player waiting on an empty sea.
  if (alive === 0) for (const b of balls.list) b.life = Math.min(b.life, 0.3);
  if (alive === 0 && balls.list.length === 0) {
    if (state.wave >= CONFIG.waves.length) {
      state.winReason = 'waves';
      state.screen = 'victory';
      sounds.fanfare();
    } else {
      const bonus = 100 * state.wave;
      state.score += bonus;
      state.wave++;
      // Silent start: one combined toast instead of two clobbering each other.
      startWave(state.wave, true);
      const guns = state.wave === CONFIG.ship.broadsideLateWave ? ' Reinforced guns: 4 per volley!' : '';
      showToast(`Wave cleared! +${bonus} bonus — wave ${state.wave} approaches${guns}`);
    }
  }
}

// ---- render ---------------------------------------------------------------
function render() {
  const ctx = renderer.ctx;
  // Camera follows the player, clamped to the world; a heavy hit shakes it.
  // Shake is applied before the clamp so the view never leaves the chart.
  let shakeX = 0, shakeY = 0;
  if (state.shake > 0) {
    const amp = 10 * (state.shake / 0.3);
    shakeX = (Math.random() - 0.5) * amp;
    shakeY = (Math.random() - 0.5) * amp;
  }
  cam.x = Math.max(0, Math.min(CONFIG.world.width - CONFIG.view.width, player.x - CONFIG.view.width / 2 + shakeX));
  cam.y = Math.max(0, Math.min(CONFIG.world.height - CONFIG.view.height, player.y - CONFIG.view.height / 2 + shakeY));

  renderer.clear();
  renderer.drawSea(cam, state.time, world.wind.angle);
  renderer.drawIslands(cam, world.islands);
  renderer.drawTreasures(cam, world.treasures, state.time);
  for (const e of enemies) renderer.drawShip(cam, e);
  renderer.drawShip(cam, player);
  renderer.drawCannonballs(cam, balls.list);
  renderer.drawParticles(cam, world.particles);

  if (state.screen === 'playing' || state.screen === 'paused') {
    const aim = aimAngle();
    renderer.drawAimArc(cam, player, aim, aimArcPoints(player, aim));
  }

  // The HUD belongs to live play: title, victory and defeat get a clean sea.
  if (state.screen === 'playing' || state.screen === 'paused') {
    renderer.drawTopBar(state);
    renderer.drawHullBar(player);
    renderer.drawWindCompass(world.wind, player.heading, 12, 126);
    renderer.drawCrewPanel(player, state);
    renderer.drawMinimap(world, player, enemies, cam);
  }
  if (state.toastTimer > 0) renderer.drawToast(state.toast, Math.min(1, state.toastTimer));

  if (state.screen === 'title') {
    renderer.drawCenter('BLACK TIDE', [
      'A pirate captain\'s game of wind, cannon and gold.',
      'Sail with W/S, steer with A/D, aim with the mouse —',
      'fire with click or Space. Salvage crates pay gold but weigh',
      'you down — sell them with C. Rum (E) mends the hull.',
      'Sink the waves, take the treasure, mind the wind.',
      '',
      'Press Enter or click to set sail',
    ]);
  } else if (state.screen === 'paused') {
    renderer.drawCenter('BECALMED', ['Paused — press P to sail on.'], '#f6ead0');
  } else if (state.screen === 'victory') {
    const reason = state.winReason === 'score'
      ? `The ${CONFIG.winScore}-point mark is yours — the sea surrenders.`
      : 'Every wave is sunk — the sea is yours, Captain.';
    renderer.drawCenter('PIRATE LEGEND!', [
      reason,
      `Score ${state.score}  ·  Gold ${state.gold}  ·  Ships sunk ${state.sunk}`,
      'Press R to sail again.',
    ]);
  } else if (state.screen === 'defeat') {
    renderer.drawCenter('SUNK!', [
      `Score ${state.score}  ·  Gold ${state.gold}  ·  Ships sunk ${state.sunk}`,
      'The tide takes another captain. Press R to try again.',
    ], '#ff6b5e');
  }

  // Small footer for the demo scenes so a screenshot says what it is.
  if (demo.scene) {
    ctx.save();
    ctx.fillStyle = 'rgba(246,234,208,0.55)';
    ctx.font = '12px Georgia, serif';
    ctx.textAlign = 'left'; ctx.textBaseline = 'bottom';
    ctx.fillText(`Black Tide · ${demo.scene} scene · seed ${demo.seed}`, 12, CONFIG.view.height - 8);
    ctx.restore();
  }
}

// ---- main loop ------------------------------------------------------------
let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;

  if (input.wasPressed('enter')) {
    if (state.screen === 'title' || state.screen === 'victory' || state.screen === 'defeat') startGame();
  }
  if (input.wasPressed('p')) {
    if (state.screen === 'playing') state.screen = 'paused';
    else if (state.screen === 'paused') state.screen = 'playing';
  }
  if (input.wasPressed('r')) {
    if (state.screen !== 'title') startGame();
  }
  if (input.wasPressed('m')) sounds.toggleMute();
  if (state.screen === 'title' && input.consumeClick()) startGame();
  if (state.screen === 'playing') {
    // Sell the cargo: each crate pays out, and the ship sails light again.
    if (input.wasPressed('c') && player.cargo > 0) {
      const payout = player.cargo * CONFIG.treasure.crateSell;
      state.gold += payout;
      showToast(`Sold ${player.cargo} crates for +${payout} gold — sailing light!`);
      player.cargo = 0;
      sounds.coin();
    }
    // Drink a barrel of rum: mends the hull, costs one barrel.
    if (input.wasPressed('e') && state.rum > 0 && player.hull < player.maxHull) {
      state.rum--;
      player.hull = Math.min(player.maxHull, player.hull + CONFIG.treasure.drinkHeal);
      showToast(`Rum! Hull +${CONFIG.treasure.drinkHeal}.`);
      sounds.splash();
    }
  }

  if (!frozen) update(dt);
  render();
  input.endFrame();
  requestAnimationFrame(frame);
}

const demoFleet = applyDemoScene({ state, world, player, demo, startGame });
if (demoFleet) enemies = demoFleet.enemies;
if (demo.autostart && state.screen === 'title') startGame();

// A frozen demo scene: settle it with fixed steps, fire fresh volleys so
// cannonballs are caught mid-flight, then hold it still for the screenshot.
let frozen = false;
if (demo.freeze) {
  // The defeat scene needs longer to let the sink animation play out.
  const settleSteps = demo.scene === 'defeat' ? 110 : 20;
  for (let i = 0; i < settleSteps; i++) update(1 / 60);
  if (demo.scene === 'battle') {
    balls.fire(player.x, player.y, aimAngle(), playerBroadside(), true);
    // Mirror the live firing logic so the shot shows the real volleys.
    for (const e of enemies) {
      if (!e.alive) continue;
      const count = e.kind === 'galleon' ? 5 : 2;
      const spread = e.kind === 'galleon' ? 0.17 : 0.09;
      balls.fire(e.x, e.y, e.aimAt(player), count, false, spread);
    }
    for (let i = 0; i < 15; i++) update(1 / 60);
  }
  frozen = true;
}
requestAnimationFrame(frame);
