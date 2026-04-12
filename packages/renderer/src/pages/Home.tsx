import { useEffect } from 'react';
import { HeroBanner } from '../components/home/HeroBanner.js';
import { ContentRow } from '../components/home/ContentRow.js';
import { useCatalogStore } from '../stores/catalogStore.js';

export function Home() {
  const { rows, featured, loading, error, fetchHome } = useCatalogStore();

  useEffect(() => {
    void fetchHome();
  }, [fetchHome]);

  return (
    <div className="animate-fade-in">
      <HeroBanner items={featured} />
      <div className="-mt-24 relative z-20">
        {loading && <p className="px-8 text-sv-muted">Loading catalog…</p>}
        {error && (
          <p className="px-8 text-sv-accent">
            Failed to load catalog: {error}. Visit Settings to install an add-on.
          </p>
        )}
        {rows.map((row) => (
          <ContentRow key={row.addonId} title={row.addonName} items={row.items} />
        ))}
      </div>
    </div>
  );
}
