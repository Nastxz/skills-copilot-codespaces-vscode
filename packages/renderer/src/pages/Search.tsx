import { useState } from 'react';
import type { ContentItem } from '@streamvault/core';
import { useCatalogStore } from '../stores/catalogStore.js';
import { ContentCard } from '../components/home/ContentCard.js';

export function Search() {
  const { search } = useCatalogStore();
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<ContentItem[]>([]);
  const [loading, setLoading] = useState(false);

  async function handleSearch(q: string) {
    setQuery(q);
    if (q.trim().length < 2) {
      setResults([]);
      return;
    }
    setLoading(true);
    const items = await search(q);
    setResults(items);
    setLoading(false);
  }

  return (
    <div className="px-8 py-6">
      <input
        autoFocus
        placeholder="Search movies, shows, channels…"
        value={query}
        onChange={(e) => void handleSearch(e.target.value)}
        className="w-full bg-sv-elevated border border-sv-border rounded px-4 py-3 text-lg focus:outline-none focus:border-white mb-8"
      />

      {loading && <p className="text-sv-muted">Searching…</p>}
      {!loading && query.length >= 2 && results.length === 0 && (
        <p className="text-sv-muted">No results for "{query}".</p>
      )}

      <div className="grid grid-cols-[repeat(auto-fill,minmax(180px,1fr))] gap-4">
        {results.map((item) => (
          <ContentCard key={item.id} item={item} />
        ))}
      </div>
    </div>
  );
}
