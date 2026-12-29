// Lantern Ice Curling Club — shared constants and club lore.
window.LIC = window.LIC || {};
LIC.W = 1280;
LIC.H = 800;
LIC.SHEET = { x: 64, y: 148, w: 1152, h: 468 };
LIC.HOUSE = { x: 1024, y: 400, r: 152 };
LIC.NEAR_HOUSE = { x: 196, y: 400, r: 112 };
LIC.HACK = { x: 168, y: 400 };
LIC.HOG_FAR = 800; // leaves a real guard zone between hog line and house
LIC.HOG_NEAR = 336;
LIC.BACK_LINE = 1188;
LIC.STONE_R = 23;
LIC.ENDS = 4;
LIC.STONES_PER_END = 6; // per team, alternating deliveries
LIC.FRICTION = 58; // px/s^2 on unswept pebble
LIC.SWEPT_FRICTION = 34;
LIC.TEAMS = [
  {
    id: 'teal', name: 'Lantern Teal', short: 'TEAL', skip: 'You · Skip',
    handle: '#0fb5a8', handleDark: '#067a72', glow: 'rgba(45,212,191,0.55)',
    banner: '#0d9488'
  },
  {
    id: 'coral', name: 'Ember Coral', short: 'CORAL', skip: 'Maren Voss',
    handle: '#ff7a59', handleDark: '#c2410c', glow: 'rgba(255,122,89,0.55)',
    banner: '#ea580c'
  }
];
LIC.DIFFICULTY = [
  { id: 'club', label: 'Club Night', skip: 'Pippa Lindqvist', title: 'the friendly club skip',
    aimErr: 0.030, powerErr: 0.055, takeoutBias: 0.35, guardBias: 0.15 },
  { id: 'pro', label: 'League Pro', skip: 'Maren Voss', title: 'the Lantern League skip',
    aimErr: 0.016, powerErr: 0.030, takeoutBias: 0.55, guardBias: 0.25 },
  { id: 'legend', label: 'Grand Slam', skip: 'Solveig “Lantern” Brandt', title: 'the undefeated house legend',
    aimErr: 0.008, powerErr: 0.016, takeoutBias: 0.72, guardBias: 0.35 }
];
LIC.BANNERS = ['LANTERN ICE CLUB', 'POLAR PEARL TEA', 'NORTHWIND SKATES',
  'FROST & FABLE', 'EMBERLINE RAIL', 'BUTTON & BROOM Co.'];
LIC.TIPS = [
  'Sweeping makes the stone run farther and straighter.',
  'A guard in front of the house protects a buried shot rock.',
  'The hammer — last stone of the end — is worth guarding jealously.',
  'Curl grows as the stone slows. Aim wide, let the ice bring it home.',
  'Only the team closest to the button scores in an end.',
  'A takeout that rolls behind a guard is the skip’s favourite trick.'
];
// Deterministic PRNG so ?seed= replays and staged screenshots are stable.
LIC.makeRng = function (seed) {
  let a = (seed >>> 0) || 1;
  return function () {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
};
LIC.clamp = function (v, lo, hi) { return v < lo ? lo : (v > hi ? hi : v); };
LIC.dist = function (ax, ay, bx, by) { const dx = ax - bx, dy = ay - by; return Math.sqrt(dx * dx + dy * dy); };
