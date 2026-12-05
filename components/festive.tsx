// Festive motion layer: gifts, candy canes, stars and baubles drifting down behind the content,
// and baubles hanging from the header in the side margins on wide screens. CSS-only motion
// (see .festive-fall and .baubles in globals.css); both are hidden under reduced motion.
import type { CSSProperties, ReactNode } from "react";

const ball = (id: string, c: string) => (
  <radialGradient id={id} cx="0.36" cy="0.32" r="0.75">
    <stop offset="0" style={{ stopColor: "white" }} />
    <stop offset="0.16" style={{ stopColor: `color-mix(in oklch, ${c} 70%, white)` }} />
    <stop offset="0.55" style={{ stopColor: c }} />
    <stop offset="1" style={{ stopColor: `color-mix(in oklch, ${c} 55%, black)` }} />
  </radialGradient>
);

const gift = (body: string) => (
  <>
    <rect x="5" y="13" width="22" height="16" rx="2" style={{ fill: body }} />
    <rect x="3" y="9" width="26" height="6" rx="1.5" style={{ fill: `color-mix(in oklch, ${body} 80%, black)` }} />
    <rect x="14" y="9" width="4" height="20" style={{ fill: "var(--gold)" }} />
    <path d="M16 9c-2-5-8-6-8-2s6 2 8 2zm0 0c2-5 8-6 8-2s-6 2-8 2z" style={{ fill: "var(--gold)" }} />
  </>
);

const CANE = "M19 29V11a5 5 0 0 0-10 0";
const SHAPES: Record<string, ReactNode> = {
  giftRed: gift("var(--primary)"),
  giftGreen: gift("var(--ribbon)"),
  cane: (
    <g fill="none" strokeWidth="5">
      <path d={CANE} strokeLinecap="round" strokeWidth="6.5" style={{ stroke: "oklch(0.82 0.01 286)" }} />
      <path d={CANE} strokeLinecap="round" style={{ stroke: "white" }} />
      <path d={CANE} strokeDasharray="2.6 3.2" style={{ stroke: "var(--primary)" }} />
    </g>
  ),
  star: (
    <path
      d="M16 3l3.8 8.2 8.9 1-6.6 6.1 1.8 8.8L16 22.6l-7.9 4.5 1.8-8.8-6.6-6.1 8.9-1z"
      strokeLinejoin="round"
      style={{ fill: "var(--gold)", stroke: "color-mix(in oklch, var(--gold) 70%, black)" }}
    />
  ),
  ...Object.fromEntries(
    (["Red", "Gold", "Green"] as const).map((c) => [
      `ball${c}`,
      <>
        <circle cx="16" cy="4.5" r="1.6" fill="none" strokeWidth="1" style={{ stroke: "var(--gold)" }} />
        <rect x="13" y="5.5" width="6" height="4" rx="1" style={{ fill: "var(--gold)" }} />
        <circle cx="16" cy="19" r="11" fill={`url(#fx-ball-${c})`} />
      </>,
    ]),
  ),
};

// [shape, left %, size px, fall s, delay s, sideways drift px]; fixed so server and client agree.
const FALL: [string, number, number, number, number, number][] = [
  ["giftRed", 6, 36, 26, -3, 40],
  ["star", 18, 28, 21, -14, -30],
  ["ballGold", 31, 30, 29, -22, 25],
  ["cane", 44, 34, 24, -8, -35],
  ["giftGreen", 57, 34, 31, -19, 30],
  ["ballRed", 70, 34, 23, -1, -25],
  ["star", 83, 26, 27, -11, 35],
  ["cane", 94, 30, 30, -25, -40],
  ["ballGreen", 12, 28, 33, -29, 30],
  ["giftRed", 38, 28, 28, -5, -30],
  ["star", 64, 30, 25, -17, 25],
  ["ballRed", 88, 28, 32, -9, -20],
];

export function FestiveFall() {
  return (
    <div aria-hidden className="festive-fall">
      <svg width="0" height="0" style={{ position: "absolute" }}>
        <defs>
          {ball("fx-ball-Red", "var(--primary)")}
          {ball("fx-ball-Gold", "var(--gold)")}
          {ball("fx-ball-Green", "var(--pine)")}
        </defs>
      </svg>
      {FALL.map(([shape, x, s, d, dl, dx], i) => (
        <i
          key={i}
          className={shape === "star" ? "spin" : "tumble"}
          style={{ "--x": `${x}%`, "--s": `${s}px`, "--d": `${d}s`, "--dl": `${dl}s`, "--dx": `${dx}px` } as CSSProperties}
        >
          <svg viewBox="0 0 32 32">{SHAPES[shape]}</svg>
        </i>
      ))}
    </div>
  );
}

// [side, px from the content column, string length px, colour, sway s, delay s, from width]
const HANG: ["l" | "r", number, number, string, number, number, "" | "xl" | "xxl"][] = [
  ["l", 40, 46, "var(--primary)", 4.2, -1.3, ""],
  ["l", 120, 90, "var(--gold)", 5.1, -3.4, ""],
  ["l", 210, 30, "var(--pine)", 4.6, -0.6, "xl"],
  ["l", 300, 70, "var(--primary)", 5.4, -2.2, "xxl"],
  ["r", 50, 76, "var(--gold)", 4.8, -2.7, ""],
  ["r", 130, 36, "var(--pine)", 4.4, -0.2, ""],
  ["r", 220, 98, "var(--primary)", 5.2, -4.1, "xl"],
  ["r", 310, 52, "var(--gold)", 4.9, -1.8, "xxl"],
];

/** Baubles on strings under the header, in the side margins (lg and up); they sway and swing on scroll. */
export function Baubles() {
  return (
    <div aria-hidden className="baubles">
      {HANG.map(([side, o, len, c, t, dl, from], i) => (
        <i
          key={i}
          className={`${side} ${from}`}
          style={{ "--o": `${o}px`, "--len": `${len}px`, "--c": c, "--t": `${t}s`, "--dl": `${dl}s` } as CSSProperties}
        >
          <b />
        </i>
      ))}
    </div>
  );
}
