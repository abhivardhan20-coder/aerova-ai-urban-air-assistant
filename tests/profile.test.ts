import { describe, expect, it } from "vitest";
import {
  defaultProfile,
  isAction,
  isLocation,
  isProfile,
  restore,
} from "@/preferences";
import { DEFAULT_LOCATION } from "@/environment/types";

describe("private household preferences", () => {
  it("accepts the household defaults and rejects a corrupted saved schedule", () => {
    expect(isProfile(defaultProfile)).toBe(true);
    expect(isProfile({ ...defaultProfile, workStart: "25:91" })).toBe(false);
  });
  it("restores valid preferences and survives malformed or old records", () => {
    expect(restore('{"data":', isProfile, defaultProfile)).toBe(defaultProfile);
    expect(restore("null", isProfile, defaultProfile)).toBe(defaultProfile);
    expect(
      restore(
        JSON.stringify({ ...defaultProfile, householdSize: 6 }),
        isProfile,
        defaultProfile,
      ).householdSize,
    ).toBe(6);
  });
  it("rejects an invalid timezone or impossible coordinates", () => {
    expect(isLocation(DEFAULT_LOCATION)).toBe(true);
    expect(isLocation({ ...DEFAULT_LOCATION, lat: 120 })).toBe(false);
    expect(isLocation({ ...DEFAULT_LOCATION, timezone: "nowhere/time" })).toBe(
      false,
    );
  });
  it("rejects invalid history without losing legitimate zero-impact actions", () => {
    const entry = {
      id: "a1",
      date: "2026-11-26T04:00:00Z",
      title: "Wet dusting",
      kind: "indoor",
      vehicleKm: 0,
      co2Kg: 0,
    };
    expect(isAction(entry)).toBe(true);
    expect(isAction({ ...entry, co2Kg: Infinity })).toBe(false);
    expect(isAction({ ...entry, date: "invalid" })).toBe(false);
  });
});
