# NUMINA — The Living K–12 Mathematics Odyssey

An interactive WebGL & 2D K–12 mathematics game covering the entire Kindergarten through Grade 12 curriculum across **24 interconnected concept worlds**, **4 cognitive developmental realms**, and **5 mathematical strands**.

## Key Features
- **4 Cognitive Realms**: Dawn Grove (K–2), Artisan Archipelago (3–5), Mechanist Citadel (6–8), and Astral Spire (9–12).
- **4 Interactive Dimensions per Concept**:
  1. **Learn & Scenarios**: Four tailored explanatory lenses (Concrete Story, Real-Life Scenario, Visual Model, Structure & Bridge), live interactive real-world scenario simulators, and Misconception Busters.
  2. **2D Animation Labs**: 24 bespoke interactive HTML5 Canvas / SVG simulations.
  3. **3D Spatial Studio**: Interactive Three.js WebGL mathematical models (Base-10 blocks, unit-cube volume, 3D fraction wedges, conic sections, phasor helices, matrix cubes, and Calculus solids of revolution).
  4. **Game Arena**: 3-stage Tactile Simulation Quests and procedural Star-Forge Arcade waves with Web Audio synthesis.
- **K–12 Dependency Graph**: 52 directed edges (42 prerequisite DAG edges + 10 cross-strand bridges) explored via the **3D Cosmos**, **2D Dependency Map** with full lineage tracing, and **Roots, Bridges & Horizons** sidebar.

## Local Development
```bash
npm install
npm run dev
```

## Production Build & Regression Tests
```bash
npm test
npm run build
npm run test:browser
PLAYWRIGHT_BASE_URL=https://k12math-orchcarbonhigh.vercel.app npm run test:browser
# or equivalently:
npm run test:browser:prod
```

- `npm test`: Validates the 24-node/52-edge DAG, shared math models, calibration error calculations, URL/mode persistence, cross-tab durable progress reconciliation, and fraction transfer progression.
- `npm run test:browser`: Starts a local Vite server at `http://127.0.0.1:4174` and runs headless Chromium Playwright tests covering simultaneous multi-tab durable writes, cold reloads, `StorageEvent` fallback without `BroadcastChannel`, intentional reset protection, cross-tab Campaign locking, clean share URLs, WAI-ARIA dimension-tab keyboard navigation (`ArrowRight`, `ArrowLeft`, `Home`, `End`), assisted fraction practice + unaided transfer at `390×844` by keyboard, and interactive math checks.
- `PLAYWRIGHT_BASE_URL=<url> npm run test:browser` / `npm run test:browser:prod`: Skips local Vite startup and executes the unmodified Playwright suite directly against the supplied URL (such as `https://k12math-orchcarbonhigh.vercel.app/`).

## Reproducible Entry Points
- K–1 Place Value: `/?topic=k2-counting-place-value&step=lab2d`
- Grades 3–5 Fractions: `/?topic=g35-fractions-decimals&step=lab2d`
- High-School Integration: `/?topic=g912-integrals-ftc&step=lab2d`
