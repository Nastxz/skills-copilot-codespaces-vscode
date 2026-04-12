import { NavLink, useNavigate } from 'react-router-dom';
import { Search as SearchIcon, Settings as SettingsIcon, Tv } from 'lucide-react';
import { useUserStore } from '../../stores/userStore.js';

export function Navbar() {
  const navigate = useNavigate();
  const { activeProfile, setActiveProfile } = useUserStore();

  return (
    <nav
      className="fixed top-0 left-0 right-0 z-40 h-[var(--sv-nav-height)] flex items-center px-8 bg-gradient-to-b from-black/90 to-transparent backdrop-blur-sm"
    >
      <div className="text-sv-accent font-black text-2xl tracking-tight mr-10">STREAMVAULT</div>

      <div className="flex gap-6 text-sm font-medium">
        <NavLink to="/" className={({ isActive }) => (isActive ? 'text-white' : 'text-sv-muted hover:text-white')}>
          Home
        </NavLink>
        <NavLink to="/live" className={({ isActive }) => (isActive ? 'text-white' : 'text-sv-muted hover:text-white')}>
          Live TV
        </NavLink>
      </div>

      <div className="ml-auto flex items-center gap-4">
        <button
          onClick={() => navigate('/search')}
          aria-label="Search"
          className="p-2 rounded hover:bg-white/10"
        >
          <SearchIcon size={20} />
        </button>
        <button
          onClick={() => navigate('/settings')}
          aria-label="Settings"
          className="p-2 rounded hover:bg-white/10"
        >
          <SettingsIcon size={20} />
        </button>
        {activeProfile && (
          <button
            onClick={() => setActiveProfile(null)}
            className="flex items-center gap-2 text-sm hover:bg-white/10 px-3 py-1.5 rounded"
            title="Switch profile"
          >
            <Tv size={16} />
            <span>{activeProfile.name}</span>
          </button>
        )}
      </div>
    </nav>
  );
}
