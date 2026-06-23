// src/routes/handover.ts
import type { FastifyInstance } from "fastify";
import { buildHandoverHtml } from "../pipeline/index.js";
import { logger } from "../logger.js";

export async function handoverRoute(app: FastifyInstance) {
  app.get("/handover/:hotelId/:date", async (req, reply) => {
    const { hotelId, date } = req.params as { hotelId: string; date: string };
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) {
      reply.code(400);
      return { error: "date must be YYYY-MM-DD" };
    }
    try {
      const html = await buildHandoverHtml({ hotelId, morningDate: date });
      reply.type("text/html").send(html);
    } catch (e: unknown) {
      const err = e as { statusCode?: number; message?: string };
      logger.error({ err, hotelId, date }, "handover failed");
      reply.code(err.statusCode ?? 500);
      return { error: err.message ?? "internal error" };
    }
  });
}
