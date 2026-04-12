import type { Database } from '../Database.js';
import type { AddonManifest } from '../../types/addon.js';

export interface AddonRow {
  id: string;
  name: string;
  version: string;
  status: 'enabled' | 'disabled' | 'error';
  install_path: string;
  manifest: AddonManifest;
  config: Record<string, string | boolean>;
  installed_at: number;
  error_message: string | null;
}

interface RawAddonRow {
  id: string;
  name: string;
  version: string;
  status: 'enabled' | 'disabled' | 'error';
  install_path: string;
  manifest_json: string;
  config_json: string;
  installed_at: number;
  error_message: string | null;
}

export class AddonRepository {
  constructor(private readonly db: Database) {}

  install(addon: {
    manifest: AddonManifest;
    installPath: string;
    config?: Record<string, string | boolean>;
  }): void {
    const stmt = this.db.handle.prepare(`
      INSERT INTO addons (id, name, version, status, install_path, manifest_json, config_json)
      VALUES (@id, @name, @version, 'disabled', @install_path, @manifest_json, @config_json)
      ON CONFLICT(id) DO UPDATE SET
        name = excluded.name,
        version = excluded.version,
        install_path = excluded.install_path,
        manifest_json = excluded.manifest_json
    `);
    stmt.run({
      id: addon.manifest.id,
      name: addon.manifest.name,
      version: addon.manifest.version,
      install_path: addon.installPath,
      manifest_json: JSON.stringify(addon.manifest),
      config_json: JSON.stringify(addon.config ?? {}),
    });
  }

  setStatus(id: string, status: 'enabled' | 'disabled' | 'error', errorMessage?: string): void {
    this.db.handle
      .prepare('UPDATE addons SET status = ?, error_message = ? WHERE id = ?')
      .run(status, errorMessage ?? null, id);
  }

  setConfig(id: string, config: Record<string, string | boolean>): void {
    this.db.handle
      .prepare('UPDATE addons SET config_json = ? WHERE id = ?')
      .run(JSON.stringify(config), id);
  }

  remove(id: string): void {
    this.db.handle.prepare('DELETE FROM addons WHERE id = ?').run(id);
  }

  findById(id: string): AddonRow | null {
    const row = this.db.handle
      .prepare('SELECT * FROM addons WHERE id = ?')
      .get(id) as RawAddonRow | undefined;
    return row ? this.hydrate(row) : null;
  }

  listAll(): AddonRow[] {
    const rows = this.db.handle.prepare('SELECT * FROM addons ORDER BY name').all() as RawAddonRow[];
    return rows.map((r) => this.hydrate(r));
  }

  listEnabled(): AddonRow[] {
    const rows = this.db.handle
      .prepare("SELECT * FROM addons WHERE status = 'enabled' ORDER BY name")
      .all() as RawAddonRow[];
    return rows.map((r) => this.hydrate(r));
  }

  private hydrate(row: RawAddonRow): AddonRow {
    return {
      id: row.id,
      name: row.name,
      version: row.version,
      status: row.status,
      install_path: row.install_path,
      manifest: JSON.parse(row.manifest_json) as AddonManifest,
      config: JSON.parse(row.config_json) as Record<string, string | boolean>,
      installed_at: row.installed_at,
      error_message: row.error_message,
    };
  }
}
