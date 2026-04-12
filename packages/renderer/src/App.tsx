import { useEffect } from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { Layout } from './components/layout/Layout.js';
import { ProfileSelect } from './pages/ProfileSelect.js';
import { Home } from './pages/Home.js';
import { Search } from './pages/Search.js';
import { TitlePage } from './pages/TitlePage.js';
import { WatchPage } from './pages/WatchPage.js';
import { LiveTV } from './pages/LiveTV.js';
import { Settings } from './pages/Settings.js';
import { useUserStore } from './stores/userStore.js';

export default function App() {
  const { activeProfile, tvMode } = useUserStore();

  useEffect(() => {
    document.documentElement.classList.toggle('tv-mode', tvMode);
  }, [tvMode]);

  // If no profile is selected, force the profile picker
  if (!activeProfile) {
    return (
      <Routes>
        <Route path="*" element={<ProfileSelect />} />
      </Routes>
    );
  }

  return (
    <Routes>
      <Route element={<Layout />}>
        <Route path="/" element={<Home />} />
        <Route path="/search" element={<Search />} />
        <Route path="/live" element={<LiveTV />} />
        <Route path="/settings" element={<Settings />} />
        <Route path="/title/:addonId/:contentId" element={<TitlePage />} />
      </Route>
      {/* Watch page renders outside Layout to go fullscreen */}
      <Route path="/watch/:addonId/:contentId" element={<WatchPage />} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
