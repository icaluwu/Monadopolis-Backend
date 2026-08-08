import express from 'express';
import cors from 'cors';
import path from 'path';
import { GameEngine } from '../engine/stateMachine';
import { createApiRouter } from './routes';

export function createApp(engine: GameEngine) {
  const app = express();

  app.use(cors());
  app.use(express.json());

  // Mount API router
  app.use('/api/game', createApiRouter(engine));

  // Serve static assets for the Interactive Demo UI
  const publicPath = path.join(__dirname, '../../public');
  app.use(express.static(publicPath));

  // Default route fallback to demo launcher
  app.get('/', (_req, res) => {
    res.sendFile(path.join(publicPath, 'index.html'));
  });

  return app;
}
