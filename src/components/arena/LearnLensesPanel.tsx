import React, { useEffect, useState } from 'react';
import {
  BookOpen,
  Briefcase,
  Eye,
  Compass,
  AlertTriangle,
  CheckCircle2,
  Sliders,
  Sparkles,
} from 'lucide-react';
import { CognitiveDepth, MathNode } from '../../types/curriculum';
import { evaluateScenarioWidget } from '../../data/scenarioEvaluators';
import { soundEngine } from '../../audio/soundEngine';

interface LearnLensesPanelProps {
  node: MathNode;
  cognitiveDepth: CognitiveDepth;
  isDone: boolean;
  initialApproachKey?: MathNode['approaches'][number]['key'];
  onChangeApproachKey?: (key: MathNode['approaches'][number]['key']) => void;
  onMarkDone: () => void;
}

const APPROACH_ICONS = {
  story_concrete: BookOpen,
  real_world: Briefcase,
  visual_model: Eye,
  formal_bridge: Compass,
};

export const LearnLensesPanel: React.FC<LearnLensesPanelProps> = ({
  node,
  cognitiveDepth,
  isDone,
  initialApproachKey,
  onChangeApproachKey,
  onMarkDone,
}) => {
  const recommendedKey =
    cognitiveDepth === 'sprout'
      ? 'story_concrete'
      : cognitiveDepth === 'builder'
      ? 'real_world'
      : 'formal_bridge';

  const [activeKey, setActiveKey] = useState<string>(initialApproachKey ?? recommendedKey);
  const [revealTruth, setRevealTruth] = useState(false);

  const [sliderVals, setSliderVals] = useState<Record<string, number>>(() => {
    const init: Record<string, number> = {};
    node.scenarioWidget.sliders.forEach((s) => {
      init[s.id] = s.defaultValue;
    });
    return init;
  });

  useEffect(() => {
    const init: Record<string, number> = {};
    node.scenarioWidget.sliders.forEach((s) => {
      init[s.id] = s.defaultValue;
    });
    setSliderVals(init);
    setRevealTruth(false);
    setActiveKey(initialApproachKey ?? recommendedKey);
  }, [node.id, recommendedKey, initialApproachKey]);

  const activeApproach =
    node.approaches.find((a) => a.key === activeKey) ?? node.approaches[0];

  const evalResult = evaluateScenarioWidget(node.scenarioWidget.computeKey, sliderVals);

  return (
    <div className="space-y-6">
      {/* Big Question Hero */}
      <div className="glass-card rounded-2xl p-4 sm:p-5 border border-cyan-400/20 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="text-[11px] font-semibold uppercase tracking-wider text-cyan-300 mb-1">
            Driving Mathematical Question
          </div>
          <h2 className="text-base sm:text-lg font-bold text-white">{node.bigQuestion}</h2>
          <p className="text-xs text-slate-400 mt-1">
            Active Depth Lens:{' '}
            <span className="text-amber-300 font-medium">
              {cognitiveDepth === 'sprout'
                ? 'Sprout (Concrete Stories & Zero Jargon)'
                : cognitiveDepth === 'builder'
                ? 'Builder (Real-Life Scenarios & Visual Mechanics)'
                : 'Architect (Formal Structure & K–12 Bridges)'}
            </span>
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            soundEngine.playSuccessChord(1);
            onMarkDone();
          }}
          className={`px-4 py-2 rounded-xl text-xs font-semibold flex items-center gap-1.5 shrink-0 border transition cursor-pointer ${
            isDone
              ? 'bg-emerald-500/20 text-emerald-300 border-emerald-400/40'
              : 'bg-cyan-500/20 hover:bg-cyan-500/30 text-cyan-200 border-cyan-400/40'
          }`}
        >
          <CheckCircle2 className="w-4 h-4" />
          <span>{isDone ? 'Reading Recorded (+15 XP)' : 'Record Concept Reading (+15 XP)'}</span>
        </button>
      </div>

      {/* 4 Cognitive Approach Tabs */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5">
        {node.approaches.map((app) => {
          const Icon = APPROACH_ICONS[app.key];
          const isSelected = app.key === activeApproach.key;
          const isRecommended = app.key === recommendedKey;
          return (
            <button
              key={app.key}
              type="button"
              onClick={() => {
                soundEngine.playClick();
                setActiveKey(app.key);
                onChangeApproachKey?.(app.key);
              }}
              className={`p-3 rounded-2xl text-left border transition cursor-pointer relative ${
                isSelected
                  ? 'bg-gradient-to-br from-cyan-500/20 to-purple-500/20 border-cyan-400/50 text-white shadow-[0_0_20px_rgba(34,211,238,0.18)]'
                  : 'bg-slate-900/70 border-white/10 text-slate-300 hover:border-white/25'
              }`}
            >
              {isRecommended && (
                <span className="absolute top-2 right-2 text-[9px] uppercase font-bold px-1.5 py-0.5 rounded bg-amber-400/20 text-amber-300 border border-amber-400/30">
                  Suggested
                </span>
              )}
              <div className="flex items-center gap-2 mb-1">
                <Icon className="w-4 h-4 text-cyan-300" />
                <span className="text-xs font-bold">{app.title}</span>
              </div>
              <div className="text-[11px] text-slate-400">{app.badge}</div>
            </button>
          );
        })}
      </div>

      {/* Main Content Split: Explanatory Approach + Interactive Real-Life Scenario Simulator */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Left: Approach Deep Dive */}
        <div className="lg:col-span-7 glass-card rounded-2xl p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-purple-500/15 text-purple-200 border border-purple-400/30">
              {activeApproach.cognitiveTarget}
            </span>
            <span className="text-xs text-slate-400">{activeApproach.badge}</span>
          </div>

          <h3 className="text-lg font-bold text-white">{activeApproach.headline}</h3>

          <div className="space-y-3 text-sm text-slate-200 leading-relaxed">
            {activeApproach.paragraphs.map((p, idx) => (
              <p key={idx}>{p}</p>
            ))}
          </div>

          <div className="rounded-2xl bg-slate-950/75 border border-cyan-400/20 p-4 space-y-2.5">
            <div className="text-xs font-bold uppercase tracking-wider text-cyan-300 flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5" />
              <span>Worked Walkthrough: {activeApproach.exampleWalkthrough.prompt}</span>
            </div>
            <ol className="space-y-1.5 text-xs text-slate-300 list-decimal list-inside">
              {activeApproach.exampleWalkthrough.steps.map((step, i) => (
                <li key={i} className="leading-relaxed">
                  {step}
                </li>
              ))}
            </ol>
            <div className="pt-2 border-t border-white/10 text-xs font-semibold text-emerald-300">
              Key Takeaway: {activeApproach.exampleWalkthrough.takeaway}
            </div>
          </div>
        </div>

        {/* Right: Interactive Real-Life Scenario Simulator + Misconception Buster */}
        <div className="lg:col-span-5 space-y-4">
          <div className="glass-card rounded-2xl p-5 border border-emerald-400/25 space-y-4">
            <div className="flex items-center gap-2">
              <Sliders className="w-4 h-4 text-emerald-300" />
              <h3 className="text-sm font-bold text-white">{node.scenarioWidget.title}</h3>
            </div>
            <p className="text-xs text-slate-400">{node.scenarioWidget.context}</p>

            <div className="space-y-3">
              {node.scenarioWidget.sliders.map((slider) => {
                const val = sliderVals[slider.id] ?? slider.defaultValue;
                return (
                  <div key={slider.id} className="space-y-1">
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-slate-300 font-medium">{slider.label}</span>
                      <span className="font-mono font-bold text-cyan-300">
                        {val} {slider.unit}
                      </span>
                    </div>
                    <input
                      type="range"
                      min={slider.min}
                      max={slider.max}
                      step={slider.step}
                      value={val}
                      onChange={(e) =>
                        setSliderVals((prev) => ({
                          ...prev,
                          [slider.id]: Number(e.target.value),
                        }))
                      }
                      className="w-full numina-slider"
                    />
                  </div>
                );
              })}
            </div>

            <div className="rounded-xl bg-slate-950/80 border border-white/10 p-3.5 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-[11px] uppercase tracking-wider text-slate-400">Live Outcome</span>
                <span className="text-base font-extrabold text-emerald-300 font-mono">
                  {evalResult.primaryResult}
                </span>
              </div>
              <div className="h-2 rounded-full bg-slate-800 overflow-hidden">
                <div
                  className="h-full bg-gradient-to-r from-emerald-400 via-cyan-400 to-purple-400 transition-all duration-300"
                  style={{ width: `${Math.round(evalResult.visualRatio * 100)}%` }}
                />
              </div>
              <p className="text-xs text-slate-300">{evalResult.breakdown}</p>
              <p className="text-[11px] text-cyan-300 font-mono">{evalResult.mathConnection}</p>
            </div>
          </div>

          {/* Misconception Buster */}
          <div className="glass-card rounded-2xl p-5 border border-rose-400/25 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-rose-300 text-xs font-bold uppercase tracking-wider">
                <AlertTriangle className="w-4 h-4" />
                <span>Common Trap &amp; Misconception Buster</span>
              </div>
              <button
                type="button"
                onClick={() => {
                  soundEngine.playClick();
                  setRevealTruth((v) => !v);
                }}
                className="text-xs font-semibold px-2.5 py-1 rounded-lg bg-rose-500/15 hover:bg-rose-500/25 text-rose-200 border border-rose-400/30 cursor-pointer"
              >
                {revealTruth ? 'Hide Proof' : 'Bust This Myth!'}
              </button>
            </div>

            <div className="p-3 rounded-xl bg-rose-950/40 border border-rose-500/25 text-xs text-rose-100">
              <span className="font-bold text-rose-300">Myth: </span>
              {node.misconception.myth}
            </div>

            {revealTruth && (
              <div className="space-y-2 animate-fadeIn">
                <div className="p-3 rounded-xl bg-emerald-950/40 border border-emerald-500/30 text-xs text-emerald-100">
                  <span className="font-bold text-emerald-300">Reality: </span>
                  {node.misconception.truth}
                </div>
                <div className="p-2.5 rounded-xl bg-slate-900/80 border border-white/10 text-[11px] text-cyan-200">
                  <span className="font-semibold">Proof Example: </span>
                  {node.misconception.proofExample}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
