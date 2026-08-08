import { GameEngine } from '../src/engine/stateMachine';
import { calculateIndividualQuizDelta, calculateGodVoteDelta, clampProsperity } from '../src/engine/scoring';

describe('MONADOPOLIS Game Engine & Leaderboard Tests', () => {
  let engine: GameEngine;

  beforeEach(() => {
    engine = new GameEngine();
  });

  afterEach(() => {
    engine.stop();
  });

  test('1. Scoring Rules (+10 / -10) & Clamping to 100', () => {
    expect(calculateIndividualQuizDelta(true)).toBe(10);
    expect(calculateIndividualQuizDelta(false)).toBe(-10);

    expect(calculateGodVoteDelta(true)).toBe(10);
    expect(calculateGodVoteDelta(false)).toBe(-10);

    expect(clampProsperity(0, 10)).toBe(10);
    expect(clampProsperity(95, 10)).toBe(100);
    expect(clampProsperity(5, -10)).toBe(0);
  });

  test('2. Citizen Join with Nickname & Initial GET_READY Phase', () => {
    const res1 = engine.joinGame('citizen_alpha', 'CyberAlice');
    expect(res1.citizen.nickname).toBe('CyberAlice');
    expect(res1.citizenCount).toBe(1);

    const res2 = engine.joinGame('citizen_beta', 'BobTheBuilder');
    expect(res2.citizen.nickname).toBe('BobTheBuilder');
    expect(res2.citizenCount).toBe(2);

    const state = engine.getState();
    expect(state.phase).toBe('GET_READY');
  });

  test('3. Quiz Answer Scoring (+10 for Correct, -10 for Wrong)', () => {
    engine.joinGame('citizen_alpha', 'Alice');
    engine.joinGame('citizen_beta', 'Bob');

    // Force engine into QUESTION phase
    (engine as any).initQuestionPhase();
    const state = engine.getState();
    const qId = state.question!.id;

    const optionLetters: ('A' | 'B' | 'C' | 'D')[] = ['A', 'B', 'C', 'D'];
    const correctLetter = optionLetters[state.question!.correctOptionIndex];
    const wrongLetter = optionLetters[(state.question!.correctOptionIndex + 1) % 4];

    engine.submitQuizAnswer('citizen_alpha', qId, correctLetter, 'Alice');
    engine.submitQuizAnswer('citizen_beta', qId, wrongLetter, 'Bob');

    (engine as any).processQuizResult();

    const leaderboard = engine.getLeaderboard();
    const alice = leaderboard.find(c => c.citizenId === 'citizen_alpha');
    const bob = leaderboard.find(c => c.citizenId === 'citizen_beta');

    expect(alice?.score).toBe(10);
    expect(bob?.score).toBe(0); // clamped min 0
  });

  test('4. Leaderboard Ranking & Top 3 Winners (Juara 1, 2, 3)', () => {
    engine.joinGame('c1', 'Player1');
    engine.joinGame('c2', 'Player2');
    engine.joinGame('c3', 'Player3');
    engine.joinGame('c4', 'Player4');

    (engine as any).citizensMap.get('c1').score = 90;
    (engine as any).citizensMap.get('c2').score = 70;
    (engine as any).citizensMap.get('c3').score = 50;
    (engine as any).citizensMap.get('c4').score = 30;

    const state = engine.getState();
    expect(state.winners.length).toBe(3);
    expect(state.winners[0].nickname).toBe('Player1');
    expect(state.winners[0].rank).toBe(1);
    expect(state.winners[1].nickname).toBe('Player2');
    expect(state.winners[1].rank).toBe(2);
    expect(state.winners[2].nickname).toBe('Player3');
    expect(state.winners[2].rank).toBe(3);
  });

  test('5. Victory Trigger when Score Hits 100', () => {
    engine.joinGame('c1', 'Champion');
    (engine as any).citizensMap.get('c1').score = 100;

    const isVictory = (engine as any).checkVictoryCondition();
    expect(isVictory).toBe(true);

    const state = engine.setProsperity(100);
    expect(state.phase).toBe('VICTORY');
    expect(state.victory).toBe(true);
  });
});
