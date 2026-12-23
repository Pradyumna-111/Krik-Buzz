'use client';
import { useEffect, useState } from 'react';
import { api } from '../lib/api';

export default function Leaderboard({ matchId, refreshKey }) {
  const [rows, setRows] = useState(null);
  const [err, setErr] = useState(null);

  useEffect(() => {
    let dead = false;
    api(`/api/matches/${matchId}/leaderboard`)
      .then(d => { if (!dead) setRows(d.leaderboard); })
      .catch(e => { if (!dead) setErr(e.message); });
    return () => { dead = true; };
  }, [matchId, refreshKey]);

  return (
    <section className="rounded-xl bg-neutral-900 p-4 mb-4" aria-label="Leaderboard">
      <h2 className="text-sm uppercase tracking-wide text-neutral-400 mb-2">Leaderboard</h2>
      {err && <p className="text-red-400 text-sm">{err}</p>}
      {!err && rows === null && <p className="text-neutral-400 text-sm">Loading…</p>}
      {rows?.length === 0 && <p className="text-neutral-500 text-sm">No scored predictions yet.</p>}
      <ol className="space-y-1 text-sm">
        {rows?.map((r, i) => (
          <li key={r.userId} className="flex justify-between">
            <span><span className="text-neutral-500 tabular-nums mr-2">{i + 1}.</span>{r.name}</span>
            <span className="tabular-nums">{r.points}</span>
          </li>
        ))}
      </ol>
    </section>
  );
}
