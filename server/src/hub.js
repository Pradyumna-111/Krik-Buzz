// In-process pub/sub hub. Day 5 can swap this for Redis pub/sub (G1)
// behind the same publish/subscribe API.
const subs = new Map(); // matchId -> Set<fn>

export function subscribe(matchId, fn) {
  if (!subs.has(matchId)) subs.set(matchId, new Set());
  subs.get(matchId).add(fn);
  return () => subs.get(matchId)?.delete(fn);
}

export function publish(matchId, msg) {
  const set = subs.get(matchId);
  if (!set) return;
  for (const fn of set) {
    try { fn(msg); } catch (e) { console.error('[hub] subscriber error', e); }
  }
}
