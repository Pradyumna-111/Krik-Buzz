'use client';
import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { api } from '../../../lib/api';
import { openMatchSocket } from '../../../lib/ws';
import { scoreboardFrom } from '../../../lib/scoreboard';
import Scoreboard from '../../../components/Scoreboard';
import PredictionCard from '../../../components/PredictionCard';
import Leaderboard from '../../../components/Leaderboard';
import Chat from '../../../components/Chat';
import BallFeed from '../../../components/BallFeed';
import AskMatch from '../../../components/AskMatch';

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
        } else if (msg.type === 'commentary') {
          setBalls(prev => prev.map(b => b.seq === msg.seq ? { ...b, commentary: msg.commentary } : b));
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
  const thisOver = match
    ? balls.filter(b => b.innings === match.currentInnings && b.over === match.currentOver)
    : [];

  return (
    <main className="px-4 sm:px-6 py-5 flex flex-col gap-5">
      <header className="flex items-center justify-between">
        <Link href="/" className="text-sm text-neutral-400 hover:text-neutral-100 transition">← back</Link>
        <StatusPill status={status} />
      </header>

      {err && <p className="card p-4 text-red-400">{err}</p>}
      {!match && !err && <p className="card p-4 text-neutral-400">Loading match…</p>}

      {match && (
        <>
          <Scoreboard match={match} scoreboard={sb} thisOver={thisOver} />

          <div className="grid gap-5 lg:grid-cols-3">
            <div className="lg:col-span-2 flex flex-col gap-5">
              <PredictionCard matchId={id} innings={match.currentInnings} nextOver={match.currentOver + 1} />
              <BallFeed balls={balls} />
            </div>
            <aside className="flex flex-col gap-5">
              <AskMatch matchId={id} />
              <Leaderboard matchId={id} refreshKey={lbKey} />
              <Chat matchId={id} incoming={incomingChat} />
            </aside>
          </div>
        </>
      )}
    </main>
  );
}

function StatusPill({ status }) {
  const label = { connecting: 'connecting', open: 'live', synced: 'live', closed: 'reconnecting' }[status] ?? status;
  const dotColor = status === 'open' || status === 'synced' ? 'bg-emerald-400'
    : status === 'closed' ? 'bg-amber-400' : 'bg-neutral-500';
  return (
    <span className="chip bg-white/5 ring-1 ring-white/10 text-neutral-200">
      <span className={`inline-block h-2 w-2 rounded-full ${dotColor} ${status === 'open' || status === 'synced' ? 'live-dot' : ''}`} />
      {label}
    </span>
  );
}
