import React, { useState } from 'react';
import {
  Compass,
  GitBranch,
  LayoutGrid,
  Sparkles,
  Star,
  Volume2,
  VolumeX,
  Unlock,
  Lock,
  Music,
  RotateCcw,
} from 'lucide-react';
import { WorldViewMode } from '../../types/curriculum';
import { getPlayerRank } from '../../state/useGameStore';
import { soundEngine } from '../../audio/soundEngine';

interface TopNavHudProps {
  activeView: WorldViewMode;
  inArena: boolean;
  onChangeView: (view: WorldViewMode) => void;
  onReturnToWorld: () => void;
  xp: number;
  totalStars: number;
  maxStars: number;
  explorerMode: boolean;
  onToggleExplorerMode: () => void;
  audioMuted: boolean;
  onToggleAudioMuted: () => void;
  onResetProgress?: () => void;
}

export const TopNavHud: React.FC<TopNavHudProps> = ({
  activeView,
  inArena,
  onChangeView,
  onReturnToWorld,
  xp,
  totalStars,
  maxStars,
  explorerMode,
  onToggleExplorerMode,
  audioMuted,
  onToggleAudioMuted,
  onResetProgress,
}) => {
  const rank = getPlayerRank(xp);
  const pct = Math.min(100, Math.round((rank.currentLevelXp / rank.nextLevelXp) * 100));
  const [ambientOn, setAmbientOn] = useState(soundEngine.isAmbientOn());
  const [confirmingReset, setConfirmingReset] = useState(false);

  const handleToggleAmbient = () => {
    const next = soundEngine.toggleAmbientPad();
    setAmbientOn(next);
  };

  return (
    <header className="sticky top-0 z-40 bg-[#070b1d]/95 backdrop-blur-xl border-b border-white/10 px-3 sm:px-5 py-2 shadow-lg">
      <div className="max-w-[1560px] mx-auto flex flex-wrap lg:flex-nowrap items-center justify-between gap-2">
        {/* Brand + Rank */}
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => {
              soundEngine.playClick();
              onReturnToWorld();
            }}
            className="flex items-center gap-2.5 group text-left cursor-pointer"
          >
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-cyan-400 via-indigo-500 to-purple-500 flex items-center justify-center shadow-[0_0_20px_rgba(56,189,248,0.45)] group-hover:scale-105 transition">
              <Sparkles className="w-5 h-5 text-white" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="font-bold tracking-wider text-sm sm:text-base bg-gradient-to-r from-cyan-200 via-white to-purple-200 bg-clip-text text-transparent">
                  NUMINA
                </span>
                <span className="text-[10px] uppercase tracking-widest px-1.5 py-0.5 rounded bg-cyan-500/15 text-cyan-300 border border-cyan-400/25 hidden sm:inline">
                  K–12 Odyssey
                </span>
              </div>
              <div className="flex items-center gap-2 text-[11px] text-slate-300">
                <span className="text-amber-300 font-medium">
                  Lv.{rank.level} {rank.title}
                </span>
                <span className="text-slate-500">•</span>
                <span className="text-cyan-300 font-mono">{xp} XP</span>
              </div>
            </div>
          </button>

          <div className="hidden xl:flex flex-col w-28 gap-1 ml-1">
            <div className="h-1.5 rounded-full bg-slate-800 overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-cyan-400 to-purple-400 transition-all duration-500"
                style={{ width: `${pct}%` }}
              />
            </div>
            <span className="text-[10px] text-slate-400 text-right">{pct}% to next rank</span>
          </div>
        </div>

        {/* Center View Switcher */}
        <nav className="flex items-center gap-1 p-1 rounded-xl bg-slate-900/90 border border-white/10">
          <button
            type="button"
            onClick={() => {
              soundEngine.playClick();
              onChangeView('3d-cosmos');
            }}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs sm:text-sm font-medium transition cursor-pointer ${
              !inArena && activeView === '3d-cosmos'
                ? 'bg-gradient-to-r from-cyan-500/25 to-purple-500/25 text-white border border-cyan-400/40 shadow-[0_0_14px_rgba(34,211,238,0.2)]'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            <Compass className="w-4 h-4 text-cyan-300" />
            <span>3D Cosmos</span>
          </button>
          <button
            type="button"
            onClick={() => {
              soundEngine.playClick();
              onChangeView('2d-map');
            }}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs sm:text-sm font-medium transition cursor-pointer ${
              !inArena && activeView === '2d-map'
                ? 'bg-gradient-to-r from-cyan-500/25 to-purple-500/25 text-white border border-cyan-400/40 shadow-[0_0_14px_rgba(34,211,238,0.2)]'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            <GitBranch className="w-4 h-4 text-purple-300" />
            <span>Dependency Map</span>
          </button>
          <button
            type="button"
            onClick={() => {
              soundEngine.playClick();
              onChangeView('curriculum-grid');
            }}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs sm:text-sm font-medium transition cursor-pointer ${
              !inArena && activeView === 'curriculum-grid'
                ? 'bg-gradient-to-r from-cyan-500/25 to-purple-500/25 text-white border border-cyan-400/40 shadow-[0_0_14px_rgba(34,211,238,0.2)]'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            <LayoutGrid className="w-4 h-4 text-amber-300" />
            <span>K–12 Atlas</span>
          </button>
        </nav>

        {/* Right Controls: Stars, Explorer/Campaign Toggle, Audio */}
        <div className="flex items-center gap-2">
          <div
            className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-amber-500/10 border border-amber-400/25 text-amber-300 text-xs sm:text-sm font-semibold"
            title="Total Mastery Stars across all 24 K–12 topics"
          >
            <Star className="w-4 h-4 fill-amber-400 text-amber-300" />
            <span>
              {totalStars}/{maxStars}
            </span>
          </div>

          <button
            type="button"
            onClick={() => {
              soundEngine.playClick();
              onToggleExplorerMode();
            }}
            aria-label={explorerMode ? 'Mode: Free Explore K–12 (click to switch to Campaign Lock)' : 'Mode: Campaign Lock (click to switch to Free Explore)'}
            title={
              explorerMode
                ? 'Free Explore ON: Jump directly into any Grade K–12 topic. Click to switch to Campaign Progression.'
                : 'Campaign Mode ON: Master prerequisites to unlock downstream topics. Click to unlock Free Explore.'
            }
            className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium border transition cursor-pointer ${
              explorerMode
                ? 'bg-emerald-500/15 text-emerald-300 border-emerald-400/30 hover:bg-emerald-500/25'
                : 'bg-indigo-500/15 text-indigo-300 border-indigo-400/30 hover:bg-indigo-500/25'
            }`}
          >
            {explorerMode ? <Unlock className="w-3.5 h-3.5" /> : <Lock className="w-3.5 h-3.5" />}
            <span>{explorerMode ? 'Free Explore' : 'Campaign Lock'}</span>
          </button>

          <button
            type="button"
            onClick={handleToggleAmbient}
            title="Toggle subtle cosmic ambient synth pad"
            className={`p-2 rounded-lg border transition cursor-pointer hidden sm:flex ${
              ambientOn && !audioMuted
                ? 'bg-purple-500/20 text-purple-200 border-purple-400/40'
                : 'bg-slate-900/70 text-slate-400 border-white/10 hover:text-white'
            }`}
          >
            <Music className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={onToggleAudioMuted}
            title={audioMuted ? 'Unmute sound effects' : 'Mute sound effects'}
            className="p-2 rounded-lg bg-slate-900/70 border border-white/10 text-slate-300 hover:text-white transition cursor-pointer"
          >
            {audioMuted ? <VolumeX className="w-4 h-4 text-rose-400" /> : <Volume2 className="w-4 h-4 text-cyan-300" />}
          </button>

          {onResetProgress && (
            confirmingReset ? (
              <div className="flex items-center gap-1" role="group" aria-label="Confirm progress reset">
                <button
                  type="button"
                  aria-label="Confirm reset learning progress"
                  onClick={() => {
                    soundEngine.playClick();
                    onResetProgress();
                    setConfirmingReset(false);
                  }}
                  className="px-2 py-1.5 rounded-lg bg-rose-600/80 hover:bg-rose-500 text-white text-[11px] font-semibold border border-rose-400/50 cursor-pointer"
                >
                  Confirm Reset
                </button>
                <button
                  type="button"
                  aria-label="Cancel reset learning progress"
                  onClick={() => setConfirmingReset(false)}
                  className="px-2 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 text-[11px] border border-white/10 cursor-pointer"
                >
                  Cancel
                </button>
              </div>
            ) : (
              <button
                type="button"
                aria-label="Reset learning progress"
                title="Reset learning progress"
                onClick={() => {
                  soundEngine.playClick();
                  setConfirmingReset(true);
                }}
                className="p-2 rounded-lg bg-slate-900/70 border border-white/10 text-slate-400 hover:text-rose-300 hover:border-rose-400/40 transition cursor-pointer"
              >
                <RotateCcw className="w-4 h-4" />
              </button>
            )
          )}
        </div>
      </div>
    </header>
  );
};
