import React from 'react';
import { Sparkles, Compass, Layers, Box, Gamepad2, GitBranch, ArrowRight } from 'lucide-react';
import { REALMS, REALM_ORDER } from '../../data/realmsAndStrands';
import { RealmId } from '../../types/curriculum';
import { soundEngine } from '../../audio/soundEngine';

interface WelcomeOverlayProps {
  onDismiss: () => void;
  onQuickJumpRealm: (realmId: RealmId) => void;
}

export const WelcomeOverlay: React.FC<WelcomeOverlayProps> = ({
  onDismiss,
  onQuickJumpRealm,
}) => {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/85 backdrop-blur-md overflow-y-auto">
      <div className="max-w-4xl w-full glass-panel rounded-3xl p-6 sm:p-8 border border-cyan-400/25 shadow-[0_0_80px_rgba(56,189,248,0.2)] my-auto">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-white/10 pb-5">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-cyan-400 via-indigo-500 to-purple-500 flex items-center justify-center shadow-lg">
              <Sparkles className="w-6 h-6 text-white" />
            </div>
            <div>
              <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight bg-gradient-to-r from-white via-cyan-200 to-purple-300 bg-clip-text text-transparent">
                Welcome to NUMINA
              </h1>
              <p className="text-sm text-slate-300">
                The Living K–12 Mathematics Odyssey — 24 Interconnected Worlds from Kindergarten to Calculus
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => {
              soundEngine.playSelectNode();
              onDismiss();
            }}
            className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-cyan-500 to-purple-600 hover:from-cyan-400 hover:to-purple-500 text-white font-semibold text-sm flex items-center justify-center gap-2 shadow-[0_0_25px_rgba(34,211,238,0.35)] transition cursor-pointer shrink-0"
          >
            <span>Enter 3D Cosmos</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>

        {/* 4 Dimensions Feature Strip */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 my-6">
          <div className="glass-card rounded-2xl p-3.5">
            <Compass className="w-5 h-5 text-emerald-400 mb-2" />
            <h3 className="text-sm font-semibold text-white">4 Cognitive Lenses</h3>
            <p className="text-xs text-slate-400 mt-1">
              Concrete stories, live real-life scenario simulators, visual models &amp; misconception busters tailored by age.
            </p>
          </div>
          <div className="glass-card rounded-2xl p-3.5">
            <Layers className="w-5 h-5 text-amber-400 mb-2" />
            <h3 className="text-sm font-semibold text-white">24 2D Animation Labs</h3>
            <p className="text-xs text-slate-400 mt-1">
              Play with Place-Value Bundlers, Airship Integers, Galton Plinko, Unit Circle Synths &amp; Riemann Packers.
            </p>
          </div>
          <div className="glass-card rounded-2xl p-3.5">
            <Box className="w-5 h-5 text-cyan-400 mb-2" />
            <h3 className="text-sm font-semibold text-white">3D WebGL Spatial Studio</h3>
            <p className="text-xs text-slate-400 mt-1">
              Orbit Base-10 blocks, Conic cone slicers, 3D Phasor helices, Matrix cubes &amp; Calculus Solids of Revolution.
            </p>
          </div>
          <div className="glass-card rounded-2xl p-3.5">
            <Gamepad2 className="w-5 h-5 text-purple-400 mb-2" />
            <h3 className="text-sm font-semibold text-white">Quests, Arcade &amp; DAG</h3>
            <p className="text-xs text-slate-400 mt-1">
              Tactile parameter-tuning missions, dynamic boss waves &amp; a clickable K–12 Dependency Constellation.
            </p>
          </div>
        </div>

        {/* Quick Jump by Cognitive Stage */}
        <div>
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-slate-400 mb-3">
            <GitBranch className="w-4 h-4 text-cyan-400" />
            <span>Or Jump Straight Into a Developmental Realm (All K–12 Open in Free Explore):</span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            {REALM_ORDER.map((id) => {
              const realm = REALMS[id];
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => {
                    soundEngine.playSelectNode();
                    onQuickJumpRealm(id);
                  }}
                  className="text-left p-3.5 rounded-2xl bg-slate-900/75 hover:bg-slate-800/90 border border-white/10 hover:border-white/25 transition group cursor-pointer"
                >
                  <div className="flex items-center justify-between">
                    <span className={`text-[11px] font-semibold px-2 py-0.5 rounded-full border ${realm.badgeClass}`}>
                      {realm.grades}
                    </span>
                    <ArrowRight className="w-3.5 h-3.5 text-slate-500 group-hover:text-white group-hover:translate-x-0.5 transition" />
                  </div>
                  <div className="font-bold text-white mt-2 text-sm">{realm.name}</div>
                  <div className="text-[11px] text-cyan-300/90">{realm.subtitle}</div>
                  <p className="text-[11px] text-slate-400 mt-1.5 line-clamp-2">{realm.description}</p>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};
