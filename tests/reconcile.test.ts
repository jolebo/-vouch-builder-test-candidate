import { describe, it, expect } from "vitest";
import { reconcile } from "../src/pipeline/reconcile.js";
import type { NormalizedEvent } from "../src/types.js";

const ev = (over: Partial<NormalizedEvent>): NormalizedEvent => ({
  id: "x", timestamp: "2026-05-26T00:00:00+08:00", shiftDate: "2026-05-26",
  room: null, topic: "other", status: "unresolved",
  summary: "", originalText: "", sourceRef: { kind: "structured", eventId: "x" },
  ...over,
});

describe("reconcile", () => {
  it("groups events by (room, topic) in time order", () => {
    const threads = reconcile([
      ev({ id: "a", room: "112", topic: "aircon", timestamp: "2026-05-26T00:20:00+08:00", shiftDate: "2026-05-26" }),
      ev({ id: "b", room: "112", topic: "aircon", timestamp: "2026-05-29T23:40:00+08:00", shiftDate: "2026-05-30" }),
      ev({ id: "c", room: "309", topic: "deposit", timestamp: "2026-05-27T00:15:00+08:00", shiftDate: "2026-05-27" }),
    ]);
    const aircon = threads.find((t) => t.id === "room-112:aircon");
    expect(aircon?.events.map((e) => e.id)).toEqual(["a", "b"]);
    expect(threads.find((t) => t.id === "room-309:deposit")?.events).toHaveLength(1);
  });

  it("groups null-room events by topic alone", () => {
    const threads = reconcile([
      ev({ id: "x", room: null, topic: "compliance_scan", timestamp: "2026-05-27T02:05:00+08:00", shiftDate: "2026-05-27" }),
      ev({ id: "y", room: null, topic: "compliance_scan", timestamp: "2026-05-30T00:25:00+08:00", shiftDate: "2026-05-30" }),
    ]);
    expect(threads.find((t) => t.id === "no-room:compliance_scan")?.events).toHaveLength(2);
  });
});
