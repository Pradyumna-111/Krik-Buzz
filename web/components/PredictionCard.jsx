'use client';
import { useState } from 'react';
import { api, tokenStore } from '../lib/api';

const BUCKETS = ['0-5', '6-10', '11+'];

export default function PredictionCard({ matchId, innings, nextOver }) {
  const [picked, setPicked] = useState(null);
  const [status, setStatus] = useState(null);

  async function pick(bucket) {
    const token = tokenStore.get();
    if (!token) { setStatus('Please log in to predict.'); return; }
    setPicked(bucket); setStatus('…');
    try {
      await api(`/api/matches/${matchId}/predictions`, {
        method: 'POST', token, body: { innings, over: nextOver, bucket },
      });
      setStatus(`Locked in ${bucket} for over ${nextOver + 1}`);
    } catch (e) {
      setPicked(null);
      setStatus(e.message === 'already_predicted' ? 'Already predicted this over.'
        : e.message === 'over_locked' ? 'Too late for this over.'
        : e.message);
    }
  }

  return (
    <section className="rounded-xl bg-neutral-900 p-4 mb-4" aria-label="Predict next over">
      <h2 className="text-sm uppercase tracking-wide text-neutral-400 mb-2">
        Next over ({nextOver + 1}) — runs?
      </h2>
      <div className="grid grid-cols-3 gap-2">
        {BUCKETS.map(b => (
          <button
            key={b}
            onClick={() => pick(b)}
            disabled={picked !== null}
            className={`py-2 rounded font-semibold text-sm ${picked === b ? 'bg-white text-black' : 'bg-neutral-800 text-neutral-100'} disabled:opacity-60`}
          >
            {b}
          </button>
        ))}
      </div>
      {status && <p className="text-xs text-neutral-400 mt-2">{status}</p>}
    </section>
  );
}
