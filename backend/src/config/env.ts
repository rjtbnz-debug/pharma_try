import path from 'path';

import dotenv from 'dotenv';
import { z } from 'zod';

const runtimeEnv = process.env.NODE_ENV || 'development';
const envFileName = `.env.${runtimeEnv}`;
const envFilePath = path.resolve(process.cwd(), envFileName);

dotenv.config({ path: envFilePath });

dotenv.config();

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().default(4000),
  DATABASE_URL: z.string().min(1, 'DATABASE_URL is required'),
  REDIS_URL: z.string().min(1, 'REDIS_URL is required'),
  CORS_ORIGIN: z.string().default('*'),
  LOG_LEVEL: z.string().default('info'),
});

const parsed = envSchema.safeParse(process.env);

if (!parsed.success) {
  console.error('Invalid environment configuration', parsed.error.flatten().fieldErrors);
  process.exit(1);
}

export const config = parsed.data;
