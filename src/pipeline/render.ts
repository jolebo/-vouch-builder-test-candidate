// src/pipeline/render.ts
import { renderHandover } from "../templates/handover.js";
import type { HandoverItem } from "../types.js";

export function render(opts: { hotelName: string; morningDate: string; items: HandoverItem[] }): string {
  // Defensive: enforce grounding at the boundary.
  for (const it of opts.items) {
    if (!it.sources || it.sources.length === 0) {
      throw new Error(`renderer refusing ungrounded item: ${it.threadId}`);
    }
  }
  return renderHandover(opts);
}
