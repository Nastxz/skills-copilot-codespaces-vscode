import { useNavigate } from 'react-router-dom';
import type { ContentItem } from '@streamvault/core';

interface Props {
  item: ContentItem;
}

/**
 * Foundational UI primitive — every carousel and grid composes this.
 * Shows the poster with a Netflix-style scale-on-hover effect and a
 * gradient title overlay. TV mode adds a focus ring via the tv-mode CSS.
 */
export function ContentCard({ item }: Props) {
  const navigate = useNavigate();

  return (
    <button
      className="group relative flex-shrink-0 w-[180px] h-[270px] rounded-md overflow-hidden bg-sv-elevated hover:scale-105 transition-transform duration-150 focus:outline-none"
      style={{ width: 'var(--sv-card-width)', height: 'var(--sv-card-height)' }}
      onClick={() => navigate(`/title/${encodeURIComponent(item.addonId)}/${encodeURIComponent(item.id)}`)}
      data-focusable="true"
    >
      {item.posterUrl ? (
        <img
          src={item.posterUrl}
          alt={item.title}
          loading="lazy"
          className="absolute inset-0 w-full h-full object-cover"
        />
      ) : (
        <div className="absolute inset-0 flex items-center justify-center bg-gradient-to-br from-sv-elevated to-sv-bg text-center px-3">
          <span className="text-sm text-sv-muted line-clamp-3">{item.title}</span>
        </div>
      )}

      {/* Hover overlay with title + year */}
      <div className="absolute inset-x-0 bottom-0 p-3 bg-gradient-to-t from-black via-black/70 to-transparent opacity-0 group-hover:opacity-100 transition-opacity">
        <h3 className="text-sm font-semibold line-clamp-2">{item.title}</h3>
        {item.year && <span className="text-xs text-sv-muted">{item.year}</span>}
      </div>
    </button>
  );
}
