# Monadopolis

**MONADOPOLIS** is a collaborative multiplayer hackathon audience web game built on **Monad Testnet**. An entire audience collaboratively builds a single shared metropolis through high-speed quiz questions, real-time AI God disasters powered by Gemini, and asynchronous smart contract settlement on Monad.

Audience members scan a QR code and join immediately from their mobile browsers with **Zero Wallet Onboarding**.

---

## Architecture

```
                  ┌─────────────────────────────────────────┐
                  │          Audience Mobile Clients        │
                  │   (Anonymous Citizens, UUID LocalStorage)│
                  └────────────────────┬────────────────────┘
                                       │ REST / SSE / WS
                                       ▼
                  ┌─────────────────────────────────────────┐
                  │      MONADOPOLIS Game Engine Server     │
                  │  - Deterministic Server State Machine   │
                  │  - Quiz Scoring Matrix & Timer Authority│
                  │  - Gemini AI God Pre-Generation         │
                  └──────────┬──────────────────┬───────────┘
                             │                  │
        Async Settlement     ▼                  ▼ Background AI Pre-Gen
            ┌─────────────────────┐        ┌─────────────────────┐
            │ Monad Relayer Wallet│        │Gemini 3.1 Flash Lite│
            └──────────┬──────────┘        └─────────────────────┘
                       │ finalizeRound()
                       ▼
            ┌─────────────────────┐
            │ Monad Testnet       │
            │ (Monadopolis.sol)   │
            └─────────────────────┘
```

---

## How the Game Works

1. **Frictionless Onboarding**: Citizens scan a QR code and enter instantly. An anonymous persistent UUID is generated and stored in `localStorage`. No wallet or signature required from users.
2. **Shared Global City**: All citizens participate in one global city with **Global Prosperity** ranging from `0` to `1000`.
3. **Quiz Rounds**: Citizens answer multiple-choice questions (A/B/C/D) to boost city prosperity.
4. **Gemini AI God Disasters**: Every ~20 seconds of gameplay, Gemini AI God triggers a high-stakes city dilemma. Everyone votes Choice A or B.
5. **Monad Testnet Settlement**: The server demo wallet / relayer asynchronously submits the finalized round outcome to the `Monadopolis.sol` contract on Monad Testnet.
6. **Victory**: When Global Prosperity reaches **1000**, the city achieves **VICTORY**!

---

## Game Loop

The server-side state machine operates on strict deterministic timers:

```
               ┌─────────────────────────────────┐
               │           VICTORY               │
               │     (Prosperity >= 1000)        │
               └─────────────────────────────────┘
                                ▲
                                │
┌──────────────┐        ┌───────────────┐        ┌────────────┐        ┌────────────┐
│   QUESTION   │───────>│QUESTION_RESULT│───────>│ GOD_EVENT  │───────>│ GOD_RESULT │
│   (10 sec)   │        │    (5 sec)    │        │  (20 sec)  │        │   (5 sec)  │
└──────────────┘        └───────────────┘        └────────────┘        └────────────┘
       │                                                ▲
       │──────── CANCELLED_BY_GOD (Override) ───────────┘
```

* **`QUESTION` (10s)**: Citizens answer A/B/C/D.
* **`QUESTION_RESULT` (5s)**: Computes accuracy across active citizens and adjusts prosperity.
* **`GOD_EVENT` (20s)**: Gemini AI God disaster dilemma. Audience votes Choice A or B. Overrides active questions with `CANCELLED_BY_GOD` without penalty.
* **`GOD_RESULT` (5s)**: Majority decision determines outcome. Monad relayer submits transaction.
* **`VICTORY`**: Reaching 1000 prosperity triggers Victory celebration.

---

## Environment Variables

| Variable | Description | Default / Example |
| :--- | :--- | :--- |
| `PORT` | Web server port | `3000` |
| `NODE_ENV` | Environment mode | `development` |
| `MONAD_RPC_URL` | Monad Testnet RPC endpoint | `https://testnet-rpc.monad.xyz` |
| `MONAD_PRIVATE_KEY` | Server Relayer wallet private key | `0x...` |
| `MONADOPOLIS_CONTRACT_ADDRESS` | Deployed contract address | `0x...` |
| `GEMINI_API_KEY` | Google Gemini API Key | `your_gemini_api_key` |

See `.env.example` for template configuration.

---

## Run Locally

```bash
# 1. Install dependencies
npm install

# 2. Compile smart contract
npm run compile-contract

# 3. Run automated tests
npm test

# 4. Start backend & demo server
npm run dev
```

Visit in browser:
* **Demo Launcher & Admin Controls**: `http://localhost:3000`
* **Audience Projector View**: `http://localhost:3000/projector.html`
* **Citizen Mobile View**: `http://localhost:3000/citizen.html`

---

## Smart Contract

* **Network**: Monad Testnet (Chain ID: `10143`)
* **Contract Name**: `Monadopolis.sol`
* **Contract Address**: `0x0000000000000000000000000000000000000000` *(To be populated upon live deployment)*
* **Explorer Link**: [Monad Testnet Explorer](https://testnet.monadexplorer.com)

### Finalize Round Signature
```solidity
function finalizeRound(
    uint256 roundId,
    uint8 winner,
    uint256 votesA,
    uint256 votesB,
    uint256 prosperity
) external onlyRelayer;
```

---

## API Contract

### 1. Join Game
* **`POST /api/game/join`**
* **Request**: `{ "citizenId": "citizen_9a8b7c6d" }`
* **Response**: `{ "status": "joined", "citizenCount": 42 }`

### 2. Get Game State
* **`GET /api/game/state`**
* **Response**:
```json
{
  "phase": "QUESTION",
  "roundNumber": 3,
  "prosperity": 580,
  "citizenCount": 42,
  "startedAt": 1786172400000,
  "endsAt": 1786172405000,
  "question": {
    "id": "q3",
    "text": "What is the primary advantage of Monad blockchain technology?",
    "options": ["Proof of Work", "Parallel Execution & High Throughput", "Single-threaded", "Manual validation"]
  },
  "quizResult": null,
  "godEvent": null,
  "godVotes": null,
  "latestTransactionHash": "0xmonad_tx_hash_here",
  "victory": false
}
```

### 3. Submit Quiz Answer
* **`POST /api/game/question/answer`**
* **Request**: `{ "citizenId": "citizen_9a8b7c6d", "questionId": "q3", "answer": "B" }`
* **Response**: `{ "success": true, "message": "Answer accepted" }`

### 4. Submit Disaster Vote
* **`POST /api/game/god/vote`**
* **Request**: `{ "citizenId": "citizen_9a8b7c6d", "eventId": "god_ai_3", "vote": "A" }`
* **Response**: `{ "success": true, "message": "Vote recorded", "votes": { "A": 28, "B": 14 } }`

### 5. Real-Time State Stream (SSE)
* **`GET /api/game/stream`**
* Server-Sent Events stream emitting updated `GameState` JSON on every state transition or vote.

---

## Frontend Integration

Frontend developers can consume real-time updates using the built-in helper or `EventSource`:

```javascript
const eventSource = new EventSource('/api/game/stream');
eventSource.onmessage = (event) => {
  const gameState = JSON.parse(event.data);
  console.log('Current Phase:', gameState.phase);
  console.log('Prosperity:', gameState.prosperity);
};
```

---

## Demo Mode

During hackathon presentations, use the Demo Controls at `http://localhost:3000`:
* **Force God Event**: `POST /api/game/demo/trigger-god` — Immediately interrupts current quiz with an AI God disaster.
* **Set Prosperity**: `POST /api/game/demo/set-prosperity` — Payload `{ "prosperity": 980 }` for fast Victory testing.
* **Reset Game**: `POST /api/game/reset` — Resets city prosperity to 500 and starts round 1.

---

## Security Notes

1. **Private Keys & API Secrets**: Server private keys (`MONAD_PRIVATE_KEY`) and Gemini API key (`GEMINI_API_KEY`) are kept strictly on the backend in environment variables.
2. **Server Timer Authority**: Client countdown timers are derived exclusively from `endsAt - Date.now()`.
3. **Sybil & Duplicate Vote Protection**: Server tracks and rejects duplicate submissions from the same `citizenId` per round/event window.

---

## Team

Built with ❤️ for the **Monad Hackathon**!
* **Backend, Game Logic, Web3 & Smart Contract Engineer**: Antigravity AI & Team
