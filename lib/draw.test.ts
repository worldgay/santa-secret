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
});
