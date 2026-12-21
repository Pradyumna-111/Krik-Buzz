'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { api, tokenStore } from '../lib/api';

export default function Home() {
  const [matches, setMatches] = useState(null);
  const [err, setErr] = useState(null);
  const [user, setUser] = useState(null);

  useEffect(() => {
    const raw = typeof window !== 'undefined' ? localStorage.getItem('kb_user') : null;
    if (raw) setUser(JSON.parse(raw));
    api('/api/matches').then(d => setMatches(d.matches)).catch(e => setErr(e.message));
  }, []);

  function logout() {
    tokenStore.clear();
    localStorage.removeItem('kb_user');
    setUser(null);
  }

  return (
    <main className="p-4 flex-1">
      <header className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold">Krikbuzz Live</h1>
        {user ? (
          <div className="flex items-center gap-2 text-sm">
            <span className="text-neutral-400">{user.name}</span>
            <button onClick={logout} className="underline">log out</button>
          </div>
        ) : (
          <nav className="flex gap-3 text-sm">
            <Link href="/login" className="underline">log in</Link>
            <Link href="/signup" className="underline">sign up</Link>
          </nav>
        )}
      </header>

      <section>
        <h2 className="text-sm uppercase tracking-wide text-neutral-400 mb-2">Live matches</h2>
        {err && <p className="text-red-400">Can't reach the server: {err}</p>}
        {!err && matches === null && <p className="text-neutral-400">Loading…</p>}
        {matches?.length === 0 && <p className="text-neutral-400">No matches yet.</p>}
        <ul className="space-y-2">
          {matches?.map(m => (
            <li key={m._id} className="rounded-lg bg-neutral-900 p-4 flex items-center justify-between">
              <div>
                <p className="font-semibold">{m.teams?.join(' vs ')}</p>
                <p className="text-xs text-neutral-400">{m.status}</p>
              </div>
              <Link href={`/match/${m._id}`} className="text-sm underline">open</Link>
            </li>
          ))}
        </ul>
      </section>
    </main>
  );
}
