// src/index.ts
import Fastify from "fastify";
import { config } from "./config.js";
import { logger } from "./logger.js";
import { handoverRoute } from "./routes/handover.js";
import { sourceRoute } from "./routes/source.js";
import { healthRoute } from "./routes/health.js";

async function main() {
  const app = Fastify({ loggerInstance: logger });
  await app.register(handoverRoute);
  await app.register(sourceRoute);
  await app.register(healthRoute);
  await app.listen({ port: config.PORT, host: "0.0.0.0" });
  logger.info({ port: config.PORT }, "vouch-handover listening");
}

main().catch((e) => {
  logger.error({ err: e }, "startup failed");
  process.exit(1);
});
