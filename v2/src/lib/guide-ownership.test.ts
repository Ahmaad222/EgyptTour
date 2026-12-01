import { expect, it } from "vitest";
import { singleOwnedGuide } from "./guide-ownership";

it("preserves unlinked and single-profile behavior and refuses ambiguous historical ownership", () => {
  expect(singleOwnedGuide([])).toBeNull();
  expect(singleOwnedGuide([{ id: "one" }])).toEqual({ id: "one" });
  expect(() => singleOwnedGuide([{ id: "one" }, { id: "two" }])).toThrow("Management review");
});
