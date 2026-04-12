import type { AddonAPI, AddonCapability } from '@streamvault/core';
import { Logger, globalEventBus } from '@streamvault/core';

const log = Logger.forModule('AddonRegistry');

/**
 * Runtime registry of loaded add-on instances. The registry is in-memory;
 * persisted state lives in AddonRepository (SQLite).
 */
export class AddonRegistry {
  private readonly addons = new Map<string, AddonAPI>();

  register(addon: AddonAPI): void {
    this.addons.set(addon.manifest.id, addon);
    log.info(`registered add-on: ${addon.manifest.id} v${addon.manifest.version}`);
    globalEventBus.emit('addon:ready', { addonId: addon.manifest.id });
  }

  unregister(addonId: string): void {
    if (this.addons.delete(addonId)) {
      log.info(`unregistered add-on: ${addonId}`);
      globalEventBus.emit('addon:unloaded', { addonId });
    }
  }

  get(addonId: string): AddonAPI | null {
    return this.addons.get(addonId) ?? null;
  }

  listAll(): AddonAPI[] {
    return Array.from(this.addons.values());
  }

  /** All registered add-ons that declare the given capability. */
  listByCapability(capability: AddonCapability): AddonAPI[] {
    return this.listAll().filter((a) => a.manifest.capabilities.includes(capability));
  }

  has(addonId: string): boolean {
    return this.addons.has(addonId);
  }

  clear(): void {
    for (const id of this.addons.keys()) {
      this.unregister(id);
    }
  }
}
