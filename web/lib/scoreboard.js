export function scoreboardFrom(balls) {
  const innings = { 1: blank(), 2: blank() };
  for (const b of balls) {
    const s = innings[b.innings] ?? innings[1];
    s.runs += b.runs ?? 0;
    if (b.wicket) s.wickets += 1;
    if (b.legal) s.legalBalls += 1;
  }
  for (const n of [1, 2]) {
    const s = innings[n];
    s.overs = `${Math.floor(s.legalBalls / 6)}.${s.legalBalls % 6}`;
    s.runRate = s.legalBalls ? +(s.runs / (s.legalBalls / 6)).toFixed(2) : 0;
  }
  return innings;
}
function blank() { return { runs: 0, wickets: 0, legalBalls: 0, overs: '0.0', runRate: 0 }; }

export function describeBall(b) {
  if (!b.legal) return b.extras === 'wd' ? 'wide' : 'no ball';
  if (b.wicket) return 'WICKET';
  if (b.runs === 4) return 'FOUR';
  if (b.runs === 6) return 'SIX';
  return `${b.runs} run${b.runs === 1 ? '' : 's'}`;
}
