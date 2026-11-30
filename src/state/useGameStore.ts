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
export const PROGRESS_STORAGE_KEY = 'numina_k12_progress_v1';
export const MODE_STORAGE_KEY = 'numina_k12_mode_v1';
export const MODE_SYNC_CHANNEL = 'numina_k12_mode_sync';
const LEGACY_FALLBACK_KEY = 'numina_k12_save';
export const CURRENT_SCHEMA_VERSION = 2;
export const CURRENT_PROGRESS_SCHEMA_VERSION = 1;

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

export interface DurableProgressRecord {
  schemaVersion: number;
  resetEpoch: number;
  baseLegacyXpBonus: number;
  xp: number;
  nodeProgress: Record<string, NodeProgress>;
  claimedRewards: Record<string, boolean>;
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

export function computeXpFromClaimedRewards(claimedRewards: Record<string, boolean>): number {
  let xp = 0;
  for (const [key, claimed] of Object.entries(claimedRewards)) {
    if (!claimed) continue;
    const parts = key.split(':');
    const nodeId = parts[0];
    const node = NODE_BY_ID[nodeId];
    if (!node) continue;

    if (parts.length === 2) {
      if (parts[1] === 'learnDone' || parts[1] === 'lab2dDone' || parts[1] === 'studio3dDone') {
        xp += PARTICIPATION_XP;
      }
    } else if (parts.length === 3) {
      if (parts[1] === 'quest') {
        if (parts[2] === 'complete') {
          xp += QUEST_COMPLETE_XP;
        } else if (node.tactileQuests.some((q) => q.id === parts[2])) {
          xp += QUEST_STAGE_XP;
        }
      } else if (parts[1] === 'star') {
        if (parts[2] === '1' || parts[2] === '2' || parts[2] === '3') {
          xp += STAR_TIER_XP;
        }
      }
    }
  }
  return xp;
}

export function canonicalizeDurableProgress(
  input?: Partial<DurableProgressRecord> | null
): DurableProgressRecord {
  const resetEpoch =
    typeof input?.resetEpoch === 'number' && Number.isFinite(input.resetEpoch) && input.resetEpoch >= 0
      ? Math.floor(input.resetEpoch)
      : 0;
  const baseLegacyXpBonus =
    typeof input?.baseLegacyXpBonus === 'number' &&
    Number.isFinite(input.baseLegacyXpBonus) &&
    input.baseLegacyXpBonus >= 0
      ? Math.round(input.baseLegacyXpBonus)
      : 0;

  const rawProgressMap =
    input?.nodeProgress && typeof input.nodeProgress === 'object' ? input.nodeProgress : {};
  const rawClaimsMap =
    input?.claimedRewards && typeof input.claimedRewards === 'object' ? input.claimedRewards : {};

  const candidateNodeIds = new Set<string>(Object.keys(rawProgressMap));
  for (const [key, claimed] of Object.entries(rawClaimsMap)) {
    if (!claimed) continue;
    const nodeId = key.split(':')[0];
    if (NODE_BY_ID[nodeId]) {
      candidateNodeIds.add(nodeId);
    }
  }

  const nodeProgress: Record<string, NodeProgress> = {};
  const claimedRewards: Record<string, boolean> = {};

  for (const nodeId of candidateNodeIds) {
    const node = NODE_BY_ID[nodeId];
    if (!node) continue;
    const rawProg =
      rawProgressMap[nodeId] && typeof rawProgressMap[nodeId] === 'object'
        ? rawProgressMap[nodeId]
        : undefined;

    const learnDone = Boolean(rawProg?.learnDone) || Boolean(rawClaimsMap[`${nodeId}:learnDone`]);
    const lab2dDone = Boolean(rawProg?.lab2dDone) || Boolean(rawClaimsMap[`${nodeId}:lab2dDone`]);
    const studio3dDone =
      Boolean(rawProg?.studio3dDone) || Boolean(rawClaimsMap[`${nodeId}:studio3dDone`]);

    const solvedSet = new Set<string>();
    if (Array.isArray(rawProg?.solvedQuestIds)) {
      for (const qId of rawProg.solvedQuestIds) {
        if (typeof qId === 'string' && node.tactileQuests.some((q) => q.id === qId)) {
          solvedSet.add(qId);
        }
      }
    }
    for (const q of node.tactileQuests) {
      if (rawClaimsMap[`${nodeId}:quest:${q.id}`]) {
        solvedSet.add(q.id);
      }
    }

    const allStagesSolved =
      node.tactileQuests.length > 0 && solvedSet.size >= node.tactileQuests.length;
    const questDone =
      Boolean(rawProg?.questDone) ||
      Boolean(rawClaimsMap[`${nodeId}:quest:complete`]) ||
      allStagesSolved;
    if (questDone) {
      for (const q of node.tactileQuests) {
        solvedSet.add(q.id);
      }
    }

    const solvedQuestIds = node.tactileQuests
      .map((q) => q.id)
      .filter((id) => solvedSet.has(id));

    const claimedStarMax =
      rawClaimsMap[`${nodeId}:star:3`]
        ? 3
        : rawClaimsMap[`${nodeId}:star:2`]
          ? 2
          : rawClaimsMap[`${nodeId}:star:1`]
            ? 1
            : 0;
    const progArcadeStars = clampStars(rawProg?.arcadeStars);
    const arcadeStars = Math.max(
      progArcadeStars,
      questDone && claimedStarMax === 1 ? progArcadeStars : claimedStarMax
    ) as 0 | 1 | 2 | 3;
    const stars = Math.max(questDone ? 1 : 0, arcadeStars, claimedStarMax) as 0 | 1 | 2 | 3;
    const highScore =
      typeof rawProg?.highScore === 'number' && Number.isFinite(rawProg.highScore) && rawProg.highScore > 0
        ? Math.round(rawProg.highScore)
        : 0;

    if (
      !learnDone &&
      !lab2dDone &&
      !studio3dDone &&
      !questDone &&
      solvedQuestIds.length === 0 &&
      stars === 0 &&
      highScore === 0
    ) {
      continue;
    }

    nodeProgress[nodeId] = {
      stars,
      arcadeStars,
      highScore,
      learnDone,
      lab2dDone,
      studio3dDone,
      questDone,
      solvedQuestIds,
    };

    if (learnDone) claimedRewards[`${nodeId}:learnDone`] = true;
    if (lab2dDone) claimedRewards[`${nodeId}:lab2dDone`] = true;
    if (studio3dDone) claimedRewards[`${nodeId}:studio3dDone`] = true;
    for (const qId of solvedQuestIds) {
      claimedRewards[`${nodeId}:quest:${qId}`] = true;
    }
    if (questDone) claimedRewards[`${nodeId}:quest:complete`] = true;
    for (let s = 1; s <= stars; s++) {
      claimedRewards[`${nodeId}:star:${s}`] = true;
    }
  }

  const xp = computeXpFromClaimedRewards(claimedRewards) + baseLegacyXpBonus;
  return {
    schemaVersion: CURRENT_PROGRESS_SCHEMA_VERSION,
    resetEpoch,
    baseLegacyXpBonus,
    xp,
    nodeProgress,
    claimedRewards,
  };
}

export function extractDurableProgressFromSave(
  save: GameSaveState,
  resetEpoch = 0
): DurableProgressRecord {
  const canonical = canonicalizeDurableProgress({
    schemaVersion: CURRENT_PROGRESS_SCHEMA_VERSION,
    resetEpoch,
    baseLegacyXpBonus: 0,
    nodeProgress: save.nodeProgress,
    claimedRewards: save.claimedRewards,
  });
  const baseLegacyXpBonus = Math.max(0, Math.round(save.xp) - canonical.xp);
  return {
    ...canonical,
    baseLegacyXpBonus,
    xp: canonical.xp + baseLegacyXpBonus,
  };
}

export function parseDurableProgressStorage(
  raw: string | null | undefined
): DurableProgressRecord | null {
  if (!raw) return null;
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') return null;
    return canonicalizeDurableProgress(parsed as Partial<DurableProgressRecord>);
  } catch {
    return null;
  }
}

export function serializeDurableProgressStorage(record: DurableProgressRecord): string {
  return JSON.stringify(canonicalizeDurableProgress(record));
}

export function reconcileDurableProgress(
  a: DurableProgressRecord,
  b: DurableProgressRecord
): DurableProgressRecord {
  const ca = canonicalizeDurableProgress(a);
  const cb = canonicalizeDurableProgress(b);

  if (ca.resetEpoch > cb.resetEpoch) return ca;
  if (cb.resetEpoch > ca.resetEpoch) return cb;

  const mergedProgress: Record<string, Partial<NodeProgress>> = {};
  const allIds = new Set<string>([...Object.keys(ca.nodeProgress), ...Object.keys(cb.nodeProgress)]);
  for (const id of allIds) {
    const pa = ca.nodeProgress[id];
    const pb = cb.nodeProgress[id];
    mergedProgress[id] = {
      learnDone: Boolean(pa?.learnDone || pb?.learnDone),
      lab2dDone: Boolean(pa?.lab2dDone || pb?.lab2dDone),
      studio3dDone: Boolean(pa?.studio3dDone || pb?.studio3dDone),
      questDone: Boolean(pa?.questDone || pb?.questDone),
      solvedQuestIds: Array.from(
        new Set([...(pa?.solvedQuestIds ?? []), ...(pb?.solvedQuestIds ?? [])])
      ),
      arcadeStars: Math.max(pa?.arcadeStars ?? 0, pb?.arcadeStars ?? 0) as 0 | 1 | 2 | 3,
      stars: Math.max(pa?.stars ?? 0, pb?.stars ?? 0) as 0 | 1 | 2 | 3,
      highScore: Math.max(pa?.highScore ?? 0, pb?.highScore ?? 0),
    };
  }

  return canonicalizeDurableProgress({
    schemaVersion: CURRENT_PROGRESS_SCHEMA_VERSION,
    resetEpoch: ca.resetEpoch,
    baseLegacyXpBonus: Math.max(ca.baseLegacyXpBonus, cb.baseLegacyXpBonus),
    nodeProgress: mergedProgress as Record<string, NodeProgress>,
    claimedRewards: { ...ca.claimedRewards, ...cb.claimedRewards },
  });
}

export function createResetDurableProgress(previousEpoch: number): DurableProgressRecord {
  return canonicalizeDurableProgress({
    schemaVersion: CURRENT_PROGRESS_SCHEMA_VERSION,
    resetEpoch: Math.max(0, Math.floor(previousEpoch)) + 1,
    baseLegacyXpBonus: 0,
    xp: 0,
    nodeProgress: {},
    claimedRewards: {},
  });
}

export function applyDurableProgressToState(
  state: GameSaveState,
  progress: DurableProgressRecord
): { state: GameSaveState; blockedGate: CampaignGateAlert | null } {
  const canonical = canonicalizeDurableProgress(progress);
  let nextState: GameSaveState = {
    ...state,
    xp: canonical.xp,
    nodeProgress: canonical.nodeProgress,
    claimedRewards: canonical.claimedRewards,
  };
  let blockedGate: CampaignGateAlert | null = null;
  const arenaId = nextState.session.activeArenaNodeId;
  if (arenaId && !nextState.explorerMode) {
    const access = getTopicAccess(arenaId, nextState.nodeProgress, false, NODE_BY_ID);
    if (!access.unlocked) {
      blockedGate = buildBlockedGate(arenaId, access.nextActionablePrereqId);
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
  return { state: nextState, blockedGate };
}

export function serializeOrdinarySaveState(
  state: GameSaveState,
  rawExplicitMode?: string | null,
  rawDurableProgress?: string | null
): string {
  const explicitMode = parseExplicitModeStorage(rawExplicitMode);
  const durable = parseDurableProgressStorage(rawDurableProgress);
  let effectiveState =
    explicitMode !== null && explicitMode !== state.explorerMode
      ? { ...state, explorerMode: explicitMode }
      : state;
  if (durable !== null) {
    effectiveState = {
      ...effectiveState,
      xp: durable.xp,
      nodeProgress: durable.nodeProgress,
      claimedRewards: durable.claimedRewards,
    };
  }
  return JSON.stringify(effectiveState);
}

export function resolveInitialLoad(
  rawStorage: string | null,
  search: string,
  rawExplicitMode?: string | null,
  rawDurableProgress?: string | null
): { state: GameSaveState; blockedGate: CampaignGateAlert | null; resetEpoch: number } {
  let base: GameSaveState = { ...DEFAULT_SAVE, session: { ...DEFAULT_SESSION } };
  let isLegacyV1Save = false;
  let legacyProgress: DurableProgressRecord | null = null;

  if (rawStorage) {
    try {
      const parsed: unknown = JSON.parse(rawStorage);
      isLegacyV1Save = Boolean(
        parsed &&
          typeof parsed === 'object' &&
          (parsed as Partial<GameSaveState>).schemaVersion !== CURRENT_SCHEMA_VERSION
      );
      base = migrateSaveState(parsed);
      legacyProgress = extractDurableProgressFromSave(base, 0);
    } catch {
      base = { ...DEFAULT_SAVE, session: { ...DEFAULT_SESSION } };
      isLegacyV1Save = false;
      legacyProgress = null;
    }
  }

  const storedDurable = parseDurableProgressStorage(rawDurableProgress);
  const effectiveProgress =
    storedDurable && legacyProgress
      ? reconcileDurableProgress(storedDurable, legacyProgress)
      : (storedDurable ?? legacyProgress ?? canonicalizeDurableProgress(null));

  base = applyDurableProgressToState(base, effectiveProgress).state;

  const explicitMode = parseExplicitModeStorage(rawExplicitMode);
  if (explicitMode !== null) {
    base = setExplorerModePure(base, explicitMode).state;
  }

  const navRes = resolveUrlNavigation(search, base, {
    preserveSavedArenaWhenNoUrlParams: isLegacyV1Save,
  });
  return {
    ...navRes,
    resetEpoch: effectiveProgress.resetEpoch,
  };
}

function readStoredExplicitMode(): boolean | null {
  if (typeof window === 'undefined') return null;
  try {
    return parseExplicitModeStorage(window.localStorage.getItem(MODE_STORAGE_KEY));
  } catch {
    return null;
  }
}

function readStoredDurableProgress(): DurableProgressRecord | null {
  if (typeof window === 'undefined') return null;
  try {
    return parseDurableProgressStorage(window.localStorage.getItem(PROGRESS_STORAGE_KEY));
  } catch {
    return null;
  }
}

function broadcastCrossTabSync(
  payload:
    | { type: 'EXPLORER_MODE_CHANGED'; explorerMode: boolean }
    | { type: 'DURABLE_PROGRESS_UPDATED'; progress: DurableProgressRecord }
): void {
  if (typeof BroadcastChannel === 'undefined') return;
  try {
    const channel = new BroadcastChannel(MODE_SYNC_CHANNEL);
    channel.postMessage(payload);
    channel.close();
  } catch {
    // ignore broadcast channel errors
  }
}

function loadInitialStateWithGate(): {
  state: GameSaveState;
  blockedGate: CampaignGateAlert | null;
  resetEpoch: number;
} {
  if (typeof window === 'undefined') {
    return {
      state: { ...DEFAULT_SAVE, session: { ...DEFAULT_SESSION } },
      blockedGate: null,
      resetEpoch: 0,
    };
  }

  let raw: string | null = null;
  let rawMode: string | null = null;
  let rawProgress: string | null = null;
  try {
    raw = window.localStorage.getItem(STORAGE_KEY) ?? window.localStorage.getItem(LEGACY_FALLBACK_KEY);
    rawMode = window.localStorage.getItem(MODE_STORAGE_KEY);
    rawProgress = window.localStorage.getItem(PROGRESS_STORAGE_KEY);
  } catch {
    raw = null;
    rawMode = null;
    rawProgress = null;
  }

  return resolveInitialLoad(raw, window.location.search, rawMode, rawProgress);
}

export function useGameStore() {
  const [initial] = useState(() => loadInitialStateWithGate());
  const [state, setState] = useState<GameSaveState>(initial.state);
  const [campaignGateAlert, setCampaignGateAlert] = useState<CampaignGateAlert | null>(
    initial.blockedGate
  );
  const stateRef = useRef(state);
  stateRef.current = state;
  const resetEpochRef = useRef<number>(initial.resetEpoch);

  // Backfill PROGRESS_STORAGE_KEY when migrating an existing save with no progress ledger yet
  useEffect(() => {
    try {
      if (window.localStorage.getItem(PROGRESS_STORAGE_KEY) === null) {
        const extracted = extractDurableProgressFromSave(initial.state, initial.resetEpoch);
        window.localStorage.setItem(
          PROGRESS_STORAGE_KEY,
          serializeDurableProgressStorage(extracted)
        );
      }
    } catch {
      // ignore storage quota errors
    }
  }, [initial]);

  // Ordinary session/UI writes never overwrite explicit cross-tab mode or durable progress
  useEffect(() => {
    soundEngine.setMuted(state.audioMuted);
    try {
      const rawMode = window.localStorage.getItem(MODE_STORAGE_KEY);
      const rawProgress = window.localStorage.getItem(PROGRESS_STORAGE_KEY);
      window.localStorage.setItem(
        STORAGE_KEY,
        serializeOrdinarySaveState(state, rawMode, rawProgress)
      );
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

  const applyIncomingDurableProgress = useCallback((incoming: DurableProgressRecord) => {
    const cleanIncoming = canonicalizeDurableProgress(incoming);
    const curr = stateRef.current;

    if (cleanIncoming.resetEpoch > resetEpochRef.current) {
      resetEpochRef.current = cleanIncoming.resetEpoch;
      const applied = applyDurableProgressToState(curr, cleanIncoming);
      stateRef.current = applied.state;
      setState(applied.state);
      if (applied.blockedGate !== null) {
        setCampaignGateAlert(applied.blockedGate);
      }
      return;
    }

    if (cleanIncoming.resetEpoch < resetEpochRef.current) {
      return;
    }

    const currProgress = extractDurableProgressFromSave(curr, resetEpochRef.current);
    const merged = reconcileDurableProgress(currProgress, cleanIncoming);
    if (
      serializeDurableProgressStorage(merged) === serializeDurableProgressStorage(currProgress)
    ) {
      return;
    }

    const applied = applyDurableProgressToState(curr, merged);
    stateRef.current = applied.state;
    setState(applied.state);
    if (applied.blockedGate !== null) {
      setCampaignGateAlert(applied.blockedGate);
    }
  }, []);

  // Synchronize explicit mode & durable progress across browser tabs
  useEffect(() => {
    if (typeof window === 'undefined') return;

    const syncFromStorage = () => {
      const storedMode = readStoredExplicitMode();
      if (storedMode !== null) {
        applyIncomingExplorerMode(storedMode);
      }
      const storedProgress = readStoredDurableProgress();
      if (storedProgress !== null) {
        applyIncomingDurableProgress(storedProgress);
      }
    };

    const handleStorage = (e: StorageEvent) => {
      if (e.key === MODE_STORAGE_KEY) {
        const nextMode = parseExplicitModeStorage(e.newValue);
        if (nextMode !== null) {
          applyIncomingExplorerMode(nextMode);
        }
      } else if (e.key === PROGRESS_STORAGE_KEY) {
        const nextProgress = parseDurableProgressStorage(e.newValue);
        if (nextProgress !== null) {
          applyIncomingDurableProgress(nextProgress);
        }
      } else if (e.key === null) {
        applyIncomingExplorerMode(DEFAULT_SAVE.explorerMode);
        applyIncomingDurableProgress(createResetDurableProgress(resetEpochRef.current));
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
          if (!ev.data || typeof ev.data !== 'object') return;
          if (
            ev.data.type === 'EXPLORER_MODE_CHANGED' &&
            typeof ev.data.explorerMode === 'boolean'
          ) {
            applyIncomingExplorerMode(ev.data.explorerMode);
          } else if (
            ev.data.type === 'DURABLE_PROGRESS_UPDATED' &&
            ev.data.progress &&
            typeof ev.data.progress === 'object'
          ) {
            const parsed = canonicalizeDurableProgress(
              ev.data.progress as Partial<DurableProgressRecord>
            );
            applyIncomingDurableProgress(parsed);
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
  }, [applyIncomingExplorerMode, applyIncomingDurableProgress]);

  const commitDurableMutation = useCallback(
    <T extends { state: GameSaveState; xpAwarded: number }>(
      mutator: (reconciledState: GameSaveState) => T
    ): T => {
      const storedMode = readStoredExplicitMode();
      let working = stateRef.current;
      if (storedMode !== null && storedMode !== working.explorerMode) {
        working = setExplorerModePure(working, storedMode).state;
      }

      const storedProgress = readStoredDurableProgress();
      let baseProgress = extractDurableProgressFromSave(working, resetEpochRef.current);
      if (storedProgress) {
        if (storedProgress.resetEpoch !== resetEpochRef.current) {
          // Intentional reset in another tab invalidates pre-reset in-memory progress
          resetEpochRef.current = storedProgress.resetEpoch;
          baseProgress = storedProgress;
        } else {
          baseProgress = reconcileDurableProgress(storedProgress, baseProgress);
        }
      }

      const reconciledState = applyDurableProgressToState(working, baseProgress).state;
      const mutated = mutator(reconciledState);
      const nextProgress = extractDurableProgressFromSave(
        mutated.state,
        resetEpochRef.current
      );
      const syncedResultState: GameSaveState = {
        ...mutated.state,
        xp: nextProgress.xp,
        nodeProgress: nextProgress.nodeProgress,
        claimedRewards: nextProgress.claimedRewards,
      };
      const deltaXp = Math.max(0, nextProgress.xp - baseProgress.xp);

      const serializedProgress = serializeDurableProgressStorage(nextProgress);
      try {
        const rawMode = window.localStorage.getItem(MODE_STORAGE_KEY);
        window.localStorage.setItem(PROGRESS_STORAGE_KEY, serializedProgress);
        window.localStorage.setItem(
          STORAGE_KEY,
          serializeOrdinarySaveState(syncedResultState, rawMode, serializedProgress)
        );
      } catch {
        // ignore storage quota errors
      }

      broadcastCrossTabSync({ type: 'DURABLE_PROGRESS_UPDATED', progress: nextProgress });
      stateRef.current = syncedResultState;
      setState(syncedResultState);

      return {
        ...mutated,
        state: syncedResultState,
        xpAwarded: deltaXp,
      };
    },
    []
  );

  const getNodeProgress = useCallback(
    (nodeId: string): NodeProgress => {
      return state.nodeProgress[nodeId] ?? createEmptyNodeProgress();
    },
    [state.nodeProgress]
  );

  const markParticipationDone = useCallback(
    (nodeId: string, dim: 'learnDone' | 'lab2dDone' | 'studio3dDone'): number => {
      const res = commitDurableMutation((reconciled) =>
        recordParticipationPure(reconciled, nodeId, dim)
      );
      return res.xpAwarded;
    },
    [commitDurableMutation]
  );

  const recordQuestStageSolved = useCallback(
    (
      nodeId: string,
      stageId: string,
      totalStages: number
    ): { xpAwarded: number; completedAllQuests: boolean } => {
      const res = commitDurableMutation((reconciled) =>
        recordQuestStagePure(reconciled, nodeId, stageId, totalStages)
      );
      return { xpAwarded: res.xpAwarded, completedAllQuests: res.completedAllQuests };
    },
    [commitDurableMutation]
  );

  const recordArcadeResult = useCallback(
    (nodeId: string, score: number, earnedStars: 0 | 1 | 2 | 3): number => {
      const res = commitDurableMutation((reconciled) =>
        recordArcadePure(reconciled, nodeId, score, earnedStars)
      );
      return res.xpAwarded;
    },
    [commitDurableMutation]
  );

  const updateSession = useCallback((patch: Partial<SessionState>) => {
    const storedMode = readStoredExplicitMode();
    const storedProgress = readStoredDurableProgress();
    let base = stateRef.current;
    let nextGate: CampaignGateAlert | null | undefined;

    if (storedProgress) {
      if (storedProgress.resetEpoch !== resetEpochRef.current) {
        resetEpochRef.current = storedProgress.resetEpoch;
        const applied = applyDurableProgressToState(base, storedProgress);
        base = applied.state;
        if (applied.blockedGate !== null) nextGate = applied.blockedGate;
      } else {
        const merged = reconcileDurableProgress(
          storedProgress,
          extractDurableProgressFromSave(base, resetEpochRef.current)
        );
        const applied = applyDurableProgressToState(base, merged);
        base = applied.state;
        if (applied.blockedGate !== null) nextGate = applied.blockedGate;
      }
    }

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
    const storedProgress = readStoredDurableProgress();
    let working = stateRef.current;
    if (storedProgress) {
      if (storedProgress.resetEpoch !== resetEpochRef.current) {
        resetEpochRef.current = storedProgress.resetEpoch;
        working = applyDurableProgressToState(working, storedProgress).state;
      } else {
        working = applyDurableProgressToState(
          working,
          reconcileDurableProgress(
            storedProgress,
            extractDurableProgressFromSave(working, resetEpochRef.current)
          )
        ).state;
      }
    }

    const authoritativeCurrent = readStoredExplicitMode() ?? working.explorerMode;
    const nextExplorer = !authoritativeCurrent;
    const res = setExplorerModePure(working, nextExplorer);
    const serializedMode = serializeExplicitModeStorage(nextExplorer);
    try {
      const rawProgress = window.localStorage.getItem(PROGRESS_STORAGE_KEY);
      window.localStorage.setItem(MODE_STORAGE_KEY, serializedMode);
      window.localStorage.setItem(
        STORAGE_KEY,
        serializeOrdinarySaveState(res.state, serializedMode, rawProgress)
      );
    } catch {
      // ignore storage quota errors
    }
    broadcastCrossTabSync({ type: 'EXPLORER_MODE_CHANGED', explorerMode: nextExplorer });
    stateRef.current = res.state;
    setState(res.state);
    setCampaignGateAlert(res.blockedGate);
  }, []);

  const applyUrlNavigation = useCallback((search: string) => {
    const storedMode = readStoredExplicitMode();
    const storedProgress = readStoredDurableProgress();
    let base = stateRef.current;
    if (storedProgress) {
      if (storedProgress.resetEpoch !== resetEpochRef.current) {
        resetEpochRef.current = storedProgress.resetEpoch;
        base = applyDurableProgressToState(base, storedProgress).state;
      } else {
        base = applyDurableProgressToState(
          base,
          reconcileDurableProgress(
            storedProgress,
            extractDurableProgressFromSave(base, resetEpochRef.current)
          )
        ).state;
      }
    }
    if (storedMode !== null && storedMode !== base.explorerMode) {
      base = setExplorerModePure(base, storedMode).state;
    }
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
    const storedProgress = readStoredDurableProgress();
    const latestEpoch = Math.max(resetEpochRef.current, storedProgress?.resetEpoch ?? 0);
    const resetRecord = createResetDurableProgress(latestEpoch);
    resetEpochRef.current = resetRecord.resetEpoch;

    const latestMode = readStoredExplicitMode() ?? stateRef.current.explorerMode;
    const baseResetState: GameSaveState = {
      ...stateRef.current,
      explorerMode: latestMode,
      xp: resetRecord.xp,
      nodeProgress: resetRecord.nodeProgress,
      claimedRewards: resetRecord.claimedRewards,
      hasSeenWelcome: true,
    };
    const applied = applyDurableProgressToState(baseResetState, resetRecord);
    const serializedProgress = serializeDurableProgressStorage(resetRecord);
    try {
      const rawMode = window.localStorage.getItem(MODE_STORAGE_KEY);
      window.localStorage.setItem(PROGRESS_STORAGE_KEY, serializedProgress);
      window.localStorage.setItem(
        STORAGE_KEY,
        serializeOrdinarySaveState(applied.state, rawMode, serializedProgress)
      );
    } catch {
      // ignore storage quota errors
    }
    broadcastCrossTabSync({ type: 'DURABLE_PROGRESS_UPDATED', progress: resetRecord });
    stateRef.current = applied.state;
    setState(applied.state);
    setCampaignGateAlert(applied.blockedGate);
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
