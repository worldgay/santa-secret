import { describe, expect, it } from "vitest";
import { draw, type Exclusion } from "./draw";

const people = (n: number) => Array.from({ length: n }, (_, i) => `u${i}`);

function assertValid(ids: string[], pairs: Record<string, string>, ex: Exclusion[] = []) {
  expect(Object.keys(pairs).sort()).toEqual([...ids].sort()); // everyone gives
  expect(Object.values(pairs).sort()).toEqual([...ids].sort()); // everyone receives once
  for (const [g, r] of Object.entries(pairs)) {
    expect(g).not.toBe(r);
    for (const [a, b] of ex) expect([g, r].sort()).not.toEqual([a, b].sort());
  }
}

describe("draw", () => {
  it("gives a valid bijection without self-gifting for 2..30 people", () => {
    for (let n = 2; n <= 30; n++) {
      const ids = people(n);
      const res = draw(ids);
      expect(res.ok).toBe(true);
      if (res.ok) assertValid(ids, res.pairs);
    }
  });

  it("always respects exclusions", () => {
    const ids = people(6);
    const ex: Exclusion[] = [["u0", "u1"], ["u2", "u3"], ["u4", "u5"], ["u0", "u2"]];
    for (let i = 0; i < 300; i++) {
      const res = draw(ids, ex);
      expect(res.ok).toBe(true);
      if (res.ok) assertValid(ids, res.pairs, ex);
    }
  });

  it("finds the only possible draw under tight exclusions", () => {
    // u0 may only give to u3, u1 only to u2 ... backtracking must find it
    const ids = people(4);
    const ex: Exclusion[] = [["u0", "u1"], ["u0", "u2"], ["u1", "u3"]];
    for (let i = 0; i < 100; i++) {
      const res = draw(ids, ex);
      expect(res.ok).toBe(true);
      if (res.ok) assertValid(ids, res.pairs, ex);
    }
  });

  it("reports impossible draws", () => {
    expect(draw(["a", "b"], [["a", "b"]]).ok).toBe(false);
    expect(draw(["a", "b", "c"], [["a", "b"], ["a", "c"]])).toMatchObject({ ok: false });
    expect(draw(["a", "b", "c"], [["a", "b"], ["b", "c"], ["a", "c"]]).ok).toBe(false);
    expect(draw(["a"]).ok).toBe(false);
  });

  it("is random", () => {
    const seen = new Set<string>();
    for (let i = 0; i < 200; i++) {
      const res = draw(people(5));
      if (res.ok) seen.add(JSON.stringify(Object.entries(res.pairs).sort()));
    }
    expect(seen.size).toBeGreaterThan(10);
  });

  it("5000 random groups: valid whenever possible, and only fails when no valid draw exists", () => {
    // seeded generator, so a failure is reproducible
    let seed = 20261206;
    const rand = () => ((seed = (seed * 1103515245 + 12345) & 0x7fffffff) / 0x80000000);
    // independent brute-force check: does any valid draw exist?
    const possible = (ids: string[], ex: Exclusion[]) => {
      const bad = new Set(ex.flatMap(([a, b]) => [`${a}|${b}`, `${b}|${a}`]));
      const used = new Set<string>();
      const go = (i: number): boolean =>
        i === ids.length ||
        ids.some((r) => r !== ids[i] && !used.has(r) && !bad.has(`${ids[i]}|${r}`) && (used.add(r), go(i + 1) || (used.delete(r), false)));
      return go(0);
    };
    let solved = 0;
    for (let run = 0; run < 5000; run++) {
      const ids = people(2 + Math.floor(rand() * 7)); // 2..8 people
      const ex: Exclusion[] = [];
      for (let k = Math.floor(rand() * ids.length * 1.5); k > 0; k--) {
        const a = ids[Math.floor(rand() * ids.length)];
        const b = ids[Math.floor(rand() * ids.length)];
        if (a !== b) ex.push([a, b]);
      }
      const res = draw(ids, ex, rand);
      expect(res.ok).toBe(possible(ids, ex));
      if (res.ok) {
        assertValid(ids, res.pairs, ex);
        solved++;
      } else expect(ids).toContain(res.stuck);
    }
    expect(solved).toBeGreaterThan(2500); // most random groups are solvable, so the check is not vacuous
  });
});
