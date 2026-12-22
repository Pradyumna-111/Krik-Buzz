export const WS_URL = process.env.NEXT_PUBLIC_WS_URL ?? 'ws://localhost:4000';

// Auto-reconnecting WS for a match. Hands back missed + live balls in order.
export function openMatchSocket({ matchId, getSince, onBall, onStatus }) {
  let ws = null;
  let closed = false;
  let backoff = 500;

  function connect() {
    if (closed) return;
    const url = `${WS_URL}/ws?matchId=${encodeURIComponent(matchId)}&since=${getSince()}`;
    onStatus?.('connecting');
    ws = new WebSocket(url);

    ws.onopen = () => { backoff = 500; onStatus?.('open'); };
    ws.onmessage = (ev) => {
      try {
        const msg = JSON.parse(ev.data);
        if (msg.type === 'ball') onBall(msg.ball);
        else if (msg.type === 'synced') onStatus?.('synced');
      } catch {}
    };
    ws.onclose = () => {
      onStatus?.('closed');
      if (closed) return;
      setTimeout(connect, backoff);
      backoff = Math.min(backoff * 2, 8000);
    };
    ws.onerror = () => { try { ws.close(); } catch {} };
  }

  connect();
  return () => { closed = true; try { ws?.close(); } catch {} };
}
