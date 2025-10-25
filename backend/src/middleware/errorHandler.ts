import { NextFunction, Request, Response } from 'express';

import { AppError } from '../errors/AppError';
import logger from '../utils/logger';

interface ErrorResponseBody {
  success: boolean;
  message: string;
  details?: unknown;
}

export const errorHandler = (error: unknown, req: Request, res: Response, next: NextFunction) => {
  if (res.headersSent) {
    return next(error);
  }

  if (error instanceof AppError) {
    const payload: ErrorResponseBody = {
      success: false,
      message: error.message,
      details: error.details,
    };

    logger.error({ err: error, path: req.path, method: req.method }, error.message);
    return res.status(error.statusCode).json(payload);
  }

  logger.error({ err: error, path: req.path, method: req.method }, 'Unhandled error');

  const payload: ErrorResponseBody = {
    success: false,
    message: 'Internal server error',
  };

  return res.status(500).json(payload);
};
