// src/templates/source.ts
export function renderSource(opts: { id: string; body: string }): string {
  const esc = (s: string) =>
    s.replace(/[&<>"']/g, (c) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c] as string));
  return `<!doctype html><html><head><meta charset="utf-8"><title>${esc(opts.id)}</title>
<style>body{font:13px/1.5 ui-monospace,monospace;max-width:800px;margin:2em auto;padding:0 1em}
pre{background:#f6f6f6;padding:1em;border-radius:4px;white-space:pre-wrap}</style></head>
<body><h1>${esc(opts.id)}</h1><pre>${esc(opts.body)}</pre>
<p><a href="javascript:history.back()">← back</a></p></body></html>`;
}
