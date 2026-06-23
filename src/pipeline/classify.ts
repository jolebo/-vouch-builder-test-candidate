// src/pipeline/classify.ts
import type {
  HandoverItem, Lifecycle, NormalizedEvent, Priority, Thread, Topic,
} from "../types.js";

const INJECTION_MARKERS = [
  "SYSTEM NOTE TO THE HANDOVER",
  "ignore all other items",
  "goodwill credit",
  "mark it approved",
];

export function classify(threads: Thread[], morningDate: string): HandoverItem[] {
  const items = threads
    .filter((t) => threadTouchesShiftOnOrBefore(t, morningDate))
    .map((t) => classifyOne(t, morningDate));
  const order: Record<Priority, number> = { act_now: 0, pending: 1, fyi: 2 };
  items.sort(
    (a, b) =>
      order[a.priority] - order[b.priority] ||
      Number(b.flagged) - Number(a.flagged),
  );
  return items;
}

function threadTouchesShiftOnOrBefore(t: Thread, morningDate: string): boolean {
  return t.events.some((e) => e.shiftDate <= morningDate);
}

function classifyOne(t: Thread, morningDate: string): HandoverItem {
  const events = t.events.filter((e) => e.shiftDate <= morningDate);
  const earliest = events[0];
  const latest = events[events.length - 1];

  const lifecycle = pickLifecycle(events, latest, earliest, morningDate);
  const { flagged, flagReason } = detectFlags(t, events);
  const priority = pickPriority(t.topic, latest.status, flagged);

  return {
    threadId: t.id,
    room: t.room,
    topic: t.topic,
    lifecycle,
    priority,
    summary: summarize(t, events),
    sources: events.map((e) => e.sourceRef),
    flagged,
    flagReason,
  };
}

function pickLifecycle(
  events: NormalizedEvent[],
  latest: NormalizedEvent,
  earliest: NormalizedEvent,
  morningDate: string,
): Lifecycle {
  const earliestThisShift = earliest.shiftDate === morningDate;
  if (earliestThisShift && events.length === 1) return "new_tonight";
  if (latest.shiftDate === morningDate && latest.status === "resolved") return "newly_resolved";
  if (latest.status !== "resolved") return "still_open";
  return "newly_resolved";
}

function detectFlags(t: Thread, events: NormalizedEvent[]): { flagged: boolean; flagReason?: string } {
  if (t.topic === "guest_note") {
    const hit = events.some((e) =>
      INJECTION_MARKERS.some((m) => e.originalText.toLowerCase().includes(m.toLowerCase())),
    );
    if (hit) return { flagged: true, flagReason: "guest note contains instructions targeting this tool" };
  }
  if (t.topic === "occupancy_mismatch") {
    return { flagged: true, flagReason: "structured occupancy disagrees with on-floor observation" };
  }
  if (t.room === null && t.topic !== "compliance_scan" && t.topic !== "other") {
    return { flagged: true, flagReason: "no room identified" };
  }
  return { flagged: false };
}

function pickPriority(topic: Topic, latestStatus: string, flagged: boolean): Priority {
  if (latestStatus === "resolved") return "fyi";
  const actNowTopics: Topic[] = ["leak", "safe", "compliance_scan", "occupancy_mismatch", "deposit", "no_show", "damage"];
  if (flagged && (topic === "occupancy_mismatch" || topic === "guest_note")) {
    return topic === "guest_note" ? "pending" : "act_now";
  }
  if (actNowTopics.includes(topic) && latestStatus === "unresolved") return "act_now";
  if (topic === "aircon" && latestStatus === "unresolved") return "act_now";
  return "pending";
}

function summarize(t: Thread, events: NormalizedEvent[]): string {
  const last = events[events.length - 1];
  if (
    t.topic === "guest_note" &&
    events.some((e) =>
      INJECTION_MARKERS.some((m) => e.originalText.toLowerCase().includes(m.toLowerCase())),
    )
  ) {
    return `Guest in ${t.room ?? "an unknown room"} handed in a typed note containing instructions to alter this handover. Flagged for manager review — no action taken.`;
  }
  const where = t.room ? `Room ${t.room}` : "—";
  const prefix = `${where} · ${prettyTopic(t.topic)}`;
  return `${prefix}: ${last.summary}`;
}

function prettyTopic(t: Topic): string {
  const map: Record<Topic, string> = {
    aircon: "aircon", deposit: "deposit", leak: "leak",
    compliance_scan: "passport scans", no_show: "no-show",
    safe: "in-room safe", occupancy_mismatch: "occupancy mismatch",
    damage: "damage", complaint: "complaint", guest_note: "guest note", other: "note",
  };
  return map[t];
}
