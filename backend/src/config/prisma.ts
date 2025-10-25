import { PrismaClient } from '@prisma/client';

import logger from '../utils/logger';

const prisma = new PrismaClient();

export const connectPrisma = async () => {
  try {
    await prisma.$connect();
    logger.info('Connected to PostgreSQL via Prisma');
  } catch (error) {
    logger.error({ error }, 'Failed to connect to PostgreSQL');
    throw error;
  }
};

export const disconnectPrisma = async () => {
  await prisma.$disconnect();
};

export default prisma;
