const API_URL = import.meta.env.VITE_API_URL || '/api';

export class ApiError extends Error {
  status: number;
  errors?: Record<string, string[]>;

  constructor(message: string, status: number, errors?: Record<string, string[]>) {
    super(message);
    this.name = 'ApiError'; // utile pour instanceof / debug
    this.status = status;
    this.errors = errors;
  }
}

interface RequestOptions extends RequestInit {
  auth?: boolean;
}

// Callback optionnel pour gérer la déconnexion globale (à brancher sur ton store/router)
let onUnauthorized: (() => void) | null = null;
export function setUnauthorizedHandler(handler: () => void) {
  onUnauthorized = handler;
}

async function request<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const { auth = false, headers = {}, body, ...rest } = options;

  const isFormData = body instanceof FormData;

  const requestHeaders: Record<string, string> = {
    Accept: 'application/json',
    // Ne pas forcer Content-Type si c'est du FormData (fetch gère le boundary lui-même)
    ...(isFormData ? {} : { 'Content-Type': 'application/json' }),
    ...(headers as Record<string, string>),
  };

  // Protection SSR : localStorage n'existe que côté client
  if (auth && typeof window !== 'undefined') {
    const token = localStorage.getItem('auth_token');
    if (token) {
      requestHeaders['Authorization'] = `Bearer ${token}`;
    }
  }

  // Sans timeout explicite, le navigateur peut attendre très longtemps quand
  // Render redémarre ou met du temps à répondre (ERR_CONNECTION_TIMED_OUT).
  const timeoutMs = 45_000;
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), timeoutMs);

  let response: Response;
  try {
    response = await fetch(`${API_URL}${path}`, {
      ...rest,
      headers: requestHeaders,
      body: isFormData ? body : body,
      signal: rest.signal ?? controller.signal,
    });
  } catch (error) {
    // Erreur réseau (offline, CORS, DNS, timeout...) — fetch ne la wrap pas
    // en ApiError par défaut.
    const aborted = error instanceof DOMException && error.name === 'AbortError';
    throw new ApiError(
      aborted
        ? 'Le serveur met trop de temps à répondre. Réessayez dans un instant.'
        : 'Impossible de contacter le serveur.',
      0,
    );
  } finally {
    clearTimeout(timeoutId);
  }

  // 204 No Content : pas de body à parser
  if (response.status === 204) {
    return undefined as T;
  }

  const data = await response.json().catch(() => null);

  if (!response.ok) {
    const message = data?.message || 'Une erreur est survenue.';
    const errors = data?.errors;

    if (response.status === 401) {
      onUnauthorized?.();
    }

    throw new ApiError(message, response.status, errors);
  }

  return data as T;
}

export const api = {
  get: <T>(path: string, auth = false) => request<T>(path, { auth, method: 'GET' }),
  post: <T>(path: string, body?: unknown, auth = false) =>
    request<T>(path, {
      auth,
      method: 'POST',
      body: body instanceof FormData ? body : JSON.stringify(body),
    }),
  put: <T>(path: string, body?: unknown, auth = false) =>
    request<T>(path, {
      auth,
      method: 'PUT',
      body: body instanceof FormData ? body : JSON.stringify(body),
    }),
  delete: <T>(path: string, auth = false) => request<T>(path, { auth, method: 'DELETE' }),
};




