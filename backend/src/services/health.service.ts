import { Prisma } from '@prisma/client';

import prisma from '../config/prisma';
import redis from '../config/redis';

export interface HealthStatus {
  status: 'ok';
  timestamp: string;
  dependencies: {
    database: 'ok';
    cache: 'ok';
  };
}

export const getHealthStatus = async (): Promise<HealthStatus> => {
  await prisma.$queryRaw(Prisma.sql`SELECT 1`);
  await redis.ping();

  return {
    status: 'ok',
    timestamp: new Date().toISOString(),
    dependencies: {
      database: 'ok',
      cache: 'ok',
    },
  };
};
