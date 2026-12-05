// Winter horizon fixed to the bottom of the viewport: two snowy ridges with spruce silhouettes and a
// front drift. Geometry is computed once from a fixed seed, so server and client render the same paths.

const W = 2400; // viewBox width; "slice" keeps the bottom and crops the sides on narrow screens
const H = 200;

function rng(seed: number) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const ridge = (base: number, a: number, f: number, p: number) => (x: number) =>
  base + a * Math.sin(x / f + p) + a * 0.45 * Math.sin(x / (f * 0.37) + p * 2);

function fill(y: (x: number) => number) {
  let d = `M0 ${H}`;
  for (let x = 0; x <= W; x += 24) d += ` L${x} ${y(x).toFixed(1)}`;
  return `${d} L${W} ${H} Z`;
}

const pt = (x: number, yb: number, w: number, h: number) => ([dx, dy]: readonly number[]) =>
  `${(x + dx * w).toFixed(1)} ${(yb + dy * h).toFixed(1)}`;
const mirror = (p: readonly (readonly number[])[]) => p.map(([dx, dy]) => [-dx, dy]);

// Right half of a three-tier spruce as (share of width, share of height); the left half mirrors it.
const SPRUCE = [[0, -1], [0.26, -0.66], [0.15, -0.66], [0.38, -0.36], [0.24, -0.36], [0.5, -0.06], [0.06, -0.06], [0.06, 0.12]];
// Snow resting on it: a cap on the top and a sliver on the upper edge of each lower tier.
const CAP = [[0, -1], [0.12, -0.85], [0.05, -0.82], [0, -0.86], [-0.05, -0.82], [-0.12, -0.85]];
const SLIVERS = [
  [[0.38, -0.36], [0.25, -0.53], [0.25, -0.49], [0.33, -0.39]],
  [[0.5, -0.06], [0.35, -0.24], [0.35, -0.2], [0.45, -0.09]],
];

/** Spruce standing on (x, yb): its silhouette and the snow on its branches. */
function spruce(x: number, yb: number, h: number) {
  const p = pt(x, yb, h * 0.5, h);
  const poly = (q: readonly (readonly number[])[]) => "M" + q.map(p).join(" L") + " Z";
  const tree = poly([...SPRUCE, ...mirror(SPRUCE.slice(1).reverse())]);
  const snow = poly(CAP) + SLIVERS.map((s) => poly(s) + poly(mirror(s))).join("");
  return { tree, snow };
}

function forest(y: (x: number) => number, step: number, min: number, max: number, seed: number) {
  const r = rng(seed);
  let tree = "";
  let snow = "";
  for (let x = r() * step; x < W; x += step * (0.55 + r() * 0.9)) {
    if (r() < 0.18) continue; // clearings
    const t = spruce(x, y(x) + 4, min + r() * (max - min));
    tree += t.tree;
    snow += t.snow;
  }
  return { tree, snow };
}

const far = ridge(118, 10, 260, 0.4);
const near = ridge(160, 8, 330, 2.1);
const drift = ridge(186, 4, 210, 1.2);
const PATHS = {
  farHill: fill(far),
  farTrees: forest(far, 26, 22, 42, 7),
  nearHill: fill(near),
  nearTrees: forest(near, 58, 40, 78, 11),
  drift: fill(drift),
};

export function WinterGround() {
  return (
    <svg
      aria-hidden
      className="winter-ground"
      viewBox={`0 0 ${W} ${H}`}
      preserveAspectRatio="xMidYMax slice"
    >
      <path d={PATHS.farHill} fill="var(--hill-far)" />
      <path d={PATHS.farTrees.tree} fill="var(--fir-far)" />
      <path d={PATHS.farTrees.snow} fill="var(--fir-snow)" opacity="0.7" />
      <path d={PATHS.nearHill} fill="var(--hill-near)" />
      <path d={PATHS.nearTrees.tree} fill="var(--fir-near)" />
      <path d={PATHS.nearTrees.snow} fill="var(--fir-snow)" />
      <path d={PATHS.drift} fill="var(--drift)" />
    </svg>
  );
}
