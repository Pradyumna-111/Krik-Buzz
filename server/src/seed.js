import bcrypt from 'bcryptjs';
import { User, Match } from './models.js';

export async function seed() {
  const existing = await Match.findById('demo');
  if (!existing) {
    await Match.create({
      _id: 'demo',
      teams: ['IND', 'AUS'],
      status: 'live',
      startedAt: new Date(),
    });
    console.log('[seed] demo match created');
  }

  async function ensureUser(email, password, name, role) {
    const u = await User.findOne({ email });
    if (u) return;
    await User.create({ email, name, role, passwordHash: await bcrypt.hash(password, 10) });
    console.log(`[seed] user ${email} (${role})`);
  }

  await ensureUser('admin@krikbuzz.live', 'admin1234', 'Admin', 'admin');
  await ensureUser('fan@krikbuzz.live', 'fan12345', 'Fan', 'fan');
}
