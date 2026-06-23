// src/pipeline/normalize.ts
import type { NormalizedEvent, Topic } from "../types.js";
import type { StructuredEvent, FreeTextNight } from "./loadInputs.js";
import type { ParsedItem } from "./parseFreeText.js";

const TOPIC_BY_TYPE: Record<string, Topic> = {
  maintenance: "aircon",          // refined further by description below
  facilities: "leak",             // refined further by description below
  compliance: "compliance_scan",
  deposit_issue: "deposit",
  no_show: "no_show",
  damage_report: "damage",
  guest_message: "guest_note",
  complaint: "complaint",
  check_in: "other",
  check_in_issue: "other",
  lost_keycard: "other",
  walk_in: "other",
  early_checkout_request: "other",
  note: "other",
  incident: "other",
  finance_note: "other",
};

export function normalizeStructured(events: StructuredEvent[]): NormalizedEvent[] {
  return events.map((e) => ({
    id: e.id,
    timestamp: e.timestamp,
    shiftDate: shiftDateOf(e.timestamp),
    room: e.room,
    topic: pickTopic(e),
    status: e.status,
    summary: e.description,
    originalText: e.description,
    sourceRef: { kind: "structured" as const, eventId: e.id },
  }));
}

function pickTopic(e: StructuredEvent): Topic {
  const d = (e.description || "").toLowerCase();
  if (e.type === "maintenance" && d.includes("aircon")) return "aircon";
  if (e.type === "facilities" && d.includes("leak")) return "leak";
  if (e.type === "finance_note" && d.includes("no-show")) return "no_show";
  return TOPIC_BY_TYPE[e.type] ?? "other";
}

// A night shift spans 23:00–07:00 (Asia/Singapore). Every event is assigned to
// "the morning the shift ended". 23:00–23:59 → next day's morning;
// 00:00–06:59 → today's morning; 07:00+ daytime → tomorrow's morning.
export function shiftDateOf(iso: string): string {
  const d = new Date(iso);
  const tz = "Asia/Singapore";
  const hour = Number(new Intl.DateTimeFormat("en-GB", {
    hour: "2-digit", hour12: false, timeZone: tz,
  }).format(d));
  const todayYmd = new Intl.DateTimeFormat("en-CA", {
    year: "numeric", month: "2-digit", day: "2-digit", timeZone: tz,
  }).format(d);
  const tomorrowYmd = new Intl.DateTimeFormat("en-CA", {
    year: "numeric", month: "2-digit", day: "2-digit", timeZone: tz,
  }).format(new Date(d.getTime() + 24 * 3600_000));
  if (hour >= 23) return tomorrowYmd;
  if (hour >= 7) return tomorrowYmd;
  return todayYmd;
}

export function normalizeProse(night: FreeTextNight, items: ParsedItem[]): NormalizedEvent[] {
  // Anchor prose events to 02:00 local on the morning date — a representative
  // mid-shift time. The classifier only uses shiftDate, never the wall clock.
  const anchorIso = `${night.nightLabel}T02:00:00+08:00`;
  return items.map((it, i) => ({
    id: `nlog_${night.nightLabel}_${String(i + 1).padStart(2, "0")}`,
    timestamp: anchorIso,
    shiftDate: night.nightLabel,
    room: it.room ?? null,
    topic: it.topic,
    status: it.status,
    summary: it.summary,
    originalText: it.originalText,
    sourceRef: { kind: "prose", file: night.file, span: it.sourceSpan },
  }));
}
