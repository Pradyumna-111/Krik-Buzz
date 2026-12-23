'use client';
import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { api } from '../../../lib/api';
import { openMatchSocket } from '../../../lib/ws';
import { scoreboardFrom, describeBall } from '../../../lib/scoreboard';
import PredictionCard from '../../../components/PredictionCard';
import Leaderboard from '../../../components/Leaderboard';
import Chat from '../../../components/Chat';

export default function MatchPage({ params }) {
  const { id } = params;
  const [match, setMatch] = useState(null);
  const [balls, setBalls] = useState([]);
  const [status, setStatus] = useState('connecting');
  const [err, setErr] = useState(null);
  const [incomingChat, setIncomingChat] = useState(null);
  const [lbKey, setLbKey] = useState(0);
  const lastSeqRef = useRef(0);

  useEffect(() => {
    let dead = false;
    (async () => {
      try {
        const { match } = await api(`/api/matches/${id}`);
        const { balls } = await api(`/api/matches/${id}/balls?since=0`);
        if (dead) return;
        setMatch(match);
        setBalls(balls);
        lastSeqRef.current = balls.at(-1)?.seq ?? 0;
      } catch (e) { if (!dead) setErr(e.message); }
    })();
    return () => { dead = true; };
  }, [id]);

  useEffect(() => {
    if (!match) return;
    const close = openMatchSocket({
      matchId: id,
      getSince: () => lastSeqRef.current,
      onMessage: (msg) => {
        if (msg.type === 'ball') {
          setBalls(prev => {
            if (msg.ball.seq <= (prev.at(-1)?.seq ?? 0)) return prev;
            lastSeqRef.current = msg.ball.seq;
            return [...prev, msg.ball];
          });
          setMatch(m => m ? { ...m, currentInnings: msg.ball.innings, currentOver: msg.ball.over } : m);
        } else if (msg.type === 'chat') {
          setIncomingChat({ ...msg.message, _key: Date.now() + Math.random() });
        } else if (msg.type === 'over_end') {
          setLbKey(k => k + 1);
        }
      },
      onStatus: setStatus,
    });
    return close;
  }, [id, match]);

  const sb = scoreboardFrom(balls);
  const current = sb[match?.currentInnings ?? 1];
  const recent = balls.slice(-30).reverse();

  return (
    <main className="p-4 flex-1 flex flex-col">
      <header className="flex items-center justify-between mb-4">
        <Link href="/" className="text-sm underline text-neutral-400">← back</Link>
        <StatusPill status={status} />
      </header>

      {err && <p className="text-red-400">{err}</p>}
      {!match && !err && <p className="text-neutral-400">Loading…</p>}

      {match && (
        <>
          <section className="rounded-xl bg-neutral-900 p-4 mb-4">
            <p className="text-xs uppercase tracking-wide text-neutral-400">{match.teams.join(' vs ')}</p>
            <p className="text-4xl font-bold mt-1">
              {current.runs}/{current.wickets}
              <span className="text-lg text-neutral-400 font-normal"> ({current.overs} ov)</span>
            </p>
            <p className="text-sm text-neutral-400 mt-1">RR {current.runRate} · innings {match.currentInnings}</p>
          </section>

          <PredictionCard matchId={id} innings={match.currentInnings} nextOver={match.currentOver + 1} />
          <Leaderboard matchId={id} refreshKey={lbKey} />

          <section className="mb-4">
            <h2 className="text-sm uppercase tracking-wide text-neutral-400 mb-2">Ball by ball</h2>
            {recent.length === 0 && <p className="text-neutral-500 text-sm">Waiting for the first ball…</p>}
            <ul className="space-y-1">
              {recent.map(b => (
                <li key={b.seq} className="flex items-baseline gap-2 text-sm">
                  <span className="text-neutral-500 w-10 tabular-nums">{b.over}.{b.ballInOver}</span>
                  <span className={pillColor(b)}>{describeBall(b)}</span>
                  <span className="text-neutral-400 truncate">{b.bowler} → {b.batter}</span>
                </li>
              ))}
            </ul>
          </section>

          <Chat matchId={id} incoming={incomingChat} />
        </>
      )}
    </main>
  );
}

function pillColor(b) {
  if (b.wicket) return 'text-red-400 font-semibold';
  if (b.runs === 6) return 'text-amber-400 font-semibold';
  if (b.runs === 4) return 'text-emerald-400 font-semibold';
  if (!b.legal) return 'text-sky-400';
  return 'text-neutral-100';
}

function StatusPill({ status }) {
  const label = { connecting: 'connecting', open: 'live', synced: 'live', closed: 'reconnecting' }[status] ?? status;
  const color = status === 'open' || status === 'synced' ? 'bg-emerald-500' : status === 'closed' ? 'bg-amber-500' : 'bg-neutral-500';
  return (
    <span className="inline-flex items-center gap-1.5 text-xs text-neutral-300">
      <span className={`inline-block h-2 w-2 rounded-full ${color}`} /> {label}
    </span>
  );
}
