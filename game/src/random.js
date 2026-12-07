// Starlight Survey — random.js
// One job: deterministic seeded randomness, so a seed always builds the
// same sector (screenshots, replays and the ?seed= parameter all agree).

// Mulberry32: small, fast, good enough for a starfield.
export function makeRng(seed) {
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

export function pick(rng, arr) {
  return arr[Math.floor(rng() * arr.length)];
}

// A field of stars in world space, in three parallax layers (0 = far, 2 = near).
export function buildStarfield(seed, worldW, worldH) {
  const rng = makeRng(seed * 7919 + 13);
  const stars = [];
  const counts = [170, 120, 70];
  for (let layer = 0; layer < 3; layer++) {
    for (let i = 0; i < counts[layer]; i++) {
      stars.push({
        x: rng() * worldW,
        y: rng() * worldH,
        layer,
        r: 0.6 + rng() * (layer === 2 ? 1.7 : 1.0),
        tw: rng() * Math.PI * 2,
        warm: rng() < 0.22,
      });
    }
  }
  return stars;
}

// Soft nebula blobs, drawn once into the background layer.
export function buildNebulae(seed, worldW, worldH) {
  const rng = makeRng(seed * 104729 + 7);
  const palette = ['#1d3a6e', '#3a1d5e', '#0e4a4a', '#5e1d3a', '#1d4a2e'];
  const blobs = [];
  for (let i = 0; i < 9; i++) {
    blobs.push({
      x: rng() * worldW,
      y: rng() * worldH,
      r: range(rng, 260, 620),
      color: pick(rng, palette),
      alpha: range(rng, 0.10, 0.20),
    });
  }
  return blobs;
}
