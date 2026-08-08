import { Router, Request, Response } from 'express';
import { GameEngine } from '../engine/stateMachine';

export function createApiRouter(engine: GameEngine): Router {
  const router = Router();

  // 1. Join Game (with Nickname)
  router.post('/join', (req: Request, res: Response) => {
    const { citizenId, nickname } = req.body || {};
    if (!citizenId || typeof citizenId !== 'string') {
      return res.status(400).json({ error: 'citizenId string is required in request body' });
    }
    const result = engine.joinGame(citizenId, nickname);
    return res.json(result);
  });

  // 2. Get Game State
  router.get('/state', (_req: Request, res: Response) => {
    return res.json(engine.getState());
  });

  // 3. Submit Quiz Answer
  router.post('/question/answer', (req: Request, res: Response) => {
    const { citizenId, nickname, questionId, answer } = req.body || {};
    if (!citizenId || !questionId || !answer) {
      return res.status(400).json({ error: 'citizenId, questionId, and answer (A/B/C/D) are required' });
    }
    if (!['A', 'B', 'C', 'D'].includes(answer.toUpperCase())) {
      return res.status(400).json({ error: 'answer must be one of A, B, C, or D' });
    }

    const result = engine.submitQuizAnswer(citizenId, questionId, answer.toUpperCase() as any, nickname);
    if (!result.success) {
      return res.status(400).json(result);
    }
    return res.json(result);
  });

  // 4. Submit Disaster Vote
  router.post('/god/vote', (req: Request, res: Response) => {
    const { citizenId, nickname, eventId, vote } = req.body || {};
    if (!citizenId || !eventId || !vote) {
      return res.status(400).json({ error: 'citizenId, eventId, and vote (A/B) are required' });
    }
    if (!['A', 'B'].includes(vote.toUpperCase())) {
      return res.status(400).json({ error: 'vote must be A or B' });
    }

    const result = engine.submitGodVote(citizenId, eventId, vote.toUpperCase() as any, nickname);
    if (!result.success) {
      return res.status(400).json(result);
    }
    return res.json(result);
  });

  // 5. Start / Resume Game
  router.post('/start', (_req: Request, res: Response) => {
    engine.start();
    return res.json({ status: 'started', state: engine.getState() });
  });

  // 6. Reset Game
  router.post('/reset', (_req: Request, res: Response) => {
    const newState = engine.resetGame();
    return res.json(newState);
  });

  // 7. Demo Override: Force God Event
  router.post('/demo/trigger-god', async (_req: Request, res: Response) => {
    const newState = await engine.forceTriggerGodEvent();
    return res.json(newState);
  });

  // 8. Demo Override: Set Prosperity
  router.post('/demo/set-prosperity', (req: Request, res: Response) => {
    const { prosperity } = req.body || {};
    if (typeof prosperity !== 'number') {
      return res.status(400).json({ error: 'prosperity number is required' });
    }
    const newState = engine.setProsperity(prosperity);
    return res.json(newState);
  });

  // 9. SSE Stream Endpoint
  router.get('/stream', (req: Request, res: Response) => {
    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Cache-Control', 'no-cache');
    res.setHeader('Connection', 'keep-alive');
    res.flushHeaders?.();

    res.write(`data: ${JSON.stringify(engine.getState())}\n\n`);

    const unsubscribe = engine.subscribe((state) => {
      res.write(`data: ${JSON.stringify(state)}\n\n`);
    });

    req.on('close', () => {
      unsubscribe();
    });
  });

  return router;
}
