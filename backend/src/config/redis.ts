import Redis from 'ioredis';

import { config } from './env';
import logger from '../utils/logger';

const redis = new Redis(config.REDIS_URL);

redis.on('connect', () => {
  logger.info('Connected to Redis');
});

redis.on('error', (error) => {
  logger.error({ error }, 'Redis connection error');
});

export const verifyRedisConnection = async () => {
  await redis.ping();
};

export default redis;
