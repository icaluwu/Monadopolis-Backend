import { CONFIG } from '../config';
import { GodEventPayload } from '../types';
import { getFallbackGodEvent } from './godEventBank';

interface GeminiInputState {
  prosperity: number;
  population: number;
  round: number;
}

let cachedNextGodEvent: GodEventPayload | null = null;
let isPreGenerating = false;

const SYSTEM_INSTRUCTION = `You are the AI God and Game Master of MONADOPOLIS, a cyberpunk high-throughput metropolis running on Monad Testnet.
Generate a dramatic disaster or city dilemma based on the current city state.

You MUST respond with STRICT JSON ONLY. No markdown formatting, no code blocks, no preamble, no commentary.

Required JSON Structure:
{
  "title": "Short dramatic title (e.g. Quantum Grid Overload)",
  "description": "2-sentence scenario description presenting a high-stakes choice for citizens.",
  "choiceA": "Option A action description",
  "choiceB": "Option B action description",
  "consequenceA": {
    "description": "Description of what happens if Option A wins",
    "prosperityDelta": number (between -100 and +100)
  },
  "consequenceB": {
    "description": "Description of what happens if Option B wins",
    "prosperityDelta": number (between -100 and +100)
  }
}`;

/**
 * Pre-generates the next God Event in the background so it's cached before the scheduled trigger.
 */
export async function preGenerateGodEvent(state: GeminiInputState): Promise<void> {
  if (isPreGenerating) return;
  isPreGenerating = true;

  try {
    const godEvent = await generateGodEventWithGemini(state);
    cachedNextGodEvent = godEvent;
  } catch (error) {
    console.warn('[GeminiGod] Pre-generation failed or unconfigured, falling back to local God Bank:', (error as Error).message);
    cachedNextGodEvent = getFallbackGodEvent(state.round);
  } finally {
    isPreGenerating = false;
  }
}

/**
 * Consumes the cached God Event if available, or generates one immediately (with fallback).
 */
export async function getOrGenerateGodEvent(state: GeminiInputState): Promise<GodEventPayload> {
  if (cachedNextGodEvent) {
    const event = cachedNextGodEvent;
    cachedNextGodEvent = null; // consume
    // Trigger pre-gen for next time in background
    preGenerateGodEvent({ ...state, round: state.round + 1 }).catch(() => {});
    return event;
  }

  try {
    const event = await generateGodEventWithGemini(state);
    return event;
  } catch (error) {
    console.warn('[GeminiGod] Direct generation failed, using local fallback:', (error as Error).message);
    return getFallbackGodEvent(state.round);
  }
}

/**
 * Calls Gemini API to generate a God Event.
 */
async function generateGodEventWithGemini(state: GeminiInputState): Promise<GodEventPayload> {
  if (!CONFIG.GEMINI_API_KEY || CONFIG.GEMINI_API_KEY.includes('your_gemini_api_key')) {
    throw new Error('GEMINI_API_KEY is not configured');
  }

  const userPrompt = JSON.stringify({
    prosperity: state.prosperity,
    population: Math.max(1, state.population),
    round: state.round
  });

  const url = `https://generativelanguage.googleapis.com/v1beta/models/${CONFIG.GEMINI_MODEL}:generateContent?key=${CONFIG.GEMINI_API_KEY}`;

  const response = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      contents: [
        {
          role: 'user',
          parts: [
            { text: SYSTEM_INSTRUCTION },
            { text: `Current City State: ${userPrompt}` }
          ]
        }
      ],
      generationConfig: {
        responseMimeType: 'application/json',
        temperature: 0.8
      }
    })
  });

  if (!response.ok) {
    throw new Error(`Gemini HTTP error ${response.status}: ${await response.text()}`);
  }

  const data = await response.json();
  const rawText = data?.candidates?.[0]?.content?.parts?.[0]?.text;
  if (!rawText) {
    throw new Error('Empty response from Gemini');
  }

  const cleanJson = rawText.replace(/```json/g, '').replace(/```/g, '').trim();
  const parsed = JSON.parse(cleanJson);

  return {
    id: `god_ai_${state.round}_${Date.now()}`,
    title: parsed.title || '⚡ Divine Intervention',
    description: parsed.description || 'A celestial event shakes Monadopolis!',
    choiceA: parsed.choiceA || 'Option A',
    choiceB: parsed.choiceB || 'Option B',
    consequenceA: {
      description: parsed.consequenceA?.description || 'Consequence A occurred.',
      prosperityDelta: Number(parsed.consequenceA?.prosperityDelta ?? -30)
    },
    consequenceB: {
      description: parsed.consequenceB?.description || 'Consequence B occurred.',
      prosperityDelta: Number(parsed.consequenceB?.prosperityDelta ?? 50)
    },
    isAiGenerated: true
  };
}
