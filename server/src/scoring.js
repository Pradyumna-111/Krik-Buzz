import { Ball, Prediction } from './models.js';

export function bucketFor(runs) {
  if (runs <= 5) return '0-5';
  if (runs <= 10) return '6-10';
  return '11+';
}

const NEIGHBOUR = { '0-5': '6-10', '6-10': '0-5', '11+': '6-10' };

// Score all unscored predictions for a finished over.
export async function scoreOver(matchId, innings, over) {
  const balls = await Ball.find({ matchId, innings, over }).lean();
  const runs = balls.reduce((n, b) => n + (b.runs ?? 0), 0);
  const actual = bucketFor(runs);
  const neighbour = NEIGHBOUR[actual];

  const preds = await Prediction.find({ matchId, innings, over, scored: false });
  for (const p of preds) {
    p.points = p.bucket === actual ? 10 : p.bucket === neighbour ? 3 : 0;
    p.scored = true;
    await p.save();
  }
  return { runs, actual, scored: preds.length };
}
