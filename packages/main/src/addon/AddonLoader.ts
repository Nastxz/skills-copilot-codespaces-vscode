import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import Ajv, { type ValidateFunction } from 'ajv';
import type { AddonManifest, AddonRow } from '@streamvault/core';
import { AddonRepository, Logger, globalEventBus } from '@streamvault/core';
import { AddonSandbox } from './AddonSandbox.js';
import { AddonRegistry } from './AddonRegistry.js';

const log = Logger.forModule('AddonLoader');

const manifestSchema = {
  type: 'object',
  required: ['id', 'name', 'version', 'description', 'author', 'capabilities', 'permissions', 'minAppVersion'],
  properties: {
    id: { type: 'string', pattern: '^[a-z0-9]+(\\.[a-z0-9-]+)+$' },
    name: { type: 'string', minLength: 1 },
    version: { type: 'string', pattern: '^\\d+\\.\\d+\\.\\d+' },
    description: { type: 'string' },
    author: { type: 'string' },
    homepage: { type: 'string' },
    logo: { type: 'string' },
    capabilities: {
      type: 'array',
      items: { enum: ['catalog', 'stream', 'search', 'metadata', 'live', 'subtitle'] },
    },
    permissions: {
      type: 'array',
      items: { enum: ['network', 'torrent', 'shell'] },
    },
    config: { type: 'array' },
    minAppVersion: { type: 'string' },
  },
} as const;

/**
 * Reads add-ons from disk, validates their manifests, sandbox-loads their
 * index.js, and registers the result in the AddonRegistry.
 */
export class AddonLoader {
  private readonly validateManifest: ValidateFunction;

  constructor(
    private readonly repo: AddonRepository,
    private readonly registry: AddonRegistry,
    private readonly torrentBridge?: (magnet: string) => Promise<{ url: string }>,
  ) {
    const ajv = new Ajv({ allErrors: true });
    this.validateManifest = ajv.compile(manifestSchema);
  }

  /**
   * Install an add-on from a directory containing manifest.json + index.js.
   * Does NOT enable it — the user must explicitly enable through the UI.
   */
  async installFromDirectory(directoryPath: string): Promise<AddonManifest> {
    const manifestText = await readFile(join(directoryPath, 'manifest.json'), 'utf-8');
    const manifest = JSON.parse(manifestText) as AddonManifest;

    if (!this.validateManifest(manifest)) {
      const errors = (this.validateManifest.errors ?? [])
        .map((e) => `${e.instancePath} ${e.message}`)
        .join('; ');
      throw new Error(`Invalid add-on manifest: ${errors}`);
    }

    // Verify index.js exists and is readable
    await readFile(join(directoryPath, 'index.js'), 'utf-8');

    this.repo.install({ manifest, installPath: directoryPath });
    log.info(`installed add-on ${manifest.id} from ${directoryPath}`);
    return manifest;
  }

  async enable(addonId: string): Promise<void> {
    const row = this.repo.findById(addonId);
    if (!row) throw new Error(`add-on not found: ${addonId}`);
    try {
      const api = await this.loadFromDisk(row);
      await api.initialize(row.config);
      this.registry.register(api);
      this.repo.setStatus(addonId, 'enabled');
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      this.repo.setStatus(addonId, 'error', message);
      globalEventBus.emit('addon:error', { addonId, message });
      throw err;
    }
  }

  async disable(addonId: string): Promise<void> {
    this.registry.unregister(addonId);
    this.repo.setStatus(addonId, 'disabled');
  }

  async uninstall(addonId: string): Promise<void> {
    await this.disable(addonId);
    this.repo.remove(addonId);
  }

  /** Load all add-ons that are currently marked 'enabled' in the database. */
  async loadEnabledAddons(): Promise<void> {
    const rows = this.repo.listEnabled();
    for (const row of rows) {
      try {
        const api = await this.loadFromDisk(row);
        await api.initialize(row.config);
        this.registry.register(api);
      } catch (err) {
        const message = err instanceof Error ? err.message : String(err);
        log.error(`failed to load ${row.id}: ${message}`);
        this.repo.setStatus(row.id, 'error', message);
        globalEventBus.emit('addon:error', { addonId: row.id, message });
      }
    }
  }

  private async loadFromDisk(row: AddonRow) {
    const indexPath = join(row.install_path, 'index.js');
    const source = await readFile(indexPath, 'utf-8');
    return AddonSandbox.load(row.manifest, source, this.torrentBridge);
  }
}
