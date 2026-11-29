import React from 'react';
import { GitBranch, ArrowRight, CheckCircle2, Circle, Link2, Sparkles, X, Lock } from 'lucide-react';
import { NODE_BY_ID } from '../../data/curriculumIndex';
import {
  getPrereqEdges,
  getUnlockEdges,
  getCrossBridgeEdges,
  getTopicAccess,
  hasMathematicalEvidence,
} from '../../data/dependencyEdges';
import { NodeProgress } from '../../types/curriculum';
import { soundEngine } from '../../audio/soundEngine';

interface DependencyDrawerProps {
  nodeId: string;
  progressMap: Record<string, NodeProgress>;
  explorerMode: boolean;
  onTeleportNode: (targetId: string) => void;
  onClose?: () => void;
}

export const DependencyDrawer: React.FC<DependencyDrawerProps> = ({
  nodeId,
  progressMap,
  explorerMode,
  onTeleportNode,
  onClose,
}) => {
  const prereqs = getPrereqEdges(nodeId);
  const unlocks = getUnlockEdges(nodeId);
  const bridges = getCrossBridgeEdges(nodeId);

  const renderTargetAction = (targetId: string, label: string, colorClass: string) => {
    const access = getTopicAccess(targetId, progressMap, explorerMode, NODE_BY_ID);
    const targetNode = NODE_BY_ID[targetId];
    if (!targetNode) return null;

    if (access.unlocked) {
      return (
        <button
          type="button"
          onClick={() => {
            soundEngine.playSelectNode();
            onTeleportNode(targetId);
          }}
          className={`mt-1.5 text-[11px] font-semibold flex items-center gap-1 cursor-pointer hover:underline ${colorClass}`}
        >
          <span>{label}</span>
          <ArrowRight className="w-3 h-3" />
        </button>
      );
    }

    const nextNode = access.nextActionablePrereqId ? NODE_BY_ID[access.nextActionablePrereqId] : null;
    return (
      <div className="mt-2 pt-2 border-t border-white/10 space-y-1">
        <div className="flex items-center gap-1 text-[10px] text-amber-300 font-semibold">
          <Lock className="w-3 h-3 shrink-0" />
          <span>Locked in Campaign Mode (requires prerequisite mastery)</span>
        </div>
        {nextNode && (
          <button
            type="button"
            onClick={() => {
              soundEngine.playSelectNode();
              onTeleportNode(nextNode.id);
            }}
            className="text-[11px] font-semibold text-amber-200 hover:text-white flex items-center gap-1 cursor-pointer underline"
          >
            <span>Next Prerequisite: {nextNode.title}</span>
            <ArrowRight className="w-3 h-3" />
          </button>
        )}
      </div>
    );
  };

  return (
    <div className="glass-panel rounded-2xl p-4 space-y-5 border border-white/15">
      <div className="flex items-center justify-between border-b border-white/10 pb-3">
        <div className="flex items-center gap-2">
          <GitBranch className="w-4 h-4 text-cyan-300" />
          <h3 className="text-sm font-bold text-white">Roots, Bridges &amp; Horizons</h3>
        </div>
        {onClose && (
          <button
            type="button"
            aria-label="Close dependency drawer"
            onClick={onClose}
            className="p-1 rounded-lg text-slate-400 hover:text-white hover:bg-white/10 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        )}
      </div>

      {/* Upstream Prerequisites */}
      <div className="space-y-2">
        <div className="text-[11px] font-semibold uppercase tracking-wider text-amber-300">
          Prerequisite Roots ({prereqs.length})
        </div>
        {prereqs.length === 0 ? (
          <p className="text-xs text-slate-400">Foundational K–2 starting pillar — no prior topics required!</p>
        ) : (
          <div className="space-y-2">
            {prereqs.map((edge) => {
              const pNode = NODE_BY_ID[edge.from];
              if (!pNode) return null;
              const pProg = progressMap[pNode.id];
              const mastered = hasMathematicalEvidence(pProg);
              const access = getTopicAccess(pNode.id, progressMap, explorerMode, NODE_BY_ID);
              const nextPrereq = access.nextActionablePrereqId
                ? NODE_BY_ID[access.nextActionablePrereqId]
                : null;
              return (
                <div
                  key={edge.id}
                  className="p-2.5 rounded-xl bg-slate-900/75 border border-amber-400/20 space-y-1"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-white flex items-center gap-1.5">
                      {mastered ? (
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                      ) : access.unlocked ? (
                        <Circle className="w-3.5 h-3.5 text-amber-400/70 shrink-0" />
                      ) : (
                        <Lock className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                      )}
                      <span>{pNode.title}</span>
                    </span>
                    <span className="text-[10px] text-amber-300 shrink-0">{pNode.grades}</span>
                  </div>
                  <p className="text-[11px] text-slate-400 leading-snug">{edge.relationship}</p>
                  {access.unlocked ? (
                    <button
                      type="button"
                      onClick={() => {
                        soundEngine.playSelectNode();
                        onTeleportNode(pNode.id);
                      }}
                      className="text-[11px] font-semibold text-amber-300 hover:text-amber-200 flex items-center gap-1 cursor-pointer"
                    >
                      <span>Open Prerequisite</span>
                      <ArrowRight className="w-3 h-3" />
                    </button>
                  ) : nextPrereq ? (
                    <button
                      type="button"
                      onClick={() => {
                        soundEngine.playSelectNode();
                        onTeleportNode(nextPrereq.id);
                      }}
                      className="text-[11px] font-semibold text-amber-200 underline flex items-center gap-1 cursor-pointer"
                    >
                      <span>Next Prerequisite: {nextPrereq.title}</span>
                      <ArrowRight className="w-3 h-3" />
                    </button>
                  ) : null}
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Cross-Strand Secret Bridges */}
      {bridges.length > 0 && (
        <div className="space-y-2">
          <div className="text-[11px] font-semibold uppercase tracking-wider text-pink-300 flex items-center gap-1">
            <Link2 className="w-3.5 h-3.5" />
            <span>Cross-Curriculum Secret Bridges ({bridges.length})</span>
          </div>
          <div className="space-y-2">
            {bridges.map((edge) => {
              const otherId = edge.from === nodeId ? edge.to : edge.from;
              const other = NODE_BY_ID[otherId];
              if (!other) return null;
              return (
                <div
                  key={edge.id}
                  className="p-2.5 rounded-xl bg-pink-500/10 border border-pink-400/25"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-pink-200">{edge.relationship}</span>
                    <span className="text-[10px] text-pink-300 shrink-0">{other.grades}</span>
                  </div>
                  <p className="text-[11px] text-slate-300 mt-1 leading-snug">{edge.bridgeExplanation}</p>
                  {renderTargetAction(other.id, `Teleport to: ${other.title}`, 'text-pink-300')}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Downstream Horizons */}
      <div className="space-y-2">
        <div className="text-[11px] font-semibold uppercase tracking-wider text-cyan-300 flex items-center gap-1">
          <Sparkles className="w-3.5 h-3.5" />
          <span>Future Horizons Unlocked ({unlocks.length})</span>
        </div>
        {unlocks.length === 0 ? (
          <p className="text-xs text-slate-400">
            Apex Capstone of K–12 Mathematics! Everything from Kindergarten flows into this summit.
          </p>
        ) : (
          <div className="space-y-2">
            {unlocks.map((edge) => {
              const uNode = NODE_BY_ID[edge.to];
              if (!uNode) return null;
              return (
                <div
                  key={edge.id}
                  className="p-2.5 rounded-xl bg-cyan-500/10 border border-cyan-400/25"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-cyan-100">{uNode.title}</span>
                    <span className="text-[10px] text-cyan-300 shrink-0">{uNode.grades}</span>
                  </div>
                  <p className="text-[11px] text-slate-300 mt-1 leading-snug">{edge.bridgeExplanation}</p>
                  {renderTargetAction(uNode.id, `Open ${uNode.title}`, 'text-cyan-300')}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};
