import type { AddonManifest } from '@streamvault/core';
import { api } from './client.js';

export interface AddonRow {
  id: string;
  name: string;
  version: string;
  status: 'enabled' | 'disabled' | 'error';
  manifest: AddonManifest;
  config: Record<string, string | boolean>;
  errorMessage: string | null;
}

export const addonsApi = {
  list: () => api.get<{ addons: AddonRow[] }>('/api/addons'),
  install: (path: string) => api.post<{ manifest: AddonManifest }>('/api/addons/install', { path }),
  enable: (id: string) => api.put<{ status: string }>(`/api/addons/${id}/enable`),
  disable: (id: string) => api.put<{ status: string }>(`/api/addons/${id}/disable`),
  setConfig: (id: string, config: Record<string, string | boolean>) =>
    api.put<{ status: string }>(`/api/addons/${id}/config`, { config }),
  uninstall: (id: string) => api.delete<{ status: string }>(`/api/addons/${id}`),
};
