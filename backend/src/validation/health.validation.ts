import { z } from 'zod';

export const healthCheckQuerySchema = z.object({
  ping: z.string().optional(),
});
