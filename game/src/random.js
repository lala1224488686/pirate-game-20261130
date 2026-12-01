// Seeded randomness (mulberry32) so demo scenes and replays are reproducible,
// plus the URL demo parameters the screenshot scenes use.
export function mulberry32(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function range(rng, min, max) {
  return min + rng() * (max - min);
}

export function pick(rng, items) {
  return items[Math.floor(rng() * items.length)];
}

// ?seed=7&scene=battle — scene is one of title | battle | treasure | victory.
export function demoParams() {
  const q = new URLSearchParams(window.location.search);
  const seed = Number.parseInt(q.get('seed') || '20261130', 10);
  return {
    seed: Number.isFinite(seed) ? seed : 20261130,
    scene: q.get('scene') || '',
    autostart: q.get('autostart') === '1',
    // freeze=1 settles the scene with a few fixed steps, then holds it still
    // so a screenshot is deterministic instead of a mid-sail snapshot.
    freeze: q.get('freeze') === '1',
  };
}
