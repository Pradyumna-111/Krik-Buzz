'use client';
import { useEffect, useRef, useState } from 'react';
import { api, tokenStore } from '../lib/api';

export default function Chat({ matchId, incoming }) {
  const [msgs, setMsgs] = useState([]);
  const [text, setText] = useState('');
  const [err, setErr] = useState(null);
  const [busy, setBusy] = useState(false);
  const endRef = useRef(null);

  useEffect(() => {
    let dead = false;
    api(`/api/matches/${matchId}/chat?limit=50`)
      .then(d => { if (!dead) setMsgs(d.messages); })
      .catch(e => { if (!dead) setErr(e.message); });
    return () => { dead = true; };
  }, [matchId]);

  useEffect(() => { if (incoming) setMsgs(prev => [...prev, incoming]); }, [incoming]);
  useEffect(() => { endRef.current?.scrollIntoView({ behavior: 'smooth' }); }, [msgs.length]);

  async function send(e) {
    e.preventDefault();
    const token = tokenStore.get();
    if (!token) { setErr('Log in to chat.'); return; }
    if (!text.trim()) return;
    setBusy(true); setErr(null);
    try {
      await api(`/api/matches/${matchId}/chat`, { method: 'POST', token, body: { text: text.trim() } });
      setText('');
    } catch (e) {
      setErr(
        e.message === 'rate_limited' ? 'Slow down — 5 messages per 10s.'
        : e.message?.startsWith('blocked_') ? 'Message blocked by moderation.'
        : e.message
      );
    } finally { setBusy(false); }
  }

  return (
    <section className="card p-5 flex flex-col" aria-label="Fan chat">
      <div className="flex items-center justify-between mb-3">
        <h2 className="text-sm uppercase tracking-widest text-neutral-400">Fan chat</h2>
        <span className="chip bg-white/5 text-neutral-300">{msgs.length}</span>
      </div>
      <div className="flex-1 max-h-72 overflow-y-auto space-y-2 pr-1">
        {msgs.length === 0 && <p className="text-neutral-500 text-sm">Be the first to say something.</p>}
        {msgs.map(m => (
          <div key={m.id ?? m._id ?? m._key} className="text-sm leading-snug">
            <span className="font-semibold text-emerald-300">{m.name}</span>
            <span className="text-neutral-200"> {m.text}</span>
          </div>
        ))}
        <div ref={endRef} />
      </div>
      <form onSubmit={send} className="mt-3 flex gap-2">
        <input
          className="flex-1 rounded-lg bg-white/5 ring-1 ring-white/10 px-3 py-2 text-sm placeholder:text-neutral-500 focus:outline-none focus:ring-emerald-500/50"
          value={text}
          onChange={e => setText(e.target.value)}
          maxLength={280}
          placeholder="Say something nice…"
          aria-label="Chat message"
        />
        <button disabled={busy} className="btn-primary disabled:opacity-50">send</button>
      </form>
      {err && <p role="alert" className="text-red-400 text-xs mt-2">{err}</p>}
    </section>
  );
}
