import http from 'http';

import app from './app';
import { config } from './config/env';
import { connectPrisma, disconnectPrisma } from './config/prisma';
import redis, { verifyRedisConnection } from './config/redis';
import logger from './utils/logger';

const startServer = async () => {
  try {
    await connectPrisma();
    await verifyRedisConnection();

    const server = http.createServer(app);

    server.listen(config.PORT, () => {
      logger.info(`Server is running on port ${config.PORT}`);
    });

    const shutdown = async (signal: NodeJS.Signals) => {
      logger.info({ signal }, 'Received shutdown signal');

      server.close(async (closeError) => {
        if (closeError) {
          logger.error({ err: closeError }, 'Error while closing server');
          process.exit(1);
        }

        try {
          await disconnectPrisma();
        } catch (disconnectError) {
          logger.error({ err: disconnectError }, 'Error while disconnecting Prisma');
        }

        try {
          await redis.quit();
        } catch (redisError) {
          logger.error({ err: redisError }, 'Error while closing Redis connection');
        }

        logger.info('Shutdown complete');
        process.exit(0);
      });
    };

    process.on('SIGINT', shutdown);
    process.on('SIGTERM', shutdown);
  } catch (error) {
    logger.error({ err: error }, 'Failed to start server');
    process.exit(1);
  }
};

void startServer();
