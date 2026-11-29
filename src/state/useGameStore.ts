import { useState, useEffect, useCallback } from 'react';
import { CognitiveDepth, NodeProgress } from '../types/curriculum';
import { soundEngine } from '../audio/soundEngine';

const STORAGE_KEY = 'numina_k12_save_v1';

export interface GameSaveState {
  xp: number;
  nodeProgress: Record<string, NodeProgress>;
  explorerMode: boolean;
  cognitiveDepth: CognitiveDepth;
  zenMode: boolean;
  audioMuted: boolean;
  hasSeenWelcome: boolean;
}

const DEFAULT_SAVE: GameSaveState = {
  xp: 0,
  nodeProgress: {},
  explorerMode: true,
  cognitiveDepth: 'builder',
  zenMode: false,
  audioMuted: false,
  hasSeenWelcome: false,
};

export function createEmptyNodeProgress(): NodeProgress {
  return {
    stars: 0,
    highScore: 0,
    learnDone: false,
    lab2dDone: false,
    studio3dDone: false,
    questDone: false,
  };
}

export function getPlayerRank(xp: number): {
  title: string;
  level: number;
  currentLevelXp: number;
  nextLevelXp: number;
} {
  const tiers = [
    { minXp: 0, title: 'Novice Stargazer' },
    { minXp: 150, title: 'Pattern Seeker' },
    { minXp: 400, title: 'Geometric Artisan' },
    { minXp: 800, title: 'Algebraic Architect' },
    { minXp: 1400, title: 'Calculus Luminary' },
    { minXp: 2200, title: 'Grand Archmage of Numina' },
  ];
  let idx = 0;
  for (let i = 0; i < tiers.length; i++) {
    if (xp >= tiers[i].minXp) idx = i;
  }
  const current = tiers[idx];
  const next = tiers[idx + 1] ?? { minXp: current.minXp + 1000, title: current.title };
  return {
    title: current.title,
    level: idx + 1,
    currentLevelXp: xp - current.minXp,
    nextLevelXp: next.minXp - current.minXp,
  };
}

function loadSaveState(): GameSaveState {
  if (typeof window === 'undefined') return DEFAULT_SAVE;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_SAVE;
    const parsed = JSON.parse(raw) as Partial<GameSaveState>;
    return {
      ...DEFAULT_SAVE,
      ...parsed,
      nodeProgress: parsed.nodeProgress ?? {},
    };
  } catch {
    return DEFAULT_SAVE;
  }
}

export function useGameStore() {
  const [state, setState] = useState<GameSaveState>(() => loadSaveState());

  useEffect(() => {
    soundEngine.setMuted(state.audioMuted);
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // ignore storage quota errors
    }
  }, [state]);

  const getNodeProgress = useCallback(
    (nodeId: string): NodeProgress => {
      return state.nodeProgress[nodeId] ?? createEmptyNodeProgress();
    },
    [state.nodeProgress]
  );

  const markDimensionDone = useCallback(
    (nodeId: string, dim: 'learnDone' | 'lab2dDone' | 'studio3dDone' | 'questDone', xpGain = 25) => {
      setState((prev) => {
        const existing = prev.nodeProgress[nodeId] ?? createEmptyNodeProgress();
        if (existing[dim]) return prev;
        const updated: NodeProgress = { ...existing, [dim]: true };
        // Auto-grant at least 1 star if quest + learn or 3 dims are completed
        const completedDims = [
          updated.learnDone,
          updated.lab2dDone,
          updated.studio3dDone,
          updated.questDone,
        ].filter(Boolean).length;
        if (completedDims >= 3 && updated.stars < 1) {
          updated.stars = 1;
        }
        return {
          ...prev,
          xp: prev.xp + xpGain,
          nodeProgress: {
            ...prev.nodeProgress,
            [nodeId]: updated,
          },
        };
      });
    },
    []
  );

  const recordArcadeResult = useCallback(
    (nodeId: string, score: number, earnedStars: 0 | 1 | 2 | 3, xpGain: number) => {
      setState((prev) => {
        const existing = prev.nodeProgress[nodeId] ?? createEmptyNodeProgress();
        const bestStars = Math.max(existing.stars, earnedStars) as 0 | 1 | 2 | 3;
        const bestScore = Math.max(existing.highScore, score);
        return {
          ...prev,
          xp: prev.xp + xpGain,
          nodeProgress: {
            ...prev.nodeProgress,
            [nodeId]: {
              ...existing,
              stars: bestStars,
              highScore: bestScore,
            },
          },
        };
      });
    },
    []
  );

  const toggleExplorerMode = useCallback(() => {
    setState((prev) => ({ ...prev, explorerMode: !prev.explorerMode }));
  }, []);

  const setCognitiveDepth = useCallback((depth: CognitiveDepth) => {
    setState((prev) => ({ ...prev, cognitiveDepth: depth }));
  }, []);

  const toggleZenMode = useCallback(() => {
    setState((prev) => ({ ...prev, zenMode: !prev.zenMode }));
  }, []);

  const toggleAudioMuted = useCallback(() => {
    setState((prev) => ({ ...prev, audioMuted: !prev.audioMuted }));
  }, []);

  const dismissWelcome = useCallback(() => {
    setState((prev) => ({ ...prev, hasSeenWelcome: true }));
  }, []);

  const resetProgress = useCallback(() => {
    setState({ ...DEFAULT_SAVE, hasSeenWelcome: true });
  }, []);

  const totalStars = Object.values(state.nodeProgress).reduce((acc, p) => acc + p.stars, 0);
  const completedNodesCount = Object.values(state.nodeProgress).filter((p) => p.stars >= 1).length;

  return {
    state,
    totalStars,
    completedNodesCount,
    getNodeProgress,
    markDimensionDone,
    recordArcadeResult,
    toggleExplorerMode,
    setCognitiveDepth,
    toggleZenMode,
    toggleAudioMuted,
    dismissWelcome,
    resetProgress,
  };
}
