'use client';
import { describeBall } from '../lib/scoreboard';

export default function BallFeed({ balls }) {
  const recent = balls.slice(-40).reverse();
  return (
    <section className="card p-5" aria-label="Ball by ball">
      <div className="flex items-center justify-between mb-3">
        <h2 className="text-sm uppercase tracking-widest text-neutral-400">Ball by ball</h2>
        <span className="chip bg-white/5 text-neutral-300">{balls.length} balls</span>
      </div>
      {recent.length === 0 && <p className="text-neutral-500 text-sm">Waiting for the first ball…</p>}
      <ul className="divide-y divide-white/5">
        {recent.map(b => (
          <li key={b.seq} className="flex gap-3 py-2.5">
            <span className="text-neutral-500 text-xs tabular-nums w-10 pt-1 shrink-0">{b.over}.{b.ballInOver}</span>
            <span className={`shrink-0 h-7 min-w-[1.75rem] px-2 rounded-full grid place-items-center text-xs font-bold ${badge(b)}`}>
              {shortLabel(b)}
            </span>
            <div className="min-w-0 flex-1">
              <p className="text-sm text-neutral-200 truncate">
                <span className="text-neutral-400">{b.bowler}</span> to <span className="text-neutral-100">{b.batter}</span>
                <span className="text-neutral-500"> · {describeBall(b)}</span>
              </p>
              {b.commentary && <p className="text-xs text-neutral-400 mt-0.5 italic">"{b.commentary}"</p>}
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}

function shortLabel(b) {
  if (b.wicket) return 'W';
  if (!b.legal) return b.extras === 'wd' ? 'wd' : 'nb';
  return b.runs;
}
function badge(b) {
  if (b.wicket) return 'bg-red-500 text-white';
  if (b.runs === 6) return 'bg-amber-400 text-black';
  if (b.runs === 4) return 'bg-emerald-500 text-black';
  if (!b.legal) return 'bg-sky-500/80 text-white';
  return 'bg-white/5 text-neutral-200 ring-1 ring-white/10';
}
