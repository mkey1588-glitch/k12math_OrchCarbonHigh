import { useEffect, useRef, useState } from 'react';
import { Sparkles, Lock, ArrowRight, X } from 'lucide-react';
import { ALL_NODES, NODE_BY_ID } from './data/curriculumIndex';
import { REALMS } from './data/realmsAndStrands';
import { getTopicAccess } from './data/dependencyEdges';
import {
  buildCanonicalUrl,
  FRACTION_TOPIC_ID,
  getFractionTransferState,
  useGameStore,
} from './state/useGameStore';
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
    campaignGateAlert,
    setCampaignGateAlert,
    totalStars,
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
  } = useGameStore();

  const [historyStack, setHistoryStack] = useState<string[]>([]);
  const [lineageInitial, setLineageInitial] = useState(false);
  const [gridRealmInitial, setGridRealmInitial] = useState<RealmId | 'all'>('all');
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const lastSyncedUrlRef = useRef<string | null>(null);

  const worldView = state.session.worldView;
  const selectedNodeId = state.session.selectedNodeId;
  const rawArenaNodeId = state.session.activeArenaNodeId;

  // Enforce unified Campaign/Explorer access check even on render/mode change
  const activeAccess = rawArenaNodeId
    ? getTopicAccess(rawArenaNodeId, state.nodeProgress, state.explorerMode, NODE_BY_ID)
    : null;
  const activeNode =
    rawArenaNodeId && activeAccess?.unlocked ? NODE_BY_ID[rawArenaNodeId] ?? null : null;

  // Keep URL query synchronized with active topic & step or world view (never emit mode param)
  useEffect(() => {
    if (typeof window === 'undefined') return;
    try {
      const canonical = buildCanonicalUrl(
        window.location.href,
        state.session,
        activeNode?.id ?? null
      );
      if (lastSyncedUrlRef.current === null) {
        lastSyncedUrlRef.current = canonical;
        if (window.location.href !== canonical) {
          window.history.replaceState(null, '', canonical);
        }
        return;
      }
      if (canonical !== lastSyncedUrlRef.current) {
        lastSyncedUrlRef.current = canonical;
        if (window.location.href !== canonical) {
          window.history.pushState(null, '', canonical);
        }
      }
    } catch {
      // ignore history errors
    }
  }, [activeNode, state.session.activeDimension, worldView]);

  // Resolve browser Back/Forward navigation using learner's saved authoritative mode
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const handlePopState = () => {
      const resolved = applyUrlNavigation(window.location.search);
      const nextArenaId = resolved.state.session.activeArenaNodeId;
      const nextAccess = nextArenaId
        ? getTopicAccess(nextArenaId, resolved.state.nodeProgress, resolved.state.explorerMode, NODE_BY_ID)
        : null;
      const validActiveId = nextArenaId && nextAccess?.unlocked ? nextArenaId : null;
      const canonical = buildCanonicalUrl(window.location.href, resolved.state.session, validActiveId);
      lastSyncedUrlRef.current = canonical;
      if (window.location.href !== canonical) {
        window.history.replaceState(null, '', canonical);
      }
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, [applyUrlNavigation]);

  const showToast = (msg: string) => {
    setToastMsg(msg);
    setTimeout(() => {
      setToastMsg((curr) => (curr === msg ? null : curr));
    }, 3200);
  };

  const enterArena = (nodeId: string, pushHistory = false) => {
    const target = NODE_BY_ID[nodeId];
    if (!target) return;

    const access = getTopicAccess(nodeId, state.nodeProgress, state.explorerMode, NODE_BY_ID);
    if (!access.unlocked) {
      const nextNode = access.nextActionablePrereqId
        ? NODE_BY_ID[access.nextActionablePrereqId]
        : null;
      updateSession({ selectedNodeId: nodeId, activeArenaNodeId: null });
      setCampaignGateAlert({
        targetNodeId: target.id,
        targetTitle: target.title,
        nextPrereqId: nextNode?.id ?? null,
        nextPrereqTitle: nextNode?.title ?? null,
      });
      return;
    }

    setCampaignGateAlert(null);
    if (pushHistory && activeNode && activeNode.id !== nodeId) {
      setHistoryStack((prev) => [...prev, activeNode.id]);
    } else if (!pushHistory) {
      setHistoryStack([]);
    }

    updateSession({
      selectedNodeId: nodeId,
      activeArenaNodeId: nodeId,
      activeDimension: pushHistory ? 'learn' : state.session.activeDimension,
    });
    setCognitiveDepth(REALMS[target.realmId].recommendedDepth);
  };

  const handleBackHistory = () => {
    if (historyStack.length === 0) return;
    const prevId = historyStack[historyStack.length - 1];
    setHistoryStack((s) => s.slice(0, -1));
    const access = getTopicAccess(prevId, state.nodeProgress, state.explorerMode, NODE_BY_ID);
    if (access.unlocked) {
      updateSession({ selectedNodeId: prevId, activeArenaNodeId: prevId });
    } else {
      updateSession({ selectedNodeId: prevId, activeArenaNodeId: null });
    }
  };

  const handleTraceLineage = (nodeId: string) => {
    setLineageInitial(true);
    setCampaignGateAlert(null);
    updateSession({
      selectedNodeId: nodeId,
      activeArenaNodeId: null,
      worldView: '2d-map',
    });
  };

  const handleQuickJumpRealm = (realmId: RealmId) => {
    dismissWelcome();
    setGridRealmInitial(realmId);
    setCampaignGateAlert(null);
    updateSession({ activeArenaNodeId: null, worldView: 'curriculum-grid' });
  };

  const handleToggleExplorerMode = () => {
    toggleExplorerMode();
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#050816] text-slate-100">
      <TopNavHud
        activeView={worldView}
        inArena={!!activeNode}
        onChangeView={(view: WorldViewMode) => {
          setLineageInitial(false);
          setGridRealmInitial('all');
          setCampaignGateAlert(null);
          updateSession({ activeArenaNodeId: null, worldView: view });
        }}
        onReturnToWorld={() => {
          setCampaignGateAlert(null);
          updateSession({ activeArenaNodeId: null, worldView: '3d-cosmos' });
        }}
        xp={state.xp}
        totalStars={totalStars}
        maxStars={ALL_NODES.length * 3}
        explorerMode={state.explorerMode}
        onToggleExplorerMode={handleToggleExplorerMode}
        audioMuted={state.audioMuted}
        onToggleAudioMuted={toggleAudioMuted}
        onResetProgress={() => {
          resetProgress();
          setHistoryStack([]);
          showToast('Learning progress reset to 0 XP.');
        }}
      />

      {!state.hasSeenWelcome && (
        <WelcomeOverlay
          onDismiss={dismissWelcome}
          onQuickJumpRealm={handleQuickJumpRealm}
        />
      )}

      {/* Campaign Gate Banner when a locked topic is targeted */}
      {campaignGateAlert && !activeNode && (
        <div
          role="alert"
          className="bg-amber-950/90 border-b border-amber-400/40 px-4 py-2.5 text-xs text-amber-100"
        >
          <div className="max-w-[1440px] mx-auto flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Lock className="w-4 h-4 text-amber-300 shrink-0" />
              <span>
                <strong>{campaignGateAlert.targetTitle}</strong> is locked in Campaign Mode until its prerequisites are mastered.
              </span>
            </div>
            <div className="flex items-center gap-2">
              {campaignGateAlert.nextPrereqId && campaignGateAlert.nextPrereqTitle && (
                <button
                  type="button"
                  onClick={() => enterArena(campaignGateAlert.nextPrereqId!, false)}
                  className="px-3 py-1 rounded-lg bg-amber-500/25 hover:bg-amber-500/35 text-amber-100 font-semibold border border-amber-400/40 flex items-center gap-1 cursor-pointer"
                >
                  <span>Start Next Prerequisite: {campaignGateAlert.nextPrereqTitle}</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              )}
              <button
                type="button"
                aria-label="Dismiss campaign gate message"
                onClick={() => setCampaignGateAlert(null)}
                className="p-1 rounded hover:bg-white/10 cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </div>
      )}

      <main className="flex-1">
        {activeNode ? (
          <ConceptArena
            key={activeNode.id}
            node={activeNode}
            progress={getNodeProgress(activeNode.id)}
            progressMap={state.nodeProgress}
            explorerMode={state.explorerMode}
            cognitiveDepth={state.cognitiveDepth}
            onChangeDepth={setCognitiveDepth}
            zenMode={state.zenMode}
            onToggleZenMode={toggleZenMode}
            historyStack={historyStack}
            session={state.session}
            onUpdateSession={updateSession}
            onBackToMap={() => updateSession({ activeArenaNodeId: null })}
            onBackHistory={handleBackHistory}
            onTeleportNode={(targetId) => enterArena(targetId, true)}
            onShareLink={() =>
              showToast(
                `Share link ready: ?topic=${activeNode.id}&step=${state.session.activeDimension}`
              )
            }
            onRecordParticipation={(dim) => {
              const gained = markParticipationDone(activeNode.id, dim);
              if (gained > 0) {
                showToast(`+${gained} XP Exploration Recorded in ${activeNode.title}!`);
              } else {
                showToast(`Exploration already recorded for ${activeNode.title}.`);
              }
            }}
            onQuestStageSolved={(stageId, totalStages) => {
              const { xpAwarded, completedAllQuests } = recordQuestStageSolved(
                activeNode.id,
                stageId,
                totalStages
              );
              if (completedAllQuests) {
                showToast(`Mastery Star Earned! +${xpAwarded} XP in ${activeNode.title}`);
              } else if (xpAwarded > 0) {
                showToast(`Mission Cleared! +${xpAwarded} XP`);
              }
            }}
            onArcadeComplete={(score, stars) => {
              const xpAwarded = recordArcadeResult(activeNode.id, score, stars);
              showToast(
                xpAwarded > 0
                  ? `Wave Complete: +${xpAwarded} XP & ${stars}★ Mastery!`
                  : `Wave Complete: ${stars}★ (Already Claimed — 0 duplicate XP)`
              );
            }}
            fractionTransfer={
              activeNode.id === FRACTION_TOPIC_ID
                ? {
                    state: getFractionTransferState(state.nodeProgress),
                    onSelectTrack: selectFractionTransferTrack,
                    onChangeStage: setFractionTransferStage,
                    onSubmitGuided: submitGuidedUnitFraction,
                    onSubmitGuidedGeneral: submitGuidedGeneralFraction,
                    onRequestHint: requestFractionTransferHint,
                    onSubmitTransfer: submitFractionTransferAttempt,
                    onNextItem: nextFractionTransferItem,
                    onStartNextSet: startNextFractionTransferSet,
                    onOpenPracticeItem: openFractionTransferPracticeItem,
                  }
                : undefined
            }
          />
        ) : worldView === '3d-cosmos' ? (
          <ConstellationAtlas3D
            selectedNodeId={selectedNodeId}
            onSelectNode={(id) => updateSession({ selectedNodeId: id })}
            onEnterArena={(id) => enterArena(id, false)}
            onTraceLineage={handleTraceLineage}
            progressMap={state.nodeProgress}
            explorerMode={state.explorerMode}
          />
        ) : worldView === '2d-map' ? (
          <DependencyTapestry2D
            selectedNodeId={selectedNodeId}
            onSelectNode={(id) => updateSession({ selectedNodeId: id })}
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
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-5 right-5 z-50 glass-panel px-4 py-3 rounded-2xl border border-cyan-400/40 shadow-[0_0_30px_rgba(34,211,238,0.35)] flex items-center gap-2 text-sm font-semibold text-white"
        >
          <Sparkles className="w-4 h-4 text-amber-300" />
          <span>{toastMsg}</span>
        </div>
      )}
    </div>
  );
}

export default App;
