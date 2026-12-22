import { Router } from 'express';
import { Match, Ball } from '../models.js';
import { scoreboardFrom } from '../scoreboard.js';

export const router = Router();

router.get('/', async (_req, res, next) => {
  try {
    const matches = await Match.find().lean();
    res.json({ matches });
  } catch (e) { next(e); }
});

router.get('/:id', async (req, res, next) => {
  try {
    const match = await Match.findById(req.params.id).lean();
    if (!match) return next({ status: 404, message: 'match_not_found' });
    const balls = await Ball.find({ matchId: match._id }).sort({ seq: 1 }).lean();
    res.json({ match, scoreboard: scoreboardFrom(balls), lastSeq: balls.at(-1)?.seq ?? 0 });
  } catch (e) { next(e); }
});

router.get('/:id/balls', async (req, res, next) => {
  try {
    const since = Number(req.query.since ?? 0);
    const balls = await Ball.find({ matchId: req.params.id, seq: { $gt: since } })
      .sort({ seq: 1 }).limit(500).lean();
    res.json({ balls });
  } catch (e) { next(e); }
});
