import { Scene3DKind } from '../types/curriculum';

export const INTEGRATION_RULES = ['left', 'mid', 'right', 'trapezoid'] as const;
export type IntegrationRule = (typeof INTEGRATION_RULES)[number];

export const INTEGRATION_RULE_META: Record<
  IntegrationRule,
  { label: string; shortLabel: string; description: string }
> = {
  left: {
    label: 'Left Sum',
    shortLabel: 'Left',
    description: 'Samples f(x) at the left endpoint of each subinterval (underestimates when f is increasing).',
  },
  mid: {
    label: 'Midpoint Sum',
    shortLabel: 'Midpoint',
    description: 'Samples f(x) at the midpoint of each subinterval, balancing left and right curvature.',
  },
  right: {
    label: 'Right Sum',
    shortLabel: 'Right',
    description: 'Samples f(x) at the right endpoint of each subinterval (overestimates when f is increasing).',
  },
  trapezoid: {
    label: 'Trapezoid Rule',
    shortLabel: 'Trapezoid',
    description: 'Connects left and right endpoints with straight segments: (f(xᵢ) + f(xᵢ₊₁)) / 2 × Δx.',
  },
};

export const INTEGRATION_MODEL = {
  quadCoeff: 0.35,
  constTerm: 0.5,
  defaultLower: 0,
  defaultUpper: 3,
  minN: 2,
  maxN: 60,
  minB: 0,
  maxB: 4,
  questMaxB: 6,
  formulaText: 'f(x) = 0.35x² + 0.5',
  antiderivativeText: 'F(x) = (0.35/3)x³ + 0.5x',
  f(x: number): number {
    return 0.35 * x * x + 0.5;
  },
  antiderivative(x: number): number {
    return (0.35 * x * x * x) / 3 + 0.5 * x;
  },
  exactIntegral(b: number, a = 0): number {
    const val = this.antiderivative(b) - this.antiderivative(a);
    return Number(val.toFixed(6));
  },
  approximateIntegral(b: number, n: number, rule: IntegrationRule, a = 0): number {
    const steps = Math.max(1, Math.round(n));
    if (Math.abs(b - a) < 1e-9) return 0;
    const dx = (b - a) / steps;
    let sum = 0;
    for (let i = 0; i < steps; i++) {
      const x0 = a + i * dx;
      const x1 = a + (i + 1) * dx;
      if (rule === 'left') {
        sum += this.f(x0) * dx;
      } else if (rule === 'right') {
        sum += this.f(x1) * dx;
      } else if (rule === 'mid') {
        sum += this.f((x0 + x1) / 2) * dx;
      } else {
        sum += ((this.f(x0) + this.f(x1)) / 2) * dx;
      }
    }
    return Number(sum.toFixed(6));
  },
  exactSolidVolume(b = 3, sweepDeg = 360): number {
    // π ∫₀ᵇ (0.35x² + 0.5)² dx = π [ 0.1225/5 b⁵ + 0.35/3 b³ + 0.25 b ]
    const raw =
      Math.PI *
      ((0.1225 / 5) * Math.pow(b, 5) + (0.35 / 3) * Math.pow(b, 3) + 0.25 * b) *
      (sweepDeg / 360);
    return Number(raw.toFixed(4));
  },
  diskSolidVolume(b = 3, slices = 16, sweepDeg = 360): number {
    const count = Math.max(1, Math.round(slices));
    const dx = b / count;
    let vol = 0;
    for (let i = 0; i < count; i++) {
      const midX = (i + 0.5) * dx;
      const r = this.f(midX);
      vol += Math.PI * r * r * dx * (sweepDeg / 360);
    }
    return Number(vol.toFixed(4));
  },
};

function gcdInt(a: number, b: number): number {
  let x = Math.abs(Math.round(a));
  let y = Math.abs(Math.round(b));
  while (y !== 0) {
    const t = y;
    y = x % y;
    x = t;
  }
  return x || 1;
}

function lcmInt(a: number, b: number): number {
  const sa = Math.max(1, Math.round(Math.abs(a)));
  const sb = Math.max(1, Math.round(Math.abs(b)));
  return (sa * sb) / gcdInt(sa, sb);
}

export interface FractionLabEvaluation {
  lcm: number;
  eq1: number;
  eq2: number;
  sumNum: number;
  simplifiedSumNum: number;
  simplifiedSumDen: number;
  areEquivalent: boolean;
  comparisonSymbol: '=' | '>' | '<';
  val1: number;
  val2: number;
  tenthsValue: number;
  hundredthsValue: number;
  tenthsAsHundredths: number;
  decimalComparisonSymbol: '=' | '>' | '<';
  decimalDiffHundredths: number;
}

export const FRACTION_LAB_MODEL = {
  evaluate(
    n1: number,
    d1: number,
    n2: number,
    d2: number,
    tenths: number,
    hundredths: number
  ): FractionLabEvaluation {
    const safeD1 = Math.max(2, Math.round(d1));
    const safeD2 = Math.max(2, Math.round(d2));
    const safeN1 = Math.max(0, Math.min(safeD1, Math.round(n1)));
    const safeN2 = Math.max(0, Math.min(safeD2, Math.round(n2)));
    const safeTenths = Math.max(0, Math.min(10, Math.round(tenths)));
    const safeHundredths = Math.max(0, Math.min(100, Math.round(hundredths)));

    const lcm = (safeD1 * safeD2) / gcdInt(safeD1, safeD2);
    const eq1 = safeN1 * (lcm / safeD1);
    const eq2 = safeN2 * (lcm / safeD2);
    const sumNum = eq1 + eq2;
    const sumG = gcdInt(sumNum, lcm);
    const areEquivalent = safeN1 * safeD2 === safeN2 * safeD1;
    const comparisonSymbol: '=' | '>' | '<' = areEquivalent
      ? '='
      : safeN1 * safeD2 > safeN2 * safeD1
      ? '>'
      : '<';

    const tenthsAsHundredths = safeTenths * 10;
    const decimalComparisonSymbol: '=' | '>' | '<' =
      tenthsAsHundredths === safeHundredths
        ? '='
        : tenthsAsHundredths > safeHundredths
        ? '>'
        : '<';

    return {
      lcm,
      eq1,
      eq2,
      sumNum,
      simplifiedSumNum: sumNum / sumG,
      simplifiedSumDen: lcm / sumG,
      areEquivalent,
      comparisonSymbol,
      val1: safeN1 / safeD1,
      val2: safeN2 / safeD2,
      tenthsValue: safeTenths / 10,
      hundredthsValue: safeHundredths / 100,
      tenthsAsHundredths,
      decimalComparisonSymbol,
      decimalDiffHundredths: Math.abs(tenthsAsHundredths - safeHundredths),
    };
  },
  checkDiscovery(state: {
    n1: number;
    d1: number;
    n2: number;
    d2: number;
    tenths: number;
    hundredths: number;
  }): [boolean, boolean, boolean] {
    const { n1, d1, n2, d2, tenths, hundredths } = state;
    const eqHalfQuarter =
      (n1 === 1 && d1 === 2 && n2 === 2 && d2 === 4) ||
      (n1 === 2 && d1 === 4 && n2 === 1 && d2 === 2);
    const sumTwelfths =
      (n1 === 1 && d1 === 3 && n2 === 1 && d2 === 4) ||
      (n1 === 1 && d1 === 4 && n2 === 1 && d2 === 3);
    const decimalCompare = tenths === 4 && hundredths === 35;
    return [eqHalfQuarter, sumTwelfths, decimalCompare];
  },
};

export interface UnitFractionQuestion {
  id: string;
  contextBadge: string;
  prompt: string;
  choices: [string, string, string];
  correctIndex: 0 | 1 | 2;
  guidanceText: string;
  successText: string;
}

export const GUIDED_UNIT_FRACTION_ITEM: UnitFractionQuestion = {
  id: 'guided-ribbon-4-6',
  contextBadge: 'Artisan Ribbon Bench',
  prompt: 'Two 1-meter silk ribbons are each shared equally: Blue Ribbon cut = 1/4 m vs. Coral Ribbon cut = 1/6 m. Which piece is longer?',
  choices: ['1/4 meter is longer than 1/6 meter', '1/6 meter is longer than 1/4 meter', 'Both pieces have the exact same length'],
  correctIndex: 0,
  guidanceText: 'Think about cutting the same 1-meter ribbon: sharing among 6 equal pieces makes each cut smaller than sharing among 4 equal pieces, so 1/4 m > 1/6 m.',
  successText: '1/4 m > 1/6 m! Fewer equal cuts of the same whole leave each piece larger.',
};

export const FRACTION_TRANSFER_ITEMS: UnitFractionQuestion[] = [
  {
    id: 'transfer-trail-canteen-8-5',
    contextBadge: 'Mountain Trail Canteens',
    prompt: 'Two identical 1-liter trail flasks are poured as single unit servings: Amber Flask = 1/8 L vs. Teal Flask = 1/5 L. Which serving holds more water?',
    choices: ['1/8 L holds more than 1/5 L', '1/5 L holds more than 1/8 L', '1/8 L and 1/5 L hold the same amount'],
    correctIndex: 1,
    guidanceText: 'Both flasks start from 1 whole liter. Splitting 1 L into 5 equal parts produces larger servings than splitting 1 L into 8 equal parts, so 1/5 L > 1/8 L.',
    successText: '1/5 L > 1/8 L! A smaller denominator means fewer splits of the whole liter.',
  },
  {
    id: 'transfer-greenhouse-glass-3-7',
    contextBadge: 'Greenhouse Roof Frames',
    prompt: 'Two matching 1-meter glass skylight frames are divided into equal panes: Panel A uses 1/3 frame vs. Panel B uses 1/7 frame. Which pane is wider?',
    choices: ['1/3 frame is wider than 1/7 frame', '1/7 frame is wider than 1/3 frame', 'Both panes are equally wide'],
    correctIndex: 0,
    guidanceText: 'Dividing a 1-meter frame into 3 equal panes gives wider glass sections than dividing the same frame into 7 equal panes, so 1/3 > 1/7.',
    successText: '1/3 > 1/7! Dividing into 3 equal shares keeps each pane wider than dividing into 7.',
  },
  {
    id: 'transfer-cedar-garden-9-5',
    contextBadge: 'Cedar Herb Planters',
    prompt: 'Two equal 1-meter garden boxes are partitioned by wooden slats: Box A section = 1/9 planter vs. Box B section = 1/5 planter. Which herb slot is larger?',
    choices: ['1/9 planter is larger than 1/5 planter', '1/5 planter is larger than 1/9 planter', '1/9 planter and 1/5 planter are equal'],
    correctIndex: 1,
    guidanceText: 'Nine equal stalls squeeze the same planter tighter than five equal stalls, so 1/5 planter > 1/9 planter.',
    successText: '1/5 > 1/9! With equal numerators of 1, the smaller denominator gives the larger share.',
  },
  {
    id: 'transfer-kiln-clay-7-10',
    contextBadge: 'Pottery Studio Clay Blocks',
    prompt: 'Two equal 1-kilogram clay loaves are sliced evenly: Batch A slice = 1/7 kg vs. Batch B slice = 1/10 kg. Which slice is heavier?',
    choices: ['1/7 kg is heavier than 1/10 kg', '1/10 kg is heavier than 1/7 kg', 'Both clay slices have equal mass'],
    correctIndex: 0,
    guidanceText: 'Cutting a 1-kg loaf into 7 equal chunks leaves heavier portions than cutting it into 10 equal chunks, so 1/7 kg > 1/10 kg.',
    successText: '1/7 kg > 1/10 kg! Seven equal shares of 1 kg outweigh ten equal shares.',
  },
];

export const FRACTION_TRANSFER_SET_2_ITEMS: UnitFractionQuestion[] = [
  {
    id: 'transfer-solar-mirror-12-2',
    contextBadge: 'Solar Observatory Mirrors',
    prompt: 'Two matching circular telescope mirror arcs are polished in sectors: West Sector = 1/12 mirror vs. East Sector = 1/2 mirror. Which sector covers more mirror?',
    choices: ['1/12 mirror covers more than 1/2 mirror', '1/2 mirror covers more than 1/12 mirror', 'Both sectors cover the exact same area'],
    correctIndex: 1,
    guidanceText: 'Splitting a whole mirror into 2 halves gives much larger sectors than splitting the same mirror into 12 narrow slices, so 1/2 > 1/12.',
    successText: '1/2 > 1/12! Dividing a whole into 2 equal parts keeps each share far larger than dividing into 12.',
  },
  {
    id: 'transfer-botanical-tray-11-15',
    contextBadge: 'Botanical Seed Trays',
    prompt: 'Two identical 1-meter seed flats are divided into equal planting lanes: Tray A lane = 1/11 tray vs. Tray B lane = 1/15 tray. Which planting lane is wider?',
    choices: ['1/11 tray is wider than 1/15 tray', '1/15 tray is wider than 1/11 tray', 'Both planting lanes have the exact same width'],
    correctIndex: 0,
    guidanceText: 'Sharing the same tray width across 11 lanes leaves more room per lane than squeezing 15 equal lanes into it, so 1/11 > 1/15.',
    successText: '1/11 > 1/15! Fewer equal partitions of the same seed tray make every single lane wider.',
  },
  {
    id: 'transfer-acoustic-beam-16-12',
    contextBadge: 'Acoustic Timber Studio',
    prompt: 'Two identical 1-meter cedar tone bars are notched into equal resonators: Rack A piece = 1/16 bar vs. Rack B piece = 1/12 bar. Which piece is longer?',
    choices: ['1/16 bar is longer than 1/12 bar', '1/12 bar is longer than 1/16 bar', 'Both cedar pieces have the exact same length'],
    correctIndex: 1,
    guidanceText: 'Cutting a 1-meter bar into 12 equal lengths leaves longer pieces than cutting the same bar into 16 equal lengths, so 1/12 > 1/16.',
    successText: '1/12 > 1/16! Twelve equal cuts of the whole leave longer pieces than sixteen cuts.',
  },
  {
    id: 'transfer-marine-tank-14-20',
    contextBadge: 'Marine Research Tanks',
    prompt: 'Two equal 1-kiloliter reef reservoirs are piped to sampling chambers: Chamber A receives 1/14 kL vs. Chamber B receives 1/20 kL. Which chamber receives more water?',
    choices: ['1/14 kL holds more than 1/20 kL', '1/20 kL holds more than 1/14 kL', 'Both chambers hold the exact same volume'],
    correctIndex: 0,
    guidanceText: 'Dividing 1 kL evenly among 14 chambers sends a bigger portion to each chamber than dividing among 20 chambers, so 1/14 kL > 1/20 kL.',
    successText: '1/14 kL > 1/20 kL! With numerator 1, the smaller denominator gives the larger volume.',
  },
];

const GENERATED_TRANSFER_CONTEXTS = [
  { badge: 'Glacier Core Samples', noun: '1-meter ice core', unit: 'm', measureAdj: 'longer' },
  { badge: 'Wind Tunnel Wing Spars', noun: '1-meter test spar', unit: 'm', measureAdj: 'longer' },
  { badge: 'Telescope Lens Blanks', noun: '1-kilogram optical disk', unit: 'kg', measureAdj: 'heavier' },
  { badge: 'Artisan Sourdough Loaves', noun: '1-kilogram sourdough loaf', unit: 'kg', measureAdj: 'heavier' },
  { badge: 'Hydroponic Nutrient Channels', noun: '1-liter nutrient flask', unit: 'L', measureAdj: 'larger' },
  { badge: 'Ceramic Tile Kilns', noun: '1-meter tile strip', unit: 'm', measureAdj: 'wider' },
  { badge: 'Suspension Bridge Cables', noun: '1-meter steel strand', unit: 'm', measureAdj: 'longer' },
  { badge: 'Observatory Dome Sectors', noun: '1-turn dome arc', unit: 'turn', measureAdj: 'wider' },
  { badge: 'Robotics Torque Gears', noun: '1-kilogram alloy rod', unit: 'kg', measureAdj: 'heavier' },
  { badge: 'Origami Paper Sheets', noun: '1-meter folio sheet', unit: 'm', measureAdj: 'wider' },
  { badge: 'Weather Balloon Panels', noun: '1-meter ripstop panel', unit: 'm', measureAdj: 'wider' },
  { badge: 'Luthier Violin Woods', noun: '1-meter spruce board', unit: 'm', measureAdj: 'longer' },
] as const;

export function getFractionTransferSet(setIndex: number): UnitFractionQuestion[] {
  const safeSet = Number.isFinite(setIndex) && setIndex > 0 ? Math.floor(setIndex) : 0;
  if (safeSet === 0) return FRACTION_TRANSFER_ITEMS;
  if (safeSet === 1) return FRACTION_TRANSFER_SET_2_ITEMS;

  const items: UnitFractionQuestion[] = [];
  for (let slotIdx = 0; slotIdx < 4; slotIdx++) {
    const globalIdx = (safeSet - 2) * 4 + slotIdx;
    const smallerDen = 8 + globalIdx * 2;
    const largerDen = smallerDen + 5 + (globalIdx % 3) * 2;
    const evenTurn = (safeSet + slotIdx) % 2 === 0;
    const dA = evenTurn ? largerDen : smallerDen;
    const dB = evenTurn ? smallerDen : largerDen;
    const correctIndex: 0 | 1 = evenTurn ? 1 : 0;
    const greaterDen = smallerDen;
    const lesserDen = largerDen;
    const tmpl = GENERATED_TRANSFER_CONTEXTS[globalIdx % GENERATED_TRANSFER_CONTEXTS.length];
    const seriesNum = Math.floor(globalIdx / GENERATED_TRANSFER_CONTEXTS.length) + 1;
    const contextBadge = seriesNum > 1 ? `${tmpl.badge} • Series ${seriesNum}` : tmpl.badge;

    items.push({
      id: `transfer-gen-s${safeSet}-i${slotIdx}-${dA}-${dB}`,
      contextBadge,
      prompt: `Two identical ${tmpl.noun}s are partitioned equally: Sample A = 1/${dA} ${tmpl.unit} vs. Sample B = 1/${dB} ${tmpl.unit}. Which share is ${tmpl.measureAdj}?`,
      choices: [
        `1/${dA} ${tmpl.unit} is ${tmpl.measureAdj} than 1/${dB} ${tmpl.unit}`,
        `1/${dB} ${tmpl.unit} is ${tmpl.measureAdj} than 1/${dA} ${tmpl.unit}`,
        `Both equal portions have the exact same size`,
      ],
      correctIndex,
      guidanceText: `Both portions start from the same ${tmpl.noun}. Sharing into ${greaterDen} equal parts leaves a ${tmpl.measureAdj} share than sharing into ${lesserDen} equal parts, so 1/${greaterDen} ${tmpl.unit} > 1/${lesserDen} ${tmpl.unit}.`,
      successText: `1/${greaterDen} ${tmpl.unit} > 1/${lesserDen} ${tmpl.unit}! Fewer equal divisions of the same whole leave each unit share ${tmpl.measureAdj}.`,
    });
  }
  return items;
}

export function isUnitFractionItemId(itemId: string): boolean {
  return itemId.startsWith('transfer-');
}

export function isGeneralFractionItemId(itemId: string): boolean {
  return itemId.startsWith('general-');
}

export interface GeneralFractionQuestion extends UnitFractionQuestion {
  skill: 'general';
  leftNum: number;
  leftDen: number;
  rightNum: number;
  rightDen: number;
  unit: string;
  wholeLabel: string;
  exactRelation: '>' | '<' | '=';
  pairKey: string;
  wrongChoiceExplanations: [string, string, string];
}

export function buildGeneralFractionQuestion(cfg: {
  id: string;
  contextBadge: string;
  wholeLabel: string;
  leftLabel: string;
  rightLabel: string;
  leftNum: number;
  leftDen: number;
  rightNum: number;
  rightDen: number;
  unit: string;
  promptVerb?: string;
}): GeneralFractionQuestion {
  const {
    id,
    contextBadge,
    wholeLabel,
    leftLabel,
    rightLabel,
    leftNum,
    leftDen,
    rightNum,
    rightDen,
    unit,
    promptVerb = 'measured against the same whole',
  } = cfg;

  const lhs = leftNum * rightDen;
  const rhs = rightNum * leftDen;
  const exactRelation: '>' | '<' | '=' = lhs > rhs ? '>' : lhs < rhs ? '<' : '=';
  const correctIndex: 0 | 1 | 2 = exactRelation === '>' ? 0 : exactRelation === '<' ? 1 : 2;

  const commonDen = lcmInt(leftDen, rightDen);
  const eqLeft = leftNum * (commonDen / leftDen);
  const eqRight = rightNum * (commonDen / rightDen);

  const fL = `${leftNum}/${leftDen}`;
  const fR = `${rightNum}/${rightDen}`;
  const pairKey = [fL, fR].sort().join('|');

  const partitionText = `Splitting the same ${wholeLabel} into ${commonDen} equal parts gives ${fL} = ${eqLeft}/${commonDen} and ${fR} = ${eqRight}/${commonDen}`;
  const denomTrapNote =
    leftDen < rightDen && exactRelation === '<'
      ? ` Notice that ${leftDen} < ${rightDen} does NOT mean ${fL} is larger when numerators differ (${leftNum} vs ${rightNum}).`
      : rightDen < leftDen && exactRelation === '>'
        ? ` Notice that ${rightDen} < ${leftDen} does NOT mean ${fR} is larger when numerators differ (${rightNum} vs ${leftNum}).`
        : '';

  const exactStatement = `${fL} ${unit} ${exactRelation} ${fR} ${unit}`;
  const successText =
    exactRelation === '='
      ? `${exactStatement}! Partitioning the same ${wholeLabel} into ${commonDen} equal parts shows both equal ${eqLeft}/${commonDen}.`
      : `${exactStatement}! ${partitionText}, so ${eqLeft}/${commonDen} ${exactRelation} ${eqRight}/${commonDen}.`;

  const wrongChoiceExplanations: [string, string, string] = [
    exactRelation === '>'
      ? successText
      : `${fL} is not greater than ${fR}.${denomTrapNote} ${partitionText}, so ${exactStatement}.`,
    exactRelation === '<'
      ? successText
      : `${fL} is not less than ${fR}.${denomTrapNote} ${partitionText}, so ${exactStatement}.`,
    exactRelation === '='
      ? successText
      : `${fL} and ${fR} do not cover the same amount of the ${wholeLabel}. ${partitionText}, giving ${eqLeft}/${commonDen} vs ${eqRight}/${commonDen}, so ${exactStatement}.`,
  ];

  const unitSuffix = unit ? ` ${unit}` : '';
  return {
    id,
    skill: 'general',
    contextBadge,
    leftNum,
    leftDen,
    rightNum,
    rightDen,
    unit,
    wholeLabel,
    exactRelation,
    pairKey,
    prompt: `Two identical ${wholeLabel}s are ${promptVerb}: ${leftLabel} uses ${fL}${unitSuffix} vs. ${rightLabel} uses ${fR}${unitSuffix}. How do these two fractions compare?`,
    choices: [
      `${fL}${unitSuffix} > ${fR}${unitSuffix} (${fL} is greater than ${fR})`,
      `${fL}${unitSuffix} < ${fR}${unitSuffix} (${fL} is less than ${fR})`,
      `${fL}${unitSuffix} = ${fR}${unitSuffix} (${fL} is equal to ${fR})`,
    ],
    correctIndex,
    guidanceText: `Compare on equal ${wholeLabel}s using a shared partition of ${commonDen} equal parts: rewrite ${fL} and ${fR} with denominator ${commonDen} rather than comparing denominators or numerators alone.`,
    wrongChoiceExplanations,
    successText,
  };
}

export const GUIDED_GENERAL_FRACTION_ITEM: GeneralFractionQuestion =
  buildGeneralFractionQuestion({
    id: 'guided-general-tart-2_3-lt-5_6',
    contextBadge: 'Artisan Fruit Tarts',
    wholeLabel: '1-pan rectangular fruit tart',
    leftLabel: 'Berry Tart tray',
    rightLabel: 'Peach Tart tray',
    leftNum: 2,
    leftDen: 3,
    rightNum: 5,
    rightDen: 6,
    unit: 'tart',
    promptVerb: 'sliced evenly across the same-sized pan',
  });

export const GENERAL_FRACTION_TRANSFER_ITEMS: GeneralFractionQuestion[] = [
  buildGeneralFractionQuestion({
    id: 'general-mosaic-2_3-gt-3_5',
    contextBadge: 'Botanical Mosaic Walkways',
    wholeLabel: '1-meter walkway slab',
    leftLabel: 'Slate Border',
    rightLabel: 'Terracotta Border',
    leftNum: 2,
    leftDen: 3,
    rightNum: 3,
    rightDen: 5,
    unit: 'm',
    promptVerb: 'laid across the same 1-meter span',
  }),
  buildGeneralFractionQuestion({
    id: 'general-skylight-3_4-eq-6_8',
    contextBadge: 'Greenhouse Skylight Panels',
    wholeLabel: '1-square-meter skylight frame',
    leftLabel: 'East Bay',
    rightLabel: 'West Bay',
    leftNum: 3,
    leftDen: 4,
    rightNum: 6,
    rightDen: 8,
    unit: 'panel',
    promptVerb: 'glazed across the same-sized frame',
  }),
  buildGeneralFractionQuestion({
    id: 'general-cider-2_5-lt-5_8',
    contextBadge: 'Orchard Cider Casks',
    wholeLabel: '1-liter cider cask',
    leftLabel: 'Amber Cask',
    rightLabel: 'Spiced Cask',
    leftNum: 2,
    leftDen: 5,
    rightNum: 5,
    rightDen: 8,
    unit: 'L',
    promptVerb: 'filled in identical 1-liter casks',
  }),
  buildGeneralFractionQuestion({
    id: 'general-beam-3_5-lt-2_3',
    contextBadge: 'Timber Boatyard Beams',
    wholeLabel: '1-meter cedar hull beam',
    leftLabel: 'Port Beam',
    rightLabel: 'Starboard Beam',
    leftNum: 3,
    leftDen: 5,
    rightNum: 2,
    rightDen: 3,
    unit: 'm',
    promptVerb: 'planed along identical 1-meter timbers',
  }),
];

export const GENERAL_FRACTION_SET_2_ITEMS: GeneralFractionQuestion[] = [
  buildGeneralFractionQuestion({
    id: 'general-tapestry-3_4-lt-4_5',
    contextBadge: 'Loom Tapestry Strips',
    wholeLabel: '1-meter linen warp',
    leftLabel: 'Indigo Strip',
    rightLabel: 'Saffron Strip',
    leftNum: 3,
    leftDen: 4,
    rightNum: 4,
    rightDen: 5,
    unit: 'm',
    promptVerb: 'woven along the same 1-meter warp width',
  }),
  buildGeneralFractionQuestion({
    id: 'general-ceramic-2_3-eq-6_9',
    contextBadge: 'Ceramic Glaze Slabs',
    wholeLabel: '1-kilogram clay slab',
    leftLabel: 'Cobalt Slab',
    rightLabel: 'Sage Slab',
    leftNum: 2,
    leftDen: 3,
    rightNum: 6,
    rightDen: 9,
    unit: 'slab',
    promptVerb: 'pressed to the same 1-kg thickness',
  }),
  buildGeneralFractionQuestion({
    id: 'general-solar-5_8-gt-3_5',
    contextBadge: 'Solar Wing Arrays',
    wholeLabel: '1-meter solar wing',
    leftLabel: 'North Wing',
    rightLabel: 'South Wing',
    leftNum: 5,
    leftDen: 8,
    rightNum: 3,
    rightDen: 5,
    unit: 'wing',
    promptVerb: 'mounted across identical 1-meter wing spans',
  }),
  buildGeneralFractionQuestion({
    id: 'general-alpine-5_6-gt-7_9',
    contextBadge: 'Alpine Provision Packs',
    wholeLabel: '1-kilogram trail tin',
    leftLabel: 'Summit Pack',
    rightLabel: 'Ridge Pack',
    leftNum: 5,
    leftDen: 6,
    rightNum: 7,
    rightDen: 9,
    unit: 'kg',
    promptVerb: 'packed inside matching 1-kilogram tins',
  }),
];

const GENERATED_GENERAL_CONTEXTS = [
  { badge: 'Harbor Signal Pennants', wholeLabel: '1-meter canvas pennant', unit: 'm' },
  { badge: 'Architectural Stained Glass', wholeLabel: '1-square-meter transom window', unit: 'window' },
  { badge: 'Copper Apothecary Vials', wholeLabel: '1-liter copper measure', unit: 'L' },
  { badge: 'Cartography Scale Bars', wholeLabel: '1-meter brass rule', unit: 'm' },
  { badge: 'Botanical Nectar Jars', wholeLabel: '1-liter glass jar', unit: 'L' },
  { badge: 'Master Luthier Ribs', wholeLabel: '1-meter maple rib', unit: 'm' },
] as const;

export function getGeneralFractionTransferSet(setIndex: number): GeneralFractionQuestion[] {
  const safeSet = Number.isFinite(setIndex) && setIndex > 0 ? Math.floor(setIndex) : 0;
  if (safeSet === 0) return GENERAL_FRACTION_TRANSFER_ITEMS;
  if (safeSet === 1) return GENERAL_FRACTION_SET_2_ITEMS;

  const k = 2 + (safeSet - 2) * 2;
  const specPairs: Array<[number, number, number, number]> = [
    [k, 2 * k + 1, k + 2, 2 * k + 3], // < where left denominator < right denominator
    [2 * k - 1, 2 * k + 1, 2 * (2 * k - 1), 2 * (2 * k + 1)], // exact equivalence
    [k + 3, 2 * (k + 1) + 3, k + 1, 2 * (k + 1) + 1], // > where left denominator > right denominator
    [2 * k + 2, 2 * k + 3, 2 * k + 3, 2 * k + 5], // (m - 1)/m > m/(m + 2) for m >= 7
  ];

  return specPairs.map(([n1, d1, n2, d2], slotIdx) => {
    const globalIdx = (safeSet - 2) * 4 + slotIdx;
    const tmpl = GENERATED_GENERAL_CONTEXTS[globalIdx % GENERATED_GENERAL_CONTEXTS.length];
    const seriesNum = Math.floor(globalIdx / GENERATED_GENERAL_CONTEXTS.length) + 1;
    const contextBadge = seriesNum > 1 ? `${tmpl.badge} • Series ${seriesNum}` : tmpl.badge;
    return buildGeneralFractionQuestion({
      id: `general-gen-s${safeSet}-i${slotIdx}-${n1}_${d1}-${n2}_${d2}`,
      contextBadge,
      wholeLabel: tmpl.wholeLabel,
      leftLabel: 'Sample A',
      rightLabel: 'Sample B',
      leftNum: n1,
      leftDen: d1,
      rightNum: n2,
      rightDen: d2,
      unit: tmpl.unit,
    });
  });
}

export function getGeneralFractionItemById(itemId: string): GeneralFractionQuestion | null {
  const staticFound =
    GENERAL_FRACTION_TRANSFER_ITEMS.find((it) => it.id === itemId) ??
    GENERAL_FRACTION_SET_2_ITEMS.find((it) => it.id === itemId);
  if (staticFound) return staticFound;

  const match = /^general-gen-s(\d+)-i([0-3])-\d+_\d+-\d+_\d+$/.exec(itemId);
  if (!match) return null;
  const setIdx = Number(match[1]);
  const slotIdx = Number(match[2]);
  if (setIdx < 2) return null;
  const item = getGeneralFractionTransferSet(setIdx)[slotIdx];
  return item && item.id === itemId ? item : null;
}

export function getFractionTransferItemById(
  itemId: string
): UnitFractionQuestion | GeneralFractionQuestion | null {
  if (isGeneralFractionItemId(itemId)) {
    return getGeneralFractionItemById(itemId);
  }
  const staticFound =
    FRACTION_TRANSFER_ITEMS.find((it) => it.id === itemId) ??
    FRACTION_TRANSFER_SET_2_ITEMS.find((it) => it.id === itemId);
  if (staticFound) return staticFound;

  const match = /^transfer-gen-s(\d+)-i([0-3])-\d+-\d+$/.exec(itemId);
  if (!match) return null;
  const setIdx = Number(match[1]);
  const slotIdx = Number(match[2]);
  if (setIdx < 2) return null;
  const item = getFractionTransferSet(setIdx)[slotIdx];
  return item && item.id === itemId ? item : null;
}

export interface QuestCalibrationFeedback {
  absError: number;
  relativeErrorPct: number | null;
  withinTolerance: boolean;
  isExact: boolean;
  errorLabel: string;
  detailLabel: string;
  gaugeFillPct: number;
}

function formatCleanNum(n: number): string {
  return Number(n.toFixed(4)).toString();
}

export function evaluateQuestCalibration(
  currentOutput: number,
  targetValue: number,
  tolerance: number,
  unit: string,
  zeroTargetReferenceScale = 10
): QuestCalibrationFeedback {
  const rawAbsError = Math.abs(currentOutput - targetValue);
  const isExact = rawAbsError < 1e-9;
  const absError = isExact ? 0 : Number(rawAbsError.toFixed(6));
  const withinTolerance = rawAbsError <= tolerance + 1e-9;
  const unitSuffix = unit.trim() ? ` ${unit.trim()}` : '';

  if (Math.abs(targetValue) > 1e-9) {
    const rawRelPct = isExact ? 0 : (rawAbsError / Math.abs(targetValue)) * 100;
    const relativeErrorPct = isExact ? 0 : Number(rawRelPct.toFixed(4));
    const relText = isExact
      ? '0%'
      : rawRelPct < 0.05
        ? '<0.1%'
        : `${rawRelPct.toFixed(1)}%`;
    const errorLabel = `${relText} relative error`;
    const detailLabel = isExact
      ? `Exact match (0${unitSuffix} error)`
      : `Absolute error: ${formatCleanNum(absError)}${unitSuffix}${
          tolerance > 0 ? ` (tolerance ±${formatCleanNum(tolerance)}${unitSuffix})` : ''
        }`;
    const gaugeFillPct = isExact
      ? 100
      : Math.max(0, Math.min(100, Math.round(100 - rawRelPct)));
    return {
      absError,
      relativeErrorPct,
      withinTolerance,
      isExact,
      errorLabel,
      detailLabel,
      gaugeFillPct,
    };
  }

  const safeScale = Math.max(
    1e-6,
    Number.isFinite(zeroTargetReferenceScale) && zeroTargetReferenceScale > 0
      ? zeroTargetReferenceScale
      : Math.max(absError, 1)
  );
  const errorLabel = `${formatCleanNum(absError)}${unitSuffix} absolute error`;
  const detailLabel = isExact
    ? `Exact match (0${unitSuffix})`
    : tolerance > 0
      ? `Pass tolerance: ±${formatCleanNum(tolerance)}${unitSuffix}`
      : `Target: 0${unitSuffix} exact`;
  const gaugeFillPct = isExact
    ? 100
    : Math.max(0, Math.min(100, Math.round((1 - absError / safeScale) * 100)));

  return {
    absError,
    relativeErrorPct: null,
    withinTolerance,
    isExact,
    errorLabel,
    detailLabel,
    gaugeFillPct,
  };
}

export interface Scene3DStateDescription {
  headline: string;
  details: string;
  mathSummary: string;
}

export function describe3DSceneState(
  kind: Scene3DKind,
  params: Record<string, number>,
  explode = 0
): Scene3DStateDescription {
  switch (kind) {
    case 'base10-blocks': {
      const val = Math.max(1, Math.round(params.value ?? 146));
      const h = Math.floor(val / 100);
      const t = Math.floor((val % 100) / 10);
      const o = val % 10;
      return {
        headline: `Value = ${val}`,
        details: `${h} hundred-flat(s), ${t} ten-rod(s), ${o} unit cube(s)`,
        mathSummary: `${val} = ${h * 100} + ${t * 10} + ${o} (Explode separation: ${explode}%)`,
      };
    }
    case 'polyhedra-volume': {
      const l = Math.round(params.l ?? 4);
      const w = Math.round(params.w ?? 3);
      const h = Math.round(params.h ?? 3);
      const vol = l * w * h;
      const sa = 2 * (l * w + w * h + l * h);
      return {
        headline: `${l} × ${w} × ${h} Rectangular Prism`,
        details: `Base layer = ${l * w} cubes, stacked ${h} layers high`,
        mathSummary: `Volume = ${vol} cubic units • Surface Area = ${sa} sq units`,
      };
    }
    case 'fraction-cake-3d': {
      const den = Math.max(2, Math.round(params.den ?? 8));
      const num = Math.max(1, Math.min(den, Math.round(params.num ?? 3)));
      const pct = ((num / den) * 100).toFixed(1);
      return {
        headline: `Fraction = ${num}/${den}`,
        details: `${num} highlighted wedge(s) out of ${den} equal slices`,
        mathSummary: `${num}/${den} = ${(num / den).toFixed(3)} = ${pct}% of cylinder volume`,
      };
    }
    case 'algebra-tiles-3d': {
      const a = params.a ?? 3.5;
      const b = Math.round(params.b ?? 2);
      return {
        headline: `${b}x² + x + 1 at x = ${a}`,
        details: `${b} square x² slab(s) + 1 linear x-rod + 1 unit cube`,
        mathSummary: `Value at x=${a}: ${(b * a * a + a + 1).toFixed(2)}`,
      };
    }
    case 'terrain-coords-3d': {
      const x = params.x ?? 3;
      const y = params.y ?? 2;
      const z = params.z ?? 2;
      const dist = Math.sqrt(x * x + y * y + z * z);
      return {
        headline: `Point (${x}, ${y}, ${z})`,
        details: `Y = ${y >= 0 ? `+${y} above` : `${y} below`} sea-level plane`,
        mathSummary: `Origin distance √(${x}² + ${y}² + ${z}²) = ${dist.toFixed(2)}`,
      };
    }
    case 'pythagoras-3d-prisms': {
      const a = params.a ?? 3;
      const b = params.b ?? 4;
      const c2 = a * a + b * b;
      return {
        headline: `a = ${a}, b = ${b}, c = ${Math.sqrt(c2).toFixed(2)}`,
        details: `Square prisms of area a² = ${a * a} and b² = ${b * b} match c² = ${c2}`,
        mathSummary: `${a}² + ${b}² = ${c2} = (${Math.sqrt(c2).toFixed(2)})²`,
      };
    }
    case 'galton-3d-bell': {
      const p = (params.p ?? 50) / 100;
      const n = Math.round(params.n ?? 10);
      return {
        headline: `Binomial B(n=${n}, p=${p.toFixed(2)})`,
        details: `${n + 1} probability columns across k = 0..${n} successes`,
        mathSummary: `Expected mean μ = n·p = ${(n * p).toFixed(2)}`,
      };
    }
    case 'conic-sections-3d': {
      const tilt = params.tilt ?? 25;
      const offset = params.offset ?? 1.2;
      const conic =
        tilt === 0
          ? 'Circle'
          : tilt < 45
          ? 'Ellipse'
          : Math.abs(tilt - 45) < 0.5
          ? 'Parabola'
          : 'Hyperbola';
      return {
        headline: `Conic Section: ${conic}`,
        details: `Cutting plane tilt = ${tilt}° (cone wall slant = 45°), height = ${offset}`,
        mathSummary: `${conic} cross-section (${tilt < 45 ? 'tilt < 45°' : tilt === 45 ? 'tilt = 45°' : 'tilt > 45°'})`,
      };
    }
    case 'phasor-helix-3d': {
      const freq = params.freq ?? 2;
      const amp = params.amp ?? 1.5;
      return {
        headline: `Helix: r = ${amp.toFixed(1)}, ω = ${freq}`,
        details: `Projects sin(${freq}t) on side wall and cos(${freq}t) on floor`,
        mathSummary: `(${amp.toFixed(1)} cos(${freq}t), ${amp.toFixed(1)} sin(${freq}t), t) — Period = ${(
          (2 * Math.PI) /
          freq
        ).toFixed(2)}`,
      };
    }
    case 'matrix-cube-3d': {
      const preset = Math.round(params.preset ?? 0);
      const t = (params.t ?? 100) / 100;
      const names = ['Non-Uniform Scale', 'Horizontal Shear', 'Y-Axis Rotation', 'Planar Collapse'];
      const detVal =
        preset === 0
          ? (1 + 0.9 * t) * (1 - 0.3 * t) * (1 + 0.4 * t)
          : preset === 1 || preset === 2
          ? 1
          : Math.max(0.04, 1 - 0.96 * t);
      return {
        headline: `${names[preset] ?? 'Transform'} (t = ${Math.round(t * 100)}%)`,
        details: `Interpolates identity cube smoothly toward target 3×3 matrix`,
        mathSummary: `Volume scaling factor |det(M)| = ${detVal.toFixed(2)}`,
      };
    }
    case 'calculus-3d-surface-revolution':
    default: {
      const mode = Math.round(params.mode ?? 0);
      const slices = Math.round(params.slices ?? 16);
      const sweep = Math.round(params.sweep ?? 280);
      if (mode === 1) {
        return {
          headline: '3D Convex Bowl z = 0.15(x² + z²)',
          details: 'Gradient descent ball rolls opposite ∇z toward global minimum (0, 0)',
          mathSummary: 'Global minimum at (0, 0) where ∂z/∂x = 0 and ∂z/∂z = 0',
        };
      }
      const diskVol = INTEGRATION_MODEL.diskSolidVolume(3, slices, sweep);
      const exactVol = INTEGRATION_MODEL.exactSolidVolume(3, sweep);
      const exactFormula =
        sweep === 360
          ? `(360/360)·π∫₀³ f(x)² dx = π∫₀³ f(x)² dx = ${exactVol.toFixed(2)}`
          : `(${sweep}/360)·π∫₀³ f(x)² dx = ${exactVol.toFixed(2)}`;
      return {
        headline: `Solid of Revolution: ${INTEGRATION_MODEL.formulaText} (θ = ${sweep}°)`,
        details: `${slices} cylindrical disks swept θ = ${sweep}° (${sweep}/360 turn) around X-axis over [0, 3]`,
        mathSummary: `Disk Volume ≈ ${diskVol.toFixed(2)} • Exact V(${sweep}°) = ${exactFormula}`,
      };
    }
  }
}
