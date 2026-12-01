import { useState, useEffect, useCallback, useRef } from 'react';
import {
  ArenaDimension,
  CognitiveDepth,
  ExplanatoryApproach,
  FractionTransferItemRecord,
  FractionTransferSkill,
  FractionTransferState,
  GeneralFractionTransferTrackState,
  NodeProgress,
  SessionState,
  WorldViewMode,
} from '../types/curriculum';
import { ALL_NODES, NODE_BY_ID } from '../data/curriculumIndex';
import {
  GUIDED_UNIT_FRACTION_ITEM,
  GUIDED_GENERAL_FRACTION_ITEM,
  FRACTION_TRANSFER_ITEMS,
  GENERAL_FRACTION_TRANSFER_ITEMS,
  getFractionTransferItemById,
  getFractionTransferSet,
  getGeneralFractionItemById,
  getGeneralFractionTransferSet,
  isGeneralFractionItemId,
  isUnitFractionItemId,
} from '../data/mathModels';
import { getTopicAccess } from '../data/dependencyEdges';
import { soundEngine } from '../audio/soundEngine';

export const STORAGE_KEY = 'numina_k12_save_v1';
export const PROGRESS_STORAGE_KEY = 'numina_k12_progress_v1';
export const RESET_EPOCH_STORAGE_KEY = 'numina_k12_reset_epoch_v1';
export const PROGRESS_CLAIM_KEY_PREFIX = 'numina_k12_claim_v1:';
export const PROGRESS_NODE_KEY_PREFIX = 'numina_k12_node_v1:';
export const PROGRESS_FT_ITEM_KEY_PREFIX = 'numina_k12_ft_item_v1:';
export const PROGRESS_FT_CURSOR_KEY_PREFIX = 'numina_k12_ft_cursor_v1:';
export const MODE_STORAGE_KEY = 'numina_k12_mode_v1';
export const MODE_SYNC_CHANNEL = 'numina_k12_mode_sync';
const LEGACY_FALLBACK_KEY = 'numina_k12_save';
const TAB_STORAGE_ID = `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
export const CURRENT_SCHEMA_VERSION = 2;
export const CURRENT_PROGRESS_SCHEMA_VERSION = 1;
export const FRACTION_TOPIC_ID = 'g35-fractions-decimals';
export const FRACTION_TRANSFER_CLAIM_KEY = `${FRACTION_TOPIC_ID}:transferVerified`;
export const GENERAL_FRACTION_TRANSFER_CLAIM_KEY = `${FRACTION_TOPIC_ID}:generalTransferVerified`;

export const DEFAULT_GENERAL_FRACTION_TRANSFER_STATE: GeneralFractionTransferTrackState = {
  stage: 'explore',
  guidedWrongCount: 0,
  guidedCorrected: false,
  setIndex: 0,
  currentItemIndex: 0,
  setExhausted: false,
  practiceSeq: 0,
  practiceItemId: null,
  activeItemId: GENERAL_FRACTION_TRANSFER_ITEMS[0].id,
  currentItemHinted: false,
  currentItemWrongAttempted: false,
  transferVerified: false,
  evidenceItemId: null,
};

export const DEFAULT_FRACTION_TRANSFER_STATE: FractionTransferState = {
  activeTrack: 'unit',
  trackSeq: 0,
  stage: 'explore',
  assistedPracticeCount: 0,
  guidedWrongCount: 0,
  guidedCorrected: false,
  setIndex: 0,
  currentItemIndex: 0,
  setExhausted: false,
  practiceSeq: 0,
  practiceItemId: null,
  activeItemId: FRACTION_TRANSFER_ITEMS[0].id,
  currentItemHinted: false,
  currentItemWrongAttempted: false,
  transferVerified: false,
  evidenceItemId: null,
  itemRecords: {},
  general: { ...DEFAULT_GENERAL_FRACTION_TRANSFER_STATE },
};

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

function createEmptyFractionItemRecord(itemId: string): FractionTransferItemRecord {
  return {
    itemId,
    hintUsed: false,
    attemptCount: 0,
    wrongCount: 0,
    practiceCorrectCount: 0,
    passedBeyond: false,
    earnedEvidence: false,
  };
}

export function isFractionTransferItemUsed(rec?: FractionTransferItemRecord | null): boolean {
  if (!rec) return false;
  return Boolean(
    rec.passedBeyond ||
      rec.hintUsed ||
      rec.firstSubmission ||
      rec.attemptCount > 0 ||
      rec.wrongCount > 0 ||
      rec.practiceCorrectCount > 0 ||
      rec.earnedEvidence
  );
}

function sanitizeFractionItemRecord(
  itemId: string,
  raw?: Partial<FractionTransferItemRecord> | null
): FractionTransferItemRecord | null {
  if (!getFractionTransferItemById(itemId) || !raw || typeof raw !== 'object') return null;
  const hintUsed = Boolean(raw.hintUsed);
  const wrongCount =
    typeof raw.wrongCount === 'number' && Number.isFinite(raw.wrongCount) && raw.wrongCount > 0
      ? Math.floor(raw.wrongCount)
      : 0;
  const practiceCorrectCount =
    typeof raw.practiceCorrectCount === 'number' &&
    Number.isFinite(raw.practiceCorrectCount) &&
    raw.practiceCorrectCount > 0
      ? Math.floor(raw.practiceCorrectCount)
      : 0;
  const earnedEvidence = Boolean(raw.earnedEvidence);
  const passedBeyond = Boolean(raw.passedBeyond);
  const rawFirst =
    raw.firstSubmission === 'correct_unaided' ||
    raw.firstSubmission === 'correct_assisted' ||
    raw.firstSubmission === 'wrong'
      ? raw.firstSubmission
      : undefined;
  const firstSubmission = earnedEvidence
    ? 'correct_unaided'
    : rawFirst ?? (wrongCount > 0 ? 'wrong' : practiceCorrectCount > 0 ? 'correct_assisted' : undefined);
  const rawAttempts =
    typeof raw.attemptCount === 'number' && Number.isFinite(raw.attemptCount) && raw.attemptCount > 0
      ? Math.floor(raw.attemptCount)
      : 0;
  const minAttempts = wrongCount + practiceCorrectCount + (firstSubmission ? 1 : 0);
  const attemptCount = Math.max(rawAttempts, wrongCount + practiceCorrectCount, firstSubmission ? 1 : 0, Math.min(rawAttempts, minAttempts));

  const rec: FractionTransferItemRecord = {
    itemId,
    hintUsed,
    ...(firstSubmission ? { firstSubmission } : {}),
    attemptCount,
    wrongCount,
    practiceCorrectCount,
    passedBeyond,
    earnedEvidence,
  };
  return isFractionTransferItemUsed(rec) ? rec : null;
}

export function isGeneralPairSpoiled(
  itemId: string,
  itemRecords: Record<string, FractionTransferItemRecord>
): boolean {
  const targetItem = getGeneralFractionItemById(itemId);
  if (!targetItem) return false;
  return Object.values(itemRecords).some((rec) => {
    if (rec.itemId === itemId || !isGeneralFractionItemId(rec.itemId)) return false;
    const seen = Boolean(rec.hintUsed || rec.firstSubmission || rec.attemptCount > 0);
    if (!seen) return false;
    const otherItem = getGeneralFractionItemById(rec.itemId);
    return Boolean(otherItem && otherItem.pairKey === targetItem.pairKey);
  });
}

function reconstructFrontierFromHistory(
  setItems: Array<{ id: string }>,
  clampedIdx: number,
  rawSetExhausted: boolean,
  itemRecords: Record<string, FractionTransferItemRecord>
): { currentItemIndex: number; setExhausted: boolean } {
  if (setItems.length === 0) {
    return { currentItemIndex: 0, setExhausted: false };
  }
  const allPassedBeyond = setItems.every((it) => Boolean(itemRecords[it.id]?.passedBeyond));
  if (rawSetExhausted || allPassedBeyond) {
    return { currentItemIndex: setItems.length - 1, setExhausted: true };
  }
  const curId = setItems[clampedIdx]?.id;
  if (curId && itemRecords[curId]?.passedBeyond) {
    for (let i = clampedIdx + 1; i < setItems.length; i++) {
      if (!itemRecords[setItems[i].id]?.passedBeyond) {
        return { currentItemIndex: i, setExhausted: false };
      }
    }
    for (let i = 0; i < clampedIdx; i++) {
      if (!itemRecords[setItems[i].id]?.passedBeyond) {
        return { currentItemIndex: i, setExhausted: false };
      }
    }
    return { currentItemIndex: setItems.length - 1, setExhausted: true };
  }
  return { currentItemIndex: clampedIdx, setExhausted: false };
}

function normalizeGeneralTrack(
  rawGeneral: Partial<GeneralFractionTransferTrackState> | null | undefined,
  itemRecords: Record<string, FractionTransferItemRecord>,
  generalClaimVerified: boolean
): GeneralFractionTransferTrackState {
  const hasExplicitSetIndex =
    typeof rawGeneral?.setIndex === 'number' &&
    Number.isFinite(rawGeneral.setIndex) &&
    rawGeneral.setIndex >= 0;
  const setIndex = hasExplicitSetIndex ? Math.floor(rawGeneral!.setIndex!) : 0;
  const setItems = getGeneralFractionTransferSet(setIndex);

  const rawItemIdx =
    typeof rawGeneral?.currentItemIndex === 'number' &&
    Number.isFinite(rawGeneral.currentItemIndex) &&
    rawGeneral.currentItemIndex >= 0
      ? Math.floor(rawGeneral.currentItemIndex)
      : 0;
  const clampedIdx = Math.max(0, Math.min(setItems.length - 1, rawItemIdx));

  let evidenceItemId: string | null =
    typeof rawGeneral?.evidenceItemId === 'string' &&
    isGeneralFractionItemId(rawGeneral.evidenceItemId) &&
    getGeneralFractionItemById(rawGeneral.evidenceItemId)
      ? rawGeneral.evidenceItemId
      : null;

  if (evidenceItemId) {
    const existingEv = itemRecords[evidenceItemId] ?? createEmptyFractionItemRecord(evidenceItemId);
    itemRecords[evidenceItemId] = {
      ...existingEv,
      earnedEvidence: true,
      firstSubmission: 'correct_unaided',
      attemptCount: Math.max(1, existingEv.attemptCount),
    };
  }

  if (!evidenceItemId) {
    const earnedKeys = Object.keys(itemRecords)
      .filter((k) => isGeneralFractionItemId(k) && itemRecords[k].earnedEvidence)
      .sort();
    evidenceItemId = earnedKeys[0] ?? null;
  }

  const transferVerified = Boolean(
    rawGeneral?.transferVerified || generalClaimVerified || evidenceItemId !== null
  );
  const hasAnyGeneralRecord = Object.keys(itemRecords).some(isGeneralFractionItemId);
  const guidedWrongCount =
    typeof rawGeneral?.guidedWrongCount === 'number' &&
    Number.isFinite(rawGeneral.guidedWrongCount) &&
    rawGeneral.guidedWrongCount >= 0
      ? Math.floor(rawGeneral.guidedWrongCount)
      : 0;
  const guidedCorrected = Boolean(
    rawGeneral?.guidedCorrected ||
      transferVerified ||
      rawGeneral?.stage === 'transfer' ||
      hasAnyGeneralRecord
  );
  const stage: GeneralFractionTransferTrackState['stage'] =
    rawGeneral?.stage === 'transfer' && guidedCorrected
      ? 'transfer'
      : rawGeneral?.stage === 'guided'
        ? 'guided'
        : 'explore';

  const rawPracticeId =
    typeof rawGeneral?.practiceItemId === 'string' ? rawGeneral.practiceItemId : null;
  const practiceItemId =
    rawPracticeId &&
    isGeneralFractionItemId(rawPracticeId) &&
    getGeneralFractionItemById(rawPracticeId) &&
    isFractionTransferItemUsed(itemRecords[rawPracticeId])
      ? rawPracticeId
      : null;

  const practiceSeq =
    typeof rawGeneral?.practiceSeq === 'number' &&
    Number.isFinite(rawGeneral.practiceSeq) &&
    rawGeneral.practiceSeq >= 0
      ? Math.floor(rawGeneral.practiceSeq)
      : 0;

  const frontier = reconstructFrontierFromHistory(
    setItems,
    clampedIdx,
    Boolean(rawGeneral?.setExhausted),
    itemRecords
  );
  const frontierItemId =
    setItems[frontier.currentItemIndex]?.id ?? GENERAL_FRACTION_TRANSFER_ITEMS[0].id;
  const activeItemId = practiceItemId ?? frontierItemId;
  const activeRec = itemRecords[activeItemId];

  const currentItemHinted =
    !frontier.setExhausted || practiceItemId !== null ? Boolean(activeRec?.hintUsed) : false;
  const currentItemWrongAttempted =
    !frontier.setExhausted || practiceItemId !== null
      ? Boolean(activeRec && (activeRec.wrongCount > 0 || activeRec.firstSubmission === 'wrong'))
      : false;

  return {
    stage,
    guidedWrongCount,
    guidedCorrected,
    setIndex,
    currentItemIndex: frontier.currentItemIndex,
    setExhausted: frontier.setExhausted,
    practiceSeq,
    practiceItemId,
    activeItemId,
    currentItemHinted,
    currentItemWrongAttempted,
    transferVerified,
    evidenceItemId,
  };
}

export function normalizeFractionTransfer(
  raw?: Partial<FractionTransferState> | null,
  unitClaimVerified = false,
  generalClaimVerified = false
): FractionTransferState | undefined {
  const hasExplicitSetIndex =
    typeof raw?.setIndex === 'number' && Number.isFinite(raw.setIndex) && raw.setIndex >= 0;
  const setIndex = hasExplicitSetIndex ? Math.floor(raw!.setIndex!) : 0;
  const setItems = getFractionTransferSet(setIndex);

  const rawItemIdx =
    typeof raw?.currentItemIndex === 'number' &&
    Number.isFinite(raw.currentItemIndex) &&
    raw.currentItemIndex >= 0
      ? Math.floor(raw.currentItemIndex)
      : 0;
  const currentItemIndex = hasExplicitSetIndex
    ? Math.max(0, Math.min(setItems.length - 1, rawItemIdx))
    : rawItemIdx % setItems.length;

  const hasRecordsObject = Boolean(raw?.itemRecords && typeof raw.itemRecords === 'object');
  const itemRecords: Record<string, FractionTransferItemRecord> = {};

  if (hasRecordsObject) {
    for (const [key, val] of Object.entries(raw!.itemRecords!)) {
      const targetId = val && typeof val === 'object' && typeof val.itemId === 'string' ? val.itemId : key;
      const sanitized = sanitizeFractionItemRecord(targetId, val);
      if (sanitized) {
        itemRecords[targetId] = sanitized;
      }
    }
  } else if (raw) {
    // Migrate pre-v2 fractionTransfer shape (975db4d) into durable item-keyed records
    for (let i = 0; i < currentItemIndex && i < FRACTION_TRANSFER_ITEMS.length; i++) {
      const prevId = FRACTION_TRANSFER_ITEMS[i].id;
      itemRecords[prevId] = {
        ...createEmptyFractionItemRecord(prevId),
        passedBeyond: true,
      };
    }
    const legacyCurId = FRACTION_TRANSFER_ITEMS[currentItemIndex]?.id;
    if (legacyCurId && (raw.currentItemHinted || raw.currentItemWrongAttempted)) {
      const wrongCount = raw.currentItemWrongAttempted ? 1 : 0;
      itemRecords[legacyCurId] = {
        itemId: legacyCurId,
        hintUsed: Boolean(raw.currentItemHinted),
        ...(raw.currentItemWrongAttempted ? { firstSubmission: 'wrong' as const } : {}),
        attemptCount: wrongCount,
        wrongCount,
        practiceCorrectCount: 0,
        passedBeyond: false,
        earnedEvidence: false,
      };
    }
  }

  let evidenceItemId: string | null =
    typeof raw?.evidenceItemId === 'string' &&
    isUnitFractionItemId(raw.evidenceItemId) &&
    getFractionTransferItemById(raw.evidenceItemId)
      ? raw.evidenceItemId
      : null;

  if (evidenceItemId) {
    const existingEv = itemRecords[evidenceItemId] ?? createEmptyFractionItemRecord(evidenceItemId);
    itemRecords[evidenceItemId] = {
      ...existingEv,
      earnedEvidence: true,
      firstSubmission: 'correct_unaided',
      attemptCount: Math.max(1, existingEv.attemptCount),
    };
  }

  if (!evidenceItemId) {
    const earnedKeys = Object.keys(itemRecords)
      .filter((k) => isUnitFractionItemId(k) && itemRecords[k].earnedEvidence)
      .sort();
    evidenceItemId = earnedKeys[0] ?? null;
  }

  const transferVerified = Boolean(
    raw?.transferVerified || unitClaimVerified || evidenceItemId !== null
  );
  const hasAnyUnitRecord = Object.keys(itemRecords).some(isUnitFractionItemId);
  const guidedCorrected = Boolean(
    raw?.guidedCorrected ||
      transferVerified ||
      raw?.stage === 'transfer' ||
      hasAnyUnitRecord
  );
  const stage: FractionTransferState['stage'] =
    raw?.stage === 'transfer' && guidedCorrected
      ? 'transfer'
      : raw?.stage === 'guided'
        ? 'guided'
        : 'explore';

  const general = normalizeGeneralTrack(raw?.general, itemRecords, generalClaimVerified);

  const rawAssisted =
    typeof raw?.assistedPracticeCount === 'number' &&
    Number.isFinite(raw.assistedPracticeCount) &&
    raw.assistedPracticeCount > 0
      ? Math.floor(raw.assistedPracticeCount)
      : 0;

  let guidedWrongCount =
    typeof raw?.guidedWrongCount === 'number' &&
    Number.isFinite(raw.guidedWrongCount) &&
    raw.guidedWrongCount >= 0
      ? Math.floor(raw.guidedWrongCount)
      : 0;
  if (raw && typeof raw.guidedWrongCount !== 'number') {
    const itemDerivedBeforeGuided = Object.values(itemRecords).reduce(
      (acc, r) => acc + (r.hintUsed ? 1 : 0) + r.wrongCount + r.practiceCorrectCount,
      0
    );
    guidedWrongCount = Math.max(0, rawAssisted - general.guidedWrongCount - itemDerivedBeforeGuided);
  }

  const rawPracticeId =
    typeof raw?.practiceItemId === 'string' ? raw.practiceItemId : null;
  const practiceItemId =
    rawPracticeId &&
    isUnitFractionItemId(rawPracticeId) &&
    getFractionTransferItemById(rawPracticeId) &&
    isFractionTransferItemUsed(itemRecords[rawPracticeId])
      ? rawPracticeId
      : null;

  const practiceSeq =
    typeof raw?.practiceSeq === 'number' &&
    Number.isFinite(raw.practiceSeq) &&
    raw.practiceSeq >= 0
      ? Math.floor(raw.practiceSeq)
      : 0;

  const frontier = reconstructFrontierFromHistory(
    setItems,
    currentItemIndex,
    Boolean(raw?.setExhausted),
    itemRecords
  );
  const effectiveItemIndex = frontier.currentItemIndex;
  const setExhausted = frontier.setExhausted;
  const frontierItemId = setItems[effectiveItemIndex]?.id ?? FRACTION_TRANSFER_ITEMS[0].id;
  const activeItemId = practiceItemId ?? frontierItemId;
  const activeRec = itemRecords[activeItemId];

  const currentItemHinted =
    !setExhausted || practiceItemId !== null ? Boolean(activeRec?.hintUsed) : false;
  const currentItemWrongAttempted =
    !setExhausted || practiceItemId !== null
      ? Boolean(activeRec && (activeRec.wrongCount > 0 || activeRec.firstSubmission === 'wrong'))
      : false;

  const derivedItemAssisted = Object.values(itemRecords).reduce(
    (acc, r) => acc + (r.hintUsed ? 1 : 0) + r.wrongCount + r.practiceCorrectCount,
    0
  );
  const assistedPracticeCount = Math.max(
    rawAssisted,
    guidedWrongCount + general.guidedWrongCount + derivedItemAssisted
  );

  const activeTrack: FractionTransferSkill =
    raw?.activeTrack === 'general' ? 'general' : 'unit';
  const trackSeq =
    typeof raw?.trackSeq === 'number' && Number.isFinite(raw.trackSeq) && raw.trackSeq >= 0
      ? Math.floor(raw.trackSeq)
      : 0;

  const isGeneralUntouched =
    general.stage === 'explore' &&
    general.guidedWrongCount === 0 &&
    !general.guidedCorrected &&
    general.setIndex === 0 &&
    general.currentItemIndex === 0 &&
    !general.setExhausted &&
    general.practiceSeq === 0 &&
    general.practiceItemId === null &&
    !general.transferVerified;

  if (
    activeTrack === 'unit' &&
    trackSeq === 0 &&
    stage === 'explore' &&
    assistedPracticeCount === 0 &&
    guidedWrongCount === 0 &&
    !guidedCorrected &&
    setIndex === 0 &&
    effectiveItemIndex === 0 &&
    !setExhausted &&
    practiceSeq === 0 &&
    practiceItemId === null &&
    !transferVerified &&
    Object.keys(itemRecords).length === 0 &&
    isGeneralUntouched
  ) {
    return undefined;
  }

  return {
    activeTrack,
    trackSeq,
    stage,
    assistedPracticeCount,
    guidedWrongCount,
    guidedCorrected,
    setIndex,
    currentItemIndex: effectiveItemIndex,
    setExhausted,
    practiceSeq,
    practiceItemId,
    activeItemId,
    currentItemHinted,
    currentItemWrongAttempted,
    transferVerified,
    evidenceItemId,
    itemRecords,
    general,
  };
}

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

      const normalizedTransfer =
        nodeId === FRACTION_TOPIC_ID
          ? normalizeFractionTransfer(
              rawProg.fractionTransfer,
              Boolean(migratedClaims[FRACTION_TRANSFER_CLAIM_KEY]),
              Boolean(migratedClaims[GENERAL_FRACTION_TRANSFER_CLAIM_KEY])
            )
          : undefined;

      migratedProgress[nodeId] = {
        stars,
        arcadeStars,
        highScore,
        learnDone,
        lab2dDone,
        studio3dDone,
        questDone,
        solvedQuestIds,
        ...(normalizedTransfer ? { fractionTransfer: normalizedTransfer } : {}),
      };

      // Backfill claimedRewards so already-earned rewards cannot be double-claimed
      if (learnDone) migratedClaims[`${nodeId}:learnDone`] = true;
      if (lab2dDone) migratedClaims[`${nodeId}:lab2dDone`] = true;
      if (studio3dDone) migratedClaims[`${nodeId}:studio3dDone`] = true;
      if (normalizedTransfer?.transferVerified) migratedClaims[FRACTION_TRANSFER_CLAIM_KEY] = true;
      if (normalizedTransfer?.general.transferVerified) {
        migratedClaims[GENERAL_FRACTION_TRANSFER_CLAIM_KEY] = true;
      }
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

let storageNonce = 0;

export function serializeExplicitModeStorage(
  explorerMode: boolean,
  updatedAt = Date.now()
): string {
  storageNonce += 1;
  return JSON.stringify({ explorerMode, updatedAt, nonce: storageNonce });
}

export function getFractionTransferState(
  progressMap: Record<string, NodeProgress>
): FractionTransferState {
  const existing = progressMap[FRACTION_TOPIC_ID]?.fractionTransfer;
  return existing
    ? {
        ...existing,
        itemRecords: { ...existing.itemRecords },
        general: { ...existing.general },
      }
    : {
        ...DEFAULT_FRACTION_TRANSFER_STATE,
        itemRecords: {},
        general: { ...DEFAULT_GENERAL_FRACTION_TRANSFER_STATE },
      };
}

interface TrackCursorComparable {
  stage: 'explore' | 'guided' | 'transfer';
  setIndex: number;
  currentItemIndex: number;
  setExhausted: boolean;
  practiceSeq: number;
  practiceItemId: string | null;
}

function compareTrackStateCursors(
  a: TrackCursorComparable,
  b: TrackCursorComparable
): number {
  if (a.setIndex !== b.setIndex) return a.setIndex - b.setIndex;
  if (a.currentItemIndex !== b.currentItemIndex) {
    return a.currentItemIndex - b.currentItemIndex;
  }
  const exA = a.setExhausted ? 1 : 0;
  const exB = b.setExhausted ? 1 : 0;
  if (exA !== exB) return exA - exB;
  if (a.practiceSeq !== b.practiceSeq) return a.practiceSeq - b.practiceSeq;
  const stageRank = (s: TrackCursorComparable['stage']) =>
    s === 'transfer' ? 2 : s === 'guided' ? 1 : 0;
  const srDiff = stageRank(a.stage) - stageRank(b.stage);
  if (srDiff !== 0) return srDiff;
  const nullA = a.practiceItemId === null ? 1 : 0;
  const nullB = b.practiceItemId === null ? 1 : 0;
  if (nullA !== nullB) return nullA - nullB;
  const idA = a.practiceItemId ?? '';
  const idB = b.practiceItemId ?? '';
  if (idA === idB) return 0;
  return idA < idB ? -1 : 1;
}

function mergeFractionFirstSubmission(
  a?: FractionTransferItemRecord['firstSubmission'],
  b?: FractionTransferItemRecord['firstSubmission'],
  earnedEvidence = false
): FractionTransferItemRecord['firstSubmission'] | undefined {
  if (earnedEvidence) return 'correct_unaided';
  if (!a) return b;
  if (!b) return a;
  if (a === b) return a;
  const rank = (s: NonNullable<FractionTransferItemRecord['firstSubmission']>) =>
    s === 'wrong' ? 3 : s === 'correct_assisted' ? 2 : 1;
  return rank(a) >= rank(b) ? a : b;
}

export function reconcileFractionTransfer(
  a?: Partial<FractionTransferState> | null,
  b?: Partial<FractionTransferState> | null,
  unitClaimVerified = false,
  generalClaimVerified = false
): FractionTransferState | undefined {
  const na = normalizeFractionTransfer(a, unitClaimVerified, generalClaimVerified);
  const nb = normalizeFractionTransfer(b, unitClaimVerified, generalClaimVerified);
  if (!na && !nb) return undefined;
  const fa = na ?? DEFAULT_FRACTION_TRANSFER_STATE;
  const fb = nb ?? DEFAULT_FRACTION_TRANSFER_STATE;

  const itemRecords: Record<string, FractionTransferItemRecord> = {};
  const allItemIds = new Set<string>([
    ...Object.keys(fa.itemRecords),
    ...Object.keys(fb.itemRecords),
  ]);
  for (const itemId of allItemIds) {
    const ra = fa.itemRecords[itemId];
    const rb = fb.itemRecords[itemId];
    const earnedEvidence = Boolean(ra?.earnedEvidence || rb?.earnedEvidence);
    const merged: FractionTransferItemRecord = {
      itemId,
      hintUsed: Boolean(ra?.hintUsed || rb?.hintUsed),
      firstSubmission: mergeFractionFirstSubmission(
        ra?.firstSubmission,
        rb?.firstSubmission,
        earnedEvidence
      ),
      attemptCount: Math.max(ra?.attemptCount ?? 0, rb?.attemptCount ?? 0),
      wrongCount: Math.max(ra?.wrongCount ?? 0, rb?.wrongCount ?? 0),
      practiceCorrectCount: Math.max(
        ra?.practiceCorrectCount ?? 0,
        rb?.practiceCorrectCount ?? 0
      ),
      passedBeyond: Boolean(ra?.passedBeyond || rb?.passedBeyond),
      earnedEvidence,
    };
    if (isFractionTransferItemUsed(merged)) {
      itemRecords[itemId] = merged;
    }
  }

  // Reconcile Unit-Fraction Track
  const unitEarnedKeys = Object.keys(itemRecords)
    .filter((k) => isUnitFractionItemId(k) && itemRecords[k].earnedEvidence)
    .sort();
  const unitFallbackEv =
    [fa.evidenceItemId, fb.evidenceItemId]
      .filter((id): id is string =>
        Boolean(id && isUnitFractionItemId(id) && getFractionTransferItemById(id))
      )
      .sort()[0] ?? null;
  const evidenceItemId = unitEarnedKeys[0] ?? unitFallbackEv;
  const transferVerified = Boolean(
    fa.transferVerified || fb.transferVerified || unitClaimVerified || evidenceItemId !== null
  );
  const guidedCorrected = Boolean(
    fa.guidedCorrected ||
      fb.guidedCorrected ||
      transferVerified ||
      Object.keys(itemRecords).some(isUnitFractionItemId)
  );
  const guidedWrongCount = Math.max(fa.guidedWrongCount, fb.guidedWrongCount);
  const unitWinner = compareTrackStateCursors(fa, fb) >= 0 ? fa : fb;
  const unitStage: FractionTransferState['stage'] =
    unitWinner.stage === 'transfer' && !guidedCorrected ? 'guided' : unitWinner.stage;

  // Reconcile Multi-Part & Equivalence Track
  const genA = fa.general;
  const genB = fb.general;
  const genEarnedKeys = Object.keys(itemRecords)
    .filter((k) => isGeneralFractionItemId(k) && itemRecords[k].earnedEvidence)
    .sort();
  const genFallbackEv =
    [genA.evidenceItemId, genB.evidenceItemId]
      .filter((id): id is string =>
        Boolean(id && isGeneralFractionItemId(id) && getGeneralFractionItemById(id))
      )
      .sort()[0] ?? null;
  const genEvidenceItemId = genEarnedKeys[0] ?? genFallbackEv;
  const genTransferVerified = Boolean(
    genA.transferVerified ||
      genB.transferVerified ||
      generalClaimVerified ||
      genEvidenceItemId !== null
  );
  const genGuidedCorrected = Boolean(
    genA.guidedCorrected ||
      genB.guidedCorrected ||
      genTransferVerified ||
      Object.keys(itemRecords).some(isGeneralFractionItemId)
  );
  const genGuidedWrongCount = Math.max(genA.guidedWrongCount, genB.guidedWrongCount);
  const genWinner = compareTrackStateCursors(genA, genB) >= 0 ? genA : genB;
  const genStage: GeneralFractionTransferTrackState['stage'] =
    genWinner.stage === 'transfer' && !genGuidedCorrected ? 'guided' : genWinner.stage;

  const trackWinner =
    fa.trackSeq !== fb.trackSeq
      ? fa.trackSeq > fb.trackSeq
        ? fa
        : fb
      : (fa.activeTrack === 'general' ? 1 : 0) >= (fb.activeTrack === 'general' ? 1 : 0)
        ? fa
        : fb;

  return normalizeFractionTransfer(
    {
      activeTrack: trackWinner.activeTrack,
      trackSeq: Math.max(fa.trackSeq, fb.trackSeq),
      stage: unitStage,
      assistedPracticeCount: Math.max(fa.assistedPracticeCount, fb.assistedPracticeCount),
      guidedWrongCount,
      guidedCorrected,
      setIndex: unitWinner.setIndex,
      currentItemIndex: unitWinner.currentItemIndex,
      setExhausted: unitWinner.setExhausted,
      practiceSeq: unitWinner.practiceSeq,
      practiceItemId: unitWinner.practiceItemId,
      transferVerified,
      evidenceItemId,
      itemRecords,
      general: {
        ...genWinner,
        stage: genStage,
        guidedWrongCount: genGuidedWrongCount,
        guidedCorrected: genGuidedCorrected,
        transferVerified: genTransferVerified,
        evidenceItemId: genEvidenceItemId,
      },
    },
    transferVerified,
    genTransferVerified
  );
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

    const normalizedTransfer =
      nodeId === FRACTION_TOPIC_ID
        ? normalizeFractionTransfer(
            rawProg?.fractionTransfer,
            Boolean(rawClaimsMap[FRACTION_TRANSFER_CLAIM_KEY]),
            Boolean(rawClaimsMap[GENERAL_FRACTION_TRANSFER_CLAIM_KEY])
          )
        : undefined;

    if (
      !learnDone &&
      !lab2dDone &&
      !studio3dDone &&
      !questDone &&
      solvedQuestIds.length === 0 &&
      stars === 0 &&
      highScore === 0 &&
      !normalizedTransfer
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
      ...(normalizedTransfer ? { fractionTransfer: normalizedTransfer } : {}),
    };

    if (learnDone) claimedRewards[`${nodeId}:learnDone`] = true;
    if (lab2dDone) claimedRewards[`${nodeId}:lab2dDone`] = true;
    if (studio3dDone) claimedRewards[`${nodeId}:studio3dDone`] = true;
    if (normalizedTransfer?.transferVerified) claimedRewards[FRACTION_TRANSFER_CLAIM_KEY] = true;
    if (normalizedTransfer?.general.transferVerified) {
      claimedRewards[GENERAL_FRACTION_TRANSFER_CLAIM_KEY] = true;
    }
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
  const mergedClaims: Record<string, boolean> = { ...ca.claimedRewards, ...cb.claimedRewards };
  const allIds = new Set<string>([...Object.keys(ca.nodeProgress), ...Object.keys(cb.nodeProgress)]);
  for (const id of allIds) {
    const pa = ca.nodeProgress[id];
    const pb = cb.nodeProgress[id];
    const mergedTransfer =
      id === FRACTION_TOPIC_ID
        ? reconcileFractionTransfer(
            pa?.fractionTransfer,
            pb?.fractionTransfer,
            Boolean(mergedClaims[FRACTION_TRANSFER_CLAIM_KEY]),
            Boolean(mergedClaims[GENERAL_FRACTION_TRANSFER_CLAIM_KEY])
          )
        : undefined;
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
      ...(mergedTransfer ? { fractionTransfer: mergedTransfer } : {}),
    };
  }

  return canonicalizeDurableProgress({
    schemaVersion: CURRENT_PROGRESS_SCHEMA_VERSION,
    resetEpoch: ca.resetEpoch,
    baseLegacyXpBonus: Math.max(ca.baseLegacyXpBonus, cb.baseLegacyXpBonus),
    nodeProgress: mergedProgress as Record<string, NodeProgress>,
    claimedRewards: mergedClaims,
  });
}

export function reconcileDurableProgressFromKeyMap(
  entries: Record<string, string | null | undefined>
): DurableProgressRecord | null {
  const mainRecord = parseDurableProgressStorage(entries[PROGRESS_STORAGE_KEY]);
  let epochFromMarker = 0;
  const rawEpoch = entries[RESET_EPOCH_STORAGE_KEY];
  if (rawEpoch) {
    try {
      const parsed: unknown = JSON.parse(rawEpoch);
      if (
        parsed &&
        typeof parsed === 'object' &&
        typeof (parsed as { resetEpoch?: unknown }).resetEpoch === 'number' &&
        (parsed as { resetEpoch: number }).resetEpoch >= 0
      ) {
        epochFromMarker = Math.floor((parsed as { resetEpoch: number }).resetEpoch);
      }
    } catch {
      epochFromMarker = 0;
    }
  }

  const shardClaims: Record<string, boolean> = {};
  const shardNodes: Record<string, Partial<NodeProgress>> = {};
  const shardFtItems: Record<string, FractionTransferItemRecord> = {};
  let shardFtCursor: FractionTransferState | undefined;
  let hasEpochOrShards = Boolean(mainRecord) || Boolean(rawEpoch);
  let maxShardEpoch = 0;

  for (const [k, rawVal] of Object.entries(entries)) {
    if (!rawVal) continue;
    if (
      k.startsWith(PROGRESS_CLAIM_KEY_PREFIX) ||
      k.startsWith(PROGRESS_NODE_KEY_PREFIX) ||
      k.startsWith(PROGRESS_FT_ITEM_KEY_PREFIX) ||
      k.startsWith(PROGRESS_FT_CURSOR_KEY_PREFIX)
    ) {
      hasEpochOrShards = true;
      try {
        const parsed = JSON.parse(rawVal) as { resetEpoch?: number };
        if (typeof parsed.resetEpoch === 'number' && parsed.resetEpoch > maxShardEpoch) {
          maxShardEpoch = Math.floor(parsed.resetEpoch);
        }
      } catch {
        // ignore malformed shard
      }
    }
  }

  if (!hasEpochOrShards) return null;

  const activeEpoch = Math.max(mainRecord?.resetEpoch ?? 0, epochFromMarker, maxShardEpoch);

  for (const [k, rawVal] of Object.entries(entries)) {
    if (!rawVal) continue;
    if (k.startsWith(PROGRESS_CLAIM_KEY_PREFIX)) {
      const claimKey = k.slice(PROGRESS_CLAIM_KEY_PREFIX.length);
      try {
        const parsed = JSON.parse(rawVal) as { resetEpoch?: number };
        if ((parsed.resetEpoch ?? 0) === activeEpoch) {
          shardClaims[claimKey] = true;
        }
      } catch {
        // ignore malformed claim shard
      }
    } else if (k.startsWith(PROGRESS_NODE_KEY_PREFIX)) {
      const nodeId = k.slice(PROGRESS_NODE_KEY_PREFIX.length);
      try {
        const parsed = JSON.parse(rawVal) as {
          resetEpoch?: number;
          progress?: Partial<NodeProgress>;
        };
        if ((parsed.resetEpoch ?? 0) === activeEpoch && parsed.progress) {
          shardNodes[nodeId] = parsed.progress;
        }
      } catch {
        // ignore malformed node shard
      }
    } else if (k.startsWith(PROGRESS_FT_ITEM_KEY_PREFIX)) {
      const itemId = k.slice(PROGRESS_FT_ITEM_KEY_PREFIX.length);
      try {
        const parsed = JSON.parse(rawVal) as {
          resetEpoch?: number;
          record?: Partial<FractionTransferItemRecord>;
        };
        if ((parsed.resetEpoch ?? 0) === activeEpoch && parsed.record) {
          const cleanRec = sanitizeFractionItemRecord(itemId, parsed.record);
          if (cleanRec) {
            shardFtItems[itemId] = cleanRec;
          }
        }
      } catch {
        // ignore malformed item shard
      }
    } else if (k.startsWith(PROGRESS_FT_CURSOR_KEY_PREFIX)) {
      try {
        const parsed = JSON.parse(rawVal) as {
          resetEpoch?: number;
          cursor?: Partial<FractionTransferState>;
        };
        if ((parsed.resetEpoch ?? 0) === activeEpoch && parsed.cursor) {
          shardFtCursor = reconcileFractionTransfer(
            shardFtCursor,
            parsed.cursor,
            Boolean(shardClaims[FRACTION_TRANSFER_CLAIM_KEY]),
            Boolean(shardClaims[GENERAL_FRACTION_TRANSFER_CLAIM_KEY])
          );
        }
      } catch {
        // ignore malformed cursor shard
      }
    }
  }

  if (Object.keys(shardFtItems).length > 0 || shardFtCursor) {
    const existingFractionNode = shardNodes[FRACTION_TOPIC_ID] ?? {};
    const shardItemWrapped =
      Object.keys(shardFtItems).length > 0
        ? {
            stage: shardFtCursor?.stage ?? 'explore',
            guidedCorrected: Boolean(shardFtCursor?.guidedCorrected),
            general: shardFtCursor?.general,
            itemRecords: shardFtItems,
          }
        : undefined;
    const mergedShardTransfer = reconcileFractionTransfer(
      existingFractionNode.fractionTransfer,
      reconcileFractionTransfer(
        shardFtCursor,
        shardItemWrapped,
        Boolean(shardClaims[FRACTION_TRANSFER_CLAIM_KEY]),
        Boolean(shardClaims[GENERAL_FRACTION_TRANSFER_CLAIM_KEY])
      ),
      Boolean(shardClaims[FRACTION_TRANSFER_CLAIM_KEY]),
      Boolean(shardClaims[GENERAL_FRACTION_TRANSFER_CLAIM_KEY])
    );
    if (mergedShardTransfer) {
      shardNodes[FRACTION_TOPIC_ID] = {
        ...existingFractionNode,
        fractionTransfer: mergedShardTransfer,
      };
    }
  }

  const shardRecord = canonicalizeDurableProgress({
    schemaVersion: CURRENT_PROGRESS_SCHEMA_VERSION,
    resetEpoch: activeEpoch,
    baseLegacyXpBonus: 0,
    nodeProgress: shardNodes as Record<string, NodeProgress>,
    claimedRewards: shardClaims,
  });

  if (mainRecord && mainRecord.resetEpoch === activeEpoch) {
    return reconcileDurableProgress(mainRecord, shardRecord);
  }
  return shardRecord;
}

export function setFractionTransferTrackPure(
  prev: GameSaveState,
  track: FractionTransferSkill,
  initialGeneralStage?: GeneralFractionTransferTrackState['stage']
): GameSaveState {
  const existing = prev.nodeProgress[FRACTION_TOPIC_ID] ?? createEmptyNodeProgress();
  const ft = getFractionTransferState(prev.nodeProgress);
  const trackChanged = ft.activeTrack !== track;
  let nextGeneral = ft.general;
  if (track === 'general' && initialGeneralStage) {
    const resolvedStage: GeneralFractionTransferTrackState['stage'] =
      initialGeneralStage === 'transfer' && !ft.general.guidedCorrected
        ? 'guided'
        : initialGeneralStage;
    if (resolvedStage !== ft.general.stage) {
      nextGeneral = {
        ...ft.general,
        stage: resolvedStage,
        practiceSeq: ft.general.practiceSeq + 1,
      };
    }
  }
  const normalized = normalizeFractionTransfer(
    {
      ...ft,
      activeTrack: track,
      trackSeq: trackChanged ? ft.trackSeq + 1 : ft.trackSeq,
      general: nextGeneral,
    },
    Boolean(prev.claimedRewards[FRACTION_TRANSFER_CLAIM_KEY]),
    Boolean(prev.claimedRewards[GENERAL_FRACTION_TRANSFER_CLAIM_KEY])
  );
  return {
    ...prev,
    nodeProgress: {
      ...prev.nodeProgress,
      [FRACTION_TOPIC_ID]: {
        ...existing,
        ...(normalized ? { fractionTransfer: normalized } : {}),
      },
    },
  };
}

export function setFractionTransferStagePure(
  prev: GameSaveState,
  stage: FractionTransferState['stage']
): GameSaveState {
  const existing = prev.nodeProgress[FRACTION_TOPIC_ID] ?? createEmptyNodeProgress();
  const ft = getFractionTransferState(prev.nodeProgress);
  const unitClaimed = Boolean(prev.claimedRewards[FRACTION_TRANSFER_CLAIM_KEY]);
  const generalClaimed = Boolean(prev.claimedRewards[GENERAL_FRACTION_TRANSFER_CLAIM_KEY]);

  let nextFt: FractionTransferState;
  if (ft.activeTrack === 'general') {
    const gen = ft.general;
    const nextStage: GeneralFractionTransferTrackState['stage'] =
      stage === 'transfer' && !gen.guidedCorrected ? 'guided' : stage;
    const nextPracticeSeq = nextStage !== gen.stage ? gen.practiceSeq + 1 : gen.practiceSeq;
    nextFt = {
      ...ft,
      general: {
        ...gen,
        stage: nextStage,
        practiceSeq: nextPracticeSeq,
      },
    };
  } else {
    const nextStage: FractionTransferState['stage'] =
      stage === 'transfer' && !ft.guidedCorrected ? 'guided' : stage;
    const nextPracticeSeq = nextStage !== ft.stage ? ft.practiceSeq + 1 : ft.practiceSeq;
    nextFt = { ...ft, stage: nextStage, practiceSeq: nextPracticeSeq };
  }

  const normalized = normalizeFractionTransfer(nextFt, unitClaimed, generalClaimed);
  return {
    ...prev,
    nodeProgress: {
      ...prev.nodeProgress,
      [FRACTION_TOPIC_ID]: {
        ...existing,
        ...(normalized ? { fractionTransfer: normalized } : {}),
      },
    },
  };
}

export function submitGuidedUnitFractionPure(
  prev: GameSaveState,
  choiceIdx: number
): { state: GameSaveState; correct: boolean } {
  const existing = prev.nodeProgress[FRACTION_TOPIC_ID] ?? createEmptyNodeProgress();
  const ft = getFractionTransferState(prev.nodeProgress);
  const correct = choiceIdx === GUIDED_UNIT_FRACTION_ITEM.correctIndex;
  const nextFt: FractionTransferState = {
    ...ft,
    activeTrack: 'unit',
    trackSeq: ft.activeTrack !== 'unit' ? ft.trackSeq + 1 : ft.trackSeq,
    stage: 'guided',
    practiceSeq: ft.stage !== 'guided' || (!ft.guidedCorrected && correct) ? ft.practiceSeq + 1 : ft.practiceSeq,
    guidedWrongCount: correct ? ft.guidedWrongCount : ft.guidedWrongCount + 1,
    assistedPracticeCount: correct ? ft.assistedPracticeCount : ft.assistedPracticeCount + 1,
    guidedCorrected: ft.guidedCorrected || correct,
  };
  const normalized = normalizeFractionTransfer(
    nextFt,
    Boolean(prev.claimedRewards[FRACTION_TRANSFER_CLAIM_KEY]),
    Boolean(prev.claimedRewards[GENERAL_FRACTION_TRANSFER_CLAIM_KEY])
  );
  return {
    correct,
    state: {
      ...prev,
      nodeProgress: {
        ...prev.nodeProgress,
        [FRACTION_TOPIC_ID]: {
          ...existing,
          ...(normalized ? { fractionTransfer: normalized } : {}),
        },
      },
    },
  };
}

export function submitGuidedGeneralFractionPure(
  prev: GameSaveState,
  choiceIdx: number
): { state: GameSaveState; correct: boolean } {
  const existing = prev.nodeProgress[FRACTION_TOPIC_ID] ?? createEmptyNodeProgress();
  const ft = getFractionTransferState(prev.nodeProgress);
  const gen = ft.general;
  const correct = choiceIdx === GUIDED_GENERAL_FRACTION_ITEM.correctIndex;
  const nextFt: FractionTransferState = {
    ...ft,
    activeTrack: 'general',
    trackSeq: ft.activeTrack !== 'general' ? ft.trackSeq + 1 : ft.trackSeq,
    assistedPracticeCount: correct ? ft.assistedPracticeCount : ft.assistedPracticeCount + 1,
    general: {
      ...gen,
      stage: 'guided',
      practiceSeq:
        gen.stage !== 'guided' || (!gen.guidedCorrected && correct)
          ? gen.practiceSeq + 1
          : gen.practiceSeq,
      guidedWrongCount: correct ? gen.guidedWrongCount : gen.guidedWrongCount + 1,
      guidedCorrected: gen.guidedCorrected || correct,
    },
  };
  const normalized = normalizeFractionTransfer(
    nextFt,
    Boolean(prev.claimedRewards[FRACTION_TRANSFER_CLAIM_KEY]),
    Boolean(prev.claimedRewards[GENERAL_FRACTION_TRANSFER_CLAIM_KEY])
  );
  return {
    correct,
    state: {
      ...prev,
      nodeProgress: {
        ...prev.nodeProgress,
        [FRACTION_TOPIC_ID]: {
          ...existing,
          ...(normalized ? { fractionTransfer: normalized } : {}),
        },
      },
    },
  };
}

export function requestFractionTransferHintPure(prev: GameSaveState): GameSaveState {
  const existing = prev.nodeProgress[FRACTION_TOPIC_ID] ?? createEmptyNodeProgress();
  const ft = getFractionTransferState(prev.nodeProgress);
  const unitClaimed = Boolean(prev.claimedRewards[FRACTION_TRANSFER_CLAIM_KEY]);
  const generalClaimed = Boolean(prev.claimedRewards[GENERAL_FRACTION_TRANSFER_CLAIM_KEY]);

  if (ft.activeTrack === 'general') {
    const gen = ft.general;
    if (gen.setExhausted && gen.practiceItemId === null) {
      return prev;
    }
    const activeItem =
      getGeneralFractionItemById(gen.activeItemId) ??
      getGeneralFractionTransferSet(gen.setIndex)[gen.currentItemIndex] ??
      GENERAL_FRACTION_TRANSFER_ITEMS[0];
    const prevRec = ft.itemRecords[activeItem.id] ?? createEmptyFractionItemRecord(activeItem.id);
    const alreadyHinted = prevRec.hintUsed;
    const nextFt: FractionTransferState = {
      ...ft,
      assistedPracticeCount: alreadyHinted
        ? ft.assistedPracticeCount
        : ft.assistedPracticeCount + 1,
      itemRecords: {
        ...ft.itemRecords,
        [activeItem.id]: {
          ...prevRec,
          hintUsed: true,
        },
      },
      general: {
        ...gen,
        stage: 'transfer',
        guidedCorrected: true,
        currentItemHinted: true,
      },
    };
    const normalized = normalizeFractionTransfer(nextFt, unitClaimed, generalClaimed);
    return {
      ...prev,
      nodeProgress: {
        ...prev.nodeProgress,
        [FRACTION_TOPIC_ID]: {
          ...existing,
          ...(normalized ? { fractionTransfer: normalized } : {}),
        },
      },
    };
  }

  if (ft.setExhausted && ft.practiceItemId === null) {
    return prev;
  }
  const activeItem =
    getFractionTransferItemById(ft.activeItemId) ??
    getFractionTransferSet(ft.setIndex)[ft.currentItemIndex] ??
    FRACTION_TRANSFER_ITEMS[0];
  const prevRec = ft.itemRecords[activeItem.id] ?? createEmptyFractionItemRecord(activeItem.id);
  const alreadyHinted = prevRec.hintUsed;
  const nextRec: FractionTransferItemRecord = {
    ...prevRec,
    hintUsed: true,
  };
  const nextFt: FractionTransferState = {
    ...ft,
    stage: 'transfer',
    guidedCorrected: true,
    assistedPracticeCount: alreadyHinted
      ? ft.assistedPracticeCount
      : ft.assistedPracticeCount + 1,
    currentItemHinted: true,
    itemRecords: {
      ...ft.itemRecords,
      [activeItem.id]: nextRec,
    },
  };
  const normalized = normalizeFractionTransfer(nextFt, unitClaimed, generalClaimed);
  return {
    ...prev,
    nodeProgress: {
      ...prev.nodeProgress,
      [FRACTION_TOPIC_ID]: {
        ...existing,
        ...(normalized ? { fractionTransfer: normalized } : {}),
      },
    },
  };
}

export function submitFractionTransferAttemptPure(
  prev: GameSaveState,
  choiceIdx: number
): {
  state: GameSaveState;
  outcome:
    | 'transfer_earned'
    | 'already_earned'
    | 'assisted_practice_recorded'
    | 'wrong_practice_recorded';
} {
  const existing = prev.nodeProgress[FRACTION_TOPIC_ID] ?? createEmptyNodeProgress();
  const ft = getFractionTransferState(prev.nodeProgress);
  const unitClaimed = Boolean(prev.claimedRewards[FRACTION_TRANSFER_CLAIM_KEY]);
  const generalClaimed = Boolean(prev.claimedRewards[GENERAL_FRACTION_TRANSFER_CLAIM_KEY]);

  if (ft.activeTrack === 'general') {
    const gen = ft.general;
    if (gen.setExhausted && gen.practiceItemId === null) {
      return { state: prev, outcome: 'assisted_practice_recorded' };
    }
    const item =
      getGeneralFractionItemById(gen.activeItemId) ??
      getGeneralFractionTransferSet(gen.setIndex)[gen.currentItemIndex] ??
      GENERAL_FRACTION_TRANSFER_ITEMS[0];
    const prevRec = ft.itemRecords[item.id] ?? createEmptyFractionItemRecord(item.id);
    const isCorrect = choiceIdx === item.correctIndex;
    const eligibleForEvidence =
      gen.practiceItemId === null &&
      !gen.setExhausted &&
      !prevRec.hintUsed &&
      !prevRec.firstSubmission &&
      prevRec.attemptCount === 0 &&
      prevRec.wrongCount === 0 &&
      !prevRec.passedBeyond &&
      !isGeneralPairSpoiled(item.id, ft.itemRecords);

    let nextClaims = prev.claimedRewards;
    let outcome:
      | 'transfer_earned'
      | 'already_earned'
      | 'assisted_practice_recorded'
      | 'wrong_practice_recorded';
    let genVerified = Boolean(gen.transferVerified || generalClaimed);
    let genEvidenceItemId = gen.evidenceItemId;
    let assistedPracticeCount = ft.assistedPracticeCount;
    const nextRec: FractionTransferItemRecord = { ...prevRec };

    if (isCorrect && eligibleForEvidence) {
      nextRec.firstSubmission = 'correct_unaided';
      nextRec.attemptCount = 1;
      if (!genVerified) {
        genVerified = true;
        nextRec.earnedEvidence = true;
        genEvidenceItemId = item.id;
        nextClaims = { ...prev.claimedRewards, [GENERAL_FRACTION_TRANSFER_CLAIM_KEY]: true };
        outcome = 'transfer_earned';
      } else {
        outcome = 'already_earned';
      }
    } else if (isCorrect) {
      nextRec.firstSubmission = prevRec.firstSubmission ?? 'correct_assisted';
      nextRec.attemptCount = prevRec.attemptCount + 1;
      if (!prevRec.hintUsed && prevRec.wrongCount === 0 && prevRec.practiceCorrectCount === 0) {
        nextRec.practiceCorrectCount = 1;
        assistedPracticeCount += 1;
      }
      outcome = 'assisted_practice_recorded';
    } else {
      nextRec.firstSubmission = prevRec.firstSubmission ?? 'wrong';
      nextRec.attemptCount = prevRec.attemptCount + 1;
      nextRec.wrongCount = prevRec.wrongCount + 1;
      assistedPracticeCount += 1;
      outcome = 'wrong_practice_recorded';
    }

    const nextFt: FractionTransferState = {
      ...ft,
      assistedPracticeCount,
      itemRecords: {
        ...ft.itemRecords,
        [item.id]: nextRec,
      },
      general: {
        ...gen,
        stage: 'transfer',
        guidedCorrected: true,
        transferVerified: genVerified,
        evidenceItemId: genEvidenceItemId,
      },
    };
    const normalized = normalizeFractionTransfer(nextFt, unitClaimed, genVerified);
    return {
      outcome,
      state: {
        ...prev,
        claimedRewards: nextClaims,
        nodeProgress: {
          ...prev.nodeProgress,
          [FRACTION_TOPIC_ID]: {
            ...existing,
            ...(normalized ? { fractionTransfer: normalized } : {}),
          },
        },
      },
    };
  }

  if (ft.setExhausted && ft.practiceItemId === null) {
    return { state: prev, outcome: 'assisted_practice_recorded' };
  }
  const item =
    getFractionTransferItemById(ft.activeItemId) ??
    getFractionTransferSet(ft.setIndex)[ft.currentItemIndex] ??
    FRACTION_TRANSFER_ITEMS[0];
  const prevRec = ft.itemRecords[item.id] ?? createEmptyFractionItemRecord(item.id);
  const isCorrect = choiceIdx === item.correctIndex;
  const eligibleForEvidence =
    ft.practiceItemId === null &&
    !ft.setExhausted &&
    !prevRec.hintUsed &&
    !prevRec.firstSubmission &&
    prevRec.attemptCount === 0 &&
    prevRec.wrongCount === 0 &&
    !prevRec.passedBeyond;

  let nextClaims = prev.claimedRewards;
  let outcome:
    | 'transfer_earned'
    | 'already_earned'
    | 'assisted_practice_recorded'
    | 'wrong_practice_recorded';
  let transferVerified = Boolean(ft.transferVerified || unitClaimed);
  let evidenceItemId = ft.evidenceItemId;
  let assistedPracticeCount = ft.assistedPracticeCount;
  const nextRec: FractionTransferItemRecord = { ...prevRec };

  if (isCorrect && eligibleForEvidence) {
    nextRec.firstSubmission = 'correct_unaided';
    nextRec.attemptCount = 1;
    if (!transferVerified) {
      transferVerified = true;
      nextRec.earnedEvidence = true;
      evidenceItemId = item.id;
      nextClaims = { ...prev.claimedRewards, [FRACTION_TRANSFER_CLAIM_KEY]: true };
      outcome = 'transfer_earned';
    } else {
      outcome = 'already_earned';
    }
  } else if (isCorrect) {
    nextRec.firstSubmission = prevRec.firstSubmission ?? 'correct_assisted';
    nextRec.attemptCount = prevRec.attemptCount + 1;
    if (!prevRec.hintUsed && prevRec.wrongCount === 0 && prevRec.practiceCorrectCount === 0) {
      nextRec.practiceCorrectCount = 1;
      assistedPracticeCount += 1;
    }
    outcome = 'assisted_practice_recorded';
  } else {
    nextRec.firstSubmission = prevRec.firstSubmission ?? 'wrong';
    nextRec.attemptCount = prevRec.attemptCount + 1;
    nextRec.wrongCount = prevRec.wrongCount + 1;
    assistedPracticeCount += 1;
    outcome = 'wrong_practice_recorded';
  }

  const nextFt: FractionTransferState = {
    ...ft,
    stage: 'transfer',
    guidedCorrected: true,
    assistedPracticeCount,
    transferVerified,
    evidenceItemId,
    itemRecords: {
      ...ft.itemRecords,
      [item.id]: nextRec,
    },
  };
  const normalized = normalizeFractionTransfer(nextFt, transferVerified, generalClaimed);
  return {
    outcome,
    state: {
      ...prev,
      claimedRewards: nextClaims,
      nodeProgress: {
        ...prev.nodeProgress,
        [FRACTION_TOPIC_ID]: {
          ...existing,
          ...(normalized ? { fractionTransfer: normalized } : {}),
        },
      },
    },
  };
}

export function nextFractionTransferItemPure(prev: GameSaveState): GameSaveState {
  const existing = prev.nodeProgress[FRACTION_TOPIC_ID] ?? createEmptyNodeProgress();
  const ft = getFractionTransferState(prev.nodeProgress);
  const unitClaimed = Boolean(prev.claimedRewards[FRACTION_TRANSFER_CLAIM_KEY]);
  const generalClaimed = Boolean(prev.claimedRewards[GENERAL_FRACTION_TRANSFER_CLAIM_KEY]);

  let nextFt: FractionTransferState;
  if (ft.activeTrack === 'general') {
    const gen = ft.general;
    if (gen.practiceItemId !== null) {
      nextFt = {
        ...ft,
        general: {
          ...gen,
          stage: 'transfer',
          guidedCorrected: true,
          practiceSeq: gen.practiceSeq + 1,
          practiceItemId: null,
        },
      };
    } else if (!gen.setExhausted) {
      const setItems = getGeneralFractionTransferSet(gen.setIndex);
      const curItem = setItems[gen.currentItemIndex] ?? setItems[0];
      const prevRec = ft.itemRecords[curItem.id] ?? createEmptyFractionItemRecord(curItem.id);
      const nextRecords: Record<string, FractionTransferItemRecord> = {
        ...ft.itemRecords,
        [curItem.id]: {
          ...prevRec,
          passedBeyond: true,
        },
      };
      let nextUnusedIdx = -1;
      for (let idx = gen.currentItemIndex + 1; idx < setItems.length; idx++) {
        const candidate = setItems[idx];
        if (isFractionTransferItemUsed(nextRecords[candidate.id])) continue;
        if (!gen.transferVerified && isGeneralPairSpoiled(candidate.id, nextRecords)) {
          nextRecords[candidate.id] = {
            ...createEmptyFractionItemRecord(candidate.id),
            passedBeyond: true,
          };
          continue;
        }
        nextUnusedIdx = idx;
        break;
      }
      if (nextUnusedIdx !== -1) {
        nextFt = {
          ...ft,
          itemRecords: nextRecords,
          general: {
            ...gen,
            stage: 'transfer',
            guidedCorrected: true,
            currentItemIndex: nextUnusedIdx,
            setExhausted: false,
            practiceSeq: 0,
            practiceItemId: null,
          },
        };
      } else {
        nextFt = {
          ...ft,
          itemRecords: nextRecords,
          general: {
            ...gen,
            stage: 'transfer',
            guidedCorrected: true,
            currentItemIndex: Math.max(0, setItems.length - 1),
            setExhausted: true,
            practiceSeq: 0,
            practiceItemId: null,
          },
        };
      }
    } else {
      // Idempotent when concurrent click/tab already exhausted this set; explicit Start Fresh Set advances setIndex
      return prev;
    }
  } else if (ft.practiceItemId !== null) {
    nextFt = {
      ...ft,
      stage: 'transfer',
      guidedCorrected: true,
      practiceSeq: ft.practiceSeq + 1,
      practiceItemId: null,
    };
  } else if (!ft.setExhausted) {
    const setItems = getFractionTransferSet(ft.setIndex);
    const curItem = setItems[ft.currentItemIndex] ?? setItems[0];
    const prevRec = ft.itemRecords[curItem.id] ?? createEmptyFractionItemRecord(curItem.id);
    const nextRecords: Record<string, FractionTransferItemRecord> = {
      ...ft.itemRecords,
      [curItem.id]: {
        ...prevRec,
        passedBeyond: true,
      },
    };
    const nextUnusedIdx = setItems.findIndex((it, idx) => {
      if (idx <= ft.currentItemIndex) return false;
      const rec = nextRecords[it.id];
      return !isFractionTransferItemUsed(rec);
    });
    if (nextUnusedIdx !== -1) {
      nextFt = {
        ...ft,
        stage: 'transfer',
        guidedCorrected: true,
        currentItemIndex: nextUnusedIdx,
        setExhausted: false,
        practiceSeq: 0,
        practiceItemId: null,
        itemRecords: nextRecords,
      };
    } else {
      nextFt = {
        ...ft,
        stage: 'transfer',
        guidedCorrected: true,
        currentItemIndex: Math.max(0, setItems.length - 1),
        setExhausted: true,
        practiceSeq: 0,
        practiceItemId: null,
        itemRecords: nextRecords,
      };
    }
  } else {
    // Idempotent when concurrent click/tab already exhausted this set; explicit Start Fresh Set advances setIndex
    return prev;
  }

  const normalized = normalizeFractionTransfer(nextFt, unitClaimed, generalClaimed);
  return {
    ...prev,
    nodeProgress: {
      ...prev.nodeProgress,
      [FRACTION_TOPIC_ID]: {
        ...existing,
        ...(normalized ? { fractionTransfer: normalized } : {}),
      },
    },
  };
}

export function startNextFractionTransferSetPure(prev: GameSaveState): GameSaveState {
  const existing = prev.nodeProgress[FRACTION_TOPIC_ID] ?? createEmptyNodeProgress();
  const ft = getFractionTransferState(prev.nodeProgress);
  const unitClaimed = Boolean(prev.claimedRewards[FRACTION_TRANSFER_CLAIM_KEY]);
  const generalClaimed = Boolean(prev.claimedRewards[GENERAL_FRACTION_TRANSFER_CLAIM_KEY]);
  const nextRecords: Record<string, FractionTransferItemRecord> = { ...ft.itemRecords };

  let nextFt: FractionTransferState;
  if (ft.activeTrack === 'general') {
    const gen = ft.general;
    const currentSetItems = getGeneralFractionTransferSet(gen.setIndex);
    for (const item of currentSetItems) {
      const rec = nextRecords[item.id] ?? createEmptyFractionItemRecord(item.id);
      nextRecords[item.id] = {
        ...rec,
        passedBeyond: true,
      };
    }
    nextFt = {
      ...ft,
      itemRecords: nextRecords,
      general: {
        ...gen,
        stage: 'transfer',
        guidedCorrected: true,
        setIndex: gen.setIndex + 1,
        currentItemIndex: 0,
        setExhausted: false,
        practiceSeq: 0,
        practiceItemId: null,
      },
    };
  } else {
    const currentSetItems = getFractionTransferSet(ft.setIndex);
    for (const item of currentSetItems) {
      const rec = nextRecords[item.id] ?? createEmptyFractionItemRecord(item.id);
      nextRecords[item.id] = {
        ...rec,
        passedBeyond: true,
      };
    }
    nextFt = {
      ...ft,
      stage: 'transfer',
      guidedCorrected: true,
      setIndex: ft.setIndex + 1,
      currentItemIndex: 0,
      setExhausted: false,
      practiceSeq: 0,
      practiceItemId: null,
      itemRecords: nextRecords,
    };
  }

  const normalized = normalizeFractionTransfer(nextFt, unitClaimed, generalClaimed);
  return {
    ...prev,
    nodeProgress: {
      ...prev.nodeProgress,
      [FRACTION_TOPIC_ID]: {
        ...existing,
        ...(normalized ? { fractionTransfer: normalized } : {}),
      },
    },
  };
}

export function openFractionTransferPracticeItemPure(
  prev: GameSaveState,
  itemId: string
): GameSaveState {
  const existing = prev.nodeProgress[FRACTION_TOPIC_ID] ?? createEmptyNodeProgress();
  const ft = getFractionTransferState(prev.nodeProgress);
  if (!getFractionTransferItemById(itemId) || !isFractionTransferItemUsed(ft.itemRecords[itemId])) {
    return prev;
  }

  const targetTrack: FractionTransferSkill = isGeneralFractionItemId(itemId) ? 'general' : 'unit';
  const trackSeq = targetTrack !== ft.activeTrack ? ft.trackSeq + 1 : ft.trackSeq;
  const nextFt: FractionTransferState =
    targetTrack === 'general'
      ? {
          ...ft,
          activeTrack: 'general',
          trackSeq,
          general: {
            ...ft.general,
            stage: 'transfer',
            guidedCorrected: true,
            practiceSeq: ft.general.practiceSeq + 1,
            practiceItemId: itemId,
          },
        }
      : {
          ...ft,
          activeTrack: 'unit',
          trackSeq,
          stage: 'transfer',
          guidedCorrected: true,
          practiceSeq: ft.practiceSeq + 1,
          practiceItemId: itemId,
        };

  const normalized = normalizeFractionTransfer(
    nextFt,
    Boolean(prev.claimedRewards[FRACTION_TRANSFER_CLAIM_KEY]),
    Boolean(prev.claimedRewards[GENERAL_FRACTION_TRANSFER_CLAIM_KEY])
  );
  return {
    ...prev,
    nodeProgress: {
      ...prev.nodeProgress,
      [FRACTION_TOPIC_ID]: {
        ...existing,
        ...(normalized ? { fractionTransfer: normalized } : {}),
      },
    },
  };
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

function readStorageKeyMap(): Record<string, string | null> {
  const entries: Record<string, string | null> = {};
  if (typeof window === 'undefined') return entries;
  try {
    const storage = window.localStorage;
    for (let i = 0; i < storage.length; i++) {
      const k = storage.key(i);
      if (
        k &&
        (k === PROGRESS_STORAGE_KEY ||
          k === RESET_EPOCH_STORAGE_KEY ||
          k.startsWith(PROGRESS_CLAIM_KEY_PREFIX) ||
          k.startsWith(PROGRESS_NODE_KEY_PREFIX) ||
          k.startsWith(PROGRESS_FT_ITEM_KEY_PREFIX) ||
          k.startsWith(PROGRESS_FT_CURSOR_KEY_PREFIX))
      ) {
        entries[k] = storage.getItem(k);
      }
    }
  } catch {
    // ignore storage errors
  }
  return entries;
}

function writeDurableProgressShards(record: DurableProgressRecord): void {
  if (typeof window === 'undefined') return;
  try {
    const storage = window.localStorage;
    const canonical = canonicalizeDurableProgress(record);
    storage.setItem(PROGRESS_STORAGE_KEY, JSON.stringify(canonical));
    for (const [claimKey, claimed] of Object.entries(canonical.claimedRewards)) {
      if (!claimed) continue;
      storage.setItem(
        PROGRESS_CLAIM_KEY_PREFIX + claimKey,
        JSON.stringify({ resetEpoch: canonical.resetEpoch })
      );
    }
    for (const [nodeId, prog] of Object.entries(canonical.nodeProgress)) {
      storage.setItem(
        PROGRESS_NODE_KEY_PREFIX + nodeId,
        JSON.stringify({ resetEpoch: canonical.resetEpoch, progress: prog })
      );
      if (nodeId === FRACTION_TOPIC_ID && prog.fractionTransfer) {
        const ft = prog.fractionTransfer;
        for (const [itemId, itemRec] of Object.entries(ft.itemRecords)) {
          const itemKey = PROGRESS_FT_ITEM_KEY_PREFIX + itemId;
          let mergedRec = itemRec;
          const existingRaw = storage.getItem(itemKey);
          if (existingRaw) {
            try {
              const existingParsed = JSON.parse(existingRaw) as {
                resetEpoch?: number;
                record?: Partial<FractionTransferItemRecord>;
              };
              if ((existingParsed.resetEpoch ?? 0) === canonical.resetEpoch && existingParsed.record) {
                const prevClean = sanitizeFractionItemRecord(itemId, existingParsed.record);
                if (prevClean) {
                  const earnedEvidence = Boolean(prevClean.earnedEvidence || itemRec.earnedEvidence);
                  mergedRec = {
                    itemId,
                    hintUsed: Boolean(prevClean.hintUsed || itemRec.hintUsed),
                    firstSubmission: mergeFractionFirstSubmission(
                      prevClean.firstSubmission,
                      itemRec.firstSubmission,
                      earnedEvidence
                    ),
                    attemptCount: Math.max(prevClean.attemptCount, itemRec.attemptCount),
                    wrongCount: Math.max(prevClean.wrongCount, itemRec.wrongCount),
                    practiceCorrectCount: Math.max(
                      prevClean.practiceCorrectCount,
                      itemRec.practiceCorrectCount
                    ),
                    passedBeyond: Boolean(prevClean.passedBeyond || itemRec.passedBeyond),
                    earnedEvidence,
                  };
                }
              }
            } catch {
              // ignore malformed existing item shard
            }
          }
          storage.setItem(
            itemKey,
            JSON.stringify({ resetEpoch: canonical.resetEpoch, record: mergedRec })
          );
        }
        storage.setItem(
          PROGRESS_FT_CURSOR_KEY_PREFIX + TAB_STORAGE_ID,
          JSON.stringify({
            resetEpoch: canonical.resetEpoch,
            cursor: {
              activeTrack: ft.activeTrack,
              trackSeq: ft.trackSeq,
              stage: ft.stage,
              guidedWrongCount: ft.guidedWrongCount,
              guidedCorrected: ft.guidedCorrected,
              assistedPracticeCount: ft.assistedPracticeCount,
              setIndex: ft.setIndex,
              currentItemIndex: ft.currentItemIndex,
              setExhausted: ft.setExhausted,
              practiceSeq: ft.practiceSeq,
              practiceItemId: ft.practiceItemId,
              transferVerified: ft.transferVerified,
              evidenceItemId: ft.evidenceItemId,
              general: ft.general,
            },
          })
        );
      }
    }
  } catch {
    // ignore storage quota errors
  }
}

function clearAndWriteResetEpoch(resetRecord: DurableProgressRecord): void {
  if (typeof window === 'undefined') return;
  try {
    const storage = window.localStorage;
    const keysToDelete: string[] = [];
    for (let i = 0; i < storage.length; i++) {
      const k = storage.key(i);
      if (
        k &&
        (k.startsWith(PROGRESS_CLAIM_KEY_PREFIX) ||
          k.startsWith(PROGRESS_NODE_KEY_PREFIX) ||
          k.startsWith(PROGRESS_FT_ITEM_KEY_PREFIX) ||
          k.startsWith(PROGRESS_FT_CURSOR_KEY_PREFIX))
      ) {
        keysToDelete.push(k);
      }
    }
    for (const k of keysToDelete) {
      storage.removeItem(k);
    }
    storageNonce += 1;
    storage.setItem(
      RESET_EPOCH_STORAGE_KEY,
      JSON.stringify({
        resetEpoch: resetRecord.resetEpoch,
        updatedAt: Date.now(),
        nonce: storageNonce,
      })
    );
    storage.setItem(PROGRESS_STORAGE_KEY, serializeDurableProgressStorage(resetRecord));
  } catch {
    // ignore storage quota errors
  }
}

function readStoredDurableProgress(): DurableProgressRecord | null {
  if (typeof window === 'undefined') return null;
  try {
    return reconcileDurableProgressFromKeyMap(readStorageKeyMap());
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
    const reconciled = readStoredDurableProgress();
    rawProgress = reconciled ? serializeDurableProgressStorage(reconciled) : null;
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

  // Backfill PROGRESS_STORAGE_KEY and shards when migrating an existing save with no progress ledger yet
  useEffect(() => {
    try {
      if (window.localStorage.getItem(PROGRESS_STORAGE_KEY) === null) {
        const extracted = extractDurableProgressFromSave(initial.state, initial.resetEpoch);
        writeDurableProgressShards(extracted);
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
      const durable = readStoredDurableProgress();
      const rawProgress = durable
        ? serializeDurableProgressStorage(durable)
        : window.localStorage.getItem(PROGRESS_STORAGE_KEY);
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

  // Synchronize explicit mode & durable progress across browser tabs (StorageEvent + BroadcastChannel + focus)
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
      } else if (
        e.key === PROGRESS_STORAGE_KEY ||
        e.key === RESET_EPOCH_STORAGE_KEY ||
        (e.key !== null &&
          (e.key.startsWith(PROGRESS_CLAIM_KEY_PREFIX) ||
            e.key.startsWith(PROGRESS_NODE_KEY_PREFIX) ||
            e.key.startsWith(PROGRESS_FT_ITEM_KEY_PREFIX) ||
            e.key.startsWith(PROGRESS_FT_CURSOR_KEY_PREFIX)))
      ) {
        const reconciled = readStoredDurableProgress();
        if (reconciled !== null) {
          applyIncomingDurableProgress(reconciled);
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
    <T extends { state: GameSaveState }>(
      mutator: (reconciledState: GameSaveState) => T
    ): T & { xpAwarded: number } => {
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
      let nextProgress = extractDurableProgressFromSave(
        mutated.state,
        resetEpochRef.current
      );

      // Re-merge with latest storage shards right before writing so disjoint simultaneous claims survive
      const latestBeforeWrite = readStoredDurableProgress();
      if (latestBeforeWrite && latestBeforeWrite.resetEpoch === resetEpochRef.current) {
        nextProgress = reconcileDurableProgress(nextProgress, latestBeforeWrite);
      }

      const syncedResultState: GameSaveState = {
        ...mutated.state,
        xp: nextProgress.xp,
        nodeProgress: nextProgress.nodeProgress,
        claimedRewards: nextProgress.claimedRewards,
      };
      const deltaXp = Math.max(0, nextProgress.xp - baseProgress.xp);

      const serializedProgress = serializeDurableProgressStorage(nextProgress);
      writeDurableProgressShards(nextProgress);
      try {
        const rawMode = window.localStorage.getItem(MODE_STORAGE_KEY);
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

  const selectFractionTransferTrack = useCallback(
    (
      track: FractionTransferSkill,
      initialGeneralStage?: GeneralFractionTransferTrackState['stage']
    ) => {
      commitDurableMutation((reconciled) => ({
        state: setFractionTransferTrackPure(reconciled, track, initialGeneralStage),
      }));
    },
    [commitDurableMutation]
  );

  const setFractionTransferStage = useCallback(
    (stage: FractionTransferState['stage']) => {
      commitDurableMutation((reconciled) => ({
        state: setFractionTransferStagePure(reconciled, stage),
      }));
    },
    [commitDurableMutation]
  );

  const submitGuidedUnitFraction = useCallback(
    (choiceIdx: number): { correct: boolean } => {
      const res = commitDurableMutation((reconciled) =>
        submitGuidedUnitFractionPure(reconciled, choiceIdx)
      );
      return { correct: res.correct };
    },
    [commitDurableMutation]
  );

  const submitGuidedGeneralFraction = useCallback(
    (choiceIdx: number): { correct: boolean } => {
      const res = commitDurableMutation((reconciled) =>
        submitGuidedGeneralFractionPure(reconciled, choiceIdx)
      );
      return { correct: res.correct };
    },
    [commitDurableMutation]
  );

  const requestFractionTransferHint = useCallback(() => {
    commitDurableMutation((reconciled) => ({
      state: requestFractionTransferHintPure(reconciled),
    }));
  }, [commitDurableMutation]);

  const submitFractionTransferAttempt = useCallback(
    (choiceIdx: number) => {
      const res = commitDurableMutation((reconciled) =>
        submitFractionTransferAttemptPure(reconciled, choiceIdx)
      );
      return res.outcome;
    },
    [commitDurableMutation]
  );

  const nextFractionTransferItem = useCallback(() => {
    commitDurableMutation((reconciled) => ({
      state: nextFractionTransferItemPure(reconciled),
    }));
  }, [commitDurableMutation]);

  const startNextFractionTransferSet = useCallback(() => {
    commitDurableMutation((reconciled) => ({
      state: startNextFractionTransferSetPure(reconciled),
    }));
  }, [commitDurableMutation]);

  const openFractionTransferPracticeItem = useCallback(
    (itemId: string) => {
      commitDurableMutation((reconciled) => ({
        state: openFractionTransferPracticeItemPure(reconciled, itemId),
      }));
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
    const latestDurable = readStoredDurableProgress();
    const rawProgress = latestDurable ? serializeDurableProgressStorage(latestDurable) : null;
    try {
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
    clearAndWriteResetEpoch(resetRecord);
    try {
      const rawMode = window.localStorage.getItem(MODE_STORAGE_KEY);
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
    selectFractionTransferTrack,
    setFractionTransferStage,
    submitGuidedUnitFraction,
    submitGuidedGeneralFraction,
    requestFractionTransferHint,
    submitFractionTransferAttempt,
    nextFractionTransferItem,
    startNextFractionTransferSet,
    openFractionTransferPracticeItem,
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
