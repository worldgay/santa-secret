"use client";

import { useEffect, useRef } from "react";

// ponytail: fixed bulb count covers headers up to 120 * 22px = 2640px wide; overflow clips the rest.
const COUNT = 120;

/**
 * Header garland (Blender-rendered wire and bulbs). Scrolling pushes the bulbs, a damped spring
 * swings them back to rest; the loop runs only while they move. Static under reduced motion.
 */
export function Garland() {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = ref.current?.parentElement; // header: garland bulbs and hanging baubles both read --swing
    if (!el || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let angle = 0;
    let speed = 0;
    let lastY = window.scrollY;
    let raf = 0;
    const step = () => {
      speed += -angle * 0.05 - speed * 0.06; // spring back + air drag, per frame
      angle = Math.max(-22, Math.min(22, angle + speed));
      const moving = Math.abs(angle) > 0.05 || Math.abs(speed) > 0.05;
      el.style.setProperty("--swing", moving ? `${angle.toFixed(2)}deg` : "0deg");
      raf = moving ? requestAnimationFrame(step) : 0;
    };
    const onScroll = () => {
      const dy = window.scrollY - lastY;
      lastY = window.scrollY;
      speed += Math.max(-3, Math.min(3, dy * 0.06));
      if (!raf) raf = requestAnimationFrame(step);
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      cancelAnimationFrame(raf);
    };
  }, []);

  return (
    <div ref={ref} aria-hidden className="garland">
      {Array.from({ length: COUNT }, (_, i) => <i key={i} />)}
    </div>
  );
}
