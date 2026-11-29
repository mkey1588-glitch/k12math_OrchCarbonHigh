import React, { useMemo, useState } from 'react';
import {
  GitBranch,
  Sparkles,
  ArrowRight,
  Star,
  Link2,
  Eye,
  EyeOff,
  Lock,
} from 'lucide-react';
import { ALL_NODES, NODE_BY_ID } from '../../data/curriculumIndex';
import { REALMS, STRANDS, STRAND_ORDER } from '../../data/realmsAndStrands';
import {
  DEPENDENCY_EDGES,
  getAncestors,
  getDescendants,
  getTopicAccess,
} from '../../data/dependencyEdges';
import { DependencyEdge, NodeProgress, StrandId } from '../../types/curriculum';
import { soundEngine } from '../../audio/soundEngine';

interface DependencyTapestry2DProps {
  selectedNodeId: string;
  onSelectNode: (nodeId: string) => void;
  onEnterArena: (nodeId: string) => void;
  progressMap: Record<string, NodeProgress>;
  explorerMode: boolean;
  initialLineageMode?: boolean;
}

const COL_X_STEP = 195;
const ROW_Y_STEP = 128;
const PAD_X = 110;
const PAD_Y = 85;
const NODE_W = 166;
const NODE_H = 82;

export const DependencyTapestry2D: React.FC<DependencyTapestry2DProps> = ({
  selectedNodeId,
  onSelectNode,
  onEnterArena,
  progressMap,
  explorerMode,
  initialLineageMode = false,
}) => {
  const [strandFilter, setStrandFilter] = useState<StrandId | 'all'>('all');
  const [showCrossBridges, setShowCrossBridges] = useState(true);
  const [lineageMode, setLineageMode] = useState(initialLineageMode);
  const [selectedEdge, setSelectedEdge] = useState<DependencyEdge | null>(null);

  const ancestors = useMemo(() => new Set(getAncestors(selectedNodeId)), [selectedNodeId]);
  const descendants = useMemo(() => new Set(getDescendants(selectedNodeId)), [selectedNodeId]);

  const nodeCoords = useMemo(() => {
    const map = new Map<string, { cx: number; cy: number; x: number; y: number }>();
    ALL_NODES.forEach((n) => {
      const cx = PAD_X + n.dagCol * COL_X_STEP;
      const cy = PAD_Y + n.dagRow * ROW_Y_STEP;
      map.set(n.id, { cx, cy, x: cx - NODE_W / 2, y: cy - NODE_H / 2 });
    });
    return map;
  }, []);

  const svgWidth = PAD_X * 2 + 9 * COL_X_STEP;
  const svgHeight = PAD_Y * 2 + 4 * ROW_Y_STEP + 20;

  const selectedNode = NODE_BY_ID[selectedNodeId] ?? ALL_NODES[0];
  const selectedAccess = getTopicAccess(selectedNode.id, progressMap, explorerMode, NODE_BY_ID);
  const selectedUnlocked = selectedAccess.unlocked;
  const nextPrereqNode = selectedAccess.nextActionablePrereqId
    ? NODE_BY_ID[selectedAccess.nextActionablePrereqId]
    : null;

  // Ordered ancestral lineage story from K to selected node
  const orderedAncestors = useMemo(() => {
    return Array.from(ancestors)
      .map((id) => NODE_BY_ID[id])
      .filter(Boolean)
      .sort((a, b) => a.dagCol - b.dagCol || a.dagRow - b.dagRow);
  }, [ancestors]);

  return (
    <div className="min-h-[calc(100vh-64px)] cosmic-bg px-4 sm:px-6 py-5">
      <div className="max-w-[1560px] mx-auto flex flex-col gap-4">
        {/* Controls Toolbar */}
        <div className="glass-panel rounded-2xl p-4 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-lg sm:text-xl font-bold text-white flex items-center gap-2">
              <GitBranch className="w-5 h-5 text-purple-300" />
              <span>K–12 Mathematical Dependency Tapestry</span>
            </h1>
            <p className="text-xs text-slate-400">
              Click any topic to trace its K–12 lineage, or click any glowing curve to inspect how concepts transform into higher math.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Strand Filters */}
            <div className="flex flex-wrap items-center gap-1 bg-slate-900/80 p-1 rounded-xl border border-white/10">
              <button
                type="button"
                onClick={() => setStrandFilter('all')}
                className={`px-2.5 py-1 rounded-lg text-xs font-medium cursor-pointer transition ${
                  strandFilter === 'all' ? 'bg-white/15 text-white' : 'text-slate-400 hover:text-white'
                }`}
              >
                All Strands
              </button>
              {STRAND_ORDER.map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => setStrandFilter(s)}
                  className={`px-2.5 py-1 rounded-lg text-xs font-medium cursor-pointer transition ${
                    strandFilter === s
                      ? STRANDS[s].pillClass + ' border'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  {STRANDS[s].shortName}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={() => {
                soundEngine.playClick();
                setLineageMode((v) => !v);
              }}
              className={`px-3 py-1.5 rounded-xl text-xs font-semibold flex items-center gap-1.5 border transition cursor-pointer ${
                lineageMode
                  ? 'bg-amber-500/20 text-amber-200 border-amber-400/50 shadow-[0_0_16px_rgba(245,158,11,0.3)]'
                  : 'bg-slate-900/75 text-slate-300 border-white/10 hover:text-white'
              }`}
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>Trace Full K–12 Lineage</span>
            </button>

            <button
              type="button"
              onClick={() => setShowCrossBridges((v) => !v)}
              className={`px-3 py-1.5 rounded-xl text-xs font-medium flex items-center gap-1.5 border transition cursor-pointer ${
                showCrossBridges
                  ? 'bg-pink-500/15 text-pink-200 border-pink-400/35'
                  : 'bg-slate-900/75 text-slate-400 border-white/10'
              }`}
            >
              {showCrossBridges ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
              <span>Secret Bridges</span>
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 xl:grid-cols-[1fr_340px] gap-4">
          {/* Interactive Scrollable DAG Canvas */}
          <div className="glass-panel rounded-2xl p-3 overflow-x-auto cosmic-grid relative">
            {/* Grade Band Headers */}
            <div
              className="relative"
              style={{ width: `${svgWidth}px`, height: `${svgHeight}px` }}
            >
              {/* Realm column background bands */}
              <div
                className="absolute top-2 bottom-2 rounded-2xl bg-emerald-500/5 border border-emerald-500/15 pointer-events-none"
                style={{ left: 16, width: COL_X_STEP * 1.92 }}
              >
                <span className="text-[11px] font-semibold uppercase tracking-wider text-emerald-300 px-3 py-1.5 inline-block">
                  Dawn Grove • Grades K–2
                </span>
              </div>
              <div
                className="absolute top-2 bottom-2 rounded-2xl bg-amber-500/5 border border-amber-500/15 pointer-events-none"
                style={{ left: PAD_X + 1.55 * COL_X_STEP, width: COL_X_STEP * 1.92 }}
              >
                <span className="text-[11px] font-semibold uppercase tracking-wider text-amber-300 px-3 py-1.5 inline-block">
                  Artisan Archipelago • Grades 3–5
                </span>
              </div>
              <div
                className="absolute top-2 bottom-2 rounded-2xl bg-cyan-500/5 border border-cyan-500/15 pointer-events-none"
                style={{ left: PAD_X + 3.55 * COL_X_STEP, width: COL_X_STEP * 1.92 }}
              >
                <span className="text-[11px] font-semibold uppercase tracking-wider text-cyan-300 px-3 py-1.5 inline-block">
                  Mechanist Citadel • Grades 6–8
                </span>
              </div>
              <div
                className="absolute top-2 bottom-2 rounded-2xl bg-purple-500/5 border border-purple-500/15 pointer-events-none"
                style={{ left: PAD_X + 5.55 * COL_X_STEP, width: COL_X_STEP * 3.92 }}
              >
                <span className="text-[11px] font-semibold uppercase tracking-wider text-purple-300 px-3 py-1.5 inline-block">
                  Astral Spire • Grades 9–12
                </span>
              </div>

              {/* SVG Edges Layer */}
              <svg
                width={svgWidth}
                height={svgHeight}
                className="absolute inset-0 pointer-events-none"
              >
                <defs>
                  <marker id="arrow-cyan" markerWidth="7" markerHeight="7" refX="6" refY="3.5" orient="auto">
                    <polygon points="0 0, 7 3.5, 0 7" fill="#38bdf8" />
                  </marker>
                  <marker id="arrow-gold" markerWidth="8" markerHeight="8" refX="6" refY="4" orient="auto">
                    <polygon points="0 0, 8 4, 0 8" fill="#fbbf24" />
                  </marker>
                  <marker id="arrow-pink" markerWidth="7" markerHeight="7" refX="6" refY="3.5" orient="auto">
                    <polygon points="0 0, 7 3.5, 0 7" fill="#f472b6" />
                  </marker>
                </defs>
                {DEPENDENCY_EDGES.map((edge) => {
                  if (edge.kind === 'cross_bridge' && !showCrossBridges) return null;
                  const fromPos = nodeCoords.get(edge.from);
                  const toPos = nodeCoords.get(edge.to);
                  if (!fromPos || !toPos) return null;

                  const x1 = fromPos.cx + NODE_W / 2 - 4;
                  const y1 = fromPos.cy;
                  const x2 = toPos.cx - NODE_W / 2 + 4;
                  const y2 = toPos.cy;
                  const dx = Math.max(40, Math.abs(x2 - x1) * 0.45);
                  const d =
                    edge.kind === 'cross_bridge'
                      ? `M ${fromPos.cx} ${fromPos.cy} Q ${(fromPos.cx + toPos.cx) / 2} ${Math.min(fromPos.cy, toPos.cy) - 55}, ${toPos.cx} ${toPos.cy}`
                      : `M ${x1} ${y1} C ${x1 + dx} ${y1}, ${x2 - dx} ${y2}, ${x2} ${y2}`;

                  const isDirect = edge.from === selectedNodeId || edge.to === selectedNodeId;
                  const isLineageEdge =
                    lineageMode &&
                    edge.kind === 'prerequisite' &&
                    (edge.from === selectedNodeId || ancestors.has(edge.from)) &&
                    (edge.to === selectedNodeId || ancestors.has(edge.to) || descendants.has(edge.to));
                  const isSelectedEdge = selectedEdge?.id === edge.id;

                  let stroke = edge.kind === 'cross_bridge' ? '#f472b6' : '#38bdf8';
                  let opacity = 0.24;
                  let width = 1.6;
                  if (isSelectedEdge || isDirect || isLineageEdge) {
                    stroke =
                      edge.kind === 'cross_bridge'
                        ? '#f472b6'
                        : edge.to === selectedNodeId || ancestors.has(edge.to)
                        ? '#fbbf24'
                        : '#22d3ee';
                    opacity = 0.95;
                    width = 2.8;
                  } else if (lineageMode) {
                    opacity = 0.08;
                  }

                  return (
                    <g key={edge.id}>
                      {/* Invisible thick clickable hit path */}
                      <path
                        d={d}
                        fill="none"
                        stroke="transparent"
                        strokeWidth={14}
                        className="pointer-events-auto cursor-pointer"
                        onClick={() => {
                          soundEngine.playClick();
                          setSelectedEdge(edge);
                        }}
                      />
                      <path
                        d={d}
                        fill="none"
                        stroke={stroke}
                        strokeOpacity={opacity}
                        strokeWidth={width}
                        strokeDasharray={edge.kind === 'cross_bridge' ? '5 5' : undefined}
                        markerEnd={
                          edge.kind === 'cross_bridge'
                            ? 'url(#arrow-pink)'
                            : stroke === '#fbbf24'
                            ? 'url(#arrow-gold)'
                            : 'url(#arrow-cyan)'
                        }
                      />
                    </g>
                  );
                })}
              </svg>

              {/* HTML Node Cards Layer */}
              {ALL_NODES.map((n) => {
                const pos = nodeCoords.get(n.id)!;
                const prog = progressMap[n.id];
                const unlocked = getTopicAccess(n.id, progressMap, explorerMode, NODE_BY_ID).unlocked;
                const isSel = n.id === selectedNodeId;
                const isAnc = ancestors.has(n.id);
                const isDesc = descendants.has(n.id);
                const strandMatch = strandFilter === 'all' || n.strand === strandFilter;

                let dimClass = '';
                if (!strandMatch) dimClass = 'opacity-20';
                else if (lineageMode && !isSel && !isAnc && !isDesc) dimClass = 'opacity-25';

                let ringClass = 'border-white/15 hover:border-white/35';
                if (isSel) {
                  ringClass = 'border-cyan-400 ring-2 ring-cyan-400/50 shadow-[0_0_24px_rgba(34,211,238,0.45)]';
                } else if (lineageMode && isAnc) {
                  ringClass = 'border-amber-400/80 shadow-[0_0_18px_rgba(251,191,36,0.3)]';
                } else if (lineageMode && isDesc) {
                  ringClass = 'border-cyan-400/60 shadow-[0_0_16px_rgba(34,211,238,0.25)]';
                }

                return (
                  <button
                    key={n.id}
                    type="button"
                    onClick={() => {
                      soundEngine.playSelectNode();
                      onSelectNode(n.id);
                      setSelectedEdge(null);
                    }}
                    onDoubleClick={() => {
                      if (unlocked) onEnterArena(n.id);
                    }}
                    style={{
                      left: `${pos.x}px`,
                      top: `${pos.y}px`,
                      width: `${NODE_W}px`,
                      height: `${NODE_H}px`,
                    }}
                    className={`absolute rounded-xl bg-slate-900/90 backdrop-blur-md p-2.5 text-left border transition-all cursor-pointer flex flex-col justify-between ${ringClass} ${dimClass}`}
                  >
                    <div className="flex items-center justify-between gap-1">
                      <span
                        className="text-[10px] font-bold px-1.5 py-0.5 rounded border"
                        style={{
                          color: STRANDS[n.strand].colorHex,
                          borderColor: `${STRANDS[n.strand].colorHex}55`,
                          backgroundColor: `${STRANDS[n.strand].colorHex}18`,
                        }}
                      >
                        {n.grades.replace('Grades ', 'G')}
                      </span>
                      <div className="flex items-center gap-0.5">
                        {!unlocked ? (
                          <Lock className="w-3 h-3 text-slate-500" />
                        ) : (
                          [1, 2, 3].map((s) => (
                            <Star
                              key={s}
                              className={`w-2.5 h-2.5 ${
                                (prog?.stars ?? 0) >= s
                                  ? 'fill-amber-400 text-amber-300'
                                  : 'text-slate-700'
                              }`}
                            />
                          ))
                        )}
                      </div>
                    </div>
                    <div className="text-[11px] font-semibold text-white leading-tight line-clamp-2">
                      {n.title}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Side Inspector Panel */}
          <aside className="glass-panel rounded-2xl p-4 flex flex-col gap-4 h-fit">
            {selectedEdge ? (
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <span
                    className={`text-[11px] font-semibold px-2.5 py-0.5 rounded-full border ${
                      selectedEdge.kind === 'cross_bridge'
                        ? 'bg-pink-500/15 text-pink-200 border-pink-400/35'
                        : 'bg-amber-500/15 text-amber-200 border-amber-400/35'
                    }`}
                  >
                    {selectedEdge.kind === 'cross_bridge' ? 'Secret Cross-Strand Bridge' : 'Prerequisite Edge'}
                  </span>
                  <button
                    type="button"
                    onClick={() => setSelectedEdge(null)}
                    className="text-xs text-slate-400 hover:text-white cursor-pointer"
                  >
                    Close
                  </button>
                </div>

                <h3 className="text-sm font-bold text-white">{selectedEdge.relationship}</h3>
                <p className="text-xs text-slate-300 leading-relaxed bg-slate-900/75 p-3 rounded-xl border border-white/10">
                  {selectedEdge.bridgeExplanation}
                </p>

                <div className="grid grid-cols-1 gap-2">
                  {[selectedEdge.from, selectedEdge.to].map((id, idx) => {
                    const node = NODE_BY_ID[id];
                    if (!node) return null;
                    return (
                      <button
                        key={id}
                        type="button"
                        onClick={() => {
                          onSelectNode(node.id);
                          setSelectedEdge(null);
                        }}
                        className="p-2.5 rounded-xl bg-slate-900/80 hover:bg-slate-800 border border-white/10 text-left cursor-pointer"
                      >
                        <div className="text-[10px] uppercase tracking-wider text-cyan-300">
                          {idx === 0 ? 'Origin Concept' : 'Destination Concept'} ({node.grades})
                        </div>
                        <div className="text-xs font-semibold text-white mt-0.5">{node.title}</div>
                      </button>
                    );
                  })}
                </div>
              </div>
            ) : (
              <div className="space-y-4">
                <div>
                  <span className={`text-[11px] font-semibold px-2 py-0.5 rounded-full border ${REALMS[selectedNode.realmId].badgeClass}`}>
                    {REALMS[selectedNode.realmId].name} • {selectedNode.grades}
                  </span>
                  <h2 className="text-base font-bold text-white mt-2">{selectedNode.title}</h2>
                  <p className="text-xs text-slate-400 mt-1">{selectedNode.summary}</p>
                </div>

                {selectedUnlocked ? (
                  <button
                    type="button"
                    onClick={() => onEnterArena(selectedNode.id)}
                    className="w-full py-2.5 px-4 rounded-xl font-semibold text-sm flex items-center justify-center gap-2 transition cursor-pointer bg-gradient-to-r from-cyan-500 to-purple-600 hover:from-cyan-400 hover:to-purple-500 text-white"
                  >
                    <span>Enter Mission Arena</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                ) : (
                  <div className="space-y-2">
                    <div className="w-full py-2 px-3 rounded-xl bg-slate-800 text-amber-300 border border-amber-400/25 text-xs font-medium flex items-center justify-center gap-1.5">
                      <Lock className="w-3.5 h-3.5" />
                      <span>Locked in Campaign Mode</span>
                    </div>
                    {nextPrereqNode && (
                      <button
                        type="button"
                        onClick={() => onEnterArena(nextPrereqNode.id)}
                        className="w-full py-2 px-3 rounded-xl bg-amber-500/20 hover:bg-amber-500/30 text-amber-200 border border-amber-400/40 text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer"
                      >
                        <span>Start Next Prerequisite: {nextPrereqNode.title}</span>
                        <ArrowRight className="w-3.5 h-3.5 shrink-0" />
                      </button>
                    )}
                  </div>
                )}

                {/* Ancestral Lineage Chain */}
                <div className="border-t border-white/10 pt-3">
                  <div className="text-xs font-semibold text-amber-300 flex items-center gap-1.5 mb-2">
                    <Link2 className="w-3.5 h-3.5" />
                    <span>K–12 Ancestral Chain ({orderedAncestors.length} Foundations)</span>
                  </div>
                  {orderedAncestors.length === 0 ? (
                    <p className="text-xs text-slate-400">This is a root Kindergarten–Grade 2 seed!</p>
                  ) : (
                    <div className="max-h-60 overflow-y-auto space-y-1.5 pr-1">
                      {orderedAncestors.map((anc) => (
                        <button
                          key={anc.id}
                          type="button"
                          onClick={() => onSelectNode(anc.id)}
                          className="w-full text-left px-2.5 py-1.5 rounded-lg bg-slate-900/75 hover:bg-slate-800 border border-white/10 text-xs flex items-center justify-between gap-2 cursor-pointer"
                        >
                          <span className="text-slate-200 truncate">{anc.title}</span>
                          <span className="text-[10px] text-amber-300 shrink-0">{anc.grades}</span>
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            )}
          </aside>
        </div>
      </div>
    </div>
  );
};
