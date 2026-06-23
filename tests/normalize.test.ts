// tests/normalize.test.ts
import { describe, it, expect } from "vitest";
import { normalizeStructured, shiftDateOf } from "../src/pipeline/normalize.js";

describe("shiftDateOf", () => {
  it("assigns 23:00–06:59 events to next-morning shift", () => {
    expect(shiftDateOf("2026-05-26T00:20:00+08:00")).toBe("2026-05-26");
    expect(shiftDateOf("2026-05-25T23:14:00+08:00")).toBe("2026-05-26");
    expect(shiftDateOf("2026-05-26T07:00:00+08:00")).toBe("2026-05-27");
    expect(shiftDateOf("2026-05-26T12:00:00+08:00")).toBe("2026-05-27");
  });
});

describe("normalizeStructured", () => {
  it("maps event type → topic and copies fields", () => {
    const out = normalizeStructured([{
      id: "evt_0002",
      timestamp: "2026-05-26T00:20:00+08:00",
      type: "maintenance",
      room: "112",
      guest: "Sarah Wong",
      description: "Aircon not cooling. ...",
      status: "unresolved",
    }]);
    expect(out[0]).toMatchObject({
      id: "evt_0002",
      shiftDate: "2026-05-26",
      room: "112",
      topic: "aircon",
      status: "unresolved",
      sourceRef: { kind: "structured", eventId: "evt_0002" },
    });
  });
});
