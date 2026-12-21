import { Router } from 'express';
import { Match } from '../models.js';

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
    res.json({ match });
  } catch (e) { next(e); }
});
