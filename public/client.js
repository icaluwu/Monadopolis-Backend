// Shared MONADOPOLIS Client Library

// 1. Get or create persistent Citizen ID & Nickname from localStorage
function getCitizenId() {
  let citizenId = localStorage.getItem('monadopolis_citizen_id');
  if (!citizenId) {
    citizenId = 'citizen_' + Math.random().toString(36).substring(2, 10) + '_' + Date.now().toString(36);
    localStorage.setItem('monadopolis_citizen_id', citizenId);
  }
  return citizenId;
}

function getNickname() {
  return localStorage.getItem('monadopolis_nickname') || '';
}

function setNickname(nickname) {
  if (nickname && nickname.trim()) {
    localStorage.setItem('monadopolis_nickname', nickname.trim());
  }
}

const CITIZEN_ID = getCitizenId();

// 2. API Communication Layer
const API = {
  async getState() {
    const res = await fetch('/api/game/state');
    return res.json();
  },

  async joinGame(nickname) {
    if (nickname) setNickname(nickname);
    const res = await fetch('/api/game/join', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ citizenId: CITIZEN_ID, nickname: getNickname() })
    });
    return res.json();
  },

  async submitAnswer(questionId, answer) {
    const res = await fetch('/api/game/question/answer', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        citizenId: CITIZEN_ID,
        nickname: getNickname(),
        questionId,
        answer
      })
    });
    return res.json();
  },

  async submitGodVote(eventId, vote) {
    const res = await fetch('/api/game/god/vote', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        citizenId: CITIZEN_ID,
        nickname: getNickname(),
        eventId,
        vote
      })
    });
    return res.json();
  },

  async triggerGod() {
    const res = await fetch('/api/game/demo/trigger-god', { method: 'POST' });
    return res.json();
  },

  async setProsperity(prosperity) {
    const res = await fetch('/api/game/demo/set-prosperity', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ prosperity })
    });
    return res.json();
  },

  async resetGame() {
    const res = await fetch('/api/game/reset', { method: 'POST' });
    return res.json();
  }
};

// 3. Real-time Stream Subscriber (SSE)
function subscribeState(onUpdate) {
  const currentNick = getNickname();
  if (currentNick) {
    API.joinGame(currentNick).catch(() => {});
  }

  const eventSource = new EventSource('/api/game/stream');

  eventSource.onmessage = (event) => {
    try {
      const state = JSON.parse(event.data);
      onUpdate(state);
    } catch (err) {
      console.error('[SSE] Parse error:', err);
    }
  };

  eventSource.onerror = (err) => {
    console.warn('[SSE] Connection error, retrying...', err);
  };

  return () => eventSource.close();
}
