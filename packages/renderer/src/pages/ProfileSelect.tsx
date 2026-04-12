import { useEffect, useState } from 'react';
import { Plus } from 'lucide-react';
import { userApi } from '../api/user.js';
import { useUserStore } from '../stores/userStore.js';

export function ProfileSelect() {
  const { profiles, setProfiles, setActiveProfile } = useUserStore();
  const [creating, setCreating] = useState(false);
  const [newName, setNewName] = useState('');
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    userApi
      .listProfiles()
      .then(({ profiles }) => setProfiles(profiles))
      .catch((err) => setError((err as Error).message));
  }, [setProfiles]);

  async function createProfile() {
    if (!newName.trim()) return;
    try {
      const { profile } = await userApi.createProfile(newName.trim());
      setProfiles([...profiles, profile]);
      setActiveProfile(profile);
    } catch (err) {
      setError((err as Error).message);
    }
  }

  return (
    <div className="min-h-screen flex flex-col items-center justify-center px-4">
      <h1 className="text-4xl md:text-6xl font-light mb-12">Who's watching?</h1>

      <div className="flex flex-wrap gap-8 justify-center mb-12">
        {profiles.map((profile) => (
          <button
            key={profile.id}
            onClick={() => setActiveProfile(profile)}
            className="group flex flex-col items-center gap-3 focus:outline-none"
            data-focusable="true"
          >
            <div className="w-32 h-32 md:w-40 md:h-40 rounded-md bg-gradient-to-br from-sv-accent to-pink-600 group-hover:ring-4 ring-white flex items-center justify-center text-5xl font-black">
              {profile.name.slice(0, 1).toUpperCase()}
            </div>
            <span className="text-sv-muted group-hover:text-white">{profile.name}</span>
          </button>
        ))}

        {!creating && (
          <button
            onClick={() => setCreating(true)}
            className="flex flex-col items-center gap-3 focus:outline-none"
            data-focusable="true"
          >
            <div className="w-32 h-32 md:w-40 md:h-40 rounded-md border-2 border-dashed border-sv-muted hover:border-white flex items-center justify-center">
              <Plus size={48} className="text-sv-muted" />
            </div>
            <span className="text-sv-muted">Add profile</span>
          </button>
        )}
      </div>

      {creating && (
        <div className="flex gap-2">
          <input
            autoFocus
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && void createProfile()}
            placeholder="Profile name"
            className="bg-sv-elevated text-white px-4 py-2 rounded border border-sv-border focus:border-white outline-none"
          />
          <button
            onClick={() => void createProfile()}
            className="bg-sv-accent hover:bg-sv-accent-hover px-4 py-2 rounded font-semibold"
          >
            Create
          </button>
        </div>
      )}

      {error && <p className="text-sv-accent mt-6">{error}</p>}
    </div>
  );
}
