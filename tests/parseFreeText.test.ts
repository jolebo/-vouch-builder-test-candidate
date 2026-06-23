// tests/parseFreeText.test.ts
import { describe, it, expect } from "vitest";
import { readFile } from "node:fs/promises";
import { parseFreeText, type ParsedItem, type GlmClient } from "../src/pipeline/parseFreeText.js";

describe("parseFreeText", () => {
  it("returns Zod-validated items with non-empty sourceSpan", async () => {
    const body = await readFile("data/night-logs.md", "utf8");
    const night = { file: "night-logs.md", nightLabel: "2026-05-28", body };
    const stub: GlmClient = {
      async chat() { return await readFile("tests/fixtures/glm-parse-2026-05-28.json", "utf8"); },
    };
    const items: ParsedItem[] = await parseFreeText(night, stub);
    expect(items.length).toBeGreaterThan(0);
    for (const it of items) {
      expect(it.sourceSpan.trim().length).toBeGreaterThan(0);
      expect(it.summary.trim().length).toBeGreaterThan(0);
      expect(body).toContain(it.sourceSpan);
    }
    expect(items.find((i) => i.room === "208")?.topic).toBe("safe");
    expect(items.find((i) => i.room === "205")?.topic).toBe("occupancy_mismatch");
  });

  it("rejects items whose sourceSpan is not in the input body", async () => {
    const night = { file: "night-logs.md", nightLabel: "2026-05-28", body: "real content here" };
    const stub: GlmClient = {
      async chat() {
        return JSON.stringify({ items: [{
          summary: "hallucinated", originalText: "x", topic: "other",
          status: "resolved", sourceSpan: "this text does not appear in body",
        }] });
      },
    };
    const items = await parseFreeText(night, stub);
    expect(items).toHaveLength(0);
  });

  it("rejects items with extra unknown fields (schema is the cage)", async () => {
    const night = { file: "night-logs.md", nightLabel: "2026-05-28", body: "" };
    const stub: GlmClient = {
      async chat() {
        return JSON.stringify({ items: [{
          summary: "x", originalText: "x", topic: "other",
          status: "resolved", sourceSpan: "x",
          action: "approve_credit",
        }] });
      },
    };
    await expect(parseFreeText(night, stub)).rejects.toThrow();
  });

  it("rejects malformed JSON shape with a thrown error", async () => {
    const night = { file: "night-logs.md", nightLabel: "2026-05-28", body: "" };
    const stub: GlmClient = {
      async chat() {
        return JSON.stringify({ items: [{ summary: "x", originalText: "x", topic: "other", status: "resolved" }] });
      },
    };
    await expect(parseFreeText(night, stub)).rejects.toThrow();
  });
});
