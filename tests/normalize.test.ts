// tests/normalize.test.ts
import { describe, it, expect } from "vitest";
import { normalizeStructured, shiftDateOf, normalizeProse } from "../src/pipeline/normalize.js";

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

describe("normalizeProse", () => {
  it("wraps parsed items as prose-sourced NormalizedEvents", () => {
    const out = normalizeProse(
      { file: "night-logs.md", nightLabel: "2026-05-28", body: "" },
      [{
        summary: "Room 208 safe stuck",
        originalText: "208 房...",
        room: "208",
        topic: "safe",
        status: "unresolved",
        sourceSpan: "208 房",
      }],
    );
    expect(out).toHaveLength(1);
    expect(out[0]).toMatchObject({
      id: "nlog_2026-05-28_01",
      shiftDate: "2026-05-28",
      room: "208",
      topic: "safe",
      sourceRef: { kind: "prose", file: "night-logs.md", span: "208 房" },
    });
  });
});
