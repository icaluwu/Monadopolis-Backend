import dotenv from 'dotenv';
dotenv.config();

export const CONFIG = {
  PORT: parseInt(process.env.PORT || '3000', 10),
  NODE_ENV: process.env.NODE_ENV || 'development',
  MONAD_RPC_URL: process.env.MONAD_RPC_URL || 'https://testnet-rpc.monad.xyz',
  MONAD_PRIVATE_KEY: process.env.MONAD_PRIVATE_KEY || '',
  MONADOPOLIS_CONTRACT_ADDRESS: process.env.MONADOPOLIS_CONTRACT_ADDRESS || '',
  GEMINI_API_KEY: process.env.GEMINI_API_KEY || '',
  GEMINI_MODEL: process.env.GEMINI_MODEL || 'gemini-3.1-flash-lite',
  
  // Game Machine Timers (in ms)
  DURATIONS: {
    GET_READY: 5000,        // 5s "Siap-Siap" intermission before question
    QUESTION: 10000,       // 10s Quiz answering phase
    QUESTION_RESULT: 5000, // 5s Quiz Result display
    GOD_EVENT: 20000,      // 20s AI God Voting phase
    GOD_RESULT: 5000,      // 5s God Result display & Monad Settlement
  },
  
  // Frequency of God Events (~20 seconds of normal gameplay, e.g. every 2 quiz rounds)
  GOD_EVENT_INTERVAL_MS: 20000,
  
  // Victory condition threshold (First citizen / city to 100 points wins)
  VICTORY_PROSPERITY: 100,
  INITIAL_PROSPERITY: 0,
};
