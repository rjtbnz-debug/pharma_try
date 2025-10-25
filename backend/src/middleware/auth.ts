import { NextFunction, Request, Response } from 'express';

import logger from '../utils/logger';

export const authenticate = (req: Request, _res: Response, next: NextFunction) => {
  logger.warn({ path: req.path, method: req.method }, 'Authentication middleware invoked without implementation');
  next();
};

export const requireRole = (role: string) => {
  return (req: Request, _res: Response, next: NextFunction) => {
    logger.warn({ path: req.path, method: req.method, role }, 'Authorization middleware invoked without implementation');
    next();
  };
};
