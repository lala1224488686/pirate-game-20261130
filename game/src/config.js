// Black Tide — central tuning: every number the game balances on lives here.
export const CONFIG = {
  view: { width: 1280, height: 720 },
  world: { width: 2600, height: 1600 },

  // Player ship
  ship: {
    maxSpeed: 210, accel: 90, turnRate: 1.9, drag: 0.35,
    hull: 100, crew: 12, cannonRange: 460, cannonCooldown: 0.55,
    broadside: 3, // cannonballs per volley
    broadsideLate: 4, broadsideLateWave: 4, // reinforced guns from wave 4
  },

  // Wind: direction drifts slowly; sailing with it is faster, against it slower.
  wind: { baseSpeed: 60, changeEverySec: 14, maxShift: 0.9 },

  // Enemies, by kind. hp, speed, fire interval, score value.
  enemies: {
    sloop:   { hull: 30,  speed: 150, fireEvery: 2.6, score: 120, gold: 40,  color: '#8a5a2b' },
    brig:    { hull: 60,  speed: 120, fireEvery: 2.0, score: 220, gold: 90,  color: '#6e3f1d' },
    galleon: { hull: 120, speed: 88,  fireEvery: 1.6, score: 400, gold: 180, color: '#4a2c14' },
  },

  // Waves: how many enemies each wave throws at the captain.
  waves: [
    { sloop: 2, brig: 0, galleon: 0 },
    { sloop: 3, brig: 1, galleon: 0 },
    { sloop: 3, brig: 2, galleon: 0 },
    { sloop: 4, brig: 2, galleon: 1 },
    { sloop: 4, brig: 3, galleon: 1 },
  ],
  winScore: 2500,

  treasure: { chestGold: 150, barrelGold: 40, rumHeal: 8, drinkHeal: 15, crateGold: 50, crateSell: 60 },
  cannonball: { speed: 520, damage: 14, enemyDamage: 9, life: 1.4 },

  // Palette: a charted sea — parchment chart lines over deep teal water.
  palette: {
    deep: '#0d3a56', sea: '#14608a', shallow: '#1d7ea6',
    foam: 'rgba(220,245,255,0.55)', chartLine: 'rgba(255,240,200,0.13)',
    sand: '#d9b878', palm: '#2f7d4f', rock: '#5c5a52',
    gold: '#ffd166', hull: '#7a4a21', sail: '#f3e6c8', sailShade: '#d9c49a',
    enemySail: '#7a3b2e', ink: '#1c2733', parchment: '#f6ead0',
  },
};
