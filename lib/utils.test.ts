import { expect, test } from "vitest";
import { bellEntry, safeNext } from "./utils";

test("safeNext keeps local paths, blocks open redirects", () => {
  expect(safeNext("/g/abc?tab=chat")).toBe("/g/abc?tab=chat");
  for (const bad of ["//evil.com", "/\\evil.com", "https://evil.com", undefined, ["/a"]]) {
    expect(safeNext(bad)).toBe("/groups");
  }
});

test("bellEntry splits a bot message into text and a site path", () => {
  expect(bellEntry("🎅 Жеребьёвка в группе «A &amp; B» прошла!\nУзнайте, кому вы дарите подарок: https://x.app/g/42")).toEqual({
    body: "🎅 Жеребьёвка в группе «A & B» прошла!\nУзнайте, кому вы дарите подарок",
    url: "/g/42",
  });
  expect(bellEntry("⚠️ Ошибка")).toEqual({ body: "⚠️ Ошибка", url: null });
});
