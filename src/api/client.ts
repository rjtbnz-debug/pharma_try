const API_BASE_URL = (import.meta.env.VITE_API_URL ?? 'http://localhost:4000').replace(/\/$/, '');

export type ApiError = Error & {
  status?: number;
  info?: unknown;
};

async function handleResponse<T>(response: Response): Promise<T> {
  const contentType = response.headers.get('content-type');
  const isJson = contentType?.includes('application/json');
  if (!response.ok) {
    const error: ApiError = new Error('Request failed');
    error.status = response.status;
    error.info = isJson ? await response.json().catch(() => undefined) : undefined;
    throw error;
  }

  if (response.status === 204) {
    return undefined as T;
  }

  if (isJson) {
    return (await response.json()) as T;
  }

  return (await response.text()) as T;
}

export type RequestOptions = {
  method?: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
  body?: BodyInit | Record<string, unknown> | null;
  headers?: HeadersInit;
  query?: Record<string, string | number | boolean | undefined>;
};

export async function apiFetch<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const { method = 'GET', body, headers, query } = options;
  const url = new URL(`${API_BASE_URL}${path}`);

  if (query) {
    for (const [key, value] of Object.entries(query)) {
      if (value !== undefined && value !== null && value !== '') {
        url.searchParams.set(key, `${value}`);
      }
    }
  }

  const init: RequestInit = {
    method,
    headers: {
      'Content-Type': 'application/json',
      Accept: 'application/json',
      ...headers,
    },
    body: undefined,
  };

  if (body instanceof FormData) {
    init.body = body;
    const requestHeaders = new Headers(init.headers);
    requestHeaders.delete('Content-Type');
    init.headers = requestHeaders;
  } else if (body !== undefined && body !== null) {
    init.body = body instanceof Blob || typeof body === 'string' ? body : JSON.stringify(body);
  }

  return handleResponse<T>(await fetch(url.toString(), init));
}

export function getBaseUrl(): string {
  return API_BASE_URL;
}
