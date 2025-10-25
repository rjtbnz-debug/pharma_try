import { Response } from 'express';

interface ApiResponse<T> {
  success: boolean;
  message?: string;
  data?: T;
}

export const successResponse = <T>(res: Response, data: T, message = 'success', statusCode = 200) => {
  const payload: ApiResponse<T> = {
    success: true,
    message,
    data,
  };

  return res.status(statusCode).json(payload);
};

export const errorResponse = <T>(res: Response, message: string, statusCode: number, data?: T) => {
  const payload: ApiResponse<T> = {
    success: false,
    message,
    data,
  };

  return res.status(statusCode).json(payload);
};
