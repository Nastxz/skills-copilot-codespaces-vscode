import { useEffect, useState } from 'react';
import { Check, X, AlertCircle } from 'lucide-react';
import type { AddonConfigSchema } from '@streamvault/core';
import { useAddonStore } from '../stores/addonStore.js';
import type { AddonRow } from '../api/addons.js';

export function Settings() {
  const { addons, loading, fetch, enable, disable, setConfig, uninstall } = useAddonStore();
  const [configuring, setConfiguring] = useState<AddonRow | null>(null);

  useEffect(() => {
    void fetch();
  }, [fetch]);

  return (
    <div className="px-8 py-6 max-w-4xl">
      <h1 className="text-3xl font-bold mb-6">Settings</h1>

      <section className="mb-10">
        <h2 className="text-xl font-semibold mb-4">Add-ons</h2>
        {loading && <p className="text-sv-muted">Loading…</p>}

        <div className="space-y-3">
          {addons.map((addon) => (
            <div
              key={addon.id}
              className="flex items-center gap-4 bg-sv-elevated border border-sv-border rounded p-4"
            >
              <div className="flex-1">
                <div className="flex items-center gap-2">
                  <h3 className="font-semibold">{addon.name}</h3>
                  <span className="text-xs text-sv-muted">v{addon.version}</span>
                  {addon.status === 'error' && (
                    <span className="flex items-center gap-1 text-xs text-sv-accent">
                      <AlertCircle size={14} /> error
                    </span>
                  )}
                </div>
                <p className="text-sm text-sv-muted mt-1">{addon.manifest.description}</p>
                {addon.errorMessage && (
                  <p className="text-xs text-sv-accent mt-1">{addon.errorMessage}</p>
                )}
              </div>

              <div className="flex items-center gap-2">
                {addon.manifest.config && addon.manifest.config.length > 0 && (
                  <button
                    onClick={() => setConfiguring(addon)}
                    className="px-3 py-1.5 text-sm bg-sv-surface rounded hover:bg-sv-border"
                  >
                    Configure
                  </button>
                )}
                <button
                  onClick={() =>
                    void (addon.status === 'enabled' ? disable(addon.id) : enable(addon.id))
                  }
                  className={`px-3 py-1.5 text-sm rounded font-semibold ${
                    addon.status === 'enabled' ? 'bg-sv-accent text-white' : 'bg-white/10 text-white'
                  }`}
                >
                  {addon.status === 'enabled' ? (
                    <span className="flex items-center gap-1">
                      <Check size={14} /> Enabled
                    </span>
                  ) : (
                    'Enable'
                  )}
                </button>
                <button
                  onClick={() => void uninstall(addon.id)}
                  className="p-1.5 text-sv-muted hover:text-sv-accent"
                  aria-label={`Uninstall ${addon.name}`}
                >
                  <X size={18} />
                </button>
              </div>
            </div>
          ))}
        </div>
      </section>

      {configuring && (
        <ConfigModal
          addon={configuring}
          onClose={() => setConfiguring(null)}
          onSave={async (config) => {
            await setConfig(configuring.id, config);
            setConfiguring(null);
          }}
        />
      )}
    </div>
  );
}

interface ConfigModalProps {
  addon: AddonRow;
  onClose: () => void;
  onSave: (config: Record<string, string | boolean>) => Promise<void>;
}

function ConfigModal({ addon, onClose, onSave }: ConfigModalProps) {
  const [values, setValues] = useState<Record<string, string | boolean>>(
    Object.fromEntries(
      (addon.manifest.config ?? []).map((field: AddonConfigSchema) => [
        field.key,
        addon.config[field.key] ?? field.defaultValue ?? '',
      ]),
    ),
  );

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80"
      onClick={onClose}
    >
      <div
        className="bg-sv-elevated border border-sv-border rounded-lg p-6 w-full max-w-md"
        onClick={(e) => e.stopPropagation()}
      >
        <h3 className="text-xl font-bold mb-4">Configure {addon.name}</h3>
        <div className="space-y-4">
          {(addon.manifest.config ?? []).map((field) => (
            <label key={field.key} className="block">
              <span className="text-sm text-sv-muted">{field.label}</span>
              {field.type === 'boolean' ? (
                <input
                  type="checkbox"
                  checked={Boolean(values[field.key])}
                  onChange={(e) => setValues({ ...values, [field.key]: e.target.checked })}
                  className="mt-1"
                />
              ) : (
                <input
                  type={field.type === 'password' ? 'password' : 'text'}
                  value={String(values[field.key] ?? '')}
                  onChange={(e) => setValues({ ...values, [field.key]: e.target.value })}
                  className="mt-1 w-full bg-sv-bg border border-sv-border rounded px-3 py-2 focus:border-white outline-none"
                />
              )}
            </label>
          ))}
        </div>
        <div className="flex justify-end gap-2 mt-6">
          <button
            onClick={onClose}
            className="px-4 py-2 text-sm rounded hover:bg-white/10"
          >
            Cancel
          </button>
          <button
            onClick={() => void onSave(values)}
            className="px-4 py-2 text-sm bg-sv-accent hover:bg-sv-accent-hover rounded font-semibold"
          >
            Save
          </button>
        </div>
      </div>
    </div>
  );
}
