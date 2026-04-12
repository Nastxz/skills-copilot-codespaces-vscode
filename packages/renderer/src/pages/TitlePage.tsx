import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { Play, Plus, ArrowLeft } from 'lucide-react';
import type { ContentItem } from '@streamvault/core';
import { catalogApi } from '../api/catalog.js';
import { userApi } from '../api/user.js';
import { useUserStore } from '../stores/userStore.js';

export function TitlePage() {
  const { addonId, contentId } = useParams<{ addonId: string; contentId: string }>();
  const navigate = useNavigate();
  const { activeProfile } = useUserStore();
  const [item, setItem] = useState<ContentItem | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!contentId) return;
    catalogApi
      .getById(contentId)
      .then(setItem)
      .catch((err) => setError((err as Error).message));
  }, [contentId]);

  if (error) return <div className="px-8 py-6 text-sv-accent">{error}</div>;
  if (!item) return <div className="px-8 py-6 text-sv-muted">Loading…</div>;

  async function handleAddToList() {
    if (!activeProfile || !item) return;
    try {
      await userApi.addToWatchlist(activeProfile.id, item.id);
    } catch {
      // Silent failure — watchlist is non-critical
    }
  }

  return (
    <div className="animate-fade-in">
      <div className="relative h-[40vw] min-h-[320px] overflow-hidden">
        {item.backdropUrl && (
          <img src={item.backdropUrl} alt="" className="absolute inset-0 w-full h-full object-cover" />
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-sv-bg via-sv-bg/70 to-transparent" />
        <button
          onClick={() => navigate(-1)}
          className="absolute top-4 left-4 flex items-center gap-2 bg-black/40 backdrop-blur px-3 py-1.5 rounded hover:bg-black/60"
        >
          <ArrowLeft size={18} /> Back
        </button>
      </div>

      <div className="relative z-10 -mt-32 px-8 max-w-4xl">
        <h1 className="text-5xl font-black mb-4">{item.title}</h1>

        <div className="flex flex-wrap gap-3 text-sm text-sv-muted mb-4">
          {item.year && <span>{item.year}</span>}
          {item.rating && <span>★ {item.rating.toFixed(1)}</span>}
          {item.duration && <span>{Math.round(item.duration / 60)} min</span>}
          {item.genres?.map((g) => (
            <span key={g} className="px-2 py-0.5 border border-sv-border rounded">
              {g}
            </span>
          ))}
        </div>

        {item.description && (
          <p className="text-lg text-white/90 mb-6 max-w-2xl">{item.description}</p>
        )}

        <div className="flex gap-3">
          <button
            onClick={() =>
              navigate(`/watch/${encodeURIComponent(addonId!)}/${encodeURIComponent(contentId!)}`)
            }
            className="flex items-center gap-2 bg-white text-black font-semibold px-6 py-2.5 rounded hover:bg-white/90"
          >
            <Play size={20} fill="currentColor" /> Play
          </button>
          <button
            onClick={() => void handleAddToList()}
            className="flex items-center gap-2 bg-white/20 backdrop-blur text-white px-6 py-2.5 rounded hover:bg-white/30"
          >
            <Plus size={20} /> My List
          </button>
        </div>
      </div>
    </div>
  );
}
