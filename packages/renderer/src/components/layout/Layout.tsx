import { Outlet } from 'react-router-dom';
import { Navbar } from './Navbar.js';

export function Layout() {
  return (
    <div className="min-h-screen bg-sv-bg text-white">
      <Navbar />
      <main className="pt-[var(--sv-nav-height)]">
        <Outlet />
      </main>
    </div>
  );
}
