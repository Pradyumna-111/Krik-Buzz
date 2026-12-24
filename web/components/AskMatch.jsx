'use client';
import { useState } from 'react';
import { api } from '../lib/api';

const SUGGESTIONS = ['Who is the top scorer?', 'Best bowler so far?', 'What is the score?'];

export default function AskMatch({ matchId }) {
  const [q, setQ] = useState('');
  const [answer, setAnswer] = useState(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState(null);

  async function ask(question) {
    const text = (question ?? q).trim();
    if (!text) return;
    setBusy(true); setErr(null); setAnswer(null);
    try {
      const { answer } = await api(`/api/matches/${matchId}/ask`, { method: 'POST', body: { question: text } });
      setAnswer(answer);
      setQ(text);
    } catch (e) { setErr(e.message); }
    finally { setBusy(false); }
  }

  return (
    <section className="card p-5" aria-label="Ask the match">
      <div className="flex items-center justify-between mb-3">
        <h2 className="text-sm uppercase tracking-widest text-neutral-400">Ask the match</h2>
        <span className="chip bg-emerald-500/15 text-emerald-300 ring-1 ring-emerald-500/30">AI</span>
      </div>
      <form onSubmit={e => { e.preventDefault(); ask(); }} className="flex gap-2">
        <input
          className="flex-1 rounded-lg bg-white/5 ring-1 ring-white/10 px-3 py-2 text-sm placeholder:text-neutral-500 focus:outline-none focus:ring-emerald-500/50"
          value={q}
          onChange={e => setQ(e.target.value)}
          placeholder="Who is the top scorer?"
          maxLength={300}
          aria-label="Question"
        />
        <button disabled={busy} className="btn-primary disabled:opacity-50">{busy ? '…' : 'ask'}</button>
      </form>
      <div className="flex flex-wrap gap-1.5 mt-2">
        {SUGGESTIONS.map(s => (
          <button key={s} onClick={() => ask(s)} disabled={busy} className="chip bg-white/5 hover:bg-white/10 text-neutral-300 disabled:opacity-50">
            {s}
          </button>
        ))}
      </div>
      {answer && (
        <div className="mt-3 rounded-lg bg-emerald-500/10 ring-1 ring-emerald-500/30 p-3 text-sm text-emerald-100">
          {answer}
        </div>
      )}
      {err && <p role="alert" className="text-red-400 text-xs mt-2">{err}</p>}
    </section>
  );
}
