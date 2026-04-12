import { contextBridge, ipcRenderer } from 'electron';

/**
 * Minimal preload surface. The renderer does NOT get direct Node access;
 * everything else goes through the Fastify REST API on localhost:7780.
 */
contextBridge.exposeInMainWorld('streamvault', {
  platform: process.platform,
  apiUrl: 'http://127.0.0.1:7780',

  /** Detect 10-foot UI mode (Android TV, Fire TV, or --tv flag) */
  isTV:
    process.env['STREAMVAULT_TV_MODE'] === '1' ||
    process.argv.includes('--tv'),

  /** Open native directory picker for manual add-on installation */
  openAddonFilePicker: () => ipcRenderer.invoke('open-addon-file-picker'),
});

export type StreamVaultPreloadAPI = {
  platform: NodeJS.Platform;
  apiUrl: string;
  isTV: boolean;
  openAddonFilePicker: () => Promise<unknown>;
};
