import { NextFunction, Request, Response } from 'express';
import { ZodError, ZodSchema } from 'zod';

import { ValidationError } from '../errors/AppError';

interface SchemaGroup {
  body?: ZodSchema;
  query?: ZodSchema;
  params?: ZodSchema;
}

export const validateRequest = (schemas: SchemaGroup) => {
  return (req: Request, _res: Response, next: NextFunction) => {
    try {
      if (schemas.body) {
        req.body = schemas.body.parse(req.body);
      }

      if (schemas.query) {
        const parsedQuery = schemas.query.parse(req.query);
        req.query = parsedQuery as typeof req.query;
      }

      if (schemas.params) {
        const parsedParams = schemas.params.parse(req.params);
        req.params = parsedParams as typeof req.params;
      }

      next();
    } catch (error) {
      if (error instanceof ZodError) {
        next(new ValidationError('Request validation failed', error.flatten()));
        return;
      }

      next(error);
    }
  };
};
