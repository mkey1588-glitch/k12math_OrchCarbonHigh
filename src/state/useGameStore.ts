import { useState, useEffect, useCallback, useRef } from 'react';
import {
  ArenaDimension,
  CognitiveDepth,
  ExplanatoryApproach,
  NodeProgress,
  SessionState,
  WorldViewMode,
} from '../types/curriculum';
import { ALL_NODES, NODE_BY_ID } from '../data/curriculumIndex';
import { getTopicAccess } from '../data/dependencyEdges';
import { soundEngine } from '../audio/soundEngine';

export const STORAGE_KEY = 'numina_k12_save_v1';
export const MODE_STORAGE_KEY = 'numina_k12_mode_v1';
export const MODE_SYNC_CHANNEL = 'numina_k12_mode_sync';
const LEGACY_FALLBACK_KEY = 'numina_k12_save';
export const CURRENT_SCHEMA_VERSION = 2;

export const PARTICIPATION_XP = 15;
export const QUEST_STAGE_XP = 15;
export const QUEST_COMPLETE_XP = 20;
export const STAR_TIER_XP = 30;

export interface CampaignGateAlert {
  targetNodeId: string;
  targetTitle: string;
  nextPrereqId: string | null;
  nextPrereqTitle: string | null;
}

export interface GameSaveState {
  schemaVersion: number;
  xp: number;
  nodeProgress: Record<string, NodeProgress>;
  claimedRewards: Record<string, boolean>;
  explorerMode: boolean;
  cognitiveDepth: CognitiveDepth;
  zenMode: boolean;
  audioMuted: boolean;
  hasSeenWelcome: boolean;
  session: SessionState;
}

export const DEFAULT_SESSION: SessionState = {
  worldView: '3d-cosmos',
  selectedNodeId: ALL_NODES[0].id,
  activeArenaNodeId: null,
  activeDimension: 'learn',
  activeApproachKey: 'story_concrete',
  challengeSubMode: 'quest',
  questStageIdx: 0,
};

export const DEFAULT_SAVE: GameSaveState = {
  schemaVersion: CURRENT_SCHEMA_VERSION,
  xp: 0,
  nodeProgress: {},
  claimedRewards: {},
  explorerMode: true,
  cognitiveDepth: 'builder',
  zenMode: false,
  audioMuted: false,
  hasSeenWelcome: false,
  session: { ...DEFAULT_SESSION },
};

export function createEmptyNodeProgress(): NodeProgress {
  return {
    stars: 0,
    arcadeStars: 0,
    highScore: 0,
    learnDone: false,
    lab2dDone: false,
    studio3dDone: false,
    questDone: false,
    solvedQuestIds: [],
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

function clampStars(v: unknown): 0 | 1 | 2 | 3 {
  const num = typeof v === 'number' ? Math.round(v) : 0;
  if (num >= 3) return 3;
  if (num === 2) return 2;
  if (num === 1) return 1;
  return 0;
}

const VALID_WORLD_VIEWS: Set<WorldViewMode> = new Set(['3d-cosmos', '2d-map', 'curriculum-grid']);
const VALID_DIMENSIONS: Set<ArenaDimension> = new Set(['learn', 'lab2d', 'studio3d', 'challenge']);
const VALID_APPROACHES: Set<ExplanatoryApproach['key']> = new Set([
  'story_concrete',
  'real_world',
  'visual_model',
  'formal_bridge',
]);

export function migrateSaveState(rawInput: unknown): GameSaveState {
  if (!rawInput || typeof rawInput !== 'object') {
    return { ...DEFAULT_SAVE, session: { ...DEFAULT_SESSION } };
  }

  const parsed = rawInput as Partial<GameSaveState> & {
    nodeProgress?: Record<string, Partial<NodeProgress>>;
    session?: Partial<SessionState>;
  };

  const isLegacyV1 = parsed.schemaVersion !== CURRENT_SCHEMA_VERSION;
  const migratedProgress: Record<string, NodeProgress> = {};
  const migratedClaims: Record<string, boolean> = {
    ...(parsed.claimedRewards ?? {}),
  };

  if (parsed.nodeProgress && typeof parsed.nodeProgress === 'object') {
    for (const [nodeId, rawProg] of Object.entries(parsed.nodeProgress)) {
      const node = NODE_BY_ID[nodeId];
      if (!node || !rawProg || typeof rawProg !== 'object') continue;

      const learnDone = Boolean(rawProg.learnDone);
      const lab2dDone = Boolean(rawProg.lab2dDone);
      const studio3dDone = Boolean(rawProg.studio3dDone);
      const questDone = Boolean(rawProg.questDone);
      const highScore = typeof rawProg.highScore === 'number' && rawProg.highScore > 0 ? rawProg.highScore : 0;
      const rawStars = clampStars(rawProg.stars);

      const participationCount = [learnDone, lab2dDone, studio3dDone].filter(Boolean).length;
      const wasV1AutoStarOnly =
        isLegacyV1 && rawStars === 1 && !questDone && highScore === 0 && participationCount >= 3;

      const arcadeStars: 0 | 1 | 2 | 3 = isLegacyV1
        ? wasV1AutoStarOnly
          ? 0
          : rawStars
        : clampStars(rawProg.arcadeStars);

      const stars = Math.max(questDone ? 1 : 0, arcadeStars) as 0 | 1 | 2 | 3;

      const validQuestSet = new Set(node.tactileQuests.map((q) => q.id));
      let solvedQuestIds = Array.isArray(rawProg.solvedQuestIds)
        ? rawProg.solvedQuestIds.filter((id) => typeof id === 'string' && validQuestSet.has(id))
        : [];
      if (questDone && solvedQuestIds.length === 0) {
        solvedQuestIds = node.tactileQuests.map((q) => q.id);
      }

      migratedProgress[nodeId] = {
        stars,
        arcadeStars,
        highScore,
        learnDone,
        lab2dDone,
        studio3dDone,
        questDone,
        solvedQuestIds,
      };

      // Backfill claimedRewards so already-earned rewards cannot be double-claimed
      if (learnDone) migratedClaims[`${nodeId}:learnDone`] = true;
      if (lab2dDone) migratedClaims[`${nodeId}:lab2dDone`] = true;
      if (studio3dDone) migratedClaims[`${nodeId}:studio3dDone`] = true;
      if (questDone) migratedClaims[`${nodeId}:quest:complete`] = true;
      for (const qId of solvedQuestIds) {
        migratedClaims[`${nodeId}:quest:${qId}`] = true;
      }
      for (let s = 1; s <= stars; s++) {
        migratedClaims[`${nodeId}:star:${s}`] = true;
      }
    }
  }

  const explorerMode = typeof parsed.explorerMode === 'boolean' ? parsed.explorerMode : true;
  const rawSession: Partial<SessionState> = parsed.session ?? {};
  const worldView = VALID_WORLD_VIEWS.has(rawSession.worldView as WorldViewMode)
    ? (rawSession.worldView as WorldViewMode)
    : DEFAULT_SESSION.worldView;
  const selectedNodeId =
    typeof rawSession.selectedNodeId === 'string' && NODE_BY_ID[rawSession.selectedNodeId]
      ? rawSession.selectedNodeId
      : DEFAULT_SESSION.selectedNodeId;
  let activeArenaNodeId =
    typeof rawSession.activeArenaNodeId === 'string' && NODE_BY_ID[rawSession.activeArenaNodeId]
      ? rawSession.activeArenaNodeId
      : null;

  if (activeArenaNodeId) {
    const access = getTopicAccess(activeArenaNodeId, migratedProgress, explorerMode, NODE_BY_ID);
    if (!access.unlocked) {
      activeArenaNodeId = null;
    }
  }

  const activeDimension = VALID_DIMENSIONS.has(rawSession.activeDimension as ArenaDimension)
    ? (rawSession.activeDimension as ArenaDimension)
    : DEFAULT_SESSION.activeDimension;
  const activeApproachKey = VALID_APPROACHES.has(
    rawSession.activeApproachKey as ExplanatoryApproach['key']
  )
    ? (rawSession.activeApproachKey as ExplanatoryApproach['key'])
    : DEFAULT_SESSION.activeApproachKey;

  return {
    schemaVersion: CURRENT_SCHEMA_VERSION,
    xp: typeof parsed.xp === 'number' && parsed.xp >= 0 ? Math.round(parsed.xp) : 0,
    nodeProgress: migratedProgress,
    claimedRewards: migratedClaims,
    explorerMode,
    cognitiveDepth:
      parsed.cognitiveDepth === 'sprout' ||
      parsed.cognitiveDepth === 'builder' ||
      parsed.cognitiveDepth === 'architect'
        ? parsed.cognitiveDepth
        : 'builder',
    zenMode: Boolean(parsed.zenMode),
    audioMuted: Boolean(parsed.audioMuted),
    hasSeenWelcome: Boolean(parsed.hasSeenWelcome),
    session: {
      worldView,
      selectedNodeId,
      activeArenaNodeId,
      activeDimension,
      activeApproachKey,
      challengeSubMode: rawSession.challengeSubMode === 'arcade' ? 'arcade' : 'quest',
      questStageIdx:
        typeof rawSession.questStageIdx === 'number' && rawSession.questStageIdx >= 0
          ? Math.min(2, Math.round(rawSession.questStageIdx))
          : 0,
    },
  };
}

export function recordParticipationPure(
  prev: GameSaveState,
  nodeId: string,
  dim: 'learnDone' | 'lab2dDone' | 'studio3dDone'
): { state: GameSaveState; xpAwarded: number } {
  if (!NODE_BY_ID[nodeId]) return { state: prev, xpAwarded: 0 };
  const existing = prev.nodeProgress[nodeId] ?? createEmptyNodeProgress();
  const rewardKey = `${nodeId}:${dim}`;
  const alreadyClaimed = Boolean(prev.claimedRewards[rewardKey]);
  const xpAwarded = alreadyClaimed ? 0 : PARTICIPATION_XP;

  if (existing[dim] && alreadyClaimed) {
    return { state: prev, xpAwarded: 0 };
  }

  // Participation NEVER grants mastery stars or unlocks downstream Campaign topics.
  const updated: NodeProgress = {
    ...existing,
    [dim]: true,
  };

  return {
    state: {
      ...prev,
      xp: prev.xp + xpAwarded,
      claimedRewards: alreadyClaimed
        ? prev.claimedRewards
        : { ...prev.claimedRewards, [rewardKey]: true },
      nodeProgress: {
        ...prev.nodeProgress,
        [nodeId]: updated,
      },
    },
    xpAwarded,
  };
}

export function recordQuestStagePure(
  prev: GameSaveState,
  nodeId: string,
  stageId: string,
  totalStages: number
): { state: GameSaveState; xpAwarded: number; completedAllQuests: boolean } {
  if (!NODE_BY_ID[nodeId]) return { state: prev, xpAwarded: 0, completedAllQuests: false };
  const existing = prev.nodeProgress[nodeId] ?? createEmptyNodeProgress();
  const nextSolved = existing.solvedQuestIds.includes(stageId)
    ? existing.solvedQuestIds
    : [...existing.solvedQuestIds, stageId];

  let xpAwarded = 0;
  const nextClaims = { ...prev.claimedRewards };

  const stageKey = `${nodeId}:quest:${stageId}`;
  if (!nextClaims[stageKey]) {
    nextClaims[stageKey] = true;
    xpAwarded += QUEST_STAGE_XP;
  }

  const allSolved = nextSolved.length >= totalStages;
  let nextStars = existing.stars;
  const nextQuestDone = existing.questDone || allSolved;

  if (allSolved) {
    nextStars = Math.max(existing.stars, 1) as 0 | 1 | 2 | 3;
    const completeKey = `${nodeId}:quest:complete`;
    if (!nextClaims[completeKey]) {
      nextClaims[completeKey] = true;
      xpAwarded += QUEST_COMPLETE_XP;
    }
    const star1Key = `${nodeId}:star:1`;
    if (!nextClaims[star1Key]) {
      nextClaims[star1Key] = true;
      xpAwarded += STAR_TIER_XP;
    }
  }

  return {
    state: {
      ...prev,
      xp: prev.xp + xpAwarded,
      claimedRewards: nextClaims,
      nodeProgress: {
        ...prev.nodeProgress,
        [nodeId]: {
          ...existing,
          questDone: nextQuestDone,
          solvedQuestIds: nextSolved,
          stars: nextStars,
        },
      },
    },
    xpAwarded,
    completedAllQuests: allSolved && !existing.questDone,
  };
}

export function recordArcadePure(
  prev: GameSaveState,
  nodeId: string,
  score: number,
  earnedStars: 0 | 1 | 2 | 3
): { state: GameSaveState; xpAwarded: number } {
  if (!NODE_BY_ID[nodeId]) return { state: prev, xpAwarded: 0 };
  const existing = prev.nodeProgress[nodeId] ?? createEmptyNodeProgress();
  const nextArcadeStars = Math.max(existing.arcadeStars, earnedStars) as 0 | 1 | 2 | 3;
  const nextStars = Math.max(existing.questDone ? 1 : 0, nextArcadeStars) as 0 | 1 | 2 | 3;
  const nextHighScore = Math.max(existing.highScore, score);

  let xpAwarded = 0;
  const nextClaims = { ...prev.claimedRewards };
  for (let s = 1; s <= nextStars; s++) {
    const starKey = `${nodeId}:star:${s}`;
    if (!nextClaims[starKey]) {
      nextClaims[starKey] = true;
      xpAwarded += STAR_TIER_XP;
    }
  }

  return {
    state: {
      ...prev,
      xp: prev.xp + xpAwarded,
      claimedRewards: nextClaims,
      nodeProgress: {
        ...prev.nodeProgress,
        [nodeId]: {
          ...existing,
          stars: nextStars,
          arcadeStars: nextArcadeStars,
          highScore: nextHighScore,
        },
      },
    },
    xpAwarded,
  };
}

function buildBlockedGate(
  targetNodeId: string,
  nextActionablePrereqId: string | null
): CampaignGateAlert {
  const nextNode = nextActionablePrereqId ? NODE_BY_ID[nextActionablePrereqId] : null;
  return {
    targetNodeId,
    targetTitle: NODE_BY_ID[targetNodeId]?.title ?? targetNodeId,
    nextPrereqId: nextNode?.id ?? null,
    nextPrereqTitle: nextNode?.title ?? null,
  };
}

export function buildTopicShareUrl(
  baseHref: string,
  topicId: string,
  step: ArenaDimension
): string {
  const url = new URL(baseHref);
  url.search = '';
  url.searchParams.set('topic', topicId);
  url.searchParams.set('step', step);
  return url.toString();
}

export function buildCanonicalUrl(
  currentHref: string,
  session: SessionState,
  activeNodeId: string | null
): string {
  if (activeNodeId) {
    return buildTopicShareUrl(currentHref, activeNodeId, session.activeDimension);
  }
  const url = new URL(currentHref);
  url.search = '';
  if (session.worldView !== DEFAULT_SESSION.worldView) {
    url.searchParams.set('view', session.worldView);
  }
  return url.toString();
}

export function setExplorerModePure(
  prev: GameSaveState,
  nextExplorer: boolean
): { state: GameSaveState; blockedGate: CampaignGateAlert | null } {
  const activeId = prev.session.activeArenaNodeId;
  if (!nextExplorer && activeId) {
    const access = getTopicAccess(activeId, prev.nodeProgress, false, NODE_BY_ID);
    if (!access.unlocked) {
      return {
        state: {
          ...prev,
          explorerMode: false,
          session: {
            ...prev.session,
            selectedNodeId: activeId,
            activeArenaNodeId: null,
          },
        },
        blockedGate: buildBlockedGate(activeId, access.nextActionablePrereqId),
      };
    }
  }
  return {
    state: {
      ...prev,
      explorerMode: nextExplorer,
    },
    blockedGate: null,
  };
}

export function resolveUrlNavigation(
  search: string,
  base: GameSaveState,
  options?: { preserveSavedArenaWhenNoUrlParams?: boolean }
): { state: GameSaveState; blockedGate: CampaignGateAlert | null } {
  // Never read or apply URL `mode` params; saved/default explorerMode is authoritative.
  try {
    const params = new URLSearchParams(search);
    const viewParam = params.get('view') as WorldViewMode | null;
    const topicParam = params.get('topic');
    const stepParam = params.get('step') as ArenaDimension | null;
    const stageParam = params.get('stage');

    if (topicParam && NODE_BY_ID[topicParam]) {
      const access = getTopicAccess(topicParam, base.nodeProgress, base.explorerMode, NODE_BY_ID);
      const validStep: ArenaDimension =
        stepParam && VALID_DIMENSIONS.has(stepParam)
          ? stepParam
          : topicParam === base.session.activeArenaNodeId
            ? base.session.activeDimension
            : 'learn';
      const validStage =
        stageParam !== null && stageParam !== '' && !Number.isNaN(Number(stageParam))
          ? Math.max(0, Math.min(2, Math.round(Number(stageParam))))
          : base.session.questStageIdx;
      const nextWorldView =
        viewParam && VALID_WORLD_VIEWS.has(viewParam) ? viewParam : base.session.worldView;

      if (access.unlocked) {
        return {
          state: {
            ...base,
            hasSeenWelcome: true,
            session: {
              ...base.session,
              worldView: nextWorldView,
              selectedNodeId: topicParam,
              activeArenaNodeId: topicParam,
              activeDimension: validStep,
              questStageIdx: validStage,
            },
          },
          blockedGate: null,
        };
      }

      return {
        state: {
          ...base,
          hasSeenWelcome: true,
          session: {
            ...base.session,
            worldView: nextWorldView,
            selectedNodeId: topicParam,
            activeArenaNodeId: null,
          },
        },
        blockedGate: buildBlockedGate(topicParam, access.nextActionablePrereqId),
      };
    }

    if (viewParam && VALID_WORLD_VIEWS.has(viewParam)) {
      return {
        state: {
          ...base,
          session: {
            ...base.session,
            worldView: viewParam,
            activeArenaNodeId: null,
          },
        },
        blockedGate: null,
      };
    }

    if (options?.preserveSavedArenaWhenNoUrlParams && !topicParam && base.session.activeArenaNodeId) {
      const savedArenaId = base.session.activeArenaNodeId;
      const access = getTopicAccess(savedArenaId, base.nodeProgress, base.explorerMode, NODE_BY_ID);
      if (access.unlocked) {
        return { state: base, blockedGate: null };
      }
      return {
        state: {
          ...base,
          session: {
            ...base.session,
            selectedNodeId: savedArenaId,
            activeArenaNodeId: null,
          },
        },
        blockedGate: buildBlockedGate(savedArenaId, access.nextActionablePrereqId),
      };
    }

    return {
      state: {
        ...base,
        session: {
          ...base.session,
          worldView: DEFAULT_SESSION.worldView,
          activeArenaNodeId: null,
        },
      },
      blockedGate: null,
    };
  } catch {
    return { state: base, blockedGate: null };
  }
}

export function parseExplicitModeStorage(rawMode: string | null | undefined): boolean | null {
  if (!rawMode) return null;
  try {
    const parsed: unknown = JSON.parse(rawMode);
    if (typeof parsed === 'boolean') return parsed;
    if (
      parsed &&
      typeof parsed === 'object' &&
      typeof (parsed as { explorerMode?: unknown }).explorerMode === 'boolean'
    ) {
      return (parsed as { explorerMode: boolean }).explorerMode;
    }
  } catch {
    return null;
  }
  return null;
}

export function serializeExplicitModeStorage(
  explorerMode: boolean,
  updatedAt = Date.now()
): string {
  return JSON.stringify({ explorerMode, updatedAt });
}

export function serializeOrdinarySaveState(
  state: GameSaveState,
  rawExplicitMode?: string | null
): string {
  const explicitMode = parseExplicitModeStorage(rawExplicitMode);
  const effectiveState =
    explicitMode !== null && explicitMode !== state.explorerMode
      ? { ...state, explorerMode: explicitMode }
      : state;
  return JSON.stringify(effectiveState);
}

export function resolveInitialLoad(
  rawStorage: string | null,
  search: string,
  rawExplicitMode?: string | null
): { state: GameSaveState; blockedGate: CampaignGateAlert | null } {
  let base: GameSaveState = { ...DEFAULT_SAVE, session: { ...DEFAULT_SESSION } };
  let isLegacyV1Save = false;

  if (rawStorage) {
    try {
      const parsed: unknown = JSON.parse(rawStorage);
      isLegacyV1Save = Boolean(
        parsed &&
          typeof parsed === 'object' &&
          (parsed as Partial<GameSaveState>).schemaVersion !== CURRENT_SCHEMA_VERSION
      );
      base = migrateSaveState(parsed);
    } catch {
      base = { ...DEFAULT_SAVE, session: { ...DEFAULT_SESSION } };
      isLegacyV1Save = false;
    }
  }

  const explicitMode = parseExplicitModeStorage(rawExplicitMode);
  if (explicitMode !== null) {
    base = setExplorerModePure(base, explicitMode).state;
  }

  return resolveUrlNavigation(search, base, {
    preserveSavedArenaWhenNoUrlParams: isLegacyV1Save,
  });
}

function readStoredExplicitMode(): boolean | null {
  if (typeof window === 'undefined') return null;
  try {
    return parseExplicitModeStorage(window.localStorage.getItem(MODE_STORAGE_KEY));
  } catch {
    return null;
  }
}

function broadcastExplicitMode(explorerMode: boolean): void {
  if (typeof BroadcastChannel === 'undefined') return;
  try {
    const channel = new BroadcastChannel(MODE_SYNC_CHANNEL);
    channel.postMessage({ type: 'EXPLORER_MODE_CHANGED', explorerMode });
    channel.close();
  } catch {
    // ignore broadcast channel errors
  }
}

function loadInitialStateWithGate(): { state: GameSaveState; blockedGate: CampaignGateAlert | null } {
  if (typeof window === 'undefined') {
    return { state: { ...DEFAULT_SAVE, session: { ...DEFAULT_SESSION } }, blockedGate: null };
  }

  let raw: string | null = null;
  let rawMode: string | null = null;
  try {
    raw = window.localStorage.getItem(STORAGE_KEY) ?? window.localStorage.getItem(LEGACY_FALLBACK_KEY);
    rawMode = window.localStorage.getItem(MODE_STORAGE_KEY);
  } catch {
    raw = null;
    rawMode = null;
  }

  return resolveInitialLoad(raw, window.location.search, rawMode);
}

export function useGameStore() {
  const [initial] = useState(() => loadInitialStateWithGate());
  const [state, setState] = useState<GameSaveState>(initial.state);
  const [campaignGateAlert, setCampaignGateAlert] = useState<CampaignGateAlert | null>(
    initial.blockedGate
  );
  const stateRef = useRef(state);
  stateRef.current = state;

  // Ordinary session/progress writes never overwrite explicit cross-tab mode authority
  useEffect(() => {
    soundEngine.setMuted(state.audioMuted);
    try {
      const rawMode = window.localStorage.getItem(MODE_STORAGE_KEY);
      window.localStorage.setItem(STORAGE_KEY, serializeOrdinarySaveState(state, rawMode));
    } catch {
      // ignore storage quota errors
    }
  }, [state]);

  const applyIncomingExplorerMode = useCallback((nextExplorer: boolean) => {
    const curr = stateRef.current;
    if (curr.explorerMode === nextExplorer) {
      if (!nextExplorer && curr.session.activeArenaNodeId) {
        const res = setExplorerModePure(curr, false);
        if (res.state.session.activeArenaNodeId !== curr.session.activeArenaNodeId) {
          stateRef.current = res.state;
          setState(res.state);
          setCampaignGateAlert(res.blockedGate);
        }
      }
      return;
    }
    const res = setExplorerModePure(curr, nextExplorer);
    stateRef.current = res.state;
    setState(res.state);
    setCampaignGateAlert(res.blockedGate);
  }, []);

  // Synchronize explicit mode changes across browser tabs (storage event, BroadcastChannel, focus)
  useEffect(() => {
    if (typeof window === 'undefined') return;

    const handleStorage = (e: StorageEvent) => {
      if (e.key === MODE_STORAGE_KEY) {
        const nextMode = parseExplicitModeStorage(e.newValue);
        if (nextMode !== null) {
          applyIncomingExplorerMode(nextMode);
        }
      } else if (e.key === null) {
        applyIncomingExplorerMode(DEFAULT_SAVE.explorerMode);
      }
    };

    const syncFromStorage = () => {
      const storedMode = readStoredExplicitMode();
      if (storedMode !== null) {
        applyIncomingExplorerMode(storedMode);
      }
    };

    const handleVisibility = () => {
      if (document.visibilityState === 'visible') {
        syncFromStorage();
      }
    };

    window.addEventListener('storage', handleStorage);
    window.addEventListener('focus', syncFromStorage);
    document.addEventListener('visibilitychange', handleVisibility);

    let channel: BroadcastChannel | null = null;
    if (typeof BroadcastChannel !== 'undefined') {
      try {
        channel = new BroadcastChannel(MODE_SYNC_CHANNEL);
        channel.onmessage = (ev: MessageEvent) => {
          if (
            ev.data &&
            typeof ev.data === 'object' &&
            ev.data.type === 'EXPLORER_MODE_CHANGED' &&
            typeof ev.data.explorerMode === 'boolean'
          ) {
            applyIncomingExplorerMode(ev.data.explorerMode);
          }
        };
      } catch {
        channel = null;
      }
    }

    return () => {
      window.removeEventListener('storage', handleStorage);
      window.removeEventListener('focus', syncFromStorage);
      document.removeEventListener('visibilitychange', handleVisibility);
      channel?.close();
    };
  }, [applyIncomingExplorerMode]);

  const getNodeProgress = useCallback(
    (nodeId: string): NodeProgress => {
      return state.nodeProgress[nodeId] ?? createEmptyNodeProgress();
    },
    [state.nodeProgress]
  );

  const markParticipationDone = useCallback(
    (nodeId: string, dim: 'learnDone' | 'lab2dDone' | 'studio3dDone'): number => {
      let gained = 0;
      setState((prev) => {
        const res = recordParticipationPure(prev, nodeId, dim);
        gained = res.xpAwarded;
        return res.state;
      });
      return gained;
    },
    []
  );

  const recordQuestStageSolved = useCallback(
    (nodeId: string, stageId: string, totalStages: number): { xpAwarded: number; completedAllQuests: boolean } => {
      let info = { xpAwarded: 0, completedAllQuests: false };
      setState((prev) => {
        const res = recordQuestStagePure(prev, nodeId, stageId, totalStages);
        info = { xpAwarded: res.xpAwarded, completedAllQuests: res.completedAllQuests };
        return res.state;
      });
      return info;
    },
    []
  );

  const recordArcadeResult = useCallback(
    (nodeId: string, score: number, earnedStars: 0 | 1 | 2 | 3): number => {
      let gained = 0;
      setState((prev) => {
        const res = recordArcadePure(prev, nodeId, score, earnedStars);
        gained = res.xpAwarded;
        return res.state;
      });
      return gained;
    },
    []
  );

  const updateSession = useCallback((patch: Partial<SessionState>) => {
    const storedMode = readStoredExplicitMode();
    let base = stateRef.current;
    let nextGate: CampaignGateAlert | null | undefined;

    if (storedMode !== null && storedMode !== base.explorerMode) {
      const reconciled = setExplorerModePure(base, storedMode);
      base = reconciled.state;
      nextGate = reconciled.blockedGate;
    }

    let nextState: GameSaveState = {
      ...base,
      session: {
        ...base.session,
        ...patch,
      },
    };

    const arenaId = nextState.session.activeArenaNodeId;
    if (arenaId && !nextState.explorerMode) {
      const access = getTopicAccess(arenaId, nextState.nodeProgress, false, NODE_BY_ID);
      if (!access.unlocked) {
        nextGate = buildBlockedGate(arenaId, access.nextActionablePrereqId);
        nextState = {
          ...nextState,
          session: {
            ...nextState.session,
            selectedNodeId: arenaId,
            activeArenaNodeId: null,
          },
        };
      }
    }

    stateRef.current = nextState;
    setState(nextState);
    if (nextGate !== undefined) {
      setCampaignGateAlert(nextGate);
    }
  }, []);

  const toggleExplorerMode = useCallback(() => {
    const authoritativeCurrent = readStoredExplicitMode() ?? stateRef.current.explorerMode;
    const nextExplorer = !authoritativeCurrent;
    const res = setExplorerModePure(stateRef.current, nextExplorer);
    const serializedMode = serializeExplicitModeStorage(nextExplorer);
    try {
      window.localStorage.setItem(MODE_STORAGE_KEY, serializedMode);
      window.localStorage.setItem(STORAGE_KEY, serializeOrdinarySaveState(res.state, serializedMode));
    } catch {
      // ignore storage quota errors
    }
    broadcastExplicitMode(nextExplorer);
    stateRef.current = res.state;
    setState(res.state);
    setCampaignGateAlert(res.blockedGate);
  }, []);

  const applyUrlNavigation = useCallback((search: string) => {
    const storedMode = readStoredExplicitMode();
    const base =
      storedMode !== null && storedMode !== stateRef.current.explorerMode
        ? setExplorerModePure(stateRef.current, storedMode).state
        : stateRef.current;
    const res = resolveUrlNavigation(search, base);
    stateRef.current = res.state;
    setState(res.state);
    setCampaignGateAlert(res.blockedGate);
    return res;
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
    const resetState: GameSaveState = {
      ...DEFAULT_SAVE,
      hasSeenWelcome: true,
      session: { ...DEFAULT_SESSION },
    };
    const serializedMode = serializeExplicitModeStorage(DEFAULT_SAVE.explorerMode);
    try {
      window.localStorage.setItem(MODE_STORAGE_KEY, serializedMode);
      window.localStorage.setItem(STORAGE_KEY, serializeOrdinarySaveState(resetState, serializedMode));
    } catch {
      // ignore storage quota errors
    }
    broadcastExplicitMode(DEFAULT_SAVE.explorerMode);
    stateRef.current = resetState;
    setState(resetState);
    setCampaignGateAlert(null);
  }, []);

  const totalStars = Object.values(state.nodeProgress).reduce((acc, p) => acc + p.stars, 0);
  const completedNodesCount = Object.values(state.nodeProgress).filter((p) => p.stars >= 1).length;

  return {
    state,
    campaignGateAlert,
    setCampaignGateAlert,
    totalStars,
    completedNodesCount,
    getNodeProgress,
    markParticipationDone,
    recordQuestStageSolved,
    recordArcadeResult,
    updateSession,
    toggleExplorerMode,
    applyUrlNavigation,
    setCognitiveDepth,
    toggleZenMode,
    toggleAudioMuted,
    dismissWelcome,
    resetProgress,
  };
}
