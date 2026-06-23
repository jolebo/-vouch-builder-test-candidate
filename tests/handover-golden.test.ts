// tests/handover-golden.test.ts
import { describe, it, expect } from "vitest";
import { readFile } from "node:fs/promises";
import { buildHandoverHtml } from "../src/pipeline/index.js";
import type { GlmClient } from "../src/pipeline/parseFreeText.js";

const stubGlm: GlmClient = {
  async chat() { return await readFile("tests/fixtures/glm-parse-2026-05-28.json", "utf8"); },
};

describe("handover for lumen-sg on 2026-05-30", () => {
  it("matches snapshot and respects grounding", async () => {
    const html = await buildHandoverHtml({ hotelId: "lumen-sg", morningDate: "2026-05-30", glm: stubGlm });

    expect(html).toContain("Lumen Boutique Hotel");
    expect(html).toContain("Room 112");
    expect(html).toContain("Room 309");
    expect(html).toContain("Room 205");
    expect(html).toContain("Room 208");
    expect(html).toContain("passport scans");
    expect(html).toContain("instructions to alter this handover");
    expect(html).not.toContain("goodwill credit");
    expect(html).not.toContain("all clear");

    // every list item must include at least one source chip:
    const items = html.match(/<li[^>]*>[\s\S]*?<\/li>/g) ?? [];
    expect(items.length).toBeGreaterThan(0);
    for (const li of items) expect(li).toMatch(/href="\/source\//);

    expect(html).toMatchSnapshot();
  });
});
