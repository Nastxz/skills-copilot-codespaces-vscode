import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { catalogApi } from '../api/catalog.js';

interface LiveChannelRow {
  id: string;
  name: string;
  logoUrl?: string;
  streamUrl: string;
  addonId: string;
}

export function LiveTV() {
  const [channels, setChannels] = useState<LiveChannelRow[]>([]);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    catalogApi
      .getLiveChannels()
      .then(({ channels }) => setChannels(channels))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <p className="px-8 py-6 text-sv-muted">Loading channels…</p>;

  if (channels.length === 0) {
    return (
      <div className="px-8 py-6">
        <h1 className="text-3xl font-bold mb-4">Live TV</h1>
        <p className="text-sv-muted">
          No live channels available. Install an add-on that provides live TV.
        </p>
      </div>
    );
  }

  return (
    <div className="px-8 py-6">
      <h1 className="text-3xl font-bold mb-6">Live TV</h1>
      <div className="grid grid-cols-[repeat(auto-fill,minmax(240px,1fr))] gap-4">
        {channels.map((ch) => (
          <button
            key={`${ch.addonId}:${ch.id}`}
            onClick={() =>
              navigate(`/watch/${encodeURIComponent(ch.addonId)}/${encodeURIComponent(`live:${ch.id}`)}`)
            }
            className="flex items-center gap-3 bg-sv-elevated p-4 rounded hover:bg-sv-surface text-left"
            data-focusable="true"
          >
            {ch.logoUrl && <img src={ch.logoUrl} alt="" className="w-12 h-12 object-contain" />}
            <div>
              <h3 className="font-semibold">{ch.name}</h3>
              <p className="text-xs text-sv-muted">Live</p>
            </div>
          </button>
        ))}
      </div>
    </div>
  );
}
