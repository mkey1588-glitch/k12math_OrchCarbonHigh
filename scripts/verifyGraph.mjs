import { build } from 'esbuild';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const repoRoot = path.resolve(__dirname, '..');
const tmpOut = path.join(os.tmpdir(), `numina-verify-${process.pid}.mjs`);

await build({
  stdin: {
    contents: `
      export { ALL_NODES, NODE_BY_ID } from './src/data/curriculumIndex.ts';
      export {
        DEPENDENCY_EDGES,
        validateDAG,
        getAncestors,
        getDescendants,
        getTopicAccess,
        hasMathematicalEvidence,
      } from './src/data/dependencyEdges.ts';
      export { evaluateScenarioWidget, evaluateTactileQuest } from './src/data/scenarioEvaluators.ts';
      export { generateChallengeQuestion } from './src/challenges/questionGenerators.ts';
      export {
        INTEGRATION_MODEL,
        INTEGRATION_RULES,
        FRACTION_LAB_MODEL,
        describe3DSceneState,
        evaluateQuestCalibration,
        GUIDED_UNIT_FRACTION_ITEM,
        GUIDED_GENERAL_FRACTION_ITEM,
        FRACTION_TRANSFER_ITEMS,
        FRACTION_TRANSFER_SET_2_ITEMS,
        GENERAL_FRACTION_TRANSFER_ITEMS,
        GENERAL_FRACTION_SET_2_ITEMS,
        getFractionTransferSet,
        getGeneralFractionTransferSet,
        getFractionTransferItemById,
      } from './src/data/mathModels.ts';
      export {
        DEFAULT_SAVE,
        MODE_STORAGE_KEY,
        PROGRESS_STORAGE_KEY,
        RESET_EPOCH_STORAGE_KEY,
        PROGRESS_CLAIM_KEY_PREFIX,
        PROGRESS_NODE_KEY_PREFIX,
        PROGRESS_FT_ITEM_KEY_PREFIX,
        PROGRESS_FT_CURSOR_KEY_PREFIX,
        FRACTION_TOPIC_ID,
        FRACTION_TRANSFER_CLAIM_KEY,
        GENERAL_FRACTION_TRANSFER_CLAIM_KEY,
        migrateSaveState,
        recordParticipationPure,
        recordQuestStagePure,
        recordArcadePure,
        buildTopicShareUrl,
        buildCanonicalUrl,
        setExplorerModePure,
        resolveUrlNavigation,
        resolveInitialLoad,
        parseExplicitModeStorage,
        serializeExplicitModeStorage,
        serializeOrdinarySaveState,
        computeXpFromClaimedRewards,
        canonicalizeDurableProgress,
        extractDurableProgressFromSave,
        parseDurableProgressStorage,
        serializeDurableProgressStorage,
        reconcileDurableProgress,
        reconcileDurableProgressFromKeyMap,
        createResetDurableProgress,
        applyDurableProgressToState,
        getFractionTransferState,
        normalizeFractionTransfer,
        reconcileFractionTransfer,
        setFractionTransferTrackPure,
        setFractionTransferStagePure,
        submitGuidedUnitFractionPure,
        submitGuidedGeneralFractionPure,
        requestFractionTransferHintPure,
        submitFractionTransferAttemptPure,
        nextFractionTransferItemPure,
        startNextFractionTransferSetPure,
        openFractionTransferPracticeItemPure,
      } from './src/state/useGameStore.ts';
    `,
    resolveDir: repoRoot,
    loader: 'ts',
  },
  bundle: true,
  format: 'esm',
  platform: 'node',
  outfile: tmpOut,
});

try {
  const mod = await import(pathToFileURL(tmpOut).href);
  const {
    ALL_NODES,
    NODE_BY_ID,
    DEPENDENCY_EDGES,
    validateDAG,
    getAncestors,
    getDescendants,
    getTopicAccess,
    hasMathematicalEvidence,
    evaluateScenarioWidget,
    evaluateTactileQuest,
    generateChallengeQuestion,
    INTEGRATION_MODEL,
    INTEGRATION_RULES,
    FRACTION_LAB_MODEL,
    describe3DSceneState,
    evaluateQuestCalibration,
    GUIDED_UNIT_FRACTION_ITEM,
    GUIDED_GENERAL_FRACTION_ITEM,
    FRACTION_TRANSFER_ITEMS,
    FRACTION_TRANSFER_SET_2_ITEMS,
    GENERAL_FRACTION_TRANSFER_ITEMS,
    GENERAL_FRACTION_SET_2_ITEMS,
    getFractionTransferSet,
    getGeneralFractionTransferSet,
    getFractionTransferItemById,
    DEFAULT_SAVE,
    MODE_STORAGE_KEY,
    PROGRESS_STORAGE_KEY,
    RESET_EPOCH_STORAGE_KEY,
    PROGRESS_CLAIM_KEY_PREFIX,
    PROGRESS_NODE_KEY_PREFIX,
    PROGRESS_FT_ITEM_KEY_PREFIX,
    PROGRESS_FT_CURSOR_KEY_PREFIX,
    FRACTION_TOPIC_ID,
    FRACTION_TRANSFER_CLAIM_KEY,
    GENERAL_FRACTION_TRANSFER_CLAIM_KEY,
    migrateSaveState,
    recordParticipationPure,
    recordQuestStagePure,
    recordArcadePure,
    buildTopicShareUrl,
    buildCanonicalUrl,
    setExplorerModePure,
    resolveUrlNavigation,
    resolveInitialLoad,
    parseExplicitModeStorage,
    serializeExplicitModeStorage,
    serializeOrdinarySaveState,
    computeXpFromClaimedRewards,
    canonicalizeDurableProgress,
    extractDurableProgressFromSave,
    parseDurableProgressStorage,
    serializeDurableProgressStorage,
    reconcileDurableProgress,
    reconcileDurableProgressFromKeyMap,
    createResetDurableProgress,
    applyDurableProgressToState,
    getFractionTransferState,
    normalizeFractionTransfer,
    reconcileFractionTransfer,
    setFractionTransferTrackPure,
    setFractionTransferStagePure,
    submitGuidedUnitFractionPure,
    submitGuidedGeneralFractionPure,
    requestFractionTransferHintPure,
    submitFractionTransferAttemptPure,
    nextFractionTransferItemPure,
    startNextFractionTransferSetPure,
    openFractionTransferPracticeItemPure,
  } = mod;

  const errors = [];
  const assert = (cond, msg) => {
    if (!cond) errors.push(msg);
  };

  // 1. Curriculum & DAG Structure
  assert(ALL_NODES.length === 24, `Expected 24 nodes, got ${ALL_NODES.length}`);
  const validIds = new Set(ALL_NODES.map((n) => n.id));
  assert(validIds.size === 24, `Duplicate node IDs detected: ${validIds.size}`);

  const realms = new Set(ALL_NODES.map((n) => n.realmId));
  const strands = new Set(ALL_NODES.map((n) => n.strand));
  assert(realms.size === 4, `Expected 4 realms, got ${realms.size}`);
  assert(strands.size === 5, `Expected 5 strands, got ${strands.size}`);

  const dagCheck = validateDAG(validIds);
  if (!dagCheck.valid) errors.push(...dagCheck.errors);

  for (const node of ALL_NODES) {
    assert(node.approaches?.length === 4, `${node.id}: expected 4 approaches`);
    assert(node.tactileQuests?.length === 3, `${node.id}: expected 3 tactile quests`);

    const sliderDefaults = {};
    for (const s of node.scenarioWidget.sliders) sliderDefaults[s.id] = s.defaultValue;
    const scRes = evaluateScenarioWidget(node.scenarioWidget.computeKey, sliderDefaults);
    assert(scRes && scRes.primaryResult !== 'Ready', `${node.id}: invalid scenarioWidget`);

    for (const q of node.tactileQuests) {
      const qInit = {};
      for (const c of q.controls) qInit[c.id] = c.initial;
      const val = evaluateTactileQuest(q.evaluatorKey, qInit);
      assert(typeof val === 'number' && !Number.isNaN(val), `${node.id}/${q.id}: invalid quest output`);
    }

    for (const t of [1, 2, 3]) {
      const q = generateChallengeQuestion(node.id, t);
      assert(
        q && q.prompt && q.choices.length === 4 && q.correctIndex >= 0 && q.correctIndex <= 3,
        `${node.id} tier ${t}: invalid generated question`
      );
    }

    const desc = describe3DSceneState(node.studio3d.kind, node.studio3d.defaultParams ?? {}, 0);
    assert(desc && desc.headline && desc.mathSummary, `${node.id}: missing 3D state description`);
  }

  const ftcAncestors = getAncestors('g912-integrals-ftc');
  const pvDescendants = getDescendants('k2-counting-place-value');
  assert(ftcAncestors.includes('k2-counting-place-value'), 'Missing K-2 -> G12 ancestry');
  assert(pvDescendants.includes('g912-integrals-ftc'), 'Missing K-2 -> G12 descendants');

  // 2. Shared Integration Model Consistency
  assert(
    INTEGRATION_MODEL.formulaText === 'f(x) = 0.35x² + 0.5',
    `Unexpected formulaText: ${INTEGRATION_MODEL.formulaText}`
  );
  assert(
    INTEGRATION_MODEL.exactIntegral(3, 0) === 4.65,
    `Expected exactIntegral(3,0) === 4.65, got ${INTEGRATION_MODEL.exactIntegral(3, 0)}`
  );
  assert(
    INTEGRATION_MODEL.exactIntegral(6, 0) === 28.2,
    `Expected exactIntegral(6,0) === 28.2, got ${INTEGRATION_MODEL.exactIntegral(6, 0)}`
  );
  assert(
    INTEGRATION_RULES.join(',') === 'left,mid,right,trapezoid',
    `Unexpected rules: ${INTEGRATION_RULES.join(',')}`
  );
  const left6 = INTEGRATION_MODEL.approximateIntegral(3, 6, 'left', 0);
  const mid6 = INTEGRATION_MODEL.approximateIntegral(3, 6, 'mid', 0);
  const trap6 = INTEGRATION_MODEL.approximateIntegral(3, 6, 'trapezoid', 0);
  const right6 = INTEGRATION_MODEL.approximateIntegral(3, 6, 'right', 0);
  assert(
    left6 < mid6 && mid6 < 4.65 && 4.65 < trap6 && trap6 < right6,
    `Expected Left(${left6}) < Mid(${mid6}) < 4.65 < Trap(${trap6}) < Right(${right6})`
  );
  const left36 = INTEGRATION_MODEL.approximateIntegral(3, 36, 'left', 0);
  assert(Math.abs(4.65 - left36) < 0.15, `Expected Left Sum at n=36 within 0.15 of 4.65, got ${left36}`);
  const intNode = NODE_BY_ID['g912-integrals-ftc'];
  assert(
    intNode.lab2d.instructions.includes('0.35x² + 0.5') &&
      intNode.lab2d.instructions.includes('Trapezoid') &&
      intNode.lab2d.discoveryPrompts.some((p) => p.includes('4.65')),
    'g912-integrals-ftc lab2d text mismatch with shared model'
  );

  // 3. Fraction Equivalence & Decimal-Fraction Discovery Validation
  assert(
    JSON.stringify(
      FRACTION_LAB_MODEL.checkDiscovery({ n1: 1, d1: 2, n2: 1, d2: 3, tenths: 2, hundredths: 25 })
    ) === '[false,false,false]',
    'Initial fraction state should have 0/3 discovery items verified'
  );
  assert(
    FRACTION_LAB_MODEL.checkDiscovery({ n1: 1, d1: 2, n2: 2, d2: 4, tenths: 2, hundredths: 25 })[0] === true,
    '1/2 = 2/4 should verify discovery item 0'
  );
  const sumEval = FRACTION_LAB_MODEL.evaluate(1, 3, 1, 4, 4, 35);
  assert(sumEval.sumNum === 7 && sumEval.lcm === 12, '1/3 + 1/4 must evaluate to 7/12');
  assert(sumEval.decimalComparisonSymbol === '>', '4/10 (0.40) must be > 35/100 (0.35)');
  assert(
    FRACTION_LAB_MODEL.checkDiscovery({ n1: 1, d1: 3, n2: 1, d2: 4, tenths: 4, hundredths: 35 })[1] === true &&
      FRACTION_LAB_MODEL.checkDiscovery({ n1: 1, d1: 3, n2: 1, d2: 4, tenths: 4, hundredths: 35 })[2] === true,
    '1/3 + 1/4 and 4/10 vs 35/100 must verify discovery items 1 and 2'
  );

  // 4. Participation vs. Mastery, Idempotency & Campaign Access
  let sim = migrateSaveState({ ...DEFAULT_SAVE, explorerMode: false });
  sim = recordParticipationPure(sim, 'k2-counting-place-value', 'learnDone').state;
  sim = recordParticipationPure(sim, 'k2-counting-place-value', 'lab2dDone').state;
  const p3 = recordParticipationPure(sim, 'k2-counting-place-value', 'studio3dDone');
  sim = p3.state;
  const repeatPart = recordParticipationPure(sim, 'k2-counting-place-value', 'studio3dDone');
  assert(repeatPart.xpAwarded === 0, `Repeated participation awarded ${repeatPart.xpAwarded} XP (expected 0)`);
  assert(
    sim.nodeProgress['k2-counting-place-value'].stars === 0,
    'Participation-only must NOT award mastery stars'
  );
  assert(
    !hasMathematicalEvidence(sim.nodeProgress['k2-counting-place-value']),
    'Participation-only must NOT satisfy mathematical evidence'
  );
  const addAccessBefore = getTopicAccess('k2-addition-subtraction', sim.nodeProgress, false, NODE_BY_ID);
  assert(
    !addAccessBefore.unlocked && addAccessBefore.nextActionablePrereqId === 'k2-counting-place-value',
    'Campaign mode must keep k2-addition-subtraction locked and point to k2-counting-place-value'
  );

  // Deep node in Campaign mode should point to actionable root ancestor
  const intAccessLocked = getTopicAccess('g912-integrals-ftc', sim.nodeProgress, false, NODE_BY_ID);
  assert(!intAccessLocked.unlocked && intAccessLocked.nextActionablePrereqId !== null, 'Deep node must resolve actionable prereq');
  assert(
    getTopicAccess(intAccessLocked.nextActionablePrereqId, sim.nodeProgress, false, NODE_BY_ID).unlocked === true,
    'nextActionablePrereqId itself must be unlocked!'
  );

  // Solve all 3 tactile quests on k2-counting-place-value -> awards 1 star & unlocks k2-addition-subtraction
  const pvQuests = NODE_BY_ID['k2-counting-place-value'].tactileQuests;
  for (const q of pvQuests) {
    sim = recordQuestStagePure(sim, 'k2-counting-place-value', q.id, pvQuests.length).state;
  }
  const repeatQuest = recordQuestStagePure(sim, 'k2-counting-place-value', pvQuests[0].id, pvQuests.length);
  assert(repeatQuest.xpAwarded === 0, `Repeated quest stage awarded ${repeatQuest.xpAwarded} XP (expected 0)`);
  assert(sim.nodeProgress['k2-counting-place-value'].stars === 1, 'Completing 3 quests must grant 1 star');
  const addAccessAfter = getTopicAccess('k2-addition-subtraction', sim.nodeProgress, false, NODE_BY_ID);
  assert(addAccessAfter.unlocked, 'Mastering k2-counting-place-value must unlock k2-addition-subtraction');

  // Arcade idempotent star rewards
  const arc1 = recordArcadePure(sim, 'k2-counting-place-value', 420, 2);
  sim = arc1.state;
  const arcReplay = recordArcadePure(sim, 'k2-counting-place-value', 450, 2);
  assert(arcReplay.xpAwarded === 0, `Replaying same star tier awarded ${arcReplay.xpAwarded} XP (expected 0)`);
  assert(sim.nodeProgress['k2-counting-place-value'].stars === 2, 'Arcade 2 stars must persist');

  // Free Explore unlocks all 24 topics
  for (const n of ALL_NODES) {
    assert(getTopicAccess(n.id, {}, true, NODE_BY_ID).unlocked === true, `Free Explore failed on ${n.id}`);
  }

  // 5. Legacy v1 Save Migration
  const legacyV1Participation = migrateSaveState({
    xp: 75,
    explorerMode: false,
    nodeProgress: {
      'k2-counting-place-value': {
        stars: 1,
        highScore: 0,
        learnDone: true,
        lab2dDone: true,
        studio3dDone: true,
        questDone: false,
      },
    },
  });
  assert(
    legacyV1Participation.nodeProgress['k2-counting-place-value'].stars === 0,
    'Legacy v1 participation-only auto-star must be stripped during migration'
  );
  assert(
    !getTopicAccess('k2-addition-subtraction', legacyV1Participation.nodeProgress, false, NODE_BY_ID).unlocked,
    'Migrated participation-only save must keep downstream Campaign node locked'
  );

  const legacyV1Earned = migrateSaveState({
    xp: 220,
    explorerMode: false,
    nodeProgress: {
      'k2-counting-place-value': {
        stars: 2,
        highScore: 540,
        learnDone: true,
        lab2dDone: true,
        studio3dDone: true,
        questDone: true,
      },
    },
    session: {
      activeArenaNodeId: 'k2-addition-subtraction',
      activeDimension: 'lab2d',
    },
  });
  assert(
    legacyV1Earned.nodeProgress['k2-counting-place-value'].stars === 2 &&
      legacyV1Earned.session.activeArenaNodeId === 'k2-addition-subtraction' &&
      legacyV1Earned.session.activeDimension === 'lab2d',
    'Legacy earned mastery & unlocked session restoration failed'
  );

  // 6. Shared-Link Resolution, Mode Authority & Explicit Persistence
  const cleanShareUrl = buildTopicShareUrl(
    'https://k12math-orchcarbonhigh.vercel.app/?mode=free',
    'g35-fractions-decimals',
    'lab2d'
  );
  assert(
    cleanShareUrl ===
      'https://k12math-orchcarbonhigh.vercel.app/?topic=g35-fractions-decimals&step=lab2d',
    `Unexpected share URL: ${cleanShareUrl}`
  );
  assert(!cleanShareUrl.includes('mode='), 'New share URLs must NOT include mode param');

  const canonicalArenaUrl = buildCanonicalUrl(
    'https://k12math-orchcarbonhigh.vercel.app/?topic=g35-fractions-decimals&step=lab2d&mode=campaign',
    { ...DEFAULT_SAVE.session, activeDimension: 'lab2d' },
    'g35-fractions-decimals'
  );
  assert(
    canonicalArenaUrl ===
      'https://k12math-orchcarbonhigh.vercel.app/?topic=g35-fractions-decimals&step=lab2d',
    `Unexpected canonical arena URL: ${canonicalArenaUrl}`
  );

  const canonicalHomeUrl = buildCanonicalUrl(
    'https://k12math-orchcarbonhigh.vercel.app/?topic=g35-fractions-decimals&step=lab2d&mode=free',
    DEFAULT_SAVE.session,
    null
  );
  assert(
    canonicalHomeUrl === 'https://k12math-orchcarbonhigh.vercel.app/',
    `Unexpected canonical home URL: ${canonicalHomeUrl}`
  );

  // Saved Campaign mode must ignore ?mode=free and block locked fractions topic
  const savedCampaign = setExplorerModePure(migrateSaveState(DEFAULT_SAVE), false).state;
  const blockedShareRes = resolveInitialLoad(
    JSON.stringify(savedCampaign),
    '?topic=g35-fractions-decimals&step=lab2d&mode=free'
  );
  assert(
    blockedShareRes.state.explorerMode === false,
    'Campaign mode must remain selected even when share URL has mode=free'
  );
  assert(
    blockedShareRes.state.session.activeArenaNodeId === null &&
      blockedShareRes.state.session.selectedNodeId === 'g35-fractions-decimals',
    'Locked fractions topic must remain closed when blocked by Campaign mode'
  );
  assert(
    blockedShareRes.blockedGate?.targetNodeId === 'g35-fractions-decimals' &&
      blockedShareRes.blockedGate?.nextPrereqId === 'k2-counting-place-value',
    'Blocked share URL must point to next actionable prerequisite (k2-counting-place-value)'
  );

  // Reloading or returning to homepage preserves Campaign mode
  const reloadAfterBlocked = resolveInitialLoad(JSON.stringify(blockedShareRes.state), '');
  assert(
    reloadAfterBlocked.state.explorerMode === false &&
      reloadAfterBlocked.state.session.activeArenaNodeId === null,
    'Reloading after blocked share link must preserve Campaign mode'
  );
  const homeReturnRes = resolveUrlNavigation('', blockedShareRes.state);
  assert(
    homeReturnRes.state.explorerMode === false && homeReturnRes.state.session.activeArenaNodeId === null,
    'Returning to homepage must preserve Campaign mode'
  );

  // Campaign mode opens an eligible (unlocked) shared topic & step
  const eligibleCampaignRoot = resolveInitialLoad(
    JSON.stringify(savedCampaign),
    '?topic=k2-counting-place-value&step=lab2d'
  );
  assert(
    eligibleCampaignRoot.state.explorerMode === false &&
      eligibleCampaignRoot.state.session.activeArenaNodeId === 'k2-counting-place-value' &&
      eligibleCampaignRoot.state.session.activeDimension === 'lab2d' &&
      eligibleCampaignRoot.blockedGate === null,
    'Campaign mode must open eligible foundational topic at requested step'
  );

  const eligibleCampaignChild = resolveInitialLoad(
    JSON.stringify(sim),
    '?topic=k2-addition-subtraction&step=studio3d'
  );
  assert(
    eligibleCampaignChild.state.explorerMode === false &&
      eligibleCampaignChild.state.session.activeArenaNodeId === 'k2-addition-subtraction' &&
      eligibleCampaignChild.state.session.activeDimension === 'studio3d' &&
      eligibleCampaignChild.blockedGate === null,
    'Campaign mode must open unlocked downstream topic at requested step'
  );

  // Saved Free Explore opens locked topic and ignores older mode=campaign param
  const savedFree = migrateSaveState(DEFAULT_SAVE);
  const freeShareRes = resolveInitialLoad(
    JSON.stringify(savedFree),
    '?topic=g35-fractions-decimals&step=lab2d'
  );
  assert(
    freeShareRes.state.explorerMode === true &&
      freeShareRes.state.session.activeArenaNodeId === 'g35-fractions-decimals' &&
      freeShareRes.state.session.activeDimension === 'lab2d' &&
      freeShareRes.blockedGate === null,
    'Free Explore must open shared topic even when prerequisites are incomplete'
  );

  const legacyCampaignParamInFree = resolveInitialLoad(
    JSON.stringify(savedFree),
    '?topic=g35-fractions-decimals&step=lab2d&mode=campaign'
  );
  assert(
    legacyCampaignParamInFree.state.explorerMode === true &&
      legacyCampaignParamInFree.state.session.activeArenaNodeId === 'g35-fractions-decimals' &&
      legacyCampaignParamInFree.state.session.activeDimension === 'lab2d' &&
      legacyCampaignParamInFree.blockedGate === null,
    'Older ?mode=campaign URL must leave saved Free Explore preference intact'
  );

  // Fresh profile defaults to Free Explore even with ?mode=campaign in URL
  const freshWithCampaignParam = resolveInitialLoad(
    null,
    '?topic=g35-fractions-decimals&step=lab2d&mode=campaign'
  );
  assert(
    freshWithCampaignParam.state.explorerMode === true &&
      freshWithCampaignParam.state.session.activeArenaNodeId === 'g35-fractions-decimals',
    'Fresh profile must preserve default Free Explore preference despite mode=campaign'
  );

  // Explicit mode switch persists across reload and gates active locked arena
  const explicitLockToggle = setExplorerModePure(freeShareRes.state, false);
  assert(
    explicitLockToggle.state.explorerMode === false &&
      explicitLockToggle.state.session.activeArenaNodeId === null &&
      explicitLockToggle.blockedGate?.nextPrereqId === 'k2-counting-place-value',
    'Explicit toggle to Campaign mode must exit locked topic and compute actionable prerequisite'
  );
  const reloadedExplicitCampaign = resolveInitialLoad(
    JSON.stringify(explicitLockToggle.state),
    ''
  );
  assert(
    reloadedExplicitCampaign.state.explorerMode === false,
    'Explicitly toggled Campaign mode must persist across reload'
  );

  // Back/Forward popstate resolution preserves saved authoritative mode
  const pop1 = resolveUrlNavigation('?topic=k2-counting-place-value&step=learn', savedCampaign);
  const pop2 = resolveUrlNavigation('?topic=k2-counting-place-value&step=lab2d', pop1.state);
  const pop3 = resolveUrlNavigation('?view=2d-map', pop2.state);
  const pop4 = resolveUrlNavigation('', pop3.state);
  assert(
    pop1.state.explorerMode === false &&
      pop1.state.session.activeDimension === 'learn' &&
      pop2.state.explorerMode === false &&
      pop2.state.session.activeDimension === 'lab2d' &&
      pop3.state.explorerMode === false &&
      pop3.state.session.worldView === '2d-map' &&
      pop3.state.session.activeArenaNodeId === null &&
      pop4.state.explorerMode === false &&
      pop4.state.session.activeArenaNodeId === null,
    'Browser back/forward popstate transitions must resolve destinations under saved Campaign mode'
  );

  // Legacy v1 save without schemaVersion preserves stored explorerMode & unlocked active arena on reload
  const legacyV1Load = resolveInitialLoad(
    JSON.stringify({
      xp: 220,
      explorerMode: false,
      nodeProgress: {
        'k2-counting-place-value': {
          stars: 2,
          highScore: 540,
          learnDone: true,
          lab2dDone: true,
          studio3dDone: true,
          questDone: true,
        },
      },
      session: {
        activeArenaNodeId: 'k2-addition-subtraction',
        activeDimension: 'lab2d',
      },
    }),
    ''
  );
  assert(
    legacyV1Load.state.explorerMode === false &&
      legacyV1Load.state.session.activeArenaNodeId === 'k2-addition-subtraction' &&
      legacyV1Load.state.session.activeDimension === 'lab2d',
    'Legacy v1 save initial load must preserve explorerMode and unlocked activeArenaNodeId'
  );

  // 7. Quest Calibration Math, 3D Swept Volume Formula, Non-Leaking Fraction Prompt & Cross-Tab Mode Sync
  const fracM2Gauge = evaluateQuestCalibration(0.375, 0.75, 0.01, 'L');
  assert(
    fracM2Gauge.errorLabel === '50.0% relative error' && !fracM2Gauge.withinTolerance,
    `Expected 50.0% relative error for 0.375 vs 0.75, got ${fracM2Gauge.errorLabel}`
  );
  const fracM3Gauge = evaluateQuestCalibration(0.52, 0.85, 0.001, 'L');
  assert(
    fracM3Gauge.errorLabel === '38.8% relative error' && !fracM3Gauge.withinTolerance,
    `Expected 38.8% relative error for 0.52 vs 0.85, got ${fracM3Gauge.errorLabel}`
  );
  const exactHitGauge = evaluateQuestCalibration(0.75, 0.75, 0.01, 'L');
  assert(
    exactHitGauge.errorLabel === '0% relative error' &&
      exactHitGauge.absError === 0 &&
      exactHitGauge.withinTolerance === true &&
      exactHitGauge.gaugeFillPct === 100,
    `Expected 0% relative error on exact hit, got ${exactHitGauge.errorLabel}`
  );
  const withinTolGauge = evaluateQuestCalibration(4.54, 4.58, 0.08, 'approx');
  assert(
    withinTolGauge.withinTolerance === true && withinTolGauge.isExact === false,
    'Non-exact hit within task tolerance must still pass'
  );

  // Zero-target quests produce finite absolute error in task units
  const zeroTargetMiss = evaluateQuestCalibration(-9, 0, 0, 'kg gap', 24);
  const zeroTargetExact = evaluateQuestCalibration(0, 0, 0, 'kg gap', 24);
  assert(
    zeroTargetMiss.relativeErrorPct === null &&
      zeroTargetMiss.errorLabel === '9 kg gap absolute error' &&
      Number.isFinite(zeroTargetMiss.gaugeFillPct) &&
      !zeroTargetMiss.withinTolerance &&
      zeroTargetExact.errorLabel === '0 kg gap absolute error' &&
      zeroTargetExact.withinTolerance &&
      zeroTargetExact.gaugeFillPct === 100,
    `Zero-target calibration failed: miss=${zeroTargetMiss.errorLabel}, exact=${zeroTargetExact.errorLabel}`
  );

  // Integration 3D studio partial & full sweep formulas
  const rev280 = describe3DSceneState('calculus-3d-surface-revolution', {
    mode: 0,
    slices: 16,
    sweep: 280,
  });
  assert(
    rev280.headline.includes('280°') &&
      rev280.mathSummary.includes('(280/360)·π∫₀³ f(x)² dx = 24.08'),
    `Unexpected 280° 3D integration summary: ${rev280.headline} | ${rev280.mathSummary}`
  );
  const rev360 = describe3DSceneState('calculus-3d-surface-revolution', {
    mode: 0,
    slices: 16,
    sweep: 360,
  });
  assert(
    rev360.headline.includes('360°') && rev360.mathSummary.includes('30.96'),
    `Unexpected 360° 3D integration summary: ${rev360.headline} | ${rev360.mathSummary}`
  );
  assert(
    INTEGRATION_MODEL.exactIntegral(3, 0) === 4.65,
    '2D integration exact value over [0, 3] must remain 4.65'
  );

  // Fraction Mission 1 initial prompt must not leak 4/6 or 4 scoops before hint/feedback
  const fracQ1 = NODE_BY_ID['g35-fractions-decimals'].tactileQuests[0];
  const fracQ1InitialText = [
    fracQ1.title,
    fracQ1.story,
    fracQ1.targetDescription,
    ...fracQ1.controls.map((c) => c.label),
  ].join(' ');
  assert(
    fracQ1InitialText.includes('2/3') &&
      fracQ1InitialText.includes('1/6') &&
      !/4\/6|\b4\s*scoops\b|\bfour\b/i.test(fracQ1InitialText),
    `Fraction Mission 1 initial prompt leaked worked answer: ${fracQ1InitialText}`
  );
  assert(
    fracQ1.hint.includes('4/6') && fracQ1.successInsight.includes('4/6'),
    'Fraction Mission 1 worked answer must remain available in hint & post-answer insight'
  );
  const fracQ1Pass = evaluateQuestCalibration(
    evaluateTactileQuest(fracQ1.evaluatorKey, { scoops: 4 }),
    fracQ1.targetValue,
    fracQ1.tolerance,
    fracQ1.unit
  );
  assert(fracQ1Pass.withinTolerance === true, 'Submitting 4 scoops on Fraction Mission 1 must pass');

  // Cross-tab explicit mode authority vs ordinary session writes
  assert(Boolean(MODE_STORAGE_KEY), 'MODE_STORAGE_KEY must be defined');
  const explicitFalseRaw = serializeExplicitModeStorage(false, 1000);
  assert(parseExplicitModeStorage(explicitFalseRaw) === false, 'Failed to parse explicit false mode');

  const tabBFreeState = resolveUrlNavigation(
    '?topic=g35-fractions-decimals&step=lab2d',
    migrateSaveState(DEFAULT_SAVE)
  ).state;
  // Tab A explicitly switches to Campaign (writes MODE_STORAGE_KEY=false); Tab B then does ordinary session write
  const tabBOrdinaryWrite = serializeOrdinarySaveState(
    {
      ...tabBFreeState,
      session: { ...tabBFreeState.session, activeDimension: 'learn' },
    },
    explicitFalseRaw
  );
  // Tab B cross-tab sync closes locked fraction arena
  const tabBSynced = setExplorerModePure(tabBFreeState, false);
  assert(
    tabBSynced.state.explorerMode === false &&
      tabBSynced.state.session.activeArenaNodeId === null &&
      tabBSynced.blockedGate?.targetNodeId === 'g35-fractions-decimals',
    'Cross-tab Campaign switch must close locked fraction topic in Tab B'
  );
  // Tab A reload after Tab B ordinary write still stays in Campaign mode
  const tabAReloaded = resolveInitialLoad(tabBOrdinaryWrite, '', explicitFalseRaw);
  assert(
    tabAReloaded.state.explorerMode === false && tabAReloaded.state.session.activeArenaNodeId === null,
    'Tab A reload must remain in Campaign mode after ordinary session writes from Tab B'
  );

  // 8. Cross-Tab Durable Progress Reconciliation, Canonical Reward Identities, Reset Epoch & Migration
  assert(Boolean(PROGRESS_STORAGE_KEY), 'PROGRESS_STORAGE_KEY must be defined');

  const freshA = migrateSaveState(DEFAULT_SAVE);
  const freshB = migrateSaveState(DEFAULT_SAVE);
  const tabAPart = recordParticipationPure(freshA, 'k2-counting-place-value', 'lab2dDone').state;
  const tabBPart = recordParticipationPure(freshB, 'g35-fractions-decimals', 'lab2dDone').state;
  const durA = extractDurableProgressFromSave(tabAPart, 0);
  const durB = extractDurableProgressFromSave(tabBPart, 0);

  // Commutative reconciliation across both write orders -> 30 XP & both flags preserved
  const mergedAB = reconcileDurableProgress(durA, durB);
  const mergedBA = reconcileDurableProgress(durB, durA);
  assert(
    mergedAB.xp === 30 &&
      mergedBA.xp === 30 &&
      mergedAB.nodeProgress['k2-counting-place-value']?.lab2dDone === true &&
      mergedAB.nodeProgress['g35-fractions-decimals']?.lab2dDone === true &&
      mergedBA.nodeProgress['k2-counting-place-value']?.lab2dDone === true &&
      mergedBA.nodeProgress['g35-fractions-decimals']?.lab2dDone === true,
    `Commutative lab reconciliation failed: AB=${mergedAB.xp}, BA=${mergedBA.xp}`
  );

  // Duplicate same-lab award from both tabs -> 15 XP total
  const tabADup = recordParticipationPure(freshA, 'k2-counting-place-value', 'lab2dDone').state;
  const tabBDup = recordParticipationPure(freshB, 'k2-counting-place-value', 'lab2dDone').state;
  const mergedDup = reconcileDurableProgress(
    extractDurableProgressFromSave(tabADup, 0),
    extractDurableProgressFromSave(tabBDup, 0)
  );
  assert(
    mergedDup.xp === 15 &&
      computeXpFromClaimedRewards(mergedDup.claimedRewards) === 15 &&
      mergedDup.claimedRewards['k2-counting-place-value:lab2dDone'] === true,
    `Duplicate same-lab award across tabs expected 15 XP, got ${mergedDup.xp}`
  );

  // Ordinary session write from a stale tab never overwrites durable progress or explicit mode
  const serializedMerged = serializeDurableProgressStorage(mergedAB);
  const staleOrdinaryWrite = serializeOrdinarySaveState(
    {
      ...freshB,
      xp: 0,
      nodeProgress: {},
      claimedRewards: {},
      session: { ...freshB.session, worldView: 'curriculum-grid', activeDimension: 'studio3d' },
    },
    explicitFalseRaw,
    serializedMerged
  );
  const reloadAfterStaleSession = resolveInitialLoad(
    staleOrdinaryWrite,
    '?view=curriculum-grid',
    explicitFalseRaw,
    serializedMerged
  );
  assert(
    reloadAfterStaleSession.state.xp === 30 &&
      reloadAfterStaleSession.state.explorerMode === false &&
      reloadAfterStaleSession.state.nodeProgress['k2-counting-place-value']?.lab2dDone === true &&
      reloadAfterStaleSession.state.nodeProgress['g35-fractions-decimals']?.lab2dDone === true,
    'Stale tab session write must preserve durable 30 XP and explicit Campaign mode'
  );

  // Intentional reset bumps resetEpoch so stale epoch-0 records cannot repopulate epoch-1 state
  const resetRec = createResetDurableProgress(mergedAB.resetEpoch);
  assert(resetRec.resetEpoch === 1 && resetRec.xp === 0, 'Reset record must bump resetEpoch to 1 with 0 XP');
  const staleAfterReset = reconcileDurableProgress(resetRec, mergedAB);
  const staleAfterResetRev = reconcileDurableProgress(mergedAB, resetRec);
  assert(
    staleAfterReset.resetEpoch === 1 &&
      staleAfterReset.xp === 0 &&
      Object.keys(staleAfterReset.nodeProgress).length === 0 &&
      staleAfterResetRev.resetEpoch === 1 &&
      staleAfterResetRev.xp === 0,
    'Stale pre-reset records must never resurrect progress after intentional reset'
  );
  const appliedAfterReset = applyDurableProgressToState(
    { ...tabBFreeState, explorerMode: false },
    staleAfterReset
  );
  assert(
    appliedAfterReset.state.xp === 0 &&
      appliedAfterReset.state.explorerMode === false &&
      appliedAfterReset.state.session.activeArenaNodeId === null,
    'Applying reset progress in Campaign mode keeps Campaign intact and closes locked arena'
  );

  // Concurrent quest stages (q1+q2 in Tab A, q3 in Tab B) + concurrent arcade results
  const pvQ = NODE_BY_ID['k2-counting-place-value'].tactileQuests;
  let tabAQuest = recordQuestStagePure(freshA, 'k2-counting-place-value', pvQ[0].id, pvQ.length).state;
  tabAQuest = recordQuestStagePure(tabAQuest, 'k2-counting-place-value', pvQ[1].id, pvQ.length).state;
  const tabBQuest = recordQuestStagePure(freshB, 'k2-counting-place-value', pvQ[2].id, pvQ.length).state;
  const mergedQuests = reconcileDurableProgress(
    extractDurableProgressFromSave(tabAQuest, 0),
    extractDurableProgressFromSave(tabBQuest, 0)
  );
  // 3 stages * 15 XP + quest complete 20 XP + star:1 30 XP = 95 XP
  assert(
    mergedQuests.xp === 95 &&
      mergedQuests.nodeProgress['k2-counting-place-value']?.questDone === true &&
      mergedQuests.nodeProgress['k2-counting-place-value']?.stars === 1 &&
      getTopicAccess('k2-addition-subtraction', mergedQuests.nodeProgress, false, NODE_BY_ID).unlocked === true,
    `Concurrent quest merge expected 95 XP & 1 star unlocking child, got ${mergedQuests.xp} XP, stars=${mergedQuests.nodeProgress['k2-counting-place-value']?.stars}`
  );

  const arcA = extractDurableProgressFromSave(recordArcadePure(freshA, 'k2-counting-place-value', 310, 2).state, 0);
  const arcB = extractDurableProgressFromSave(recordArcadePure(freshB, 'k2-counting-place-value', 520, 3).state, 0);
  const mergedArc = reconcileDurableProgress(arcA, arcB);
  assert(
    mergedArc.nodeProgress['k2-counting-place-value']?.highScore === 520 &&
      mergedArc.nodeProgress['k2-counting-place-value']?.arcadeStars === 3 &&
      mergedArc.nodeProgress['k2-counting-place-value']?.stars === 3 &&
      mergedArc.xp === 90,
    `Concurrent arcade merge failed: xp=${mergedArc.xp}, highScore=${mergedArc.nodeProgress['k2-counting-place-value']?.highScore}`
  );

  // Migrating an existing cab4a67 save (STORAGE_KEY only, no PROGRESS_STORAGE_KEY yet) preserves progress cleanly
  const cab4a67Raw = JSON.stringify({
    ...mergedAB,
    schemaVersion: 2,
    explorerMode: false,
    cognitiveDepth: 'builder',
    zenMode: false,
    audioMuted: false,
    hasSeenWelcome: true,
    session: { ...DEFAULT_SAVE.session, activeDimension: 'lab2d' },
  });
  const migratedNoProgressKey = resolveInitialLoad(cab4a67Raw, '', null, null);
  assert(
    migratedNoProgressKey.state.xp === 30 &&
      migratedNoProgressKey.state.explorerMode === false &&
      migratedNoProgressKey.state.nodeProgress['k2-counting-place-value']?.lab2dDone === true &&
      migratedNoProgressKey.state.nodeProgress['g35-fractions-decimals']?.lab2dDone === true &&
      migratedNoProgressKey.resetEpoch === 0,
    'Migration from cab4a67 save without PROGRESS_STORAGE_KEY must preserve 30 XP and Campaign mode'
  );
  assert(
    Boolean(parseDurableProgressStorage(serializeDurableProgressStorage(canonicalizeDurableProgress(mergedAB)))),
    'Round-trip DurableProgressRecord serialization failed'
  );

  // 9. Sharded Cold-Reload Storage Reconstruction & Unaided Fraction Transfer Flow
  const staleProgressRaw = serializeDurableProgressStorage(
    extractDurableProgressFromSave(freshA, 0)
  );
  const shardReconstructed = reconcileDurableProgressFromKeyMap({
    [PROGRESS_STORAGE_KEY]: staleProgressRaw,
    [`${PROGRESS_CLAIM_KEY_PREFIX}k2-counting-place-value:lab2dDone`]: JSON.stringify({ resetEpoch: 0 }),
    [`${PROGRESS_CLAIM_KEY_PREFIX}g35-fractions-decimals:lab2dDone`]: JSON.stringify({ resetEpoch: 0 }),
    [`${PROGRESS_NODE_KEY_PREFIX}k2-counting-place-value`]: JSON.stringify({
      resetEpoch: 0,
      progress: tabAPart.nodeProgress['k2-counting-place-value'],
    }),
    [`${PROGRESS_NODE_KEY_PREFIX}g35-fractions-decimals`]: JSON.stringify({
      resetEpoch: 0,
      progress: tabBPart.nodeProgress['g35-fractions-decimals'],
    }),
  });
  assert(
    shardReconstructed !== null &&
      shardReconstructed.xp === 30 &&
      shardReconstructed.nodeProgress['k2-counting-place-value']?.lab2dDone === true &&
      shardReconstructed.nodeProgress['g35-fractions-decimals']?.lab2dDone === true,
    `Sharded reconstruction expected 30 XP for disjoint concurrent writes, got ${shardReconstructed?.xp}`
  );

  const shardDuplicate = reconcileDurableProgressFromKeyMap({
    [`${PROGRESS_CLAIM_KEY_PREFIX}k2-counting-place-value:lab2dDone`]: JSON.stringify({ resetEpoch: 0 }),
  });
  assert(
    shardDuplicate !== null && shardDuplicate.xp === 15,
    `Sharded duplicate claim expected 15 XP, got ${shardDuplicate?.xp}`
  );

  const shardAfterReset = reconcileDurableProgressFromKeyMap({
    [RESET_EPOCH_STORAGE_KEY]: JSON.stringify({ resetEpoch: 1, nonce: 1 }),
    [PROGRESS_STORAGE_KEY]: serializeDurableProgressStorage(createResetDurableProgress(0)),
    // Stale epoch-0 shard must be ignored when active epoch is 1
    [`${PROGRESS_CLAIM_KEY_PREFIX}k2-counting-place-value:lab2dDone`]: JSON.stringify({ resetEpoch: 0 }),
  });
  assert(
    shardAfterReset !== null && shardAfterReset.resetEpoch === 1 && shardAfterReset.xp === 0,
    `Epoch-1 reset must ignore stale epoch-0 shards, got xp=${shardAfterReset?.xp}`
  );

  // Unit-fraction guided + transfer progression
  assert(
    GUIDED_UNIT_FRACTION_ITEM.choices.length === 3 &&
      FRACTION_TRANSFER_ITEMS.length >= 2 &&
      FRACTION_TRANSFER_ITEMS.every(
        (it) =>
          it.contextBadge !== GUIDED_UNIT_FRACTION_ITEM.contextBadge &&
          !it.prompt.includes('1/4') &&
          !it.prompt.includes('1/6')
      ),
    'Transfer items must use fresh denominators and contexts distinct from guided comparison'
  );

  let ftState = migrateSaveState(DEFAULT_SAVE);
  ftState = setFractionTransferStagePure(ftState, 'transfer');
  assert(
    getFractionTransferState(ftState.nodeProgress).stage === 'guided',
    'Cannot enter unaided transfer before correcting guided comparison'
  );

  ftState = setFractionTransferStagePure(ftState, 'guided');
  const guidedWrong = submitGuidedUnitFractionPure(ftState, 1);
  ftState = guidedWrong.state;
  assert(
    !guidedWrong.correct &&
      getFractionTransferState(ftState.nodeProgress).assistedPracticeCount === 1 &&
      !getFractionTransferState(ftState.nodeProgress).guidedCorrected,
    'Wrong guided unit-fraction attempt must record assisted practice without marking guidedCorrected'
  );

  const guidedFix = submitGuidedUnitFractionPure(ftState, GUIDED_UNIT_FRACTION_ITEM.correctIndex);
  ftState = guidedFix.state;
  assert(
    guidedFix.correct && getFractionTransferState(ftState.nodeProgress).guidedCorrected === true,
    'Correcting guided unit-fraction comparison must unlock Stage 3'
  );

  ftState = setFractionTransferStagePure(ftState, 'transfer');
  ftState = requestFractionTransferHintPure(ftState);
  const hintedAttempt = submitFractionTransferAttemptPure(
    ftState,
    FRACTION_TRANSFER_ITEMS[0].correctIndex
  );
  ftState = hintedAttempt.state;
  assert(
    hintedAttempt.outcome === 'assisted_practice_recorded' &&
      getFractionTransferState(ftState.nodeProgress).transferVerified === false &&
      getFractionTransferState(ftState.nodeProgress).assistedPracticeCount === 2,
    'Hinted transfer item must record assisted practice and NOT award unaided transfer evidence'
  );

  ftState = nextFractionTransferItemPure(ftState);
  const freshCorrect = submitFractionTransferAttemptPure(
    ftState,
    FRACTION_TRANSFER_ITEMS[1].correctIndex
  );
  ftState = freshCorrect.state;
  assert(
    freshCorrect.outcome === 'transfer_earned' &&
      getFractionTransferState(ftState.nodeProgress).transferVerified === true &&
      ftState.claimedRewards[FRACTION_TRANSFER_CLAIM_KEY] === true &&
      computeXpFromClaimedRewards(ftState.claimedRewards) === 0,
    'Unhinted first attempt on fresh item must earn transferVerified once while preserving XP/star semantics'
  );

  ftState = nextFractionTransferItemPure(ftState);
  const repeatEarn = submitFractionTransferAttemptPure(
    ftState,
    FRACTION_TRANSFER_ITEMS[2].correctIndex
  );
  assert(
    repeatEarn.outcome === 'already_earned' &&
      getFractionTransferState(repeatEarn.state.nodeProgress).transferVerified === true,
    'Transfer evidence must remain idempotent once earned'
  );

  // 10. Multi-Set Item Identity, Set Exhaustion, Immutable Practice vs. Evidence & Cross-Tab Convergence
  // Verify Set 1, Set 2, and generated Sets 3 & 4 have distinct IDs and never collide with guided {4, 6}
  const seenItemIds = new Set();
  for (let sIdx = 0; sIdx < 4; sIdx++) {
    const sItems = getFractionTransferSet(sIdx);
    assert(sItems.length === 4, `Transfer set ${sIdx} must contain 4 items`);
    for (const item of sItems) {
      assert(!seenItemIds.has(item.id), `Duplicate transfer item id detected: ${item.id}`);
      seenItemIds.add(item.id);
      assert(
        getFractionTransferItemById(item.id)?.id === item.id,
        `Lookup failed for transfer item id ${item.id}`
      );
      assert(
        !/\b1\/4\b|\b1\/6\b/.test(item.prompt),
        `Transfer item ${item.id} must not reuse guided denominators 1/4 or 1/6`
      );
    }
  }

  // Exact reproduction of the former production bug: Hint + Next on all 4 Set 1 items must exhaust Set 1 cleanly (never wrap/stick on index 3)
  let flowState = submitGuidedUnitFractionPure(
    setFractionTransferStagePure(migrateSaveState(DEFAULT_SAVE), 'guided'),
    GUIDED_UNIT_FRACTION_ITEM.correctIndex
  ).state;
  flowState = setFractionTransferStagePure(flowState, 'transfer');

  for (let i = 0; i < 4; i++) {
    flowState = requestFractionTransferHintPure(flowState);
    flowState = nextFractionTransferItemPure(flowState);
  }
  const exhaustedFt = getFractionTransferState(flowState.nodeProgress);
  assert(
    exhaustedFt.setExhausted === true &&
      exhaustedFt.setIndex === 0 &&
      exhaustedFt.currentItemHinted === false &&
      exhaustedFt.assistedPracticeCount === 4 &&
      FRACTION_TRANSFER_ITEMS.every((it) => exhaustedFt.itemRecords[it.id]?.hintUsed === true && exhaustedFt.itemRecords[it.id]?.passedBeyond === true),
    `After 4 hinted items, Set 1 must become setExhausted=true with 4 immutable hint records (got setExhausted=${exhaustedFt.setExhausted}, idx=${exhaustedFt.currentItemIndex})`
  );

  // Reopening a hinted/passed item stays practice-only and retains hintUsed across practice & return
  flowState = openFractionTransferPracticeItemPure(flowState, FRACTION_TRANSFER_ITEMS[0].id);
  const practiceOpenFt = getFractionTransferState(flowState.nodeProgress);
  assert(
    practiceOpenFt.practiceItemId === FRACTION_TRANSFER_ITEMS[0].id &&
      practiceOpenFt.currentItemHinted === true &&
      practiceOpenFt.itemRecords[FRACTION_TRANSFER_ITEMS[0].id]?.hintUsed === true,
    'Reopening Mountain Trail Canteens for practice must retain hintUsed=true'
  );
  const practiceSubmit = submitFractionTransferAttemptPure(
    flowState,
    FRACTION_TRANSFER_ITEMS[0].correctIndex
  );
  flowState = practiceSubmit.state;
  assert(
    practiceSubmit.outcome === 'assisted_practice_recorded' &&
      getFractionTransferState(flowState.nodeProgress).transferVerified === false,
    'Correctly solving a reopened hinted item must remain assisted_practice_recorded without earning evidence'
  );

  // Return to exhausted summary, then start Set 2 cleanly
  flowState = nextFractionTransferItemPure(flowState);
  assert(
    getFractionTransferState(flowState.nodeProgress).practiceItemId === null &&
      getFractionTransferState(flowState.nodeProgress).setExhausted === true,
    'Advancing from practice mode on exhausted set must return cleanly to exhausted summary'
  );
  flowState = startNextFractionTransferSetPure(flowState);
  const set2StartFt = getFractionTransferState(flowState.nodeProgress);
  assert(
    set2StartFt.setIndex === 1 &&
      set2StartFt.currentItemIndex === 0 &&
      set2StartFt.setExhausted === false &&
      set2StartFt.activeItemId === FRACTION_TRANSFER_SET_2_ITEMS[0].id &&
      set2StartFt.currentItemHinted === false &&
      set2StartFt.transferVerified === false,
    'Start Fresh Transfer Set must open Set 2 Item 0 (Solar Observatory Mirrors) cleanly'
  );

  // Wrong attempt on Set 2 Item 0 stays permanently recorded as firstSubmission='wrong' and ineligible on retry
  const set2Wrong = submitFractionTransferAttemptPure(
    flowState,
    (FRACTION_TRANSFER_SET_2_ITEMS[0].correctIndex + 1) % 3
  );
  flowState = set2Wrong.state;
  assert(
    set2Wrong.outcome === 'wrong_practice_recorded' &&
      getFractionTransferState(flowState.nodeProgress).itemRecords[FRACTION_TRANSFER_SET_2_ITEMS[0].id]?.firstSubmission === 'wrong',
    'Wrong attempt on Set 2 Item 0 must record firstSubmission=wrong'
  );
  const set2Retry = submitFractionTransferAttemptPure(
    flowState,
    FRACTION_TRANSFER_SET_2_ITEMS[0].correctIndex
  );
  flowState = set2Retry.state;
  assert(
    set2Retry.outcome === 'assisted_practice_recorded' &&
      getFractionTransferState(flowState.nodeProgress).transferVerified === false,
    'Retry after wrong answer on Set 2 Item 0 must remain assisted_practice_recorded'
  );

  // Fresh Set 2 Item 1 earns transferVerified once
  flowState = nextFractionTransferItemPure(flowState);
  const set2Item1Pass = submitFractionTransferAttemptPure(
    flowState,
    FRACTION_TRANSFER_SET_2_ITEMS[1].correctIndex
  );
  assert(
    set2Item1Pass.outcome === 'transfer_earned' &&
      getFractionTransferState(set2Item1Pass.state.nodeProgress).transferVerified === true &&
      getFractionTransferState(set2Item1Pass.state.nodeProgress).evidenceItemId === FRACTION_TRANSFER_SET_2_ITEMS[1].id &&
      set2Item1Pass.state.xp === 0,
    'First unhinted solve on Set 2 Item 1 must earn transferVerified=true with 0 XP side-effects'
  );

  // Legacy 975db4d save migration preserves itemRecords & prior passedBeyond items safely
  const migratedLegacyTransfer = normalizeFractionTransfer(
    {
      stage: 'transfer',
      assistedPracticeCount: 3,
      guidedCorrected: true,
      currentItemIndex: 3,
      currentItemHinted: true,
      currentItemWrongAttempted: false,
      transferVerified: false,
    },
    false
  );
  assert(
    migratedLegacyTransfer !== undefined &&
      migratedLegacyTransfer.setIndex === 0 &&
      migratedLegacyTransfer.currentItemIndex === 3 &&
      migratedLegacyTransfer.activeItemId === FRACTION_TRANSFER_ITEMS[3].id &&
      migratedLegacyTransfer.itemRecords[FRACTION_TRANSFER_ITEMS[0].id]?.passedBeyond === true &&
      migratedLegacyTransfer.itemRecords[FRACTION_TRANSFER_ITEMS[3].id]?.hintUsed === true &&
      migratedLegacyTransfer.assistedPracticeCount >= 3,
    'Migrating 975db4d fractionTransfer save must preserve assisted count and populate itemRecords'
  );

  // Commutative two-tab reconciliation at the 4th-item boundary & shard cold-reload reconstruction
  const tabAtItem3Hint = requestFractionTransferHintPure(
    nextFractionTransferItemPure(
      nextFractionTransferItemPure(
        nextFractionTransferItemPure(
          setFractionTransferStagePure(
            submitGuidedUnitFractionPure(
              setFractionTransferStagePure(migrateSaveState(DEFAULT_SAVE), 'guided'),
              GUIDED_UNIT_FRACTION_ITEM.correctIndex
            ).state,
            'transfer'
          )
        )
      )
    )
  );
  const tabAdvancedPast3 = nextFractionTransferItemPure(tabAtItem3Hint);
  const tabStartedSet2 = startNextFractionTransferSetPure(tabAdvancedPast3);

  const ft3 = getFractionTransferState(tabAtItem3Hint.nodeProgress);
  const ftEx = getFractionTransferState(tabAdvancedPast3.nodeProgress);
  const ftS2 = getFractionTransferState(tabStartedSet2.nodeProgress);

  const convExAB = reconcileFractionTransfer(ft3, ftEx);
  const convExBA = reconcileFractionTransfer(ftEx, ft3);
  assert(
    convExAB?.setExhausted === true &&
      convExBA?.setExhausted === true &&
      JSON.stringify(convExAB) === JSON.stringify(convExBA),
    'Two-tab reconciliation between item-3-hinted and item-3-exhausted must be commutative and converge to setExhausted=true'
  );

  const convS2AB = reconcileFractionTransfer(ft3, ftS2);
  const convS2BA = reconcileFractionTransfer(ftS2, ft3);
  assert(
    convS2AB?.setIndex === 1 &&
      convS2AB?.currentItemIndex === 0 &&
      convS2AB?.setExhausted === false &&
      convS2AB?.itemRecords[FRACTION_TRANSFER_ITEMS[3].id]?.hintUsed === true &&
      JSON.stringify(convS2AB) === JSON.stringify(convS2BA),
    'Stale tab at item 3 must not pull learner back from Set 2 Item 0, while preserving item 3 hintUsed'
  );

  // Per-item + per-tab cursor shards reconstruct concurrent writes + honor reset epoch
  const ftShardReconstructed = reconcileDurableProgressFromKeyMap({
    [`${PROGRESS_FT_ITEM_KEY_PREFIX}${FRACTION_TRANSFER_ITEMS[3].id}`]: JSON.stringify({
      resetEpoch: 0,
      record: ft3.itemRecords[FRACTION_TRANSFER_ITEMS[3].id],
    }),
    [`${PROGRESS_FT_CURSOR_KEY_PREFIX}tabA`]: JSON.stringify({
      resetEpoch: 0,
      cursor: ft3,
    }),
    [`${PROGRESS_FT_CURSOR_KEY_PREFIX}tabB`]: JSON.stringify({
      resetEpoch: 0,
      cursor: ftEx,
    }),
  });
  assert(
    ftShardReconstructed !== null &&
      ftShardReconstructed.nodeProgress[FRACTION_TOPIC_ID]?.fractionTransfer?.setExhausted === true &&
      ftShardReconstructed.nodeProgress[FRACTION_TOPIC_ID]?.fractionTransfer?.itemRecords[FRACTION_TRANSFER_ITEMS[3].id]?.hintUsed === true,
    'Sharded fraction-transfer cold-reload reconstruction must converge concurrent tabs to setExhausted=true with item 3 hint intact'
  );

  const ftShardReset = reconcileDurableProgressFromKeyMap({
    [RESET_EPOCH_STORAGE_KEY]: JSON.stringify({ resetEpoch: 1, nonce: 1 }),
    [PROGRESS_STORAGE_KEY]: serializeDurableProgressStorage(createResetDurableProgress(0)),
    [`${PROGRESS_FT_ITEM_KEY_PREFIX}${FRACTION_TRANSFER_ITEMS[3].id}`]: JSON.stringify({
      resetEpoch: 0,
      record: ft3.itemRecords[FRACTION_TRANSFER_ITEMS[3].id],
    }),
    [`${PROGRESS_FT_CURSOR_KEY_PREFIX}staleTab`]: JSON.stringify({
      resetEpoch: 0,
      cursor: ftS2,
    }),
  });
  assert(
    ftShardReset !== null &&
      ftShardReset.resetEpoch === 1 &&
      ftShardReset.nodeProgress[FRACTION_TOPIC_ID]?.fractionTransfer === undefined,
    'Intentional reset epoch must prevent stale fraction-transfer item/cursor shards from reviving'
  );

  // 11. Multi-Part & Equivalence Transfer Bank, Skill Separation & Consistent Reconstruction
  // Exact rational bank verification: 2/3 > 3/5, 3/5 < 2/3, 3/4 = 6/8, plus denominator counterexample 2/5 < 5/8
  const gtItem = GENERAL_FRACTION_TRANSFER_ITEMS[0];
  const eqItem = GENERAL_FRACTION_TRANSFER_ITEMS[1];
  const trapItem = GENERAL_FRACTION_TRANSFER_ITEMS[2];
  const ltReverseItem = GENERAL_FRACTION_TRANSFER_ITEMS[3];
  assert(
    gtItem.leftNum === 2 &&
      gtItem.leftDen === 3 &&
      gtItem.rightNum === 3 &&
      gtItem.rightDen === 5 &&
      gtItem.exactRelation === '>' &&
      gtItem.correctIndex === 0 &&
      eqItem.leftNum === 3 &&
      eqItem.leftDen === 4 &&
      eqItem.rightNum === 6 &&
      eqItem.rightDen === 8 &&
      eqItem.exactRelation === '=' &&
      eqItem.correctIndex === 2 &&
      trapItem.exactRelation === '<' &&
      trapItem.leftDen < trapItem.rightDen &&
      ltReverseItem.leftNum === 3 &&
      ltReverseItem.leftDen === 5 &&
      ltReverseItem.rightNum === 2 &&
      ltReverseItem.rightDen === 3 &&
      ltReverseItem.exactRelation === '<' &&
      ltReverseItem.correctIndex === 1,
    'Multi-part item bank must verify 2/3 > 3/5, 3/4 = 6/8, 2/5 < 5/8, and 3/5 < 2/3 with exact rationals'
  );

  // Unopened prompts/choices never reveal common-denominator rewrites or answers, while wrong explanations do
  for (const item of [
    GUIDED_GENERAL_FRACTION_ITEM,
    ...GENERAL_FRACTION_TRANSFER_ITEMS,
    ...GENERAL_FRACTION_SET_2_ITEMS,
    ...getGeneralFractionTransferSet(2),
  ]) {
    if (!item.id.startsWith('guided-')) {
      assert(
        getFractionTransferItemById(item.id)?.id === item.id,
        `Lookup failed for general fraction item ${item.id}`
      );
    }
    assert(
      item.prompt.toLowerCase().includes('identical') &&
        !item.prompt.includes('10/15') &&
        !item.prompt.includes('6/8 =') &&
        item.choices.length === 3 &&
        item.wrongChoiceExplanations[(item.correctIndex + 1) % 3].includes('/') &&
        item.wrongChoiceExplanations[(item.correctIndex + 2) % 3].includes('/'),
      `General item ${item.id} must use equal wholes, non-leaking prompt, and partition explanations`
    );
  }

  // Baseline Set 3 generated identity stability + skill separation (unit evidence != multi-part evidence)
  const unitSet3Start = startNextFractionTransferSetPure(tabStartedSet2);
  const unitSet3Ft = getFractionTransferState(unitSet3Start.nodeProgress);
  assert(
    unitSet3Ft.setIndex === 2 &&
      unitSet3Ft.activeItemId.startsWith('transfer-gen-s2-i0-') &&
      unitSet3Ft.transferVerified === false &&
      unitSet3Ft.general.transferVerified === false,
    'Advancing unit-fraction flow to Set 3 must preserve stable transfer-gen-s2-i0 identity'
  );
  const unitSolvedState = submitFractionTransferAttemptPure(
    unitSet3Start,
    getFractionTransferItemById(unitSet3Ft.activeItemId).correctIndex
  ).state;
  assert(
    getFractionTransferState(unitSolvedState.nodeProgress).transferVerified === true &&
      getFractionTransferState(unitSolvedState.nodeProgress).general.transferVerified === false,
    'Earning unit-fraction evidence must NOT satisfy multi-part & equivalence evidence'
  );
  const reloadedUnitSet3 = resolveInitialLoad(JSON.stringify(unitSolvedState), '');
  assert(
    getFractionTransferState(reloadedUnitSet3.state.nodeProgress).activeItemId === unitSet3Ft.activeItemId,
    'Reloading Unit Set 3 must preserve the generated item ID stably'
  );

  // Switch to Multi-Part & Equivalence skill: guided wrong -> guided correct -> wrong on 2/3 vs 3/5 -> skips reverse 3/5 vs 2/3 if pair spoiled -> earns on 3/4 = 6/8
  let genState = setFractionTransferTrackPure(unitSolvedState, 'general', 'guided');
  const genGuidedWrong = submitGuidedGeneralFractionPure(genState, 0);
  genState = genGuidedWrong.state;
  assert(
    !genGuidedWrong.correct && !getFractionTransferState(genState.nodeProgress).general.guidedCorrected,
    'Wrong guided multi-part comparison must not unlock Stage 3'
  );
  const genGuidedOk = submitGuidedGeneralFractionPure(genState, GUIDED_GENERAL_FRACTION_ITEM.correctIndex);
  genState = setFractionTransferStagePure(genGuidedOk.state, 'transfer');
  assert(
    getFractionTransferState(genState.nodeProgress).general.activeItemId === gtItem.id,
    'Multi-part Stage 3 must open on 2/3 vs 3/5'
  );

  // Wrong submission on 2/3 vs 3/5 remains practice forever and spoils the 2/3|3/5 pair family for independent evidence
  const genWrong0 = submitFractionTransferAttemptPure(genState, 1);
  genState = genWrong0.state;
  const genReplay0 = submitFractionTransferAttemptPure(genState, gtItem.correctIndex);
  genState = genReplay0.state;
  assert(
    genWrong0.outcome === 'wrong_practice_recorded' &&
      genReplay0.outcome === 'assisted_practice_recorded' &&
      getFractionTransferState(genState.nodeProgress).general.transferVerified === false,
    'Wrong comparison and replay on 2/3 vs 3/5 must stay practice-only'
  );

  // Reopen/practice item 0 vs advancing to genuinely different fraction pair (3/4 = 6/8)
  genState = nextFractionTransferItemPure(genState);
  assert(
    getFractionTransferState(genState.nodeProgress).general.activeItemId === eqItem.id,
    'Next unseen multi-part item must be genuinely different pair (3/4 = 6/8)'
  );
  const genEarned = submitFractionTransferAttemptPure(genState, eqItem.correctIndex);
  genState = genEarned.state;
  const genAfterEarnFt = getFractionTransferState(genState.nodeProgress);
  assert(
    genEarned.outcome === 'transfer_earned' &&
      genAfterEarnFt.general.transferVerified === true &&
      genAfterEarnFt.general.evidenceItemId === eqItem.id &&
      genState.claimedRewards[GENERAL_FRACTION_TRANSFER_CLAIM_KEY] === true &&
      genState.xp === 0,
    'First unaided solve of 3/4 = 6/8 must earn Multi-Part evidence once with 0 duplicate XP'
  );

  // Consistent next-item reconstruction from shared use history when cursor lagged behind itemRecords
  const historyWithPassed0 = normalizeFractionTransfer(
    {
      activeTrack: 'general',
      trackSeq: 2,
      itemRecords: {
        [gtItem.id]: {
          itemId: gtItem.id,
          hintUsed: false,
          firstSubmission: 'wrong',
          attemptCount: 1,
          wrongCount: 1,
          practiceCorrectCount: 0,
          passedBeyond: true,
          earnedEvidence: false,
        },
      },
      general: {
        stage: 'transfer',
        guidedWrongCount: 0,
        guidedCorrected: true,
        setIndex: 0,
        currentItemIndex: 0,
        setExhausted: false,
        practiceSeq: 0,
        practiceItemId: null,
        activeItemId: gtItem.id,
        currentItemHinted: false,
        currentItemWrongAttempted: false,
        transferVerified: false,
        evidenceItemId: null,
      },
    },
    false,
    false
  );
  assert(
    historyWithPassed0?.general.activeItemId === eqItem.id &&
      historyWithPassed0?.general.currentItemIndex === 1,
    'Stale general cursor at index 0 with passedBeyond use history on item 0 must reconstruct next active item index 1'
  );

  console.log(
    JSON.stringify(
      {
        nodesCount: ALL_NODES.length,
        edgesCount: DEPENDENCY_EDGES.length,
        prereqEdges: DEPENDENCY_EDGES.filter((e) => e.kind === 'prerequisite').length,
        crossBridges: DEPENDENCY_EDGES.filter((e) => e.kind === 'cross_bridge').length,
        dagValid: dagCheck.valid,
        exactIntegral0to3: INTEGRATION_MODEL.exactIntegral(3, 0),
        ftcAncestorsCount: ftcAncestors.length,
        pvDescendantsCount: pvDescendants.length,
        errors,
      },
      null,
      2
    )
  );

  if (errors.length > 0) {
    process.exitCode = 1;
  }
} finally {
  if (fs.existsSync(tmpOut)) fs.unlinkSync(tmpOut);
}
