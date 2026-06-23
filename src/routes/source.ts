// src/routes/source.ts
import type { FastifyInstance } from "fastify";
import { loadInputs } from "../pipeline/loadInputs.js";
import { renderSource } from "../templates/source.js";

export async function sourceRoute(app: FastifyInstance) {
  app.get("/source/:id", async (req, reply) => {
    const { id } = req.params as { id: string };
    const inputs = await loadInputs("lumen-sg");
    if (id.startsWith("evt_")) {
      const ev = inputs.structured.find((e) => e.id === id);
      if (!ev) { reply.code(404); return { error: "not found" }; }
      reply.type("text/html").send(renderSource({ id, body: JSON.stringify(ev, null, 2) }));
      return;
    }
    if (id.startsWith("night-logs.md#")) {
      const span = decodeURIComponent(id.split("#")[1] ?? "").replace(/_/g, " ");
      const night = inputs.freeText.find((n) => n.body.includes(span));
      reply.type("text/html").send(renderSource({
        id,
        body: night ? night.body : `(span "${span}" not found in any night)`,
      }));
      return;
    }
    reply.code(404);
    return { error: "unknown source id format" };
  });
}
