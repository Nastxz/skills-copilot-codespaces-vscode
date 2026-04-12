/**
 * REST client for the embedded Fastify server. In Electron this points at
 * localhost:7780 (injected via the preload contextBridge). In the Capacitor
 * mobile builds it points at the same URL since the Fastify server runs
 * embedded in each platform's native shell.
 */

declare global {
  interface Window {
    streamvault?: {
      platform?: string;
      apiUrl?: string;
      isTV?: boolean;
      openAddonFilePicker?: () => Promise<unknown>;
    };
  }
}

// Resolution order:
//   1. Electron preload (window.streamvault.apiUrl) — desktop
//   2. VITE_API_URL build env — Capacitor mobile pointing at desktop on LAN
//   3. Fallback localhost for local dev
const API_URL =
  window.streamvault?.apiUrl ??
  (import.meta.env.VITE_API_URL as string | undefined) ??
  'http://127.0.0.1:7780';

export class ApiError extends Error {
  constructor(
    message: string,
    public readonly status: number,
  ) {
    super(message);
  }
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${API_URL}${path}`, {
    headers: { 'Content-Type': 'application/json', ...(init?.headers ?? {}) },
    ...init,
  });
  if (!res.ok) {
    let message = res.statusText;
    try {
      const body = (await res.json()) as { error?: string };
      if (body.error) message = body.error;
    } catch {
      // Body wasn't JSON — use statusText
    }
    throw new ApiError(message, res.status);
  }
  return (await res.json()) as T;
}

export const api = {
  get: <T>(path: string) => request<T>(path),
  post: <T>(path: string, body?: unknown) =>
    request<T>(path, { method: 'POST', body: body ? JSON.stringify(body) : undefined }),
  put: <T>(path: string, body?: unknown) =>
    request<T>(path, { method: 'PUT', body: body ? JSON.stringify(body) : undefined }),
  delete: <T>(path: string) => request<T>(path, { method: 'DELETE' }),
};

export const apiUrl = API_URL;
