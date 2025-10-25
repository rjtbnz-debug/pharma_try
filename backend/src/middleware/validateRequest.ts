import { NextFunction, Request, Response } from 'express'
import { AnyZodObject, ZodError } from 'zod'
import { HttpError } from './errorHandler'

type ValidationSchemas = {
  body?: AnyZodObject
  query?: AnyZodObject
  params?: AnyZodObject
}

export const validateRequest = (schemas: ValidationSchemas) =>
  (req: Request, _res: Response, next: NextFunction) => {
    try {
      if (schemas.body) {
        req.body = schemas.body.parse(req.body)
      }

      if (schemas.query) {
        req.query = schemas.query.parse(req.query)
      }

      if (schemas.params) {
        req.params = schemas.params.parse(req.params)
      }

      return next()
    } catch (error) {
      if (error instanceof ZodError) {
        return next(new HttpError(422, 'Validation failed', error.flatten()))
      }

      return next(error)
    }
  }
