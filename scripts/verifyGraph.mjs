import { build } from 'esbuild';
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const tmpOut = path.resolve('/Users/paulrock/Antigravity/K12mathGame/.verify-bundle.mjs');

await build({
  stdin: {
    contents: `
      export { ALL_NODES, NODE_BY_ID } from './src/data/curriculumIndex.ts';
      export { DEPENDENCY_EDGES, validateDAG, getAncestors, getDescendants } from './src/data/dependencyEdges.ts';
      export { evaluateScenarioWidget, evaluateTactileQuest } from './src/data/scenarioEvaluators.ts';
      export { generateChallengeQuestion } from './src/challenges/questionGenerators.ts';
    `,
    resolveDir: '/Users/paulrock/Antigravity/K12mathGame',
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
    evaluateScenarioWidget,
    evaluateTactileQuest,
    generateChallengeQuestion,
  } = mod;

  const errors = [];

  if (ALL_NODES.length !== 24) {
    errors.push(`Expected 24 nodes, got ${ALL_NODES.length}`);
  }

  const validIds = new Set(ALL_NODES.map((n) => n.id));
  if (validIds.size !== 24) {
    errors.push(`Duplicate node IDs detected! Unique count = ${validIds.size}`);
  }

  const realms = new Set(ALL_NODES.map((n) => n.realmId));
  const strands = new Set(ALL_NODES.map((n) => n.strand));
  if (realms.size !== 4) errors.push(`Expected 4 realms, got ${realms.size}`);
  if (strands.size !== 5) errors.push(`Expected 5 strands, got ${strands.size}`);

  const dagCheck = validateDAG(validIds);
  if (!dagCheck.valid) {
    errors.push(...dagCheck.errors);
  }

  for (const node of ALL_NODES) {
    if (!node.approaches || node.approaches.length !== 4) {
      errors.push(`${node.id}: expected 4 explanatory approaches, got ${node.approaches?.length}`);
    }
    if (!node.tactileQuests || node.tactileQuests.length !== 3) {
      errors.push(`${node.id}: expected 3 tactile quests, got ${node.tactileQuests?.length}`);
    }

    // Verify scenarioWidget evaluator works
    const sliderDefaults = {};
    for (const s of node.scenarioWidget.sliders) sliderDefaults[s.id] = s.defaultValue;
    const scRes = evaluateScenarioWidget(node.scenarioWidget.computeKey, sliderDefaults);
    if (!scRes || scRes.primaryResult === 'Ready') {
      errors.push(`${node.id}: scenarioWidget key "${node.scenarioWidget.computeKey}" returned fallback`);
    }

    // Verify tactile quest evaluators work
    for (const q of node.tactileQuests) {
      const qInit = {};
      for (const c of q.controls) qInit[c.id] = c.initial;
      const val = evaluateTactileQuest(q.evaluatorKey, qInit);
      if (typeof val !== 'number' || Number.isNaN(val)) {
        errors.push(`${node.id}/${q.id}: invalid tactile quest output ${val}`);
      }
    }

    // Verify question generators across tiers 1, 2, 3
    for (const t of [1, 2, 3]) {
      const q = generateChallengeQuestion(node.id, t);
      if (!q || !q.prompt || q.choices.length !== 4 || q.correctIndex < 0 || q.correctIndex > 3) {
        errors.push(`${node.id} tier ${t}: invalid generated question`);
      }
    }
  }

  // Verify K-12 lineage reaches Integrals & FTC
  const ftcAncestors = getAncestors('g912-integrals-ftc');
  const pvDescendants = getDescendants('k2-counting-place-value');
  if (!ftcAncestors.includes('k2-counting-place-value')) {
    errors.push('Expected k2-counting-place-value to be an ancestor of g912-integrals-ftc');
  }
  if (!pvDescendants.includes('g912-integrals-ftc')) {
    errors.push('Expected g912-integrals-ftc to be a descendant of k2-counting-place-value');
  }

  console.log(
    JSON.stringify(
      {
        nodesCount: ALL_NODES.length,
        edgesCount: DEPENDENCY_EDGES.length,
        prereqEdges: DEPENDENCY_EDGES.filter((e) => e.kind === 'prerequisite').length,
        crossBridges: DEPENDENCY_EDGES.filter((e) => e.kind === 'cross_bridge').length,
        dagValid: dagCheck.valid,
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
