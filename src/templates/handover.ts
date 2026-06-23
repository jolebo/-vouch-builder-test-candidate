// src/templates/handover.ts
import type { HandoverItem, Priority, SourceRef } from "../types.js";

const PRIORITY_LABEL: Record<Priority, string> = {
  act_now: "🔥 Act now",
  pending: "⏳ Pending / open",
  fyi: "✅ Resolved overnight + FYI",
};

const PRIORITY_ORDER: Priority[] = ["act_now", "pending", "fyi"];

export function renderHandover(opts: {
  hotelName: string;
  morningDate: string;
  items: HandoverItem[];
}): string {
  const { hotelName, morningDate, items } = opts;
  const sections = PRIORITY_ORDER.map((p) => {
    const inSection = items.filter((i) => i.priority === p);
    return `<section><h2>${PRIORITY_LABEL[p]} <span class="count">(${inSection.length})</span></h2>
      ${inSection.length === 0 ? `<p class="empty">Nothing here.</p>` : `<ul>${inSection.map(renderItem).join("")}</ul>`}
    </section>`;
  }).join("");

  return `<!doctype html>
<html lang="en"><head>
<meta charset="utf-8"><title>${escape(hotelName)} — handover ${morningDate}</title>
<style>
body{font:14px/1.5 -apple-system,system-ui,sans-serif;max-width:800px;margin:2em auto;padding:0 1em;color:#111}
h1{margin-bottom:.2em} h2{border-bottom:1px solid #ddd;padding-bottom:.2em;margin-top:1.5em}
.count{color:#888;font-weight:400;font-size:.9em}
ul{list-style:none;padding:0} li{padding:.6em 0;border-bottom:1px solid #f0f0f0}
.summary{font-weight:500}
.tags{font-size:.8em;color:#666;margin-top:.2em}
.tag{display:inline-block;padding:0 .4em;margin-right:.3em;border-radius:3px;background:#eef}
.tag.flag{background:#fde2e2;color:#a00}
.sources a{color:#06c;text-decoration:none;margin-right:.3em}
.empty{color:#888;font-style:italic}
header .meta{color:#666}
</style></head><body>
<header><h1>${escape(hotelName)}</h1>
<div class="meta">Morning of ${morningDate} · auto-generated handover</div></header>
${sections}
<footer style="margin-top:3em;color:#888;font-size:.8em">
Every line above is grounded in at least one source event. Click a source id to view the raw entry.
</footer>
</body></html>`;
}

function renderItem(item: HandoverItem): string {
  const tags = [
    `<span class="tag">${item.lifecycle.replace("_", " ")}</span>`,
    item.flagged ? `<span class="tag flag">⚠ flagged${item.flagReason ? `: ${escape(item.flagReason)}` : ""}</span>` : "",
  ].filter(Boolean).join("");
  const sources = item.sources.map(sourceLink).join("");
  const trace = `${item.threadId} ← ${item.sources.map(sourceId).join(",")}`;
  return `<li data-trace="${escape(trace)}">
    <div class="summary">${escape(item.summary)}</div>
    <div class="tags">${tags}</div>
    <div class="sources">${sources}</div>
  </li>`;
}

function sourceId(s: SourceRef): string {
  return s.kind === "structured" ? s.eventId : `${s.file}#${shortSpan(s.span)}`;
}
function sourceLink(s: SourceRef): string {
  const id = sourceId(s);
  return `<a href="/source/${encodeURIComponent(id)}">[${escape(id)}]</a>`;
}
function shortSpan(s: string): string {
  return s.slice(0, 40).replace(/\s+/g, "_");
}
function escape(s: string): string {
  return s.replace(/[&<>"']/g, (c) =>
    ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c] as string));
}
