import { NextFunction, Request, Response } from 'express'

export class HttpError extends Error {
  status: number
  details?: unknown

  constructor(status: number, message: string, details?: unknown) {
    super(message)
    this.status = status
    this.details = details
  }
}

export const notFoundHandler = (_req: Request, res: Response) => {
  res.status(404).json({ success: false, message: 'Resource not found' })
}

export const errorHandler = (error: unknown, _req: Request, res: Response, _next: NextFunction) => {
  if (error instanceof HttpError) {
    return res.status(error.status).json({ success: false, message: error.message, details: error.details })
  }

  console.error('Unexpected error', error)
  return res.status(500).json({ success: false, message: 'Internal server error' })
}
