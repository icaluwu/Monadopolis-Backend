import { Server as HttpServer } from 'http';
import { WebSocketServer, WebSocket } from 'ws';
import { GameEngine } from '../engine/stateMachine';

export function setupWebSocketServer(httpServer: HttpServer, engine: GameEngine): WebSocketServer {
  const wss = new WebSocketServer({ server: httpServer, path: '/ws' });

  console.log('[WebSocket] Real-time WebSocket server attached on /ws');

  const broadcastState = () => {
    const payload = JSON.stringify({ type: 'GAME_STATE', data: engine.getState() });
    for (const client of wss.clients) {
      if (client.readyState === WebSocket.OPEN) {
        client.send(payload);
      }
    }
  };

  engine.subscribe(() => {
    broadcastState();
  });

  wss.on('connection', (ws: WebSocket) => {
    // Send initial state on connection
    ws.send(JSON.stringify({ type: 'GAME_STATE', data: engine.getState() }));

    ws.on('message', (rawMessage: string) => {
      try {
        const msg = JSON.parse(rawMessage.toString());
        if (msg.type === 'JOIN') {
          const res = engine.joinGame(msg.citizenId);
          ws.send(JSON.stringify({ type: 'JOIN_RESPONSE', data: res }));
        } else if (msg.type === 'ANSWER_QUIZ') {
          const res = engine.submitQuizAnswer(msg.citizenId, msg.questionId, msg.answer);
          ws.send(JSON.stringify({ type: 'ANSWER_RESPONSE', data: res }));
        } else if (msg.type === 'VOTE_GOD') {
          const res = engine.submitGodVote(msg.citizenId, msg.eventId, msg.vote);
          ws.send(JSON.stringify({ type: 'VOTE_RESPONSE', data: res }));
        }
      } catch (err) {
        ws.send(JSON.stringify({ type: 'ERROR', error: (err as Error).message }));
      }
    });
  });

  return wss;
}
