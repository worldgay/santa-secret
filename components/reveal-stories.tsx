"use client";

import { Gift, RotateCcw, Sparkles, Volume2, VolumeX } from "lucide-react";
import { type ReactNode, useCallback, useEffect, useRef, useState } from "react";
import { Avatar } from "@/components/avatar";
import { useT } from "@/components/i18n";
import { ThanksCard } from "@/components/thanks";
import { CLASHES, playAnimeScore } from "@/lib/anime-score";
import { cn } from "@/lib/utils";

export type Pair = {
  giver_name: string;
  giver_avatar: string | null;
  receiver_name: string;
  receiver_avatar: string | null;
  thanks: string | null;
  photo_url: string | null;
};

const COLORS = ["#d42a2f", "#f5c542", "#2e9e5b", "#ffffff", "#ff8fa3"];
const SPARKS = ["#ff2a3d", "#ff7a1a", "#3d7bff", "#7fd4ff", "#ffffff", "#c58bff"];
const reduced = () => typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

type Bit = { x: number; y: number; vx: number; vy: number; r: number; vr: number; s: number; c: string; round: boolean; life: number };

type Fx = { cv: HTMLCanvasElement | null; bits: Bit[]; raf: number };

// one animation frame for all live pieces; reschedules itself while any are left
function step(fx: Fx) {
  const cv = fx.cv;
  const ctx = cv?.getContext("2d");
  if (!cv || !ctx) return void (fx.raf = 0);
  ctx.clearRect(0, 0, cv.width, cv.height);
  const d = devicePixelRatio;
  fx.bits = fx.bits.filter((b) => b.life > 0 && b.y < cv.height + 40);
  for (const b of fx.bits) {
    b.vy += 0.18 * d;
    b.vx *= 0.985;
    b.vy *= 0.985;
    b.x += b.vx;
    b.y += b.vy;
    b.r += b.vr;
    b.life -= 1;
    ctx.save();
    ctx.globalAlpha = Math.min(1, b.life / 40);
    ctx.translate(b.x, b.y);
    ctx.rotate(b.r);
    ctx.fillStyle = b.c;
    if (b.round) {
      ctx.beginPath();
      ctx.arc(0, 0, b.s / 2, 0, Math.PI * 2);
      ctx.fill();
    } else ctx.fillRect(-b.s / 2, -b.s / 4, b.s, b.s / 2 + Math.abs(Math.sin(b.r)) * b.s * 0.6);
    ctx.restore();
  }
  fx.raf = fx.bits.length ? requestAnimationFrame(() => step(fx)) : 0;
}

/** Canvas confetti: burst(x, y, n) throws n pieces from a point (0..1 of the stage). */
function useConfetti() {
  const ref = useRef<HTMLCanvasElement>(null);
  const fx = useRef<Fx>({ cv: null, bits: [], raf: 0 });

  const burst = useCallback((px: number, py: number, n = 120, power = 1, colors = COLORS) => {
    const cv = ref.current;
    if (!cv || reduced()) return;
    const f = fx.current;
    const d = devicePixelRatio;
    if (!f.bits.length) {
      cv.width = cv.clientWidth * d;
      cv.height = cv.clientHeight * d;
    }
    f.cv = cv;
    for (let k = 0; k < n; k++) {
      const a = Math.random() * Math.PI * 2;
      const v = (3 + Math.random() * 9) * power * d;
      f.bits.push({
        x: px * cv.width,
        y: py * cv.height,
        vx: Math.cos(a) * v,
        vy: Math.sin(a) * v - 5 * d * power,
        r: Math.random() * 6,
        vr: (Math.random() - 0.5) * 0.4,
        s: (5 + Math.random() * 7) * d,
        c: colors[k % colors.length],
        round: Math.random() < 0.3,
        life: 140 + Math.random() * 80,
      });
    }
    if (!f.raf) f.raf = requestAnimationFrame(() => step(f));
  }, []);

  useEffect(() => {
    const f = fx.current;
    return () => cancelAnimationFrame(f.raf);
  }, []);
  return { ref, burst };
}

/**
 * Gift-day reveal. Intro, a 3-2-1 countdown, then one pair per slide: a gift box drops, shakes and
 * bursts open, the Santa rises out of it, the receiver slides in and their thank-you photo falls
 * into place. Ends with a fireworks finale. Tap right (or →) for next, left (or ←) for back.
 */
export function RevealStories({ pairs }: { pairs: Pair[] }) {
  const t = useT().reveal;
  const last = pairs.length + 1; // 0 intro, 1..n pairs, n+1 finale
  const [i, setI] = useState(0);
  const [count, setCount] = useState(0); // 3..1 while counting down
  const [anime, setAnime] = useState(false); // battle-style reveal
  const [sound, setSound] = useState(true);
  const audio = useRef<AudioContext | null>(null);
  const { ref, burst } = useConfetti();
  // the score can only start after a tap, so the context is created on the start button
  const start = useCallback(() => {
    if (anime && !audio.current && typeof AudioContext !== "undefined") audio.current = new AudioContext();
    void audio.current?.resume();
    setCount(3);
  }, [anime]);
  const onPair = i >= 1 && i <= pairs.length;

  // one score per pair; muting stops it, the next pair starts a fresh one
  useEffect(() => {
    if (!onPair || !anime || !sound || !audio.current) return;
    return playAnimeScore(audio.current);
  }, [i, onPair, anime, sound]);
  const go = useCallback((d: number) => setI((v) => Math.min(last, Math.max(0, v + d))), [last]);

  // countdown, then the first pair
  useEffect(() => {
    if (!count) return;
    const id = setTimeout(() => (count === 1 ? (setCount(0), setI(1)) : setCount(count - 1)), 750);
    return () => clearTimeout(id);
  }, [count]);

  // fire confetti on the beats of each slide's choreography
  useEffect(() => {
    const ids: ReturnType<typeof setTimeout>[] = [];
    const at = (ms: number, f: () => void) => ids.push(setTimeout(f, ms));
    const pair = i >= 1 && i <= pairs.length ? pairs[i - 1] : null;
    if (pair && anime) {
      at(1250, () => burst(0.5, 0.5, 260, 1.6, SPARKS)); // impact
      CLASHES.forEach((s, k) => at(s * 1000, () => burst(0.5, [0.42, 0.34, 0.5, 0.42][k], 30 + k * 12, 0.7, SPARKS)));
      at(4500, () => burst(0.5, 0.45, 70, 0.9, ["#c58bff", "#7fd4ff", "#ffffff"])); // the territory
      at(6200, () => burst(0.5, 0.5, 300, 1.8, SPARKS)); // it shatters
      at(6950, () => burst(0.25, 0.22, 90, 0.7, SPARKS)); // the Santa revealed
      if (pair.thanks || pair.photo_url) at(7700, () => burst(0.5, 0.5, 60, 0.6, SPARKS));
    } else if (pair) {
      at(950, () => burst(0.5, 0.42, 160, 1.1));
      if (pair.thanks || pair.photo_url) at(2900, () => burst(0.5, 0.72, 70, 0.7));
    }
    if (i === last) {
      [0, 450, 900, 1400, 1900, 2500].forEach((ms, k) =>
        at(ms, () => burst(0.2 + ((k * 0.37) % 0.6), 0.2 + ((k * 0.23) % 0.3), 110, 0.9)),
      );
    }
    return () => ids.forEach(clearTimeout);
  }, [i, pairs, last, burst, anime]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (count) return;
      if (e.key === "ArrowRight") {
        if (i === 0) start();
        else go(1);
      }
      if (e.key === "ArrowLeft") go(-1);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [i, count, go, start]);

  const pair = i >= 1 && i <= pairs.length ? pairs[i - 1] : null;
  const said = !!(pair && (pair.thanks || pair.photo_url));

  return (
    <section
      aria-roledescription="carousel"
      aria-label={t.title}
      className={cn("reveal-stage relative mx-auto flex aspect-[9/16] max-h-[calc(100dvh-13rem)] min-h-[34rem] w-full max-w-sm flex-col overflow-clip rounded-3xl p-5 text-white shadow-2xl", anime && "reveal-anime")}
    >
      <div aria-hidden className="snow opacity-60" />
      {!anime && <div aria-hidden key={`rays-${i}`} className={cn("reveal-rays", pair && "reveal-rays-on")} />}
      <canvas ref={ref} aria-hidden className={cn("pointer-events-none absolute inset-0 size-full", anime ? "z-[15]" : "z-[5]")} />
      {anime && pair && (
        <button
          type="button"
          aria-label={sound ? t.soundOff : t.soundOn}
          aria-pressed={!sound}
          onClick={() => setSound((v) => !v)}
          className="absolute right-4 top-8 z-30 grid size-9 place-items-center rounded-full bg-black/40 text-white transition-transform active:scale-[0.92]"
        >
          {sound ? <Volume2 aria-hidden className="size-4" /> : <VolumeX aria-hidden className="size-4" />}
        </button>
      )}

      <div aria-hidden className="relative z-20 flex gap-1">
        {Array.from({ length: last + 1 }, (_, k) => (
          <span key={k} className={cn("h-1 flex-1 rounded-full transition-colors duration-300", k <= i ? "bg-white" : "bg-white/25")} />
        ))}
      </div>

      <div key={`${i}-${count}`} aria-live="polite" className="relative z-10 flex flex-1 flex-col items-center justify-center gap-4 pt-3 text-center">
        {i === 0 && !count && (
          <div className="story-in space-y-4">
            <Sparkles aria-hidden className="reveal-twinkle mx-auto size-10 text-gold" />
            <h2 className="font-heading text-4xl font-bold leading-tight">{t.title}</h2>
            <p className="text-white/80">{t.pairs(pairs.length)}</p>
            <div role="radiogroup" aria-label={t.style} className="relative z-30 mx-auto flex w-fit rounded-full bg-white/10 p-1 text-sm font-bold">
              {[false, true].map((a) => (
                <button
                  key={String(a)}
                  type="button"
                  role="radio"
                  aria-checked={anime === a}
                  onClick={() => setAnime(a)}
                  className={cn("h-9 rounded-full px-4 transition-colors", anime === a ? "bg-white text-neutral-900" : "text-white/80")}
                >
                  {a ? t.styleAnime : t.styleClassic}
                </button>
              ))}
            </div>
            <button
              type="button"
              onClick={start}
              className="relative z-30 mx-auto mt-4 flex h-12 items-center gap-2 rounded-full bg-gold px-7 font-bold text-neutral-900 shadow-lg transition-transform active:scale-[0.96]"
            >
              <Gift aria-hidden className="size-5" />
              {t.start}
            </button>
          </div>
        )}

        {count > 0 && (
          <div className="space-y-2">
            <p className="text-white/70">{t.ready}</p>
            <p className="reveal-count font-heading text-8xl font-bold text-gold">{count}</p>
          </div>
        )}

        {pair && anime && <AnimePair pair={pair} said={said} t={t} />}

        {pair && !anime && (
          <>
            {/* the box: drops, shakes, the lid flies off and it bursts */}
            <div aria-hidden className="reveal-box pointer-events-none absolute left-1/2 top-[42%] -translate-x-1/2 -translate-y-1/2">
              <div className="reveal-lid" />
              <div className="reveal-body" />
            </div>

            <div className={cn("flex w-full flex-col items-center", said ? "gap-2" : "gap-4")}>
              <div className="reveal-rise flex flex-col items-center gap-1.5">
                <p className="text-xs font-bold uppercase tracking-widest text-gold">{t.santa}</p>
                <div className="reveal-halo rounded-full">
                  <Avatar name={pair.giver_name} url={pair.giver_avatar} size={said ? 60 : 96} />
                </div>
                <p className={cn("max-w-full truncate font-heading font-bold", said ? "text-xl" : "text-2xl")}>{pair.giver_name}</p>
              </div>
              <p className="reveal-gives flex items-center gap-2 text-sm text-white/85">
                <span className="reveal-line" />
                <Gift aria-hidden className="size-4 text-gold" />
                {t.gives}
                <span className="reveal-line" />
              </p>
              <div className="reveal-receiver flex items-center gap-3">
                <Avatar name={pair.receiver_name} url={pair.receiver_avatar} size={said ? 44 : 72} />
                <p className="max-w-[12rem] truncate font-heading text-xl font-bold">{pair.receiver_name}</p>
              </div>
              {said && (
                <div className="reveal-thanks w-full pt-1">
                  <p className="mb-3 text-xs font-bold uppercase tracking-widest text-white/70">{t.thanksFrom}</p>
                  <ThanksCard text={pair.thanks} photo={pair.photo_url} className="max-w-40" />
                </div>
              )}
            </div>
          </>
        )}

        {i === last && (
          <div className="story-in w-full space-y-4">
            <h2 className="reveal-count font-heading text-3xl font-bold leading-tight">{t.thanks}</h2>
            <ul className="max-h-[45vh] space-y-1.5 overflow-y-auto text-sm">
              {pairs.map((p, k) => (
                <li key={k} className="story-in flex items-center justify-center gap-2" style={{ animationDelay: `${300 + k * 90}ms` }}>
                  {p.photo_url && (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={p.photo_url} alt="" className="size-7 rounded object-cover" />
                  )}
                  <span className="truncate font-semibold">{p.giver_name}</span>
                  <Gift aria-hidden className="size-3.5 shrink-0 text-gold" />
                  <span className="truncate font-semibold">{p.receiver_name}</span>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>

      {i === last && (
        <button
          type="button"
          onClick={() => setI(0)}
          className="relative z-30 mx-auto flex h-11 items-center gap-2 rounded-full bg-white px-5 text-sm font-bold text-neutral-900 transition-transform active:scale-[0.96]"
        >
          <RotateCcw aria-hidden className="size-4" />
          {t.again}
        </button>
      )}

      {/* Tap zones: left third goes back, the rest goes forward (story convention). */}
      {i > 0 && (
        <button type="button" aria-label={t.prev} onClick={() => go(-1)} className="absolute inset-y-0 left-0 z-10 w-1/3 focus-visible:outline-2 focus-visible:outline-offset-[-4px] focus-visible:outline-white" />
      )}
      {i > 0 && i < last && (
        <button type="button" aria-label={t.next} onClick={() => go(1)} className="absolute inset-y-0 right-0 z-10 w-2/3 focus-visible:outline-2 focus-visible:outline-offset-[-4px] focus-visible:outline-white" />
      )}
      <p className="sr-only">{`${i + 1} / ${last + 1}`}</p>
    </section>
  );
}

// Jagged bolt from (x, y0) to the centre line; deterministic so server and client agree.
function bolt(y0: number, y1: number, seed: number) {
  const pts: string[] = [];
  const steps = 9;
  for (let k = 0; k <= steps; k++) {
    const y = y0 + ((y1 - y0) * k) / steps;
    const x = k === 0 || k === steps ? 50 : 50 + Math.sin(seed * 12.9898 + k * 78.233) * (14 - k);
    pts.push(`${x.toFixed(1)},${y.toFixed(1)}`);
  }
  return pts.join(" ");
}
const BOLT_RED = bolt(0, 89, 1);
const BOLT_RED_2 = bolt(0, 89, 7);
const BOLT_BLUE = bolt(178, 89, 3);
const BOLT_BLUE_2 = bolt(178, 89, 11);
// cracks from the impact point
const CRACKS = Array.from({ length: 9 }, (_, k) => {
  const a = (k / 9) * Math.PI * 2 + 0.3;
  let x = 50, y = 89;
  const pts = [`${x},${y}`];
  for (let j = 1; j <= 4; j++) {
    const r = j * 14;
    x = 50 + Math.cos(a + Math.sin(k * 3 + j) * 0.25) * r;
    y = 89 + Math.sin(a + Math.sin(k * 3 + j) * 0.25) * r * 1.4;
    pts.push(`${x.toFixed(1)},${y.toFixed(1)}`);
  }
  return pts.join(" ");
});

// A fighter's silhouette facing right (100x100): thick strokes, a scarf in its colour, and a head
// that is the receiver's avatar or, for the Santa, a "?" until the reveal.
function Fighter({ color, head, flip }: { color: string; head: ReactNode; flip?: boolean }) {
  return (
    <div className="relative size-full" style={flip ? { scale: "-1 1" } : undefined}>
      <svg viewBox="0 0 100 100" className="size-full overflow-visible" style={{ filter: `drop-shadow(0 0 3px ${color}) drop-shadow(0 0 12px ${color})` }}>
        <path d="M38 26 Q 18 18 2 30 Q 16 28 12 40 Q 24 30 36 34 Z" fill={color} />
        <g fill="none" stroke="#050508" strokeWidth={9} strokeLinecap="round" strokeLinejoin="round">
          <path d="M40 27 L36 54" />
          <path d="M39 31 L58 33 L82 27" />
          <path d="M38 31 L26 40 L22 30" />
          <path d="M36 54 L54 66 L60 90" />
          <path d="M36 54 L24 72 L8 84" />
        </g>
      </svg>
      <div className="absolute left-[40%] top-[17%] -translate-1/2" style={flip ? { scale: "-1 1" } : undefined}>{head}</div>
    </div>
  );
}

function SantaHead({ size }: { size: number }) {
  return (
    <div className="grid place-items-center rounded-full bg-[#050508] font-heading font-black text-[#ff2a3d] ring-2 ring-[#ff2a3d]" style={{ width: size, height: size, fontSize: size * 0.6 }}>
      ?
    </div>
  );
}

const RING = Array.from({ length: 16 }, (_, k) => (k / 16) * Math.PI * 2);
const CLASH_TOP = [43, 38, 49, 42];
const HIT_TOP = [24, 60, 26, 62];

/**
 * Battle-style pair, about 8 s: speed strokes cut in on black; a manga close-up of the receiver
 * asks "who is your Santa?"; red and blue bolts meet in an impact frame; the hidden Santa and the
 * receiver fight, four clashes; the Santa opens its territory, an eternal-winter void with spinning
 * rings; it shatters into the split result: red half with the revealed Santa, blue half with the
 * receiver, then the thank-you photo.
 */
function AnimePair({ pair, said, t }: { pair: Pair; said: boolean; t: ReturnType<typeof useT>["reveal"] }) {
  // the result mounts late so its own CSS delays count from here (at once with reduced motion)
  const [late, setLate] = useState(() => window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  useEffect(() => {
    if (late) return;
    const id = setTimeout(() => setLate(true), 5000);
    return () => clearTimeout(id);
  }, [late]);

  const santa = (size: number) => <Fighter color="#ff2a3d" head={<SantaHead size={size} />} />;
  const receiver = <Fighter flip color="#3d7bff" head={<Avatar name={pair.receiver_name} url={pair.receiver_avatar} size={34} />} />;

  return (
    <div className="an-scene absolute -inset-x-5 -bottom-5 -top-10 overflow-clip text-left">
      {late && (
        <>
          {/* the result, split on the diagonal */}
          <div className="an-panel an-top">
            <div className="an-aura an-aura-red" />
            <div className="an-tone" />
            <div className="an-who absolute left-6 top-[13%] flex flex-col items-start gap-1.5">
              <p className="an-kicker text-[#ff5a66]">{t.santa}</p>
              <div className="an-silhouette rounded-full ring-4 ring-[#ff2a3d]">
                <Avatar name={pair.giver_name} url={pair.giver_avatar} size={said ? 64 : 84} />
              </div>
              <p className="an-name an-rgb max-w-[14rem] truncate" data-text={pair.giver_name}>{pair.giver_name}</p>
            </div>
          </div>
          <div className="an-panel an-bottom">
            <div className="an-aura an-aura-blue" />
            <div className="an-tone" />
            <div className="an-who absolute bottom-[10%] right-6 flex flex-col items-end gap-1.5 text-right">
              <div className="rounded-full ring-4 ring-[#3d7bff]">
                <Avatar name={pair.receiver_name} url={pair.receiver_avatar} size={said ? 56 : 76} />
              </div>
              <p className="an-name max-w-[14rem] truncate">{pair.receiver_name}</p>
              <p className="an-kicker text-[#7fb0ff]">{t.receiver}</p>
            </div>
          </div>
          <p aria-hidden className={cn("an-vs", said && "an-vs-out")}>VS</p>
          <div aria-hidden className="an-slashes"><i /><i /><i /></div>
          {said && (
            <div className="an-thanks absolute left-1/2 top-[51%] w-36">
              <ThanksCard text={pair.thanks} photo={pair.photo_url} className="max-w-36 [&_figcaption]:line-clamp-2 [&_figcaption]:text-xs" />
            </div>
          )}
        </>
      )}

      {/* the fight: four clashes, each fighter trailed by two afterimages */}
      <div aria-hidden className="an-arena">
        {[2, 1, 0].map((k) => (
          <div key={`r${k}`} className="an-fighter an-f-red" style={{ animationDelay: `${1550 + k * 45}ms`, opacity: 1 - k * 0.38 }}>{santa(34)}</div>
        ))}
        {[2, 1, 0].map((k) => (
          <div key={`b${k}`} className="an-fighter an-f-blue" style={{ animationDelay: `${1550 + k * 45}ms`, opacity: 1 - k * 0.38 }}>{receiver}</div>
        ))}
        {t.hits.map((w, k) => (
          <i key={`c${k}`} className="an-clash" style={{ top: `${CLASH_TOP[k]}%`, animationDelay: `${CLASHES[k] * 1000}ms` }} />
        ))}
        {t.hits.map((w, k) => (
          <b
            key={`h${k}`}
            className="an-hit"
            style={{ top: `${HIT_TOP[k]}%`, [k % 2 ? "right" : "left"]: "7%", rotate: `${k % 2 ? 10 : -12}deg`, animationDelay: `${CLASHES[k] * 1000 + 20}ms` }}
          >
            {w}
          </b>
        ))}
      </div>

      {/* the territory */}
      <div aria-hidden className="an-domain">
        <div className="snow opacity-80" />
        {[3950, 4350, 4750].map((d) => <i key={d} className="an-d-wave" style={{ animationDelay: `${d}ms` }} />)}
        <svg viewBox="-50 -50 100 100" className="an-d-ring">
          <circle r={46} />
          <circle r={37} />
          {RING.map((a, k) => {
            const x = Math.cos(a) * 41.5, y = Math.sin(a) * 41.5;
            return (
              <text key={k} x={x.toFixed(2)} y={(y + 1.6).toFixed(2)} transform={`rotate(${((a * 180) / Math.PI + 90).toFixed(1)} ${x.toFixed(2)} ${y.toFixed(2)})`}>
                {k % 2 ? "✦" : "❄"}
              </text>
            );
          })}
        </svg>
        <div className="an-d-santa">{santa(56)}</div>
        <div className="an-d-title">
          <p className="an-d-kicker">{t.domainKicker}</p>
          <p className="an-d-name">{t.domainName}</p>
        </div>
      </div>

      {/* bolts race to the centre */}
      <svg aria-hidden viewBox="0 0 100 178" preserveAspectRatio="none" className="an-bolts">
        <polyline points={BOLT_RED} className="an-bolt an-bolt-red" />
        <polyline points={BOLT_RED_2} className="an-bolt an-bolt-red an-thin" />
        <polyline points={BOLT_BLUE} className="an-bolt an-bolt-blue" />
        <polyline points={BOLT_BLUE_2} className="an-bolt an-bolt-blue an-thin" />
      </svg>

      {/* manga close-up of the receiver with the question */}
      <div aria-hidden className="an-close">
        <div className="an-close-face">
          <Avatar name={pair.receiver_name} url={pair.receiver_avatar} size={260} />
        </div>
        <div className="an-close-tone" />
        <p className="an-caption">{t.whoIsSanta}</p>
      </div>

      {/* speed strokes on black */}
      <svg aria-hidden viewBox="0 0 100 178" preserveAspectRatio="none" className="an-cutin">
        {[12, 30, 47, 63, 80, 96, 118, 140, 160].map((y, k) => (
          <path key={y} d={`M ${k % 2 ? 110 : -10} ${y} Q 50 ${y + (k % 2 ? -26 : 26)} ${k % 2 ? -10 : 110} ${y + 8}`} style={{ animationDelay: `${k * 25}ms` }} />
        ))}
      </svg>

      {/* impact frames: the first hit, then the territory shattering */}
      {["an-impact-1", "an-impact-2"].map((c) => (
        <div key={c} aria-hidden className={cn("an-impact", c)}>
          <svg viewBox="0 0 100 178" preserveAspectRatio="none" className="size-full">
            {CRACKS.map((p, k) => <polyline key={k} points={p} />)}
          </svg>
        </div>
      ))}

      <p className="sr-only">{`${t.santa}: ${pair.giver_name}. ${t.gives} ${pair.receiver_name}`}</p>
    </div>
  );
}
