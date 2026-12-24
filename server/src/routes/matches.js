import { Router } from 'express';
import { Match, Ball } from '../models.js';
import { scoreboardFrom } from '../scoreboard.js';
import { requireAuth, requireRole } from '../auth.js';
import { startSimulator, stopSimulator, isRunning } from '../simulator.js';
import { router as predictionsRouter, leaderboard } from './predictions.js';
import { router as chatRouter } from './chat.js';
import { router as askRouter } from './ask.js';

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

router.get('/:id/leaderboard', leaderboard);

router.post('/:id/simulate', requireAuth, requireRole('admin'), async (req, res, next) => {
  try {
    const action = req.body?.action ?? 'start';
    if (action === 'start') startSimulator(req.params.id);
    else if (action === 'stop') stopSimulator(req.params.id);
    else return next({ status: 400, message: 'bad_action' });
    res.json({ running: isRunning(req.params.id) });
  } catch (e) { next(e); }
});

router.use('/:id/predictions', predictionsRouter);
router.use('/:id/chat', chatRouter);
router.use('/:id/ask', askRouter);
