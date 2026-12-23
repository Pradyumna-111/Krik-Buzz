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

  useEffect(() => {
    if (!incoming) return;
    setMsgs(prev => [...prev, incoming]);
  }, [incoming]);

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
      setErr(e.message === 'rate_limited' ? 'Slow down (5 per 10s).' : e.message);
    } finally { setBusy(false); }
  }

  return (
    <section className="rounded-xl bg-neutral-900 p-4" aria-label="Fan chat">
      <h2 className="text-sm uppercase tracking-wide text-neutral-400 mb-2">Fan chat</h2>
      <div className="max-h-56 overflow-y-auto space-y-1 text-sm mb-2">
        {msgs.length === 0 && <p className="text-neutral-500">Be the first to say something.</p>}
        {msgs.map(m => (
          <p key={m.id ?? m._id}>
            <span className="text-neutral-400">{m.name}: </span>
            <span>{m.text}</span>
          </p>
        ))}
        <div ref={endRef} />
      </div>
      <form onSubmit={send} className="flex gap-2">
        <input
          className="flex-1 rounded bg-neutral-800 px-3 py-2 text-sm"
          value={text}
          onChange={e => setText(e.target.value)}
          maxLength={280}
          placeholder="Say something…"
          aria-label="Chat message"
        />
        <button disabled={busy} className="rounded bg-white text-black px-3 text-sm font-semibold disabled:opacity-50">
          send
        </button>
      </form>
      {err && <p role="alert" className="text-red-400 text-xs mt-1">{err}</p>}
    </section>
  );
}
