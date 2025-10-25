import { config as loadEnv } from 'dotenv'
import { z } from 'zod'

loadEnv()

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().default(4000),
  FRONTEND_URL: z.string().default('http://localhost:5173'),
  ACCESS_TOKEN_SECRET: z.string().min(16).default('change-me-access-secret'),
  REFRESH_TOKEN_SECRET: z.string().min(16).default('change-me-refresh-secret'),
  ACCESS_TOKEN_TTL_SECONDS: z.coerce.number().default(5 * 60),
  REFRESH_TOKEN_TTL_SECONDS: z.coerce.number().default(24 * 60 * 60),
  REFRESH_TOKEN_REMEMBER_TTL_SECONDS: z.coerce.number().default(7 * 24 * 60 * 60),
  REFRESH_COOKIE_NAME: z.string().default('pharma_try_rt'),
})

const parsed = envSchema.safeParse(process.env)

if (!parsed.success) {
  console.error('Invalid environment configuration', parsed.error.format())
  process.exit(1)
}

export const env = parsed.data

export const isProduction = env.NODE_ENV === 'production'
