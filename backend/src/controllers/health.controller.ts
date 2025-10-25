import { NextFunction, Request, Response } from 'express';

import { getHealthStatus } from '../services/health.service';
import { successResponse } from '../utils/response';

export const getHealthStatusController = async (_req: Request, res: Response, next: NextFunction) => {
  try {
    const data = await getHealthStatus();
    successResponse(res, data, 'Service is healthy');
  } catch (error) {
    next(error);
  }
};
