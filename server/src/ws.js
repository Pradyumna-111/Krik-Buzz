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

    // Buffer messages during replay so ball seqs stay strictly increasing.
    // Non-ball messages (chat, over_end) are passed through live-only — they have
    // no seq semantics, so we don't replay them on reconnect.
    let replaying = true;
    const ballBuffer = [];
    let lastBallSeq = since;

    const send = (msg) => { if (ws.readyState === ws.OPEN) ws.send(JSON.stringify(msg)); };

    const unsub = subscribe(matchId, (msg) => {
      if (msg.type === 'ball') {
        if (replaying) ballBuffer.push(msg);
        else if (msg.seq > lastBallSeq) { send(msg); lastBallSeq = msg.seq; }
      } else {
        send(msg);
      }
    });

    ws.on('close', () => unsub());

    try {
      const missed = await Ball.find({ matchId, seq: { $gt: since } }).sort({ seq: 1 }).lean();
      for (const b of missed) {
        if (ws.readyState !== ws.OPEN) return;
        send({ type: 'ball', seq: b.seq, ball: b });
        lastBallSeq = b.seq;
      }
      for (const msg of ballBuffer) {
        if (msg.seq > lastBallSeq) { send(msg); lastBallSeq = msg.seq; }
      }
      replaying = false;
      send({ type: 'synced', seq: lastBallSeq });
    } catch (e) {
      console.error('[ws] replay error', e);
      ws.close(1011, 'replay_failed');
    }
  });

  return wss;
}
