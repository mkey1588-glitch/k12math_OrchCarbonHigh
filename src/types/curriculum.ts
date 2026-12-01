export type RealmId = 'k2' | 'g35' | 'g68' | 'g912';

export type StrandId = 'number' | 'algebra' | 'geometry' | 'data' | 'calculus';

export type CognitiveDepth = 'sprout' | 'builder' | 'architect';

export type Lab2DKind =
  | 'place-value-bundler'
  | 'number-bond-jump'
  | 'shape-measurement-workbench'
  | 'skip-count-bar-graph'
  | 'array-distributive'
  | 'fraction-pizza-bars'
  | 'perimeter-area-explorer'
  | 'prime-factor-gears'
  | 'ratio-mixer-tape'
  | 'integer-airship-coords'
  | 'balance-scale-equation'
  | 'linear-systems-graph'
  | 'pythagoras-dissection'
  | 'galton-plinko-board'
  | 'quadratic-projectile'
  | 'exponential-log-mirror'
  | 'polynomial-complex-plane'
  | 'circle-radian-theorems'
  | 'unit-circle-wave'
  | 'vector-matrix-grid'
  | 'bayes-pascal-matrix'
  | 'sequence-limit-microscope'
  | 'derivative-tangent-lab'
  | 'riemann-integral-ftc';

export type Scene3DKind =
  | 'base10-blocks'
  | 'polyhedra-volume'
  | 'fraction-cake-3d'
  | 'algebra-tiles-3d'
  | 'terrain-coords-3d'
  | 'pythagoras-3d-prisms'
  | 'galton-3d-bell'
  | 'conic-sections-3d'
  | 'phasor-helix-3d'
  | 'matrix-cube-3d'
  | 'calculus-3d-surface-revolution';

export interface ExplanatoryApproach {
  key: 'story_concrete' | 'real_world' | 'visual_model' | 'formal_bridge';
  title: string;
  badge: string;
  cognitiveTarget: string;
  headline: string;
  paragraphs: string[];
  exampleWalkthrough: {
    prompt: string;
    steps: string[];
    takeaway: string;
  };
}

export interface ScenarioSlider {
  id: string;
  label: string;
  min: number;
  max: number;
  step: number;
  defaultValue: number;
  unit: string;
}

export interface RealWorldScenarioWidget {
  title: string;
  context: string;
  sliders: ScenarioSlider[];
  computeKey: string;
  outputUnit: string;
}

export interface ScenarioEvaluation {
  primaryResult: string;
  breakdown: string;
  mathConnection: string;
  visualRatio: number; // 0..1 for visual progress bar
}

export interface TactileQuestControl {
  id: string;
  label: string;
  min: number;
  max: number;
  step: number;
  initial: number;
  unit: string;
}

export interface TactileQuestStage {
  id: string;
  title: string;
  story: string;
  targetDescription: string;
  controls: TactileQuestControl[];
  evaluatorKey: string;
  targetValue: number;
  tolerance: number;
  unit: string;
  hint: string;
  successInsight: string;
}

export interface MathNode {
  id: string;
  code: string;
  title: string;
  subtitle: string;
  realmId: RealmId;
  grades: string;
  strand: StrandId;
  dagCol: number;
  dagRow: number;
  orbitRadius: number;
  orbitAngle: number;
  orbitHeight: number;
  summary: string;
  bigQuestion: string;
  misconception: {
    myth: string;
    truth: string;
    proofExample: string;
  };
  approaches: ExplanatoryApproach[];
  scenarioWidget: RealWorldScenarioWidget;
  lab2d: {
    kind: Lab2DKind;
    title: string;
    instructions: string;
    discoveryPrompts: string[];
  };
  studio3d: {
    kind: Scene3DKind;
    title: string;
    instructions: string;
    defaultParams?: Record<string, number>;
  };
  tactileQuests: TactileQuestStage[];
}

export interface DependencyEdge {
  id: string;
  from: string;
  to: string;
  kind: 'prerequisite' | 'cross_bridge';
  relationship: string;
  bridgeExplanation: string;
}

export interface RealmMeta {
  id: RealmId;
  name: string;
  subtitle: string;
  grades: string;
  ageRange: string;
  piagetStage: string;
  description: string;
  accentHex: string;
  ringColor: string;
  badgeClass: string;
  glowClass: string;
  recommendedDepth: CognitiveDepth;
}

export interface StrandMeta {
  id: StrandId;
  name: string;
  shortName: string;
  colorHex: string;
  pillClass: string;
  description: string;
}

export interface ChallengeQuestion {
  id: string;
  nodeId: string;
  tier: 1 | 2 | 3;
  prompt: string;
  choices: string[];
  correctIndex: number;
  visualHint: string;
  explanation: string;
}

export type FractionTransferSkill = 'unit' | 'general';

export interface FractionTransferItemRecord {
  itemId: string;
  hintUsed: boolean;
  firstSubmission?: 'correct_unaided' | 'correct_assisted' | 'wrong';
  attemptCount: number;
  wrongCount: number;
  practiceCorrectCount: number;
  passedBeyond: boolean;
  earnedEvidence: boolean;
}

export interface GeneralFractionTransferTrackState {
  stage: 'explore' | 'guided' | 'transfer';
  guidedWrongCount: number;
  guidedCorrected: boolean;
  setIndex: number;
  currentItemIndex: number;
  setExhausted: boolean;
  practiceSeq: number;
  practiceItemId: string | null;
  activeItemId: string;
  currentItemHinted: boolean;
  currentItemWrongAttempted: boolean;
  transferVerified: boolean;
  evidenceItemId: string | null;
}

export interface FractionTransferState {
  activeTrack: FractionTransferSkill;
  trackSeq: number;
  stage: 'explore' | 'guided' | 'transfer';
  assistedPracticeCount: number;
  guidedWrongCount: number;
  guidedCorrected: boolean;
  setIndex: number;
  currentItemIndex: number;
  setExhausted: boolean;
  practiceSeq: number;
  practiceItemId: string | null;
  activeItemId: string;
  currentItemHinted: boolean;
  currentItemWrongAttempted: boolean;
  transferVerified: boolean;
  evidenceItemId: string | null;
  itemRecords: Record<string, FractionTransferItemRecord>;
  general: GeneralFractionTransferTrackState;
}

export interface NodeProgress {
  stars: 0 | 1 | 2 | 3;
  arcadeStars: 0 | 1 | 2 | 3;
  highScore: number;
  learnDone: boolean;
  lab2dDone: boolean;
  studio3dDone: boolean;
  questDone: boolean;
  solvedQuestIds: string[];
  fractionTransfer?: FractionTransferState;
}

export interface TopicAccessResult {
  unlocked: boolean;
  mastered: boolean;
  missingDirectPrereqIds: string[];
  nextActionablePrereqId: string | null;
}

export type WorldViewMode = '3d-cosmos' | '2d-map' | 'curriculum-grid';
export type ArenaDimension = 'learn' | 'lab2d' | 'studio3d' | 'challenge';

export interface SessionState {
  worldView: WorldViewMode;
  selectedNodeId: string;
  activeArenaNodeId: string | null;
  activeDimension: ArenaDimension;
  activeApproachKey: ExplanatoryApproach['key'];
  challengeSubMode: 'quest' | 'arcade';
  questStageIdx: number;
}
