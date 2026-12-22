import { WebSocketServer } from 'ws';
import { URL } from 'node:url';
import { Ball } from './models.js';
import { subscribe } from './hub.js';

export function attachWs(httpServer) {
  const wss = new WebSocketServer({ noServer: true });

  httpServer.on('upgrade', (req, socket, head) => {
    const { pathname } = new URL(req.url, 'http://x');
    if (pathname !== '/ws') { socket.destroy(); return; }
    wss.handleUpgrade(req, socket, head, (ws) => wss.emit('connection', ws, req));
  });

  wss.on('connection', async (ws, req) => {
    const u = new URL(req.url, 'http://x');
    const matchId = u.searchParams.get('matchId');
    const since = Number(u.searchParams.get('since') ?? 0);
    if (!matchId) { ws.close(1008, 'matchId_required'); return; }

    // Buffer live messages that arrive while we're still replaying, so clients
    // always see a strictly increasing seq.
    let replaying = true;
    const buffer = [];
    let lastSent = since;

    const unsub = subscribe(matchId, (msg) => {
      if (replaying) buffer.push(msg);
      else if (msg.seq > lastSent) { ws.send(JSON.stringify(msg)); lastSent = msg.seq; }
    });

    ws.on('close', () => unsub());

    try {
      // Replay missed balls in order.
      const missed = await Ball.find({ matchId, seq: { $gt: since } }).sort({ seq: 1 }).lean();
      for (const b of missed) {
        if (ws.readyState !== ws.OPEN) return;
        ws.send(JSON.stringify({ type: 'ball', seq: b.seq, ball: b }));
        lastSent = b.seq;
      }
      // Drain any live messages that arrived during replay, deduped.
      for (const msg of buffer) {
        if (msg.seq > lastSent) {
          ws.send(JSON.stringify(msg));
          lastSent = msg.seq;
        }
      }
      replaying = false;
      ws.send(JSON.stringify({ type: 'synced', seq: lastSent }));
    } catch (e) {
      console.error('[ws] replay error', e);
      ws.close(1011, 'replay_failed');
    }
  });

  return wss;
}
