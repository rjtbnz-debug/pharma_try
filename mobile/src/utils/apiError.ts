import axios from 'axios';

interface ApiErrorPayload {
  error?: {
    message?: string;
    details?: unknown;
  };
}

export interface ParsedApiError {
  status?: number;
  message: string;
  details?: unknown;
  originalError: unknown;
}

const DEFAULT_ERROR_MESSAGE = 'Something went wrong. Please try again.';

export const isParsedApiError = (error: unknown): error is ParsedApiError =>
  typeof error === 'object' &&
  error !== null &&
  'message' in (error as Record<string, unknown>) &&
  'originalError' in (error as Record<string, unknown>);

export const parseApiError = (error: unknown): ParsedApiError => {
  if (axios.isAxiosError<ApiErrorPayload>(error)) {
    const status = error.response?.status;
    const payload = error.response?.data;
    const message = payload?.error?.message ?? error.message ?? DEFAULT_ERROR_MESSAGE;

    return {
      status,
      message,
      details: payload?.error?.details,
      originalError: error
    };
  }

  if (error instanceof Error) {
    return {
      message: error.message || DEFAULT_ERROR_MESSAGE,
      originalError: error
    };
  }

  if (isParsedApiError(error)) {
    return error;
  }

  return {
    message: DEFAULT_ERROR_MESSAGE,
    originalError: error
  };
};

export const isStatusError = (error: ParsedApiError, status: number) => error.status === status;

export const messageIndicatesPending = (message?: string) =>
  typeof message === 'string' && message.toLowerCase().includes('pending');

export const messageIndicatesRejected = (message?: string) =>
  typeof message === 'string' && message.toLowerCase().includes('reject');

export const extractRejectionReason = (message?: string): string | null => {
  if (!message) {
    return null;
  }

  const colonIndex = message.indexOf(':');
  if (colonIndex === -1) {
    return null;
  }

  const reason = message.slice(colonIndex + 1).trim();
  return reason.length > 0 ? reason : null;
};
