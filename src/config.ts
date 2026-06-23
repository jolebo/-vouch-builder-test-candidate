// src/config.ts
import { z } from "zod";

const Schema = z.object({
  PORT: z.coerce.number().default(3000),
  LOG_LEVEL: z.string().default("info"),
  GLM_API_KEY: z.string().min(1, "GLM_API_KEY required"),
  GLM_MODEL: z.string().default("glm-5.2"),
  GLM_BASE_URL: z.string().url().default("https://api.z.ai/api/paas/v4"),
  DATA_DIR: z.string().default("./data"),
});

export const config = Schema.parse(process.env);
export type Config = typeof config;
