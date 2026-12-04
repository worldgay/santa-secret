export type Exclusion = readonly [string, string];

export type DrawResult =
  | { ok: true; pairs: Record<string, string> } // giver -> receiver
  | { ok: false; stuck: string }; // giver who could not get a receiver

function shuffle<T>(arr: T[], rand: () => number): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/**
 * Secret Santa draw: everyone gives to exactly one and receives from exactly one,
 * nobody gives to themselves, excluded pairs (symmetric) never match.
 * Randomized backtracking over augmenting paths (Kuhn's matching on shuffled
 * input), so it always finds a valid draw when one exists.
 */
export function draw(
  ids: string[],
  exclusions: readonly Exclusion[] = [],
  rand: () => number = Math.random,
): DrawResult {
  const blocked = new Set(exclusions.flatMap(([a, b]) => [`${a}|${b}`, `${b}|${a}`]));
  const givers = shuffle(ids, rand);
  const options = new Map(
    givers.map((g) => [g, shuffle(ids.filter((r) => r !== g && !blocked.has(`${g}|${r}`)), rand)]),
  );
  const giverOf = new Map<string, string>(); // receiver -> giver

  const assign = (g: string, seen: Set<string>): boolean => {
    for (const r of options.get(g)!) {
      if (seen.has(r)) continue;
      seen.add(r);
      const cur = giverOf.get(r);
      if (cur === undefined || assign(cur, seen)) {
        giverOf.set(r, g);
        return true;
      }
    }
    return false;
  };

  for (const g of givers) if (!assign(g, new Set())) return { ok: false, stuck: g };

  const pairs: Record<string, string> = {};
  for (const [r, g] of giverOf) pairs[g] = r;
  return { ok: true, pairs };
}
