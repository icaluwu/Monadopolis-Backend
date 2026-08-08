monadopolis-backend-engine Architecture, deterministic state machine, Gemini AI God integration, and Monad smart contract settlement for MONADOPOLIS hackathon multiplayer engine.
Instructions
MONADOPOLIS Engine & Web3 Backend Skill
This skill defines the operational logic, deterministic game state engine, AI God pre-generation pipeline, and Monad Web3 relayer for MONADOPOLIS—a frictionless multiplayer city-building hackathon game.

1. System Architecture & Core Concept

Zero Wallet Onboarding: Anonymous citizens join via phone browser using persistent client-generated UUIDs stored in localStorage.
State Machine Authority: Node.js/TypeScript backend (Fastify / Express + WebSocket or SSE) acts as the single source of truth for phase timers, prosperity, scoring, and votes.
Blockchain Settlement: Monad Testnet is used strictly for asynchronous settlement. A single backend relayer wallet executes state finalizations to avoid user gas friction.


2. Deterministic Server State Machine
               ┌─────────────────────────────────┐
               │           VICTORY               │
               │     (Prosperity >= 1000)        │
               └─────────────────────────────────┘
                                ▲
                                │
┌──────────────┐        ┌───────────────┐        ┌────────────┐        ┌────────────┐
│   QUESTION   │───────>│QUESTION_RESULT│───────>│ GOD_EVENT  │───────>│ GOD_RESULT │
│    (5 sec)   │        │    (5 sec)    │        │  (10 sec)  │        │   (5 sec)  │
└──────────────┘        └───────────────┘        └────────────┘        └────────────┘
       │                                                ▲
       │──────── CANCELLED_BY_GOD (Override) ───────────┘

State Properties
export type GamePhase = 
  | 'QUESTION' 
  | 'QUESTION_RESULT' 
  | 'GOD_EVENT' 
  | 'GOD_RESULT' 
  | 'VICTORY';

export interface GameState {
  phase: GamePhase;
  prosperity: number; // 0 - 1000
  citizenCount: number;
  startedAt: number;
  endsAt: number;
  question: QuizQuestion | null;
  quizResult: QuizResultSummary | null;
  godEvent: GodEventPayload | null;
  godVotes: { A: number; B: number } | null;
  latestTransactionHash: string | null;
}

State Machine Rules

QUESTION Phase (5s): Serve deterministic quiz from local bank.
QUESTION_RESULT Phase (5s): Compute % correct answers. Adjust prosperity.
Interruption Trigger (~20s gameplay): Schedule GOD_EVENT. Immediately flag active question as CANCELLED_BY_GOD. No penalties for unanswered questions.
GOD_EVENT Phase (10s): Collect votes for Choice A or B.
GOD_RESULT Phase (5s): Majority decision applied to prosperity. Relayer sends transaction to Monad Testnet asynchronously.


3. Quiz Scoring Matrix
Compute score based on correct percentage across all participating citizens during that round:
$$\text{Correct Ratio} = \frac{\text{Correct Answers}}{\text{Total Active Citizens}}$$

Percentage CorrectProsperity Delta ($\Delta P$)80% – 100%$+60$60% – 79%$+40$40% – 59%$+20$20% – 39%$-20$0% – 19%$-40$

Note: Clamp total prosperity strictly between 0 and 1000.

4. Gemini AI God Integration
Pre-generate the next God Event during normal gameplay phases to avoid latency blocking UI countdowns.
Prompt & System Persona
System Instruction: "You are the AI God and Game Master of MONADOPOLIS. Generate a dramatic disaster or city dilemma based on current state. Return STRICT JSON only."
Strict Output Schema
{
  "title": "Quantum Grid Overload",
  "description": "The city's main power core is oscillating out of phase. Do we divert power or purge the core?",
  "choiceA": "Divert to Residential Sector",
  "choiceB": "Purge Core to Monad Vaults",
  "consequenceA": {
    "description": "Residential grid burned out, but citizens survived.",
    "prosperityDelta": -40
  },
  "consequenceB": {
    "description": "Monad RPC absorbs excess energy, powering the entire city grid!",
    "prosperityDelta": 80
  }
}


5. Minimal Monad Smart Contract (Monadopolis.sol)
// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

contract Monadopolis {
    address public immutable relayer;
    uint256 public currentRound;

    struct Round {
        uint256 roundId;
        uint8 winner; // 1 = A, 2 = B
        uint256 votesA;
        uint256 votesB;
        uint256 prosperity;
        uint256 timestamp;
    }

    mapping(uint256 => Round) public rounds;

    event RoundFinalized(
        uint256 indexed roundId,
        uint8 winner,
        uint256 votesA,
        uint256 votesB,
        uint256 prosperity,
        uint256 timestamp
    );

    modifier onlyRelayer() {
        require(msg.sender == relayer, "Unauthorized relayer");
        _;
    }

    constructor() {
        relayer = msg.sender;
    }

    function finalizeRound(
        uint256 roundId,
        uint8 winner,
        uint256 votesA,
        uint256 votesB,
        uint256 prosperity
    ) external onlyRelayer {
        rounds[roundId] = Round({
            roundId: roundId,
            winner: winner,
            votesA: votesA,
            votesB: votesB,
            prosperity: prosperity,
            timestamp: block.timestamp
        });

        emit RoundFinalized(roundId, winner, votesA, votesB, prosperity, block.timestamp);
    }
}


6. API Specifications for Frontend Integration
Endpoints Overview
1. Join Game

POST /api/game/join

Request Body: { "citizenId": "uuid-v4-string" }
Response: { "status": "joined", "citizenCount": 29 }



2. Get Game State

GET /api/game/state

Response: Returns complete GameState object including endsAt, startedAt, current options, and active latestTransactionHash.



3. Submit Quiz Answer

POST /api/game/question/answer

Request Body: { "citizenId": "uuid-v4", "questionId": "q4", "answer": "B" }
Validation: Rejects duplicate answers from same citizenId within the current question window.



4. Submit Disaster Vote

POST /api/game/god/vote

Request Body: { "citizenId": "uuid-v4", "eventId": "god_8", "vote": "A" }
Validation: Single vote per citizenId per GOD_EVENT.



5. Demo Override Controls (P2 Priority)

POST /api/game/demo/trigger-god (Force immediate God event)
POST /api/game/demo/set-prosperity (Payload: { "prosperity": 980 })
POST /api/game/reset (Reset prosperity to default 500 & clear citizens)


7. Environment Setup (.env.example)
PORT=3001
NODE_ENV=development
MONAD_RPC_URL=https://testnet-rpc.monad.xyz
MONAD_PRIVATE_KEY=0xyour_relayer_private_key_here
MONADOPOLIS_CONTRACT_ADDRESS=0xyour_deployed_contract_address
GEMINI_API_KEY=your_gemini_api_key_here


8. Development Rules for Antigravity AI Agent

Server Authority: Client timestamps must never drive phase transitions. Calculate remaining time as Math.max(0, state.endsAt - Date.now()).
Asynchronous Settlement: Fire the Monad transaction asynchronously in the background (viem / ethers). Do not delay GOD_RESULT transitions while waiting for block confirmation.
Local Failover for Gemini: If Gemini API fails or times out during pre-generation, fall back to a local pre-scripted God Event bank instantly.