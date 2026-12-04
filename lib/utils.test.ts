import { expect, test } from "vitest";
import { safeNext } from "./utils";

test("safeNext keeps local paths, blocks open redirects", () => {
  expect(safeNext("/g/abc?tab=chat")).toBe("/g/abc?tab=chat");
  for (const bad of ["//evil.com", "/\\evil.com", "https://evil.com", undefined, ["/a"]]) {
    expect(safeNext(bad)).toBe("/groups");
  }
});
