import { GodEventPayload } from '../types';

export const FALLBACK_GOD_EVENTS: GodEventPayload[] = [
  {
    id: 'god_1',
    title: '⚡ Monad Parallel Execution Overload',
    description: 'A massive wave of parallel transactions is swamping the city node network. Do we route surplus gas to public transport or fortify the RPC vault?',
    choiceA: 'Route Gas to Public Transport Grid',
    choiceB: 'Fortify Monad RPC Vaults',
    consequenceA: {
      description: 'Public transit supercharged! Citizens travel freely across district zones.',
      prosperityDelta: 60
    },
    consequenceB: {
      description: 'RPC vault secured! High-yield yield blocks minted for city treasury.',
      prosperityDelta: 90
    },
    isAiGenerated: false
  },
  {
    id: 'god_2',
    title: '☄️ Solar Flare Grid Anomaly',
    description: 'A solar flare threatens the city quantum computing grid. Do we activate forcefield shields or purge non-essential subnets?',
    choiceA: 'Deploy Forcefield Quantum Shielding',
    choiceB: 'Purge Auxiliary Subnet Nodes',
    consequenceA: {
      description: 'Shields held! Energy reserves slightly drained, but infrastructure remains pristine.',
      prosperityDelta: 40
    },
    consequenceB: {
      description: 'Subnets purged! Minor disruption to entertainment hubs, but core database safe.',
      prosperityDelta: -20
    },
    isAiGenerated: false
  },
  {
    id: 'god_3',
    title: '🤖 Rogue AI Drone Swarm',
    description: 'A fleet of uncalibrated construction drones is terraforming residential parks into high-density server farms. How to respond?',
    choiceA: 'Reprogram Drones as City Defenders',
    choiceB: 'EMP Overload the Sector',
    consequenceA: {
      description: 'Drones converted! Security efficiency increased citywide.',
      prosperityDelta: 80
    },
    consequenceB: {
      description: 'EMP pulse cleared drones, but scorched local microgrids!',
      prosperityDelta: -50
    },
    isAiGenerated: false
  },
  {
    id: 'god_4',
    title: '💎 Genesis Block Unlocking',
    description: 'An ancient genesis vault on Monad Testnet has unsealed! Citizens debate how to allocate the unlocked city treasure.',
    choiceA: 'Build Monadpolis Cyber University',
    choiceB: 'Distribute Staking Rewards to All Citizens',
    consequenceA: {
      description: 'Education boom! Next-gen citizen developers boost city innovation.',
      prosperityDelta: 100
    },
    consequenceB: {
      description: 'Immediate economic boost! Happiness surges across all districts.',
      prosperityDelta: 70
    },
    isAiGenerated: false
  }
];

let godEventIndex = 0;

export function getFallbackGodEvent(roundNumber: number): GodEventPayload {
  const template = FALLBACK_GOD_EVENTS[godEventIndex % FALLBACK_GOD_EVENTS.length];
  godEventIndex++;
  return {
    ...template,
    id: `god_fallback_${roundNumber}_${Date.now()}`
  };
}
