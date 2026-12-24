import { Router } from 'express';
import { ChatMessage, Match } from '../models.js';
import { requireAuth } from '../auth.js';
import { publish } from '../hub.js';
import { moderate } from '../ai/moderation.js';

export const router = Router({ mergeParams: true });

// Rate limit: 5 messages / 10s / (user, match). In-memory ring per key.
const WINDOW_MS = 10_000;
const MAX = 5;
const buckets = new Map(); // key -> number[] timestamps

function allow(key) {
  const now = Date.now();
  const arr = (buckets.get(key) ?? []).filter(t => now - t < WINDOW_MS);
  if (arr.length >= MAX) { buckets.set(key, arr); return false; }
  arr.push(now);
  buckets.set(key, arr);
  return true;
}

// POST /api/matches/:id/chat { text }
router.post('/', requireAuth, async (req, res, next) => {
  try {
    const { id } = req.params;
    const text = (req.body?.text ?? '').toString().trim();
    if (!text) return next({ status: 400, message: 'empty_text' });
    if (text.length > 280) return next({ status: 400, message: 'text_too_long' });

    const match = await Match.findById(id).lean();
    if (!match) return next({ status: 404, message: 'match_not_found' });

    const key = `${id}:${req.user._id}`;
    if (!allow(key)) return next({ status: 429, message: 'rate_limited' });

    const verdict = await moderate(text);
    if (verdict.blocked) {
      await ChatMessage.create({
        matchId: id, userId: req.user._id, name: req.user.name, text, blocked: true,
      });
      return next({ status: 422, message: `blocked_${verdict.reason}` });
    }

    const msg = await ChatMessage.create({
      matchId: id, userId: req.user._id, name: req.user.name, text,
    });

    publish(id, {
      type: 'chat',
      message: { id: msg._id, name: msg.name, text: msg.text, createdAt: msg.createdAt },
    });

    res.status(201).json({ message: msg });
  } catch (e) { next(e); }
});

// GET /api/matches/:id/chat?limit=50
router.get('/', async (req, res, next) => {
  try {
    const limit = Math.min(Number(req.query.limit ?? 50), 200);
    const messages = await ChatMessage.find({ matchId: req.params.id, blocked: false })
      .sort({ createdAt: -1 }).limit(limit).lean();
    res.json({ messages: messages.reverse() });
  } catch (e) { next(e); }
});
