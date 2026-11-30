import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  BookOpen,
  FlaskConical,
  Box,
  Gamepad2,
  GitBranch,
  Star,
  CheckCircle2,
  Sprout,
  Wrench,
  Telescope,
  Link2,
} from 'lucide-react';
import {
  ArenaDimension,
  CognitiveDepth,
  ExplanatoryApproach,
  MathNode,
  NodeProgress,
  SessionState,
} from '../../types/curriculum';
import { REALMS, STRANDS } from '../../data/realmsAndStrands';
import { getPrereqEdges, hasMathematicalEvidence } from '../../data/dependencyEdges';
import { LearnLensesPanel } from './LearnLensesPanel';
import { Lab2DPanel } from './Lab2DPanel';
import { FractionTransferHandlers } from './FractionTransferFlow';
import { Math3DStudio } from './Math3DStudio';
import { GameChallengePanel } from './GameChallengePanel';
import { DependencyDrawer } from './DependencyDrawer';
import { soundEngine } from '../../audio/soundEngine';
import { buildTopicShareUrl } from '../../state/useGameStore';

interface ConceptArenaProps {
  node: MathNode;
  progress: NodeProgress;
  progressMap: Record<string, NodeProgress>;
  explorerMode: boolean;
  cognitiveDepth: CognitiveDepth;
  onChangeDepth: (depth: CognitiveDepth) => void;
  zenMode: boolean;
  onToggleZenMode: () => void;
  historyStack: string[];
  session: SessionState;
  onUpdateSession: (patch: Partial<SessionState>) => void;
  onBackToMap: () => void;
  onBackHistory: () => void;
  onTeleportNode: (nodeId: string) => void;
  onShareLink?: (url: string) => void;
  onRecordParticipation: (dim: 'learnDone' | 'lab2dDone' | 'studio3dDone') => void;
  onQuestStageSolved: (stageId: string, totalStages: number) => void;
  onArcadeComplete: (score: number, stars: 0 | 1 | 2 | 3) => void;
  fractionTransfer?: FractionTransferHandlers;
}

export const ConceptArena: React.FC<ConceptArenaProps> = ({
  node,
  progress,
  progressMap,
  explorerMode,
  cognitiveDepth,
  onChangeDepth,
  zenMode,
  onToggleZenMode,
  historyStack,
  session,
  onUpdateSession,
  onBackToMap,
  onBackHistory,
  onTeleportNode,
  onShareLink,
  onRecordParticipation,
  onQuestStageSolved,
  onArcadeComplete,
  fractionTransfer,
}) => {
  const [dimension, setDimension] = useState<ArenaDimension>(session.activeDimension);
  const [showDepDrawer, setShowDepDrawer] = useState(true);
  const tabRefs = useRef<Array<HTMLButtonElement | null>>([]);

  useEffect(() => {
    setDimension(session.activeDimension);
  }, [session.activeDimension]);

  const selectDimension = (dim: ArenaDimension) => {
    soundEngine.playClick();
    setDimension(dim);
    onUpdateSession({ activeDimension: dim });
  };

  const handleTabKeyDown = (e: React.KeyboardEvent<HTMLButtonElement>, idx: number) => {
    let nextIdx: number | null = null;
    if (e.key === 'ArrowRight') {
      e.preventDefault();
      nextIdx = (idx + 1) % tabs.length;
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault();
      nextIdx = (idx - 1 + tabs.length) % tabs.length;
    } else if (e.key === 'Home') {
      e.preventDefault();
      nextIdx = 0;
    } else if (e.key === 'End') {
      e.preventDefault();
      nextIdx = tabs.length - 1;
    }

    if (nextIdx !== null) {
      selectDimension(tabs[nextIdx].id);
      tabRefs.current[nextIdx]?.focus();
    }
  };

  const realm = REALMS[node.realmId];
  const strand = STRANDS[node.strand];
  const prereqs = getPrereqEdges(node.id);
  const readyPrereqs = prereqs.filter((e) => hasMathematicalEvidence(progressMap[e.from])).length;

  const tabs: Array<{
    id: ArenaDimension;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
    done: boolean;
  }> = [
    { id: 'learn', label: '1. Learn & Scenarios', icon: BookOpen, done: progress.learnDone },
    { id: 'lab2d', label: '2. 2D Animation Lab', icon: FlaskConical, done: progress.lab2dDone },
    { id: 'studio3d', label: '3. 3D Spatial Studio', icon: Box, done: progress.studio3dDone },
    {
      id: 'challenge',
      label: '4. Game Arena',
      icon: Gamepad2,
      done: progress.stars >= 1,
    },
  ];

  return (
    <div className="min-h-[calc(100vh-64px)] cosmic-bg px-3 sm:px-6 py-4 sm:py-5">
      <div className="max-w-[1520px] mx-auto space-y-4">
        {/* Arena Header Bar */}
        <div className="glass-panel rounded-2xl p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  soundEngine.playClick();
                  onBackToMap();
                }}
                className="px-3 py-1 rounded-xl bg-slate-900 hover:bg-slate-800 text-xs font-medium text-slate-200 border border-white/10 flex items-center gap-1.5 cursor-pointer"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>Back to Map</span>
              </button>

              {historyStack.length > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    soundEngine.playClick();
                    onBackHistory();
                  }}
                  className="px-3 py-1 rounded-xl bg-amber-500/15 hover:bg-amber-500/25 text-xs font-medium text-amber-200 border border-amber-400/30 cursor-pointer"
                >
                  ← Previous Node
                </button>
              )}

              <span className={`text-[11px] font-semibold px-2.5 py-0.5 rounded-full border ${realm.badgeClass}`}>
                {realm.name} • {node.grades}
              </span>
              <span className={`text-[11px] font-medium px-2.5 py-0.5 rounded-full border ${strand.pillClass}`}>
                {strand.name}
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <h1 className="text-lg sm:text-2xl font-extrabold text-white">{node.title}</h1>
              <div className="flex items-center gap-0.5" aria-label={`Mastery rating ${progress.stars} of 3 stars`}>
                {[1, 2, 3].map((s) => (
                  <Star
                    key={s}
                    className={`w-4 h-4 ${
                      progress.stars >= s ? 'fill-amber-400 text-amber-300' : 'text-slate-700'
                    }`}
                  />
                ))}
              </div>
            </div>
            <p className="text-xs text-slate-300">{node.summary}</p>
          </div>

          {/* Right Controls: Cognitive Depth Switcher & Dependency Drawer Toggle */}
          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <div className="flex items-center gap-1 p-1 rounded-xl bg-slate-900/90 border border-white/10">
              {(
                [
                  { id: 'sprout', label: 'Sprout', icon: Sprout },
                  { id: 'builder', label: 'Builder', icon: Wrench },
                  { id: 'architect', label: 'Architect', icon: Telescope },
                ] as const
              ).map(({ id, label, icon: Icon }) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => {
                    soundEngine.playClick();
                    onChangeDepth(id);
                  }}
                  className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1 transition cursor-pointer ${
                    cognitiveDepth === id
                      ? 'bg-gradient-to-r from-cyan-500/30 to-purple-500/30 text-white border border-cyan-400/40'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span>{label}</span>
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={() => {
                soundEngine.playClick();
                if (typeof window !== 'undefined') {
                  const shareUrl = buildTopicShareUrl(window.location.href, node.id, dimension);
                  try {
                    void navigator.clipboard?.writeText(shareUrl);
                  } catch {
                    // ignore clipboard restrictions
                  }
                  onShareLink?.(shareUrl);
                }
              }}
              aria-label={`Copy share link for ${node.title}`}
              className="px-3 py-2 rounded-xl text-xs font-semibold border bg-slate-900/80 text-cyan-200 border-cyan-400/30 hover:bg-cyan-500/15 flex items-center gap-1.5 cursor-pointer transition"
            >
              <Link2 className="w-3.5 h-3.5" />
              <span>Share Link</span>
            </button>

            <button
              type="button"
              onClick={() => {
                soundEngine.playClick();
                setShowDepDrawer((v) => !v);
              }}
              className={`px-3 py-2 rounded-xl text-xs font-semibold border flex items-center gap-1.5 cursor-pointer transition ${
                showDepDrawer
                  ? 'bg-purple-500/20 text-purple-200 border-purple-400/40'
                  : 'bg-slate-900/80 text-slate-300 border-white/10 hover:text-white'
              }`}
            >
              <GitBranch className="w-3.5 h-3.5" />
              <span>
                Dependencies ({readyPrereqs}/{prereqs.length})
              </span>
            </button>
          </div>
        </div>

        {/* 4 Dimension Navigation Tabs */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5" role="tablist" aria-label="Concept dimensions">
          {tabs.map((tab, idx) => {
            const Icon = tab.icon;
            const active = dimension === tab.id;
            return (
              <button
                key={tab.id}
                ref={(el) => {
                  tabRefs.current[idx] = el;
                }}
                id={`arena-tab-${tab.id}`}
                type="button"
                role="tab"
                aria-selected={active}
                aria-controls={`arena-panel-${tab.id}`}
                tabIndex={active ? 0 : -1}
                onKeyDown={(e) => handleTabKeyDown(e, idx)}
                onClick={() => selectDimension(tab.id)}
                className={`p-3 rounded-2xl border text-left flex items-center justify-between gap-2 transition cursor-pointer ${
                  active
                    ? 'bg-gradient-to-r from-cyan-500/20 to-purple-500/20 border-cyan-400/50 text-white shadow-[0_0_20px_rgba(34,211,238,0.18)]'
                    : 'glass-card text-slate-300 hover:border-white/25'
                }`}
              >
                <div className="flex items-center gap-2">
                  <Icon className={`w-4 h-4 ${active ? 'text-cyan-300' : 'text-slate-400'}`} />
                  <span className="text-xs sm:text-sm font-bold">{tab.label}</span>
                </div>
                {tab.done && <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />}
              </button>
            );
          })}
        </div>

        {/* Main Workspace + Optional Dependency Sidebar */}
        <div className={`grid grid-cols-1 ${showDepDrawer ? 'xl:grid-cols-[1fr_330px]' : ''} gap-5 items-start`}>
          <div className="glass-panel rounded-3xl p-4 sm:p-6">
            {tabs.map((tab) => {
              const isPanelActive = dimension === tab.id;
              return (
                <div
                  key={tab.id}
                  id={`arena-panel-${tab.id}`}
                  role="tabpanel"
                  aria-labelledby={`arena-tab-${tab.id}`}
                  hidden={!isPanelActive}
                  tabIndex={isPanelActive ? 0 : -1}
                >
                  {isPanelActive && tab.id === 'learn' && (
                    <LearnLensesPanel
                      node={node}
                      cognitiveDepth={cognitiveDepth}
                      isDone={progress.learnDone}
                      initialApproachKey={session.activeApproachKey}
                      onChangeApproachKey={(key: ExplanatoryApproach['key']) =>
                        onUpdateSession({ activeApproachKey: key })
                      }
                      onMarkDone={() => onRecordParticipation('learnDone')}
                    />
                  )}
                  {isPanelActive && tab.id === 'lab2d' && (
                    <Lab2DPanel
                      key={node.id}
                      node={node}
                      isDone={progress.lab2dDone}
                      onMarkDone={() => onRecordParticipation('lab2dDone')}
                      fractionTransfer={fractionTransfer}
                    />
                  )}
                  {isPanelActive && tab.id === 'studio3d' && (
                    <Math3DStudio
                      node={node}
                      isDone={progress.studio3dDone}
                      onMarkDone={() => onRecordParticipation('studio3dDone')}
                    />
                  )}
                  {isPanelActive && tab.id === 'challenge' && (
                    <GameChallengePanel
                      node={node}
                      cognitiveDepth={cognitiveDepth}
                      zenMode={zenMode}
                      onToggleZenMode={onToggleZenMode}
                      progress={progress}
                      progressMap={progressMap}
                      explorerMode={explorerMode}
                      initialSubMode={session.challengeSubMode}
                      initialStageIdx={session.questStageIdx}
                      onSubModeChange={(mode) => onUpdateSession({ challengeSubMode: mode })}
                      onStageIdxChange={(idx) => onUpdateSession({ questStageIdx: idx })}
                      onQuestStageSolved={onQuestStageSolved}
                      onArcadeComplete={onArcadeComplete}
                      onTeleportNode={onTeleportNode}
                    />
                  )}
                </div>
              );
            })}
          </div>

          {showDepDrawer && (
            <DependencyDrawer
              nodeId={node.id}
              progressMap={progressMap}
              explorerMode={explorerMode}
              onTeleportNode={onTeleportNode}
              onClose={() => setShowDepDrawer(false)}
            />
          )}
        </div>
      </div>
    </div>
  );
};
