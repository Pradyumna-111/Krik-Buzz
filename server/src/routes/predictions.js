import { Router } from 'express';
import { Match, Prediction, User } from '../models.js';
import { requireAuth } from '../auth.js';

export const router = Router({ mergeParams: true });

const BUCKETS = ['0-5', '6-10', '11+'];

// POST /api/matches/:id/predictions { innings, over, bucket }
router.post('/', requireAuth, async (req, res, next) => {
  try {
    const { id } = req.params;
    const { innings, over, bucket } = req.body ?? {};
    if (!BUCKETS.includes(bucket)) return next({ status: 400, message: 'bad_bucket' });
    if (!Number.isInteger(innings) || !Number.isInteger(over)) {
      return next({ status: 400, message: 'bad_innings_or_over' });
    }
    const match = await Match.findById(id);
    if (!match) return next({ status: 404, message: 'match_not_found' });

    // Lock: can only predict for an over that hasn't started yet in the current innings,
    // or any over in a future innings.
    const locked =
      innings < match.currentInnings ||
      (innings === match.currentInnings && over <= match.currentOver);
    if (locked) return next({ status: 409, message: 'over_locked' });

    try {
      const pred = await Prediction.create({
        matchId: id, userId: req.user._id, innings, over, bucket,
      });
      res.status(201).json({ prediction: pred });
    } catch (e) {
      if (e.code === 11000) return next({ status: 409, message: 'already_predicted' });
      throw e;
    }
  } catch (e) { next(e); }
});

// GET /api/matches/:id/leaderboard
export async function leaderboard(req, res, next) {
  try {
    const rows = await Prediction.aggregate([
      { $match: { matchId: req.params.id, scored: true } },
      { $group: { _id: '$userId', points: { $sum: '$points' }, predictions: { $sum: 1 } } },
      { $sort: { points: -1 } },
      { $limit: 50 },
    ]);
    const users = await User.find({ _id: { $in: rows.map(r => r._id) } }).lean();
    const byId = new Map(users.map(u => [u._id.toString(), u]));
    res.json({
      leaderboard: rows.map(r => ({
        userId: r._id,
        name: byId.get(r._id.toString())?.name ?? 'unknown',
        points: r.points,
        predictions: r.predictions,
      })),
    });
  } catch (e) { next(e); }
}
