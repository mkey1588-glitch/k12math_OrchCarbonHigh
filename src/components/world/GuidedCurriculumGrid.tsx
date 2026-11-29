import React, { useMemo, useState } from 'react';
import { Search, Star, ArrowRight, Lock, Sparkles } from 'lucide-react';
import { ALL_NODES, NODE_BY_ID } from '../../data/curriculumIndex';
import { REALMS, REALM_ORDER, STRANDS, STRAND_ORDER } from '../../data/realmsAndStrands';
import { getPrereqEdges, getTopicAccess } from '../../data/dependencyEdges';
import { NodeProgress, RealmId, StrandId } from '../../types/curriculum';
import { soundEngine } from '../../audio/soundEngine';

interface GuidedCurriculumGridProps {
  onEnterArena: (nodeId: string) => void;
  progressMap: Record<string, NodeProgress>;
  explorerMode: boolean;
  initialRealmFilter?: RealmId | 'all';
}

export const GuidedCurriculumGrid: React.FC<GuidedCurriculumGridProps> = ({
  onEnterArena,
  progressMap,
  explorerMode,
  initialRealmFilter = 'all',
}) => {
  const [query, setQuery] = useState('');
  const [realmFilter, setRealmFilter] = useState<RealmId | 'all'>(initialRealmFilter);
  const [strandFilter, setStrandFilter] = useState<StrandId | 'all'>('all');

  const filteredNodes = useMemo(() => {
    const q = query.trim().toLowerCase();
    return ALL_NODES.filter((n) => {
      if (realmFilter !== 'all' && n.realmId !== realmFilter) return false;
      if (strandFilter !== 'all' && n.strand !== strandFilter) return false;
      if (!q) return true;
      return (
        n.title.toLowerCase().includes(q) ||
        n.subtitle.toLowerCase().includes(q) ||
        n.summary.toLowerCase().includes(q) ||
        n.grades.toLowerCase().includes(q)
      );
    });
  }, [query, realmFilter, strandFilter]);

  return (
    <div className="min-h-[calc(100vh-64px)] cosmic-bg px-4 sm:px-6 py-6">
      <div className="max-w-[1440px] mx-auto space-y-6">
        {/* Search & Filters */}
        <div className="glass-panel rounded-2xl p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="relative flex-1 max-w-md">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search any K–12 concept (fractions, Pythagoras, Bayes, integrals...)"
              className="w-full pl-10 pr-4 py-2 rounded-xl bg-slate-900/90 border border-white/10 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-cyan-400"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setRealmFilter('all')}
              className={`px-3 py-1.5 rounded-xl text-xs font-medium cursor-pointer border ${
                realmFilter === 'all'
                  ? 'bg-cyan-500/20 text-white border-cyan-400/40'
                  : 'bg-slate-900/70 text-slate-400 border-white/10 hover:text-white'
              }`}
            >
              All Grades (24)
            </button>
            {REALM_ORDER.map((rId) => {
              const r = REALMS[rId];
              return (
                <button
                  key={rId}
                  type="button"
                  onClick={() => setRealmFilter(rId)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-medium cursor-pointer border ${
                    realmFilter === rId
                      ? r.badgeClass
                      : 'bg-slate-900/70 text-slate-400 border-white/10 hover:text-white'
                  }`}
                >
                  {r.grades}
                </button>
              );
            })}

            <select
              value={strandFilter}
              onChange={(e) => setStrandFilter(e.target.value as StrandId | 'all')}
              className="px-3 py-1.5 rounded-xl bg-slate-900/90 border border-white/10 text-xs text-slate-200 focus:outline-none focus:border-cyan-400 cursor-pointer"
            >
              <option value="all">All Strands</option>
              {STRAND_ORDER.map((s) => (
                <option key={s} value={s}>
                  {STRANDS[s].name}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Realm Sections */}
        {REALM_ORDER.filter((rId) => realmFilter === 'all' || realmFilter === rId).map((rId) => {
          const realm = REALMS[rId];
          const nodes = filteredNodes.filter((n) => n.realmId === rId);
          if (nodes.length === 0) return null;

          return (
            <section key={rId} className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2 px-1">
                <div>
                  <div className="flex items-center gap-2">
                    <span className={`text-xs font-bold px-2.5 py-0.5 rounded-full border ${realm.badgeClass}`}>
                      {realm.grades} • {realm.ageRange}
                    </span>
                    <h2 className="text-lg font-bold text-white">{realm.name}</h2>
                    <span className="text-xs text-slate-400 hidden sm:inline">
                      ({realm.piagetStage})
                    </span>
                  </div>
                  <p className="text-xs text-slate-400 mt-1">{realm.description}</p>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
                {nodes.map((node) => {
                  const prog = progressMap[node.id];
                  const access = getTopicAccess(node.id, progressMap, explorerMode, NODE_BY_ID);
                  const unlocked = access.unlocked;
                  const nextPrereq = access.nextActionablePrereqId
                    ? NODE_BY_ID[access.nextActionablePrereqId]
                    : null;
                  const prereqs = getPrereqEdges(node.id);
                  const dimsDone = prog
                    ? [prog.learnDone, prog.lab2dDone, prog.studio3dDone, prog.stars >= 1].filter(Boolean).length
                    : 0;

                  return (
                    <div
                      key={node.id}
                      className="glass-card rounded-2xl p-4 flex flex-col justify-between gap-4 hover:border-white/25 transition group"
                    >
                      <div className="space-y-2.5">
                        <div className="flex items-center justify-between gap-2">
                          <span className={`text-[11px] font-medium px-2 py-0.5 rounded-full border ${STRANDS[node.strand].pillClass}`}>
                            {STRANDS[node.strand].shortName} • {node.grades}
                          </span>
                          <div className="flex items-center gap-1">
                            {[1, 2, 3].map((s) => (
                              <Star
                                key={s}
                                className={`w-3.5 h-3.5 ${
                                  (prog?.stars ?? 0) >= s
                                    ? 'fill-amber-400 text-amber-300'
                                    : 'text-slate-700'
                                }`}
                              />
                            ))}
                          </div>
                        </div>

                        <div>
                          <h3 className="text-base font-bold text-white group-hover:text-cyan-200 transition">
                            {node.title}
                          </h3>
                          <p className="text-xs text-cyan-300/80 mt-0.5">{node.subtitle}</p>
                        </div>

                        <p className="text-xs text-slate-400 leading-relaxed line-clamp-2">{node.summary}</p>

                        {prereqs.length > 0 && (
                          <div className="flex flex-wrap gap-1 pt-1">
                            {prereqs.map((e) => {
                              const p = NODE_BY_ID[e.from];
                              if (!p) return null;
                              return (
                                <span
                                  key={e.id}
                                  className="text-[10px] px-2 py-0.5 rounded bg-slate-900/90 text-slate-300 border border-white/10"
                                >
                                  Needs: {p.title.split('&')[0].trim()}
                                </span>
                              );
                            })}
                          </div>
                        )}
                      </div>

                      <div className="pt-2 border-t border-white/10 flex flex-wrap items-center justify-between gap-2">
                        <div className="text-[11px] text-slate-400">
                          {dimsDone}/4 Dimensions Complete
                        </div>
                        {unlocked ? (
                          <button
                            type="button"
                            onClick={() => {
                              soundEngine.playSelectNode();
                              onEnterArena(node.id);
                            }}
                            className="px-3.5 py-2 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition cursor-pointer bg-gradient-to-r from-cyan-500/85 to-purple-600/85 hover:from-cyan-400 hover:to-purple-500 text-white"
                          >
                            <Sparkles className="w-3.5 h-3.5" />
                            <span>Launch Arena</span>
                            <ArrowRight className="w-3.5 h-3.5" />
                          </button>
                        ) : (
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span className="px-2.5 py-1.5 rounded-xl text-[11px] font-medium bg-slate-800 text-slate-400 flex items-center gap-1">
                              <Lock className="w-3 h-3" />
                              <span>Locked</span>
                            </span>
                            {nextPrereq && (
                              <button
                                type="button"
                                onClick={() => {
                                  soundEngine.playSelectNode();
                                  onEnterArena(nextPrereq.id);
                                }}
                                className="px-2.5 py-1.5 rounded-xl text-[11px] font-semibold bg-amber-500/20 hover:bg-amber-500/30 text-amber-200 border border-amber-400/35 flex items-center gap-1 cursor-pointer"
                              >
                                <span>Unlock Next: {nextPrereq.title.split('&')[0].trim()}</span>
                                <ArrowRight className="w-3 h-3" />
                              </button>
                            )}
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>
          );
        })}
      </div>
    </div>
  );
};
