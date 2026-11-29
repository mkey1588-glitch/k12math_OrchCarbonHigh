import { DependencyEdge, NodeProgress, TopicAccessResult } from '../types/curriculum';

export const DEPENDENCY_EDGES: DependencyEdge[] = [
  // ========================
  // PREREQUISITE DAG EDGES
  // ========================
  // Realm 1 (K-2) internal flow
  {
    id: 'e-pv-add',
    from: 'k2-counting-place-value',
    to: 'k2-addition-subtraction',
    kind: 'prerequisite',
    relationship: 'Powers regrouping & make-10 jumps',
    bridgeExplanation:
      'Knowing that 10 ones bundle into 1 ten lets you jump to friendly tens and trade bundles during addition and subtraction.',
  },
  {
    id: 'e-pv-skip',
    from: 'k2-counting-place-value',
    to: 'k2-skip-counting-data',
    kind: 'prerequisite',
    relationship: 'Grouping ones into equal bundles',
    bridgeExplanation:
      'Counting by 2s, 5s, and 10s uses the exact same bundling instinct as Base-10 place value, then records totals on bar charts.',
  },
  {
    id: 'e-add-skip',
    from: 'k2-addition-subtraction',
    to: 'k2-skip-counting-data',
    kind: 'prerequisite',
    relationship: 'Repeated addition & tally differences',
    bridgeExplanation:
      'Skip counting is repeated addition, and reading bar graphs asks "how many more?" using subtraction.',
  },

  // K-2 -> 3-5 transitions
  {
    id: 'e-add-mult',
    from: 'k2-addition-subtraction',
    to: 'g35-multiplication-division',
    kind: 'prerequisite',
    relationship: 'Repeated equal-step addition',
    bridgeExplanation:
      'Multiplication compresses repeated addition (6 + 6 + 6 + 6) into clean rectangular arrays (4 × 6).',
  },
  {
    id: 'e-skip-mult',
    from: 'k2-skip-counting-data',
    to: 'g35-multiplication-division',
    kind: 'prerequisite',
    relationship: 'Equal groups form array rows',
    bridgeExplanation:
      'Every skip-counted group becomes one row of a multiplication grid; division reverses that grid into fair shares.',
  },
  {
    id: 'e-shape-area',
    from: 'k2-shapes-measurement',
    to: 'g35-area-perimeter-volume',
    kind: 'prerequisite',
    relationship: 'Unit tiles & 3D solid faces',
    bridgeExplanation:
      'Measuring side lengths in Grade 2 expands into counting 2D square tiles for area and packing 3D unit cubes for volume.',
  },

  // Realm 2 (3-5) internal flow
  {
    id: 'e-mult-frac',
    from: 'g35-multiplication-division',
    to: 'g35-fractions-decimals',
    kind: 'prerequisite',
    relationship: 'Equal partitioning & scaling',
    bridgeExplanation:
      'Division splits whole items into equal parts (1 ÷ 4 = 1/4), and multiplying top and bottom builds equivalent fractions.',
  },
  {
    id: 'e-mult-area',
    from: 'g35-multiplication-division',
    to: 'g35-area-perimeter-volume',
    kind: 'prerequisite',
    relationship: 'Length × Width = Rectangle Area',
    bridgeExplanation:
      'An array of squares literally IS area! Counting rows × columns calculates rectangle area and box layers.',
  },
  {
    id: 'e-mult-prime',
    from: 'g35-multiplication-division',
    to: 'g35-patterns-factors-primes',
    kind: 'prerequisite',
    relationship: 'Rectangle factor pairs & prime atoms',
    bridgeExplanation:
      'Composite numbers build multiple rectangle shapes (e.g., 12 = 3×4 or 2×6); primes can only form a single 1×p strip.',
  },
  {
    id: 'e-frac-area',
    from: 'g35-fractions-decimals',
    to: 'g35-area-perimeter-volume',
    kind: 'prerequisite',
    relationship: 'Fractional side lengths & decimal rulers',
    bridgeExplanation:
      'Real-world carpentry and volume measurements rely on decimal and fractional units between whole numbers.',
  },

  // 3-5 -> 6-8 transitions
  {
    id: 'e-frac-ratio',
    from: 'g35-fractions-decimals',
    to: 'g68-ratios-proportions-percent',
    kind: 'prerequisite',
    relationship: 'Equivalent parts become ratios & %',
    bridgeExplanation:
      'Fractions compare part-to-whole; ratios generalize that scaling magic to part-to-part mixtures and per-100 percentages.',
  },
  {
    id: 'e-mult-ratio',
    from: 'g35-multiplication-division',
    to: 'g68-ratios-proportions-percent',
    kind: 'prerequisite',
    relationship: 'Multiplicative scaling & unit rates',
    bridgeExplanation:
      'Finding a unit rate (miles per 1 hour) uses division, and scaling a recipe uses multiplication.',
  },
  {
    id: 'e-frac-int',
    from: 'g35-fractions-decimals',
    to: 'g68-integers-coordinate-plane',
    kind: 'prerequisite',
    relationship: 'Extending the number line below zero',
    bridgeExplanation:
      'Once fractions fill the spaces between whole numbers, signed integers mirror the entire number line into negative territory.',
  },
  {
    id: 'e-add-int',
    from: 'k2-addition-subtraction',
    to: 'g68-integers-coordinate-plane',
    kind: 'prerequisite',
    relationship: 'Directed steps & zero pairs',
    bridgeExplanation:
      'Moving forward and backward on a Grade 1 number line generalizes to positive balloons and negative sandbags.',
  },
  {
    id: 'e-prime-expr',
    from: 'g35-patterns-factors-primes',
    to: 'g68-expressions-linear-equations',
    kind: 'prerequisite',
    relationship: 'Input-output rules & factoring',
    bridgeExplanation:
      'Number-machine rules become algebraic expressions with variables, while GCD factoring helps simplify them.',
  },
  {
    id: 'e-area-expr',
    from: 'g35-area-perimeter-volume',
    to: 'g68-expressions-linear-equations',
    kind: 'prerequisite',
    relationship: 'Unknown side lengths as variables',
    bridgeExplanation:
      'Finding a missing side in an area formula is your very first algebraic equation: 5 × w = 35!',
  },
  {
    id: 'e-area-pyth',
    from: 'g35-area-perimeter-volume',
    to: 'g68-pythagoras-transformations',
    kind: 'prerequisite',
    relationship: 'Square areas on triangle legs',
    bridgeExplanation:
      'The Pythagorean Theorem a² + b² = c² is a direct statement about the 2D areas of three physical squares.',
  },
  {
    id: 'e-skip-stat',
    from: 'k2-skip-counting-data',
    to: 'g68-statistics-probability',
    kind: 'prerequisite',
    relationship: 'Bar charts evolve into distributions',
    bridgeExplanation:
      'Tallying classroom favorites grows into analyzing spread, mean/median balance points, and probability trees.',
  },
  {
    id: 'e-frac-stat',
    from: 'g35-fractions-decimals',
    to: 'g68-statistics-probability',
    kind: 'prerequisite',
    relationship: 'Chance expressed as fractions & %',
    bridgeExplanation:
      'Every probability is a fraction between 0 (impossible) and 1 (certain): favorable outcomes ÷ total outcomes.',
  },

  // Realm 3 (6-8) internal flow
  {
    id: 'e-int-expr',
    from: 'g68-integers-coordinate-plane',
    to: 'g68-expressions-linear-equations',
    kind: 'prerequisite',
    relationship: 'Negative coefficients & balancing',
    bridgeExplanation:
      'Solving equations freely requires adding and subtracting negative integers on both sides of the balance scale.',
  },
  {
    id: 'e-expr-lin',
    from: 'g68-expressions-linear-equations',
    to: 'g68-linear-functions-systems',
    kind: 'prerequisite',
    relationship: 'One unknown → two covarying variables',
    bridgeExplanation:
      'Instead of solving for a single number x, linear functions track every (x, y) pair along a straight path y = mx + b.',
  },
  {
    id: 'e-ratio-lin',
    from: 'g68-ratios-proportions-percent',
    to: 'g68-linear-functions-systems',
    kind: 'prerequisite',
    relationship: 'Constant unit rate IS slope (m)',
    bridgeExplanation:
      'Slope Δy/Δx is literally a unit rate on a coordinate grid: how much y rises for every +1 step in x.',
  },
  {
    id: 'e-int-lin',
    from: 'g68-integers-coordinate-plane',
    to: 'g68-linear-functions-systems',
    kind: 'prerequisite',
    relationship: '4-quadrant graphing canvas',
    bridgeExplanation:
      'Lines and intersecting systems live on the 4-quadrant coordinate plane.',
  },
  {
    id: 'e-int-pyth',
    from: 'g68-integers-coordinate-plane',
    to: 'g68-pythagoras-transformations',
    kind: 'prerequisite',
    relationship: 'Coordinate distance & reflections',
    bridgeExplanation:
      'Finding straight-line distance between two coordinate points (x₁, y₁) and (x₂, y₂) creates a right triangle!',
  },
  {
    id: 'e-ratio-pyth',
    from: 'g68-ratios-proportions-percent',
    to: 'g68-pythagoras-transformations',
    kind: 'prerequisite',
    relationship: 'Dilation & similar triangle ratios',
    bridgeExplanation:
      'Similar triangles keep equal side ratios, allowing surveyors to measure giant trees using short shadows.',
  },

  // 6-8 -> 9-12 transitions
  {
    id: 'e-lin-quad',
    from: 'g68-linear-functions-systems',
    to: 'g912-quadratics-parabolas',
    kind: 'prerequisite',
    relationship: 'Linear rate → linearly changing rate',
    bridgeExplanation:
      'When speed itself changes linearly (like gravity!), position traces a curved parabola y = ax² + bx + c instead of a line.',
  },
  {
    id: 'e-expr-quad',
    from: 'g68-expressions-linear-equations',
    to: 'g912-quadratics-parabolas',
    kind: 'prerequisite',
    relationship: 'Multiplying two linear binomials',
    bridgeExplanation:
      'Multiplying (x − r₁)(x − r₂) bends straight factors into a quadratic curve whose roots sit at r₁ and r₂.',
  },
  {
    id: 'e-ratio-exp',
    from: 'g68-ratios-proportions-percent',
    to: 'g912-exponentials-logarithms',
    kind: 'prerequisite',
    relationship: 'Repeated percent multipliers',
    bridgeExplanation:
      'Multiplying by a fixed percent factor (like ×1.08 every year) produces runaway exponential curves and logarithmic inverses.',
  },
  {
    id: 'e-lin-exp',
    from: 'g68-linear-functions-systems',
    to: 'g912-exponentials-logarithms',
    kind: 'prerequisite',
    relationship: 'Constant addition vs. constant multiplication',
    bridgeExplanation:
      'Contrasting y = mx + b (+m per step) against y = a·bˣ (×b per step) reveals why exponentials always overtake lines.',
  },
  {
    id: 'e-quad-poly',
    from: 'g912-quadratics-parabolas',
    to: 'g912-polynomials-complex',
    kind: 'prerequisite',
    relationship: 'Degree 2 generalizes to degree n & i',
    bridgeExplanation:
      'Parabolas that never touch the x-axis demand i = √(−1), unlocking the Fundamental Theorem of Algebra for all degrees.',
  },
  {
    id: 'e-pyth-proof',
    from: 'g68-pythagoras-transformations',
    to: 'g912-geometry-proofs-circles',
    kind: 'prerequisite',
    relationship: 'Congruence, similarity & circle loci',
    bridgeExplanation:
      'Rigid transformations and Pythagoras supply the axioms for deductive circle proofs and conic cross-sections.',
  },
  {
    id: 'e-proof-trig',
    from: 'g912-geometry-proofs-circles',
    to: 'g912-trigonometry-waves',
    kind: 'prerequisite',
    relationship: 'Radians & circles birth sin/cos waves',
    bridgeExplanation:
      'Wrapping arc-length radians around a circle turns stationary right-triangle ratios into eternal oscillating waves.',
  },
  {
    id: 'e-pyth-trig',
    from: 'g68-pythagoras-transformations',
    to: 'g912-trigonometry-waves',
    kind: 'prerequisite',
    relationship: 'Similar right triangles fix sin/cos/tan',
    bridgeExplanation:
      'Because similar triangles share fixed side ratios for any angle θ, sin θ, cos θ, and tan θ depend only on the angle!',
  },
  {
    id: 'e-lin-vec',
    from: 'g68-linear-functions-systems',
    to: 'g912-vectors-matrices',
    kind: 'prerequisite',
    relationship: 'Systems written as Ax = b',
    bridgeExplanation:
      'Multi-variable linear systems organize cleanly into grids of numbers (matrices) acting on spatial arrow vectors.',
  },
  {
    id: 'e-trig-vec',
    from: 'g912-trigonometry-waves',
    to: 'g912-vectors-matrices',
    kind: 'prerequisite',
    relationship: 'Components (r cos θ, r sin θ) & rotation',
    bridgeExplanation:
      'Decomposing force/velocity vectors and building 2D/3D rotation matrices directly use cosine and sine.',
  },
  {
    id: 'e-stat-bayes',
    from: 'g68-statistics-probability',
    to: 'g912-combinatorics-bayes',
    kind: 'prerequisite',
    relationship: 'Sample spaces → combinatorics & Bayes',
    bridgeExplanation:
      'Small tree diagrams scale up via factorials nCr and update beliefs with new evidence using Bayes’ Theorem.',
  },
  {
    id: 'e-exp-seq',
    from: 'g912-exponentials-logarithms',
    to: 'g912-sequences-limits',
    kind: 'prerequisite',
    relationship: 'Geometric ratios |r| < 1 converge',
    bridgeExplanation:
      'Discrete exponential sequences bⁿ either explode to infinity or shrink cleanly toward a finite limit when |r| < 1.',
  },
  {
    id: 'e-poly-seq',
    from: 'g912-polynomials-complex',
    to: 'g912-sequences-limits',
    kind: 'prerequisite',
    relationship: 'Rational asymptotes & 0/0 holes',
    bridgeExplanation:
      'Approaching removable 0/0 holes and horizontal asymptotes in rational functions motivates the precise ε–δ limit idea.',
  },
  {
    id: 'e-seq-deriv',
    from: 'g912-sequences-limits',
    to: 'g912-derivatives-optimization',
    kind: 'prerequisite',
    relationship: 'Limit as Δx → 0 defines the derivative',
    bridgeExplanation:
      'Taking the limit of a secant slope [f(x+h)−f(x)]/h as h → 0 produces the exact instantaneous tangent slope f′(x).',
  },
  {
    id: 'e-quad-deriv',
    from: 'g912-quadratics-parabolas',
    to: 'g912-derivatives-optimization',
    kind: 'prerequisite',
    relationship: 'Generalizing vertex maxima/minima',
    bridgeExplanation:
      'Setting f′(x) = 0 finds peaks and valleys for any smooth function, generalizing the vertex of a parabola!',
  },
  {
    id: 'e-deriv-int',
    from: 'g912-derivatives-optimization',
    to: 'g912-integrals-ftc',
    kind: 'prerequisite',
    relationship: 'Inverse of differentiation (FTC)',
    bridgeExplanation:
      'If derivatives reveal speed from position, integrals reconstruct total position from speed — the Fundamental Theorem of Calculus.',
  },
  {
    id: 'e-seq-int',
    from: 'g912-sequences-limits',
    to: 'g912-integrals-ftc',
    kind: 'prerequisite',
    relationship: 'Infinite limit of Riemann rectangles',
    bridgeExplanation:
      'Slicing curved regions into n rectangles and letting n → ∞ turns finite approximations into exact definite integrals.',
  },

  // ========================
  // SECRET CROSS-STRAND BRIDGES
  // ========================
  {
    id: 'cb-pv-poly',
    from: 'k2-counting-place-value',
    to: 'g912-polynomials-complex',
    kind: 'cross_bridge',
    relationship: 'Base-10 digits ARE polynomial coefficients',
    bridgeExplanation:
      'The Base-10 number 352 = 3(10²) + 5(10) + 2 is literally the polynomial 3x² + 5x + 2 evaluated at x = 10!',
  },
  {
    id: 'cb-mult-quad',
    from: 'g35-multiplication-division',
    to: 'g912-quadratics-parabolas',
    kind: 'cross_bridge',
    relationship: 'Area Box Multiplication IS Polynomial FOIL',
    bridgeExplanation:
      'Grade 3 distributive boxes (10 + 3)(10 + 4) follow the exact same 4-quadrant geometry as (x + 3)(x + 4) = x² + 7x + 12 and Completing the Square!',
  },
  {
    id: 'cb-area-int',
    from: 'g35-area-perimeter-volume',
    to: 'g912-integrals-ftc',
    kind: 'cross_bridge',
    relationship: 'Unit Square Tiling → Riemann Integration',
    bridgeExplanation:
      'Grade 3 counts unit squares inside neat rectangles; Grade 12 Calculus packs infinitely thin rectangles f(x)·dx under any curved boundary!',
  },
  {
    id: 'cb-int-complex',
    from: 'g68-integers-coordinate-plane',
    to: 'g912-polynomials-complex',
    kind: 'cross_bridge',
    relationship: '−1 is 180° flip; i is 90° rotation',
    bridgeExplanation:
      'Multiplying by −1 flips a number 180° across 0. Multiplying by i = √(−1) performs half that turn — rotating 90° upward into the Complex Plane!',
  },
  {
    id: 'cb-pyth-trig',
    from: 'g68-pythagoras-transformations',
    to: 'g912-trigonometry-waves',
    kind: 'cross_bridge',
    relationship: 'a² + b² = c² becomes cos²θ + sin²θ = 1',
    bridgeExplanation:
      'Place a right triangle inside a radius-1 circle: horizontal leg a = cos θ, vertical leg b = sin θ, hypotenuse c = 1 — Pythagoras guarantees cos²θ + sin²θ = 1!',
  },
  {
    id: 'cb-lin-deriv',
    from: 'g68-linear-functions-systems',
    to: 'g912-derivatives-optimization',
    kind: 'cross_bridge',
    relationship: 'Local Linearity: Curves look straight zoomed in',
    bridgeExplanation:
      'Differential Calculus succeeds because every smooth rollercoaster curve acts like a Grade 8 line y = mx + b at microscopic scale!',
  },
  {
    id: 'cb-frac-bayes',
    from: 'g35-fractions-decimals',
    to: 'g912-combinatorics-bayes',
    kind: 'cross_bridge',
    relationship: 'Area Fractions Power Bayes’ Theorem',
    bridgeExplanation:
      'Conditional probability P(A|B) simply zooms in on the B-slice of a fraction rectangle and asks what fraction of B belongs to A!',
  },
  {
    id: 'cb-prime-seq',
    from: 'g35-patterns-factors-primes',
    to: 'g912-sequences-limits',
    kind: 'cross_bridge',
    relationship: 'Rule Machines → Infinite Convergence',
    bridgeExplanation:
      'Elementary number pattern machines grow into recursive sequences whose infinite behavior shapes limits and fractals.',
  },
  {
    id: 'cb-pyth-vec',
    from: 'g68-pythagoras-transformations',
    to: 'g912-vectors-matrices',
    kind: 'cross_bridge',
    relationship: '2D Slides/Spins → 3D Game Engine Matrices',
    bridgeExplanation:
      'Reflections, rotations, and dilations from Grade 8 geometry are encoded directly into the columns of transformation matrices in 3D graphics.',
  },
  {
    id: 'cb-add-ftc',
    from: 'k2-addition-subtraction',
    to: 'g912-integrals-ftc',
    kind: 'cross_bridge',
    relationship: 'Running Total & Difference → FTC',
    bridgeExplanation:
      'In Grade 1, taking differences undoes running sums. In Grade 12, differentiation undoes continuous accumulation (integrals) — the same duality!',
  },
];

// ===========================================
// GRAPH ALGORITHMS (DAG Traversal & Validation)
// ===========================================

export function getPrereqEdges(nodeId: string): DependencyEdge[] {
  return DEPENDENCY_EDGES.filter((e) => e.to === nodeId && e.kind === 'prerequisite');
}

export function getUnlockEdges(nodeId: string): DependencyEdge[] {
  return DEPENDENCY_EDGES.filter((e) => e.from === nodeId && e.kind === 'prerequisite');
}

export function getCrossBridgeEdges(nodeId: string): DependencyEdge[] {
  return DEPENDENCY_EDGES.filter(
    (e) => e.kind === 'cross_bridge' && (e.from === nodeId || e.to === nodeId)
  );
}

/** BFS returning all upstream prerequisite ancestor IDs (nearest first, or topological order). */
export function getAncestors(nodeId: string): string[] {
  const visited = new Set<string>();
  const queue = [nodeId];
  while (queue.length > 0) {
    const curr = queue.shift()!;
    for (const edge of DEPENDENCY_EDGES) {
      if (edge.kind === 'prerequisite' && edge.to === curr && !visited.has(edge.from)) {
        visited.add(edge.from);
        queue.push(edge.from);
      }
    }
  }
  return Array.from(visited);
}

/** BFS returning all downstream prerequisite descendant IDs. */
export function getDescendants(nodeId: string): string[] {
  const visited = new Set<string>();
  const queue = [nodeId];
  while (queue.length > 0) {
    const curr = queue.shift()!;
    for (const edge of DEPENDENCY_EDGES) {
      if (edge.kind === 'prerequisite' && edge.from === curr && !visited.has(edge.to)) {
        visited.add(edge.to);
        queue.push(edge.to);
      }
    }
  }
  return Array.from(visited);
}

export function hasMathematicalEvidence(p?: NodeProgress): boolean {
  if (!p) return false;
  return Boolean((p.questDone || (p.arcadeStars ?? 0) >= 1) && p.stars >= 1);
}

/**
 * Single source of truth for topic access across Atlas, 3D Cosmos, Dependency Map,
 * in-lesson bridges, and reload/URL restoration.
 */
export function getTopicAccess(
  nodeId: string,
  progressMap: Record<string, NodeProgress>,
  explorerMode: boolean,
  nodeOrderMap?: Record<string, { dagCol: number; dagRow: number }>
): TopicAccessResult {
  const mastered = hasMathematicalEvidence(progressMap[nodeId]);
  if (explorerMode) {
    return {
      unlocked: true,
      mastered,
      missingDirectPrereqIds: [],
      nextActionablePrereqId: null,
    };
  }

  const prereqs = getPrereqEdges(nodeId);
  const missingDirectPrereqIds = prereqs
    .map((e) => e.from)
    .filter((id) => !hasMathematicalEvidence(progressMap[id]));

  if (missingDirectPrereqIds.length === 0) {
    return {
      unlocked: true,
      mastered,
      missingDirectPrereqIds: [],
      nextActionablePrereqId: null,
    };
  }

  const directSet = new Set(missingDirectPrereqIds);
  const candidates = Array.from(new Set([...missingDirectPrereqIds, ...getAncestors(nodeId)])).filter(
    (id) => !hasMathematicalEvidence(progressMap[id])
  );

  // Actionable prerequisites are unmastered ancestors whose own direct prerequisites ARE mastered
  const actionable = candidates.filter((id) =>
    getPrereqEdges(id).every((e) => hasMathematicalEvidence(progressMap[e.from]))
  );

  const pool = actionable.length > 0 ? actionable : missingDirectPrereqIds;
  pool.sort((a, b) => {
    const aDirect = directSet.has(a) ? 0 : 1;
    const bDirect = directSet.has(b) ? 0 : 1;
    if (aDirect !== bDirect) return aDirect - bDirect;
    if (nodeOrderMap) {
      const na = nodeOrderMap[a];
      const nb = nodeOrderMap[b];
      if (na && nb) {
        if (na.dagCol !== nb.dagCol) return na.dagCol - nb.dagCol;
        if (na.dagRow !== nb.dagRow) return na.dagRow - nb.dagRow;
      }
    }
    return a.localeCompare(b);
  });

  return {
    unlocked: false,
    mastered,
    missingDirectPrereqIds,
    nextActionablePrereqId: pool[0] ?? null,
  };
}

export function isNodeUnlocked(
  nodeId: string,
  progressMap: Record<string, NodeProgress>,
  explorerMode: boolean
): boolean {
  return getTopicAccess(nodeId, progressMap, explorerMode).unlocked;
}

/** Validates that prerequisite edges form a strict cycle-free DAG and all node IDs exist. */
export function validateDAG(validNodeIds: Set<string>): {
  valid: boolean;
  errors: string[];
} {
  const errors: string[] = [];
  for (const edge of DEPENDENCY_EDGES) {
    if (!validNodeIds.has(edge.from)) errors.push(`Unknown edge.from: ${edge.from}`);
    if (!validNodeIds.has(edge.to)) errors.push(`Unknown edge.to: ${edge.to}`);
  }

  // Kahn's algorithm on prerequisite edges
  const inDegree = new Map<string, number>();
  const adj = new Map<string, string[]>();
  for (const id of validNodeIds) {
    inDegree.set(id, 0);
    adj.set(id, []);
  }
  for (const edge of DEPENDENCY_EDGES) {
    if (edge.kind !== 'prerequisite') continue;
    adj.get(edge.from)?.push(edge.to);
    inDegree.set(edge.to, (inDegree.get(edge.to) ?? 0) + 1);
  }
  const queue: string[] = [];
  for (const [id, deg] of inDegree.entries()) {
    if (deg === 0) queue.push(id);
  }
  let visitedCount = 0;
  while (queue.length > 0) {
    const u = queue.shift()!;
    visitedCount++;
    for (const v of adj.get(u) ?? []) {
      const next = (inDegree.get(v) ?? 0) - 1;
      inDegree.set(v, next);
      if (next === 0) queue.push(v);
    }
  }
  if (visitedCount !== validNodeIds.size) {
    errors.push(`Cycle detected in prerequisite DAG! Visited ${visitedCount} of ${validNodeIds.size} nodes.`);
  }
  return { valid: errors.length === 0, errors };
}
