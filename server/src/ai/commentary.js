import { Ball } from '../models.js';
import { generate } from '../llm.js';
import { publish } from '../hub.js';

// Fallback: deterministic one-liner from the ball data. Never invents stats.
function fallback(b) {
  if (b.wicket) return `OUT! ${b.bowler} gets ${b.batter}.`;
  if (!b.legal) return b.extras === 'wd' ? `Wide signalled — one extra.` : `No ball — free hit coming.`;
  if (b.runs === 6) return `SIX! ${b.batter} launches ${b.bowler} over the ropes.`;
  if (b.runs === 4) return `FOUR! ${b.batter} times it sweetly off ${b.bowler}.`;
  if (b.runs === 0) return `${b.bowler} to ${b.batter}, no run, tight line.`;
  return `${b.bowler} to ${b.batter}, ${b.runs} run${b.runs === 1 ? '' : 's'}.`;
}

export async function commentOnBall(ball) {
  // Build a tight, factual user prompt so the model can't invent anything.
  const user = JSON.stringify({
    over: ball.over, ballInOver: ball.ballInOver,
    bowler: ball.bowler, batter: ball.batter,
    runs: ball.runs, legal: ball.legal, extras: ball.extras, wicket: ball.wicket,
  });
  const system = `You are a cricket commentator. Reply with ONE short line (<=18 words) about this delivery only. Use only the facts given. Do not invent names, scores, or history.`;

  let line = await generate({ system, user, temperature: 0.6, maxTokens: 60 });
  if (!line) line = fallback(ball);
  line = line.replace(/\s+/g, ' ').trim().slice(0, 140);

  await Ball.updateOne({ matchId: ball.matchId, seq: ball.seq }, { $set: { commentary: line } });
  publish(ball.matchId, { type: 'commentary', seq: ball.seq, commentary: line });
  return line;
}
