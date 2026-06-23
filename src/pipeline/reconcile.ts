import type { NormalizedEvent, Thread } from "../types.js";

export function reconcile(events: NormalizedEvent[]): Thread[] {
  const buckets = new Map<string, NormalizedEvent[]>();
  for (const e of events) {
    const key = threadIdFor(e.room, e.topic);
    const arr = buckets.get(key) ?? [];
    arr.push(e);
    buckets.set(key, arr);
  }
  const threads: Thread[] = [];
  for (const [id, arr] of buckets) {
    arr.sort((a, b) => a.timestamp.localeCompare(b.timestamp));
    threads.push({ id, room: arr[0].room, topic: arr[0].topic, events: arr });
  }
  return threads;
}

export function threadIdFor(room: string | null, topic: string): string {
  return `${room ? `room-${room}` : "no-room"}:${topic}`;
}
