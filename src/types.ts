// src/types.ts
export type Topic =
  | "aircon" | "deposit" | "leak" | "compliance_scan"
  | "no_show" | "safe" | "occupancy_mismatch" | "damage"
  | "complaint" | "guest_note" | "other";

export type Status = "resolved" | "unresolved" | "pending";
export type Priority = "act_now" | "pending" | "fyi";
export type Lifecycle = "new_tonight" | "still_open" | "newly_resolved" | "flagged";

export type SourceRef =
  | { kind: "structured"; eventId: string }
  | { kind: "prose"; file: string; span: string };

export interface NormalizedEvent {
  id: string;
  timestamp: string;       // ISO 8601 with offset
  shiftDate: string;       // YYYY-MM-DD (morning the shift ended)
  room: string | null;
  topic: Topic;
  status: Status;
  summary: string;
  originalText: string;
  sourceRef: SourceRef;
}

export interface Thread {
  id: string;              // e.g. "room-112:aircon"
  room: string | null;
  topic: Topic;
  events: NormalizedEvent[]; // time-ordered
}

export interface HandoverItem {
  threadId: string;
  room: string | null;
  topic: Topic;
  lifecycle: Lifecycle;
  priority: Priority;
  summary: string;         // built from deterministic template
  sources: SourceRef[];    // NON-EMPTY by construction
  flagged: boolean;
  flagReason?: string;
}
