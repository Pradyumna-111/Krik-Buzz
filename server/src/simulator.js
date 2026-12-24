import { Match, Ball } from './models.js';
import { publish } from './hub.js';
import { scoreOver } from './scoring.js';
import { commentOnBall } from './ai/commentary.js';

const BATTERS = ['Rohit', 'Gill', 'Kohli', 'Iyer', 'Rahul', 'Hardik', 'Jadeja'];
const BOWLERS = ['Starc', 'Cummins', 'Hazlewood', 'Zampa', 'Maxwell'];
const INTERVAL_MS = 3000;

const running = new Map(); // matchId -> timer

function pick(arr) { return arr[Math.floor(Math.random() * arr.length)]; }

function rollDelivery() {
  const r = Math.random();
  // ~6% wides, ~3% no-balls, ~4% wickets, rest runs 0-6
  if (r < 0.06) return { legal: false, extras: 'wd', runs: 1, wicket: false };
  if (r < 0.09) return { legal: false, extras: 'nb', runs: 1, wicket: false };
  if (r < 0.13) return { legal: true, extras: null, runs: 0, wicket: true };
  const runRoll = Math.random();
  const runs = runRoll < 0.45 ? 0
             : runRoll < 0.75 ? 1
             : runRoll < 0.88 ? 2
             : runRoll < 0.93 ? 3
             : runRoll < 0.98 ? 4
             : 6;
  return { legal: true, extras: null, runs, wicket: false };
}

async function tick(matchId) {
  const match = await Match.findById(matchId);
  if (!match || match.status !== 'live') return;

  const d = rollDelivery();
  const seq = match.nextSeq;

  // Derive ballInOver from count of legal balls already in the current over.
  const legalInOver = await Ball.countDocuments({
    matchId, innings: match.currentInnings, over: match.currentOver, legal: true,
  });
  const ballInOver = d.legal ? legalInOver + 1 : legalInOver;

  const ball = await Ball.create({
    matchId,
    seq,
    innings: match.currentInnings,
    over: match.currentOver,
    ballInOver,
    legal: d.legal,
    runs: d.runs,
    extras: d.extras,
    wicket: d.wicket,
    batter: pick(BATTERS),
    bowler: pick(BOWLERS),
    commentary: null, // Day 4 fills this asynchronously
  });

  // Advance counters.
  match.nextSeq = seq + 1;
  let overEnded = null;
  if (d.legal && ballInOver >= 6) {
    overEnded = { innings: match.currentInnings, over: match.currentOver };
    match.currentOver += 1;
    // Loop forever: on demo we never end innings, just keep going.
  }
  await match.save();

  if (overEnded) {
    scoreOver(matchId, overEnded.innings, overEnded.over)
      .then(r => publish(matchId, { type: 'over_end', ...overEnded, ...r }))
      .catch(e => console.error('[sim] score error', e));
  }

  publish(matchId, { type: 'ball', seq, ball: ball.toObject() });

  // Commentary runs AFTER publish → never blocks the live feed (M6a).
  commentOnBall(ball.toObject()).catch(e => console.error('[sim] commentary error', e));
}

export function startSimulator(matchId = 'demo') {
  if (running.has(matchId)) return;
  const t = setInterval(() => { tick(matchId).catch(e => console.error('[sim] tick error', e)); }, INTERVAL_MS);
  running.set(matchId, t);
  console.log(`[sim] started for ${matchId} every ${INTERVAL_MS}ms`);
}

export function stopSimulator(matchId = 'demo') {
  const t = running.get(matchId);
  if (t) { clearInterval(t); running.delete(matchId); }
}

export function isRunning(matchId) { return running.has(matchId); }
