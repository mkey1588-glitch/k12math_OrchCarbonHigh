import { RealmId, RealmMeta, StrandId, StrandMeta } from '../types/curriculum';

export const REALMS: Record<RealmId, RealmMeta> = {
  k2: {
    id: 'k2',
    name: 'Dawn Grove',
    subtitle: 'Concrete Explorers',
    grades: 'Grades K–2',
    ageRange: 'Ages 5–8',
    piagetStage: 'Preoperational → Concrete Operational',
    description:
      'Hands-on counting bundles, stepping-stone number bonds, tactile 2D/3D shapes, and lantern bar charts rooted in everyday play.',
    accentHex: '#10b981',
    ringColor: '#34d399',
    badgeClass: 'bg-emerald-500/15 text-emerald-300 border-emerald-400/30',
    glowClass: 'shadow-[0_0_24px_rgba(16,185,129,0.28)]',
    recommendedDepth: 'sprout',
  },
  g35: {
    id: 'g35',
    name: 'Artisan Archipelago',
    subtitle: 'Visual Builders',
    grades: 'Grades 3–5',
    ageRange: 'Ages 8–11',
    piagetStage: 'Concrete Operational',
    description:
      'Rectangular tile arrays, sliced pizza fractions, unit-cube cargo ships, and prime cicada gears turning arithmetic into visible structures.',
    accentHex: '#f59e0b',
    ringColor: '#fbbf24',
    badgeClass: 'bg-amber-500/15 text-amber-300 border-amber-400/30',
    glowClass: 'shadow-[0_0_24px_rgba(245,158,11,0.28)]',
    recommendedDepth: 'builder',
  },
  g68: {
    id: 'g68',
    name: 'Mechanist Citadel',
    subtitle: 'Relational Architects',
    grades: 'Grades 6–8',
    ageRange: 'Ages 11–14',
    piagetStage: 'Concrete → Formal Operational',
    description:
      'Proportional dye vats, airship integer buoyancy, balanced cargo equations, ramp slopes, canyon triangles, and Carnival Plinko probability.',
    accentHex: '#06b6d4',
    ringColor: '#22d3ee',
    badgeClass: 'bg-cyan-500/15 text-cyan-300 border-cyan-400/30',
    glowClass: 'shadow-[0_0_24px_rgba(6,182,212,0.28)]',
    recommendedDepth: 'builder',
  },
  g912: {
    id: 'g912',
    name: 'Astral Spire',
    subtitle: 'Formal Synthesizers',
    grades: 'Grades 9–12',
    ageRange: 'Ages 14–18',
    piagetStage: 'Formal Operational',
    description:
      'Parabolic trajectories, logarithmic scales, complex rotations, conic slices, unit-circle waves, 3D matrices, Bayes inference, and Calculus.',
    accentHex: '#a855f7',
    ringColor: '#c084fc',
    badgeClass: 'bg-purple-500/15 text-purple-300 border-purple-400/30',
    glowClass: 'shadow-[0_0_24px_rgba(168,85,247,0.3)]',
    recommendedDepth: 'architect',
  },
};

export const REALM_ORDER: RealmId[] = ['k2', 'g35', 'g68', 'g912'];

export const STRANDS: Record<StrandId, StrandMeta> = {
  number: {
    id: 'number',
    name: 'Number & Quantity',
    shortName: 'Number',
    colorHex: '#34d399',
    pillClass: 'bg-emerald-500/15 text-emerald-300 border-emerald-400/30',
    description: 'From bundles of ten to fractions, ratios, signed integers, and proportional reasoning.',
  },
  algebra: {
    id: 'algebra',
    name: 'Algebra & Functions',
    shortName: 'Algebra',
    colorHex: '#fbbf24',
    pillClass: 'bg-amber-500/15 text-amber-300 border-amber-400/30',
    description: 'From pattern machines and balanced scales to quadratics, logarithms, and complex numbers.',
  },
  geometry: {
    id: 'geometry',
    name: 'Geometry, Trig & Spatial',
    shortName: 'Geometry',
    colorHex: '#38bdf8',
    pillClass: 'bg-sky-500/15 text-sky-300 border-sky-400/30',
    description: 'From 2D/3D solids and Pythagoras to circle proofs, sinusoidal waves, and 3D matrices.',
  },
  data: {
    id: 'data',
    name: 'Data & Probability',
    shortName: 'Data & Prob',
    colorHex: '#f472b6',
    pillClass: 'bg-pink-500/15 text-pink-300 border-pink-400/30',
    description: 'From picture bar graphs and Plinko distributions to combinatorics and Bayes inference.',
  },
  calculus: {
    id: 'calculus',
    name: 'Infinite Processes & Calculus',
    shortName: 'Calculus',
    colorHex: '#c084fc',
    pillClass: 'bg-purple-500/15 text-purple-300 border-purple-400/30',
    description: 'Limits, infinite series, instantaneous rates of change, optimization, and integrals.',
  },
};

export const STRAND_ORDER: StrandId[] = ['number', 'algebra', 'geometry', 'data', 'calculus'];
