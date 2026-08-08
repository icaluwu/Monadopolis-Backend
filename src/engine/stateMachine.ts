import { CONFIG } from '../config';
import {
  GamePhase,
  GameState,
  QuizQuestion,
  QuizResultSummary,
  GodEventPayload,
  GodResultSummary,
  CitizenData,
  LeaderboardEntry,
  BuildingNFTItem
} from '../types';
import { getNextQuestion } from './questionBank';
import { calculateIndividualQuizDelta, clampProsperity } from './scoring';
import { getOrGenerateGodEvent, preGenerateGodEvent } from './geminiGod';
import { finalizeRoundOnMonad, mintBuildingNFTOnMonad } from '../web3/relayer';
import { supabaseService } from '../db/supabase';

export class GameEngine {
  private phase: GamePhase = 'GET_READY';
  private roundNumber: number = 1;
  private prosperity: number = CONFIG.INITIAL_PROSPERITY;
  private startedAt: number = Date.now();
  private endsAt: number = Date.now() + CONFIG.DURATIONS.GET_READY;

  // Citizens map: citizenId -> CitizenData
  private citizensMap: Map<string, CitizenData> = new Map();

  // Building NFTs unlocked on Monad Testnet
  private unlockedBuildings: BuildingNFTItem[] = [];
  private milestoneThresholdsUnlocked: Set<number> = new Set();

  // Current Question state
  private currentQuestion: QuizQuestion | null = null;
  private answersMap: Map<string, 'A' | 'B' | 'C' | 'D'> = new Map();
  private lastQuizResult: QuizResultSummary | null = null;

  // Current God Event state
  private currentGodEvent: GodEventPayload | null = null;
  private godVotesMap: Map<string, 'A' | 'B'> = new Map();
  private lastGodResult: GodResultSummary | null = null;

  // Track time elapsed in normal gameplay to schedule God Events (~20s)
  private normalGameplayTimeMs: number = 0;
  private forceGodNext: boolean = false;

  // Web3 state
  private latestTxHash: string | null = null;

  // Timer reference & listeners
  private timerRef: NodeJS.Timeout | null = null;
  private listeners: ((state: GameState) => void)[] = [];

  constructor() {
    this.initGetReadyPhase();
  }

  public subscribe(listener: (state: GameState) => void): () => void {
    this.listeners.push(listener);
    return () => {
      this.listeners = this.listeners.filter((l) => l !== listener);
    };
  }

  private notify(): void {
    const snapshot = this.getState();
    for (const listener of this.listeners) {
      try {
        listener(snapshot);
      } catch (err) {
        console.error('[GameEngine] Listener error:', err);
      }
    }
  }

  public start(): void {
    if (this.timerRef) return;
    this.scheduleNextTick();
    console.log('[GameEngine] Server Game Loop started.');
  }

  public stop(): void {
    if (this.timerRef) {
      clearTimeout(this.timerRef);
      this.timerRef = null;
    }
    console.log('[GameEngine] Server Game Loop stopped.');
  }

  private scheduleNextTick(): void {
    const now = Date.now();
    const delay = Math.max(0, this.endsAt - now);

    this.timerRef = setTimeout(() => {
      this.advancePhase();
    }, delay);
  }

  private async advancePhase(): Promise<void> {
    const now = Date.now();

    this.checkBuildingMilestones();

    if (this.checkVictoryCondition()) {
      this.phase = 'VICTORY';
      this.notify();
      return;
    }

    switch (this.phase) {
      case 'GET_READY': {
        this.initQuestionPhase();
        break;
      }

      case 'QUESTION': {
        this.normalGameplayTimeMs += CONFIG.DURATIONS.QUESTION;

        if (this.forceGodNext || this.normalGameplayTimeMs >= CONFIG.GOD_EVENT_INTERVAL_MS) {
          await this.triggerGodEventInternal('INTERRUPTED');
        } else {
          this.processQuizResult();
          this.phase = 'QUESTION_RESULT';
          this.startedAt = now;
          this.endsAt = now + CONFIG.DURATIONS.QUESTION_RESULT;
        }
        break;
      }

      case 'QUESTION_RESULT': {
        this.normalGameplayTimeMs += CONFIG.DURATIONS.QUESTION_RESULT;

        if (this.forceGodNext || this.normalGameplayTimeMs >= CONFIG.GOD_EVENT_INTERVAL_MS) {
          await this.triggerGodEventInternal('NORMAL');
        } else {
          this.roundNumber++;
          this.initGetReadyPhase();
        }
        break;
      }

      case 'GOD_EVENT': {
        await this.processGodResult();
        this.phase = 'GOD_RESULT';
        this.startedAt = now;
        this.endsAt = now + CONFIG.DURATIONS.GOD_RESULT;
        break;
      }

      case 'GOD_RESULT': {
        this.normalGameplayTimeMs = 0;
        this.forceGodNext = false;

        if (this.checkVictoryCondition()) {
          this.phase = 'VICTORY';
        } else {
          this.roundNumber++;
          this.initGetReadyPhase();
        }
        break;
      }

      case 'VICTORY': {
        return;
      }
    }

    this.notify();
    if (this.phase !== 'VICTORY') {
      this.scheduleNextTick();
    }
  }

  private initGetReadyPhase(): void {
    const now = Date.now();
    this.phase = 'GET_READY';
    this.startedAt = now;
    this.endsAt = now + CONFIG.DURATIONS.GET_READY;
  }

  private initQuestionPhase(): void {
    const now = Date.now();
    this.phase = 'QUESTION';
    this.currentQuestion = getNextQuestion();
    this.answersMap.clear();
    this.lastQuizResult = null;
    this.startedAt = now;
    this.endsAt = now + CONFIG.DURATIONS.QUESTION;

    preGenerateGodEvent({
      prosperity: this.prosperity,
      population: this.citizensMap.size,
      round: this.roundNumber
    }).catch(() => {});
  }

  private processQuizResult(): void {
    if (!this.currentQuestion) return;

    const totalAnswered = this.answersMap.size;
    const optionLetters: ('A' | 'B' | 'C' | 'D')[] = ['A', 'B', 'C', 'D'];
    const correctAnswerLetter = optionLetters[this.currentQuestion.correctOptionIndex];

    let correctCount = 0;

    for (const [cId, answer] of this.answersMap.entries()) {
      const isCorrect = (answer === correctAnswerLetter);
      if (isCorrect) correctCount++;

      const citizen = this.citizensMap.get(cId);
      if (citizen) {
        const delta = calculateIndividualQuizDelta(isCorrect);
        citizen.score = clampProsperity(citizen.score, delta);
        if (isCorrect) citizen.correctCount++;
        citizen.totalAnswered++;

        supabaseService.upsertCitizen(citizen.citizenId, citizen.nickname, citizen.score).catch(() => {});
      }
    }

    const percentageCorrect = totalAnswered > 0 ? (correctCount / totalAnswered) * 100 : 100;
    const globalDelta = percentageCorrect >= 50 ? 10 : -10;
    this.prosperity = clampProsperity(this.prosperity, globalDelta);

    this.lastQuizResult = {
      questionId: this.currentQuestion.id,
      text: this.currentQuestion.text,
      correctAnswer: correctAnswerLetter,
      correctAnswerIndex: this.currentQuestion.correctOptionIndex,
      totalAnswered,
      correctCount,
      percentageCorrect,
      prosperityDelta: globalDelta,
      cancelledByGod: false
    };
  }

  private async triggerGodEventInternal(reason: 'INTERRUPTED' | 'NORMAL'): Promise<void> {
    const now = Date.now();

    if (reason === 'INTERRUPTED' && this.currentQuestion) {
      const optionLetters: ('A' | 'B' | 'C' | 'D')[] = ['A', 'B', 'C', 'D'];
      this.lastQuizResult = {
        questionId: this.currentQuestion.id,
        text: this.currentQuestion.text,
        correctAnswer: optionLetters[this.currentQuestion.correctOptionIndex],
        correctAnswerIndex: this.currentQuestion.correctOptionIndex,
        totalAnswered: this.answersMap.size,
        correctCount: 0,
        percentageCorrect: 0,
        prosperityDelta: 0,
        cancelledByGod: true
      };
    }

    this.phase = 'GOD_EVENT';
    this.godVotesMap.clear();
    this.lastGodResult = null;

    this.currentGodEvent = await getOrGenerateGodEvent({
      prosperity: this.prosperity,
      population: this.citizensMap.size,
      round: this.roundNumber
    });

    this.startedAt = now;
    this.endsAt = now + CONFIG.DURATIONS.GOD_EVENT;
  }

  private async processGodResult(): Promise<void> {
    if (!this.currentGodEvent) return;

    let votesA = 0;
    let votesB = 0;
    for (const vote of this.godVotesMap.values()) {
      if (vote === 'A') votesA++;
      if (vote === 'B') votesB++;
    }

    const winner: 'A' | 'B' = votesA >= votesB ? 'A' : 'B';
    const chosenConsequence = winner === 'A'
      ? this.currentGodEvent.consequenceA
      : this.currentGodEvent.consequenceB;

    const isPositiveOutcome = chosenConsequence.prosperityDelta >= 0;
    const delta = isPositiveOutcome ? 10 : -10;
    this.prosperity = clampProsperity(this.prosperity, delta);

    for (const [cId, vote] of this.godVotesMap.entries()) {
      const citizen = this.citizensMap.get(cId);
      if (citizen) {
        const isVoterWinner = (vote === winner);
        const voterDelta = (isPositiveOutcome && isVoterWinner) ? 10 : -10;
        citizen.score = clampProsperity(citizen.score, voterDelta);

        supabaseService.upsertCitizen(citizen.citizenId, citizen.nickname, citizen.score).catch(() => {});
      }
    }

    this.lastGodResult = {
      eventId: this.currentGodEvent.id,
      title: this.currentGodEvent.title,
      winner,
      votesA,
      votesB,
      totalVotes: votesA + votesB,
      chosenConsequence,
      prosperityDelta: delta,
      transactionHash: null
    };

    const currentRoundId = this.roundNumber;
    const finalProsperity = this.prosperity;

    finalizeRoundOnMonad(currentRoundId, winner, votesA, votesB, finalProsperity)
      .then((txHash) => {
        this.latestTxHash = txHash;
        if (this.lastGodResult) {
          this.lastGodResult.transactionHash = txHash;
        }

        supabaseService.saveRoundResult({
          round_id: currentRoundId,
          winner,
          votes_a: votesA,
          votes_b: votesB,
          prosperity: finalProsperity,
          tx_hash: txHash
        }).catch(() => {});

        this.notify();
      })
      .catch((err) => {
        console.error('[GameEngine] Async settlement error:', err);
      });
  }

  private checkBuildingMilestones(): void {
    const milestones = [
      { score: 25, type: 'Quantum Generator Station', icon: '⚡' },
      { score: 50, type: 'Monad Cyber Tower', icon: '🏙️' },
      { score: 75, type: 'Orbital Communication Relay', icon: '🛰️' },
      { score: 100, type: 'Monad Grand Citadel', icon: '👑' }
    ];

    const leaderboard = this.getLeaderboard();
    const topCitizen = leaderboard[0];

    for (const m of milestones) {
      if (this.prosperity >= m.score && !this.milestoneThresholdsUnlocked.has(m.score)) {
        this.milestoneThresholdsUnlocked.add(m.score);
        const ownerNick = topCitizen ? topCitizen.nickname : 'Monadopolis City';

        mintBuildingNFTOnMonad('0x0000000000000000000000000000000000000000', m.type)
          .then(({ tokenId, txHash }) => {
            const nftItem: BuildingNFTItem = {
              tokenId,
              buildingType: m.type,
              icon: m.icon,
              unlockedAtScore: m.score,
              ownerNickname: ownerNick,
              txHash,
              timestamp: Date.now()
            };
            this.unlockedBuildings.push(nftItem);

            supabaseService.saveBuildingNFT({
              token_id: tokenId,
              owner_nickname: ownerNick,
              building_type: m.type,
              tx_hash: txHash
            }).catch(() => {});

            this.notify();
          })
          .catch((err) => {
            console.error('[GameEngine] NFT Minting error:', err);
          });
      }
    }
  }

  private checkVictoryCondition(): boolean {
    if (this.prosperity >= CONFIG.VICTORY_PROSPERITY) return true;

    for (const citizen of this.citizensMap.values()) {
      if (citizen.score >= CONFIG.VICTORY_PROSPERITY) {
        return true;
      }
    }
    return false;
  }

  // --- PUBLIC API METHODS ---

  public joinGame(citizenId: string, nickname?: string): { status: string; citizenCount: number; citizen: CitizenData } {
    const cleanId = (citizenId && citizenId.trim()) ? citizenId.trim() : `citizen_${Date.now()}`;
    const cleanNickname = (nickname && nickname.trim())
      ? nickname.trim()
      : `Citizen #${this.citizensMap.size + 1}`;

    let citizen = this.citizensMap.get(cleanId);
    if (!citizen) {
      citizen = {
        citizenId: cleanId,
        nickname: cleanNickname,
        score: 0,
        correctCount: 0,
        totalAnswered: 0
      };
      this.citizensMap.set(cleanId, citizen);
    } else if (nickname && nickname.trim()) {
      citizen.nickname = nickname.trim();
    }

    supabaseService.upsertCitizen(citizen.citizenId, citizen.nickname, citizen.score).catch(() => {});

    this.notify();
    return { status: 'joined', citizenCount: this.citizensMap.size, citizen };
  }

  public submitQuizAnswer(
    citizenId: string,
    questionId: string,
    answer: 'A' | 'B' | 'C' | 'D',
    nickname?: string
  ): { success: boolean; message: string; score?: number } {
    if (this.phase !== 'QUESTION') {
      return { success: false, message: 'Question phase is not currently active' };
    }
    if (!this.currentQuestion || this.currentQuestion.id !== questionId) {
      return { success: false, message: 'Invalid question ID for current phase' };
    }
    if (this.answersMap.has(citizenId)) {
      return { success: false, message: 'Citizen has already submitted an answer for this question' };
    }

    this.joinGame(citizenId, nickname);
    this.answersMap.set(citizenId, answer);
    const citizen = this.citizensMap.get(citizenId);
    this.notify();
    return { success: true, message: 'Answer accepted', score: citizen?.score ?? 0 };
  }

  public submitGodVote(
    citizenId: string,
    eventId: string,
    vote: 'A' | 'B',
    nickname?: string
  ): { success: boolean; message: string; votes: { A: number; B: number } } {
    if (this.phase !== 'GOD_EVENT') {
      return { success: false, message: 'God Event phase is not currently active', votes: this.getGodVoteTotals() };
    }
    if (!this.currentGodEvent || this.currentGodEvent.id !== eventId) {
      return { success: false, message: 'Invalid event ID for current phase', votes: this.getGodVoteTotals() };
    }
    if (this.godVotesMap.has(citizenId)) {
      return { success: false, message: 'Citizen has already voted for this event', votes: this.getGodVoteTotals() };
    }

    this.joinGame(citizenId, nickname);
    this.godVotesMap.set(citizenId, vote);
    this.notify();
    return { success: true, message: 'Vote recorded', votes: this.getGodVoteTotals() };
  }

  public getGodVoteTotals(): { A: number; B: number } {
    let A = 0;
    let B = 0;
    for (const v of this.godVotesMap.values()) {
      if (v === 'A') A++;
      if (v === 'B') B++;
    }
    return { A, B };
  }

  public getLeaderboard(): LeaderboardEntry[] {
    const list = Array.from(this.citizensMap.values());
    list.sort((a, b) => {
      if (b.score !== a.score) return b.score - a.score;
      return b.correctCount - a.correctCount;
    });

    return list.map((c, i) => ({
      rank: i + 1,
      citizenId: c.citizenId,
      nickname: c.nickname,
      score: c.score
    }));
  }

  public getState(): GameState {
    const leaderboard = this.getLeaderboard();
    const winners = leaderboard.slice(0, 3);
    const isVictory = this.checkVictoryCondition();

    return {
      phase: this.phase,
      roundNumber: this.roundNumber,
      prosperity: this.prosperity,
      citizenCount: this.citizensMap.size,
      startedAt: this.startedAt,
      endsAt: this.endsAt,
      question: this.phase === 'QUESTION' ? this.currentQuestion : null,
      quizResult: this.lastQuizResult,
      godEvent: (this.phase === 'GOD_EVENT' || this.phase === 'GOD_RESULT') ? this.currentGodEvent : null,
      godVotes: (this.phase === 'GOD_EVENT' || this.phase === 'GOD_RESULT') ? this.getGodVoteTotals() : null,
      godResult: this.lastGodResult,
      latestTransactionHash: this.latestTxHash,
      victory: isVictory,
      leaderboard,
      winners,
      unlockedBuildings: this.unlockedBuildings
    };
  }

  // --- DEMO CONTROLS ---

  public async forceTriggerGodEvent(): Promise<GameState> {
    if (this.timerRef) clearTimeout(this.timerRef);
    this.forceGodNext = false;
    await this.triggerGodEventInternal('INTERRUPTED');
    this.scheduleNextTick();
    this.notify();
    return this.getState();
  }

  public setProsperity(newVal: number): GameState {
    this.prosperity = Math.min(CONFIG.VICTORY_PROSPERITY, Math.max(0, newVal));
    this.checkBuildingMilestones();
    if (this.checkVictoryCondition()) {
      this.phase = 'VICTORY';
    }
    this.notify();
    return this.getState();
  }

  public resetGame(): GameState {
    if (this.timerRef) clearTimeout(this.timerRef);
    this.roundNumber = 1;
    this.prosperity = CONFIG.INITIAL_PROSPERITY;
    this.citizensMap.clear();
    this.unlockedBuildings = [];
    this.milestoneThresholdsUnlocked.clear();
    this.normalGameplayTimeMs = 0;
    this.forceGodNext = false;
    this.latestTxHash = null;
    this.initGetReadyPhase();
    this.start();
    this.notify();
    return this.getState();
  }
}
