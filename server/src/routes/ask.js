import { Router } from 'express';
import { askMatch } from '../ai/ask.js';
import { Match } from '../models.js';

export const router = Router({ mergeParams: true });

// POST /api/matches/:id/ask { question }
router.post('/', async (req, res, next) => {
  try {
    const question = (req.body?.question ?? '').toString().trim();
    if (!question) return next({ status: 400, message: 'empty_question' });
    if (question.length > 300) return next({ status: 400, message: 'question_too_long' });

    const match = await Match.findById(req.params.id).lean();
    if (!match) return next({ status: 404, message: 'match_not_found' });

    const { answer, grounded } = await askMatch(req.params.id, question);
    res.json({ answer, grounded });
  } catch (e) { next(e); }
});
