// src/pipeline/index.ts
import { loadInputs } from "./loadInputs.js";
import { normalizeStructured, normalizeProse } from "./normalize.js";
import { parseFreeText, makeRealGlmClient, type GlmClient } from "./parseFreeText.js";
import { reconcile } from "./reconcile.js";
import { classify } from "./classify.js";
import { render } from "./render.js";
import { logger } from "../logger.js";
import type { NormalizedEvent } from "../types.js";

export interface BuildHandoverOpts {
  hotelId: string;
  morningDate: string;
  glm?: GlmClient;
}

export async function buildHandoverHtml(opts: BuildHandoverOpts): Promise<string> {
  const log = logger.child({ hotelId: opts.hotelId, nightDate: opts.morningDate });
  log.info({ stage: "load" }, "loading inputs");
  const inputs = await loadInputs(opts.hotelId);

  log.info({ stage: "normalize" }, "normalizing structured events");
  const structured = normalizeStructured(inputs.structured);

  const glm = opts.glm ?? makeRealGlmClient();
  const prose: NormalizedEvent[] = [];
  for (const night of inputs.freeText) {
    log.info({ stage: "llm_parse", night: night.nightLabel }, "parsing free-text night");
    const items = await parseFreeText(night, glm);
    prose.push(...normalizeProse(night, items));
  }

  log.info({ stage: "reconcile", count: structured.length + prose.length }, "reconciling threads");
  const threads = reconcile([...structured, ...prose]);

  log.info({ stage: "classify", threads: threads.length }, "classifying");
  const items = classify(threads, opts.morningDate);

  log.info({ stage: "render", items: items.length }, "rendering html");
  return render({ hotelName: inputs.hotelName, morningDate: opts.morningDate, items });
}
