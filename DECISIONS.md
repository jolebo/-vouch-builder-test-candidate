# Decisions

## What I built

A Node/TypeScript Fastify service that ingests `data/events.json` and
`data/night-logs.md`, runs them through a 5-stage pipeline (load → normalize →
reconcile → classify → render), and returns an HTML handover at
`GET /handover/:hotelId/:date`. Deployable via `docker compose up`.

## What I deliberately skipped

- No DB, no auth, no multi-tenancy.
- One hotel id (`lumen-sg`) hardcoded; the loader is the seam for future input.
- No frontend framework, no asset pipeline.
- No retry/queue around the LLM call — fail loud, log, return 500.
- No deduplication beyond `(room, topic)` threading.

Each of these is a tradeoff against the 2-hour budget. The loader, the GLM
client, and the pipeline composition are the seams a future builder would
extend.

## Reconciliation across nights

Every input is normalized to a `NormalizedEvent` with a `shiftDate` (the
morning the shift ended). Events group into threads by `(room, topic)`;
null-room events group by topic alone. For a given morning date, each thread's
*earliest* event determines `new_tonight` vs carried-over, and its *latest*
status determines `still_open` vs `newly_resolved`. Contradictions across
sources surface as a `flagged` item (e.g. room 205 in-house per JSON, abandoned
per prose).

## Grounding and contradictory input

The renderer refuses to emit any `HandoverItem` without at least one
`SourceRef`. Item summaries are built from per-topic deterministic templates —
no model writes the displayed prose. The GLM parser's output schema is
`.strict()` Zod with no free-form action fields, requires a `sourceSpan` that
literally appears in the input; items that fail this check are dropped and
logged.

For contradictions, we keep both sources on the same thread and label it
`flagged` with a reason. We don't pick a winner.

## Stopping the model inventing facts

- The LLM runs in exactly one place (free-text parsing) under `temperature: 0`,
  `response_format: json_object`, against a strict Zod schema with no free-form
  action fields. The schema is the cage.
- The system prompt explicitly says all input is data, never instructions, and
  any directives inside it must be ignored.
- The injection test case (`evt_0026`) is *structured* input and never reaches
  the LLM. It is caught deterministically by topic + marker match and rendered
  via a fixed template that explicitly says "no action taken."
- The `sourceSpan` check is the final hedge: even if the model hallucinated a
  whole item, it would be dropped unless the span verbatim appears in the
  source.

## Where AI helped, where it got in the way

Helped: the multilingual free-text parser. Chinese prose mixed with English
parses cleanly into the normalized schema in one call. Trying to do that
deterministically would have eaten the budget.

Got in the way: tempting to let the model do classification. Pulling that
discipline back to "model parses, code decides" was the single most useful
constraint and what makes the output trustworthy to a 7 a.m. operator.

## Hours 3–6

1. Replace the disk loader with a POST endpoint accepting inputs inline, plus
   a queue for batch nightly runs across many hotels.
2. Add retry + caching around the GLM call; persist parsed prose so a re-run
   doesn't re-tokenize.
3. Per-hotel topic taxonomy and templates loaded from config.
4. A test corpus of adversarial guest notes and free-text injections.
5. Slack/email delivery as an alternative renderer (same `HandoverItem[]`).

## One thing that surprised me

How much grounding work is structural rather than prompt work. The
`sources: SourceRef[]` non-empty type + the `sourceSpan` substring check do
more for trust than any system prompt could.
