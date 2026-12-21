import jwt from 'jsonwebtoken';
import { User } from './models.js';

const secret = () => process.env.JWT_SECRET ?? 'dev-secret';

export function sign(user) {
  return jwt.sign({ sub: user._id.toString(), role: user.role }, secret(), { expiresIn: '7d' });
}

export function publicUser(u) {
  return { id: u._id, email: u.email, name: u.name, role: u.role };
}

export async function requireAuth(req, _res, next) {
  try {
    const h = req.headers.authorization ?? '';
    const token = h.startsWith('Bearer ') ? h.slice(7) : null;
    if (!token) return next({ status: 401, message: 'missing_token' });
    const payload = jwt.verify(token, secret());
    const user = await User.findById(payload.sub);
    if (!user) return next({ status: 401, message: 'invalid_token' });
    req.user = user;
    next();
  } catch {
    next({ status: 401, message: 'invalid_token' });
  }
}

export function requireRole(role) {
  return (req, _res, next) => {
    if (!req.user || req.user.role !== role) return next({ status: 403, message: 'forbidden' });
    next();
  };
}
