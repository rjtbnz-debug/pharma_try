interface RequestOptions extends RequestInit {
  skipErrorLog?: boolean;
}

export class BackendNotConfigured extends Error {
  constructor() {
    super('Backend API base URL not configured');
    this.name = 'BackendNotConfigured';
  }
}

export class ApiError extends Error {
  status: number;

  constructor(status: number, message: string) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
  }
}

const API_BASE_URL = import.meta.env?.VITE_API_BASE_URL ?? '';

function ensureConfigured() {
  if (!API_BASE_URL) {
    throw new BackendNotConfigured();
  }
}

async function request<T>(path: string, options: RequestOptions = {}): Promise<T> {
  ensureConfigured();

  const response = await fetch(`${API_BASE_URL}${path}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...(options.headers || {}),
    },
  });

  if (!response.ok) {
    const text = await response.text();
    const message = text || response.statusText || 'Unknown API error';
    throw new ApiError(response.status, message);
  }

  if (response.status === 204) {
    return undefined as T;
  }

  return (await response.json()) as T;
}

export const apiClient = {
  isConfigured(): boolean {
    return Boolean(API_BASE_URL);
  },
  async get<T>(path: string) {
    return request<T>(path, { method: 'GET' });
  },
  async post<T>(path: string, body: unknown) {
    return request<T>(path, {
      method: 'POST',
      body: JSON.stringify(body),
    });
  },
  async put<T>(path: string, body: unknown) {
    return request<T>(path, {
      method: 'PUT',
      body: JSON.stringify(body),
    });
  },
  async patch<T>(path: string, body: unknown) {
    return request<T>(path, {
      method: 'PATCH',
      body: JSON.stringify(body),
    });
  },
};
