import { Router } from 'express';
import bcrypt from 'bcryptjs';
import { User } from '../models.js';
import { sign, publicUser } from '../auth.js';

export const router = Router();

router.post('/signup', async (req, res, next) => {
  try {
    const { email, password, name } = req.body ?? {};
    if (!email || !password || !name) return next({ status: 400, message: 'email_password_name_required' });
    if (password.length < 8) return next({ status: 400, message: 'password_too_short' });
    const exists = await User.findOne({ email: email.toLowerCase() });
    if (exists) return next({ status: 409, message: 'email_in_use' });
    const passwordHash = await bcrypt.hash(password, 10);
    const user = await User.create({ email, passwordHash, name, role: 'fan' });
    res.status(201).json({ token: sign(user), user: publicUser(user) });
  } catch (e) { next(e); }
});

router.post('/login', async (req, res, next) => {
  try {
    const { email, password } = req.body ?? {};
    if (!email || !password) return next({ status: 400, message: 'email_password_required' });
    const user = await User.findOne({ email: email.toLowerCase() });
    if (!user) return next({ status: 401, message: 'invalid_credentials' });
    const ok = await bcrypt.compare(password, user.passwordHash);
    if (!ok) return next({ status: 401, message: 'invalid_credentials' });
    res.json({ token: sign(user), user: publicUser(user) });
  } catch (e) { next(e); }
});
