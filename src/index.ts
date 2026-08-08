import http from 'http';
import { CONFIG } from './config';
import { GameEngine } from './engine/stateMachine';
import { createApp } from './server/app';
import { setupWebSocketServer } from './server/websocket';

async function bootstrap() {
  console.log('====================================================');
  console.log('       🌆 MONADOPOLIS BACKEND GAME ENGINE 🌆        ');
  console.log('====================================================');

  const engine = new GameEngine();
  const app = createApp(engine);
  const server = http.createServer(app);

  setupWebSocketServer(server, engine);

  // Start server game machine loop
  engine.start();

  server.listen(CONFIG.PORT, () => {
    console.log(`\n🚀 MONADOPOLIS Server running at: http://localhost:${CONFIG.PORT}`);
    console.log(`📱 Citizen Phone View: http://localhost:${CONFIG.PORT}/citizen.html`);
    console.log(`📽️ Projector Audience View: http://localhost:${CONFIG.PORT}/projector.html`);
    console.log(`⚙️ Admin / Demo Control Panel: http://localhost:${CONFIG.PORT}/index.html`);
    console.log(`⚡ Monad RPC URL: ${CONFIG.MONAD_RPC_URL}`);
    console.log(`📜 Contract Address: ${CONFIG.MONADOPOLIS_CONTRACT_ADDRESS || '(Not set - using simulation relayer)'}`);
    console.log(`🤖 Gemini AI Key: ${CONFIG.GEMINI_API_KEY ? 'Configured' : 'Not set (Using AI Fallback Bank)'}\n`);
  });
}

bootstrap().catch((err) => {
  console.error('Fatal bootstrapping error:', err);
  process.exit(1);
});
