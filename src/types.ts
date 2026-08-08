export type GamePhase =
  | 'GET_READY'
  | 'QUESTION'
  | 'QUESTION_RESULT'
  | 'GOD_EVENT'
  | 'GOD_RESULT'
  | 'VICTORY';

export interface QuizQuestion {
  id: string;
  text: string;
  options: [string, string, string, string];
  correctOptionIndex: number;
  category?: string;
}

export interface QuizResultSummary {
  questionId: string;
  text: string;
  correctAnswer: string;
  correctAnswerIndex: number;
  totalAnswered: number;
  correctCount: number;
  percentageCorrect: number;
  prosperityDelta: number;
  cancelledByGod?: boolean;
}

export interface GodConsequence {
  description: string;
  prosperityDelta: number;
}

export interface GodEventPayload {
  id: string;
  title: string;
  description: string;
  choiceA: string;
  choiceB: string;
  consequenceA: GodConsequence;
  consequenceB: GodConsequence;
  isAiGenerated?: boolean;
}

export interface GodResultSummary {
  eventId: string;
  title: string;
  winner: 'A' | 'B';
  votesA: number;
  votesB: number;
  totalVotes: number;
  chosenConsequence: GodConsequence;
  prosperityDelta: number;
  transactionHash: string | null;
}

export interface LeaderboardEntry {
  rank: number;
  citizenId: string;
  nickname: string;
  score: number;
}

export interface CitizenData {
  citizenId: string;
  nickname: string;
  score: number;
  correctCount: number;
  totalAnswered: number;
}

export interface BuildingNFTItem {
  tokenId: number;
  buildingType: string;
  icon: string;
  unlockedAtScore: number;
  ownerNickname: string;
  txHash: string | null;
  timestamp: number;
}

export interface GameState {
  phase: GamePhase;
  roundNumber: number;
  prosperity: number; // 0 - 100
  citizenCount: number;
  startedAt: number; // ms timestamp
  endsAt: number; // ms timestamp
  question: QuizQuestion | null;
  quizResult: QuizResultSummary | null;
  godEvent: GodEventPayload | null;
  godVotes: { A: number; B: number } | null;
  godResult: GodResultSummary | null;
  latestTransactionHash: string | null;
  victory: boolean;
  leaderboard: LeaderboardEntry[];
  winners: LeaderboardEntry[];
  unlockedBuildings: BuildingNFTItem[];
}

export interface CitizenJoinRequest {
  citizenId: string;
  nickname: string;
}

export interface CitizenAnswerRequest {
  citizenId: string;
  nickname?: string;
  questionId: string;
  answer: 'A' | 'B' | 'C' | 'D';
}

export interface CitizenVoteRequest {
  citizenId: string;
  nickname?: string;
  eventId: string;
  vote: 'A' | 'B';
}
