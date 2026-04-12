import { create } from 'zustand';
import { addonsApi, type AddonRow } from '../api/addons.js';

interface AddonState {
  addons: AddonRow[];
  loading: boolean;
  fetch: () => Promise<void>;
  enable: (id: string) => Promise<void>;
  disable: (id: string) => Promise<void>;
  setConfig: (id: string, config: Record<string, string | boolean>) => Promise<void>;
  uninstall: (id: string) => Promise<void>;
}

export const useAddonStore = create<AddonState>((set, get) => ({
  addons: [],
  loading: false,

  async fetch() {
    set({ loading: true });
    const { addons } = await addonsApi.list();
    set({ addons, loading: false });
  },

  async enable(id) {
    await addonsApi.enable(id);
    await get().fetch();
  },

  async disable(id) {
    await addonsApi.disable(id);
    await get().fetch();
  },

  async setConfig(id, config) {
    await addonsApi.setConfig(id, config);
    await get().fetch();
  },

  async uninstall(id) {
    await addonsApi.uninstall(id);
    await get().fetch();
  },
}));
