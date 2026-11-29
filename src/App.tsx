import { useState } from 'react';
import { Sparkles } from 'lucide-react';
import { ALL_NODES, NODE_BY_ID } from './data/curriculumIndex';
import { REALMS } from './data/realmsAndStrands';
import { useGameStore } from './state/useGameStore';
import { RealmId, WorldViewMode } from './types/curriculum';
import { TopNavHud } from './components/hud/TopNavHud';
import { WelcomeOverlay } from './components/hud/WelcomeOverlay';
import { ConstellationAtlas3D } from './components/world/ConstellationAtlas3D';
import { DependencyTapestry2D } from './components/world/DependencyTapestry2D';
import { GuidedCurriculumGrid } from './components/world/GuidedCurriculumGrid';
import { ConceptArena } from './components/arena/ConceptArena';

export function App() {
  const {
    state,
    totalStars,
    getNodeProgress,
    markDimensionDone,
    recordArcadeResult,
    toggleExplorerMode,
    setCognitiveDepth,
    toggleZenMode,
    toggleAudioMuted,
    dismissWelcome,
  } = useGameStore();

  const [worldView, setWorldView] = useState<WorldViewMode>('3d-cosmos');
  const [selectedNodeId, setSelectedNodeId] = useState<string>(ALL_NODES[0].id);
  const [activeArenaNodeId, setActiveArenaNodeId] = useState<string | null>(null);
  const [historyStack, setHistoryStack] = useState<string[]>([]);
  const [lineageInitial, setLineageInitial] = useState(false);
  const [gridRealmInitial, setGridRealmInitial] = useState<RealmId | 'all'>('all');
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToastMsg(msg);
    setTimeout(() => {
      setToastMsg((curr) => (curr === msg ? null : curr));
    }, 3200);
  };

  const enterArena = (nodeId: string, pushHistory = false) => {
    const target = NODE_BY_ID[nodeId];
    if (!target) return;
    if (pushHistory && activeArenaNodeId && activeArenaNodeId !== nodeId) {
      setHistoryStack((prev) => [...prev, activeArenaNodeId]);
    } else if (!pushHistory) {
      setHistoryStack([]);
    }
    setSelectedNodeId(nodeId);
    setActiveArenaNodeId(nodeId);
    // Suggest age-appropriate default depth when jumping to a realm unless user already chose differently
    setCognitiveDepth(REALMS[target.realmId].recommendedDepth);
  };

  const handleBackHistory = () => {
    if (historyStack.length === 0) return;
    const prevId = historyStack[historyStack.length - 1];
    setHistoryStack((s) => s.slice(0, -1));
    setSelectedNodeId(prevId);
    setActiveArenaNodeId(prevId);
  };

  const handleTraceLineage = (nodeId: string) => {
    setSelectedNodeId(nodeId);
    setLineageInitial(true);
    setActiveArenaNodeId(null);
    setWorldView('2d-map');
  };

  const handleQuickJumpRealm = (realmId: RealmId) => {
    dismissWelcome();
    setGridRealmInitial(realmId);
    setWorldView('curriculum-grid');
  };

  const activeNode = activeArenaNodeId ? NODE_BY_ID[activeArenaNodeId] : null;

  return (
    <div className="min-h-screen flex flex-col bg-[#050816] text-slate-100">
      <TopNavHud
        activeView={worldView}
        inArena={!!activeNode}
        onChangeView={(view) => {
          setLineageInitial(false);
          setGridRealmInitial('all');
          setActiveArenaNodeId(null);
          setWorldView(view);
        }}
        onReturnToWorld={() => setActiveArenaNodeId(null)}
        xp={state.xp}
        totalStars={totalStars}
        maxStars={ALL_NODES.length * 3}
        explorerMode={state.explorerMode}
        onToggleExplorerMode={toggleExplorerMode}
        audioMuted={state.audioMuted}
        onToggleAudioMuted={toggleAudioMuted}
      />

      {!state.hasSeenWelcome && (
        <WelcomeOverlay
          onDismiss={dismissWelcome}
          onQuickJumpRealm={handleQuickJumpRealm}
        />
      )}

      <main className="flex-1">
        {activeNode ? (
          <ConceptArena
            key={activeNode.id}
            node={activeNode}
            progress={getNodeProgress(activeNode.id)}
            progressMap={state.nodeProgress}
            cognitiveDepth={state.cognitiveDepth}
            onChangeDepth={setCognitiveDepth}
            zenMode={state.zenMode}
            onToggleZenMode={toggleZenMode}
            historyStack={historyStack}
            onBackToMap={() => setActiveArenaNodeId(null)}
            onBackHistory={handleBackHistory}
            onTeleportNode={(targetId) => enterArena(targetId, true)}
            onMarkDimensionDone={(dim, xpGain = 25) => {
              const prev = getNodeProgress(activeNode.id);
              markDimensionDone(activeNode.id, dim, xpGain);
              if (!prev[dim]) {
                showToast(`+${xpGain} XP Earned in ${activeNode.title}!`);
              }
            }}
            onArcadeComplete={(score, stars, xpGain) => {
              recordArcadeResult(activeNode.id, score, stars, xpGain);
              showToast(`Wave Complete: +${xpGain} XP & ${stars}★ Mastery!`);
            }}
          />
        ) : worldView === '3d-cosmos' ? (
          <ConstellationAtlas3D
            selectedNodeId={selectedNodeId}
            onSelectNode={setSelectedNodeId}
            onEnterArena={(id) => enterArena(id, false)}
            onTraceLineage={handleTraceLineage}
            progressMap={state.nodeProgress}
            explorerMode={state.explorerMode}
          />
        ) : worldView === '2d-map' ? (
          <DependencyTapestry2D
            selectedNodeId={selectedNodeId}
            onSelectNode={setSelectedNodeId}
            onEnterArena={(id) => enterArena(id, false)}
            progressMap={state.nodeProgress}
            explorerMode={state.explorerMode}
            initialLineageMode={lineageInitial}
          />
        ) : (
          <GuidedCurriculumGrid
            onEnterArena={(id) => enterArena(id, false)}
            progressMap={state.nodeProgress}
            explorerMode={state.explorerMode}
            initialRealmFilter={gridRealmInitial}
          />
        )}
      </main>

      {/* Achievement Toast */}
      {toastMsg && (
        <div className="fixed bottom-5 right-5 z-50 glass-panel px-4 py-3 rounded-2xl border border-cyan-400/40 shadow-[0_0_30px_rgba(34,211,238,0.35)] flex items-center gap-2 text-sm font-semibold text-white">
          <Sparkles className="w-4 h-4 text-amber-300" />
          <span>{toastMsg}</span>
        </div>
      )}
    </div>
  );
}

export default App;
