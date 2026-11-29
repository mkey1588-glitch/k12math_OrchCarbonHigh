import React, { useEffect, useState } from 'react';
import {
  Gamepad2,
  Target,
  Shield,
  Flame,
  Lightbulb,
  Star,
  Sparkles,
  CheckCircle2,
  RotateCcw,
  Timer,
  ArrowRight,
} from 'lucide-react';
import {
  ChallengeQuestion,
  CognitiveDepth,
  MathNode,
  NodeProgress,
} from '../../types/curriculum';
import { evaluateTactileQuest } from '../../data/scenarioEvaluators';
import { generateChallengeQuestion } from '../../challenges/questionGenerators';
import { getUnlockEdges } from '../../data/dependencyEdges';
import { NODE_BY_ID } from '../../data/curriculumIndex';
import { soundEngine } from '../../audio/soundEngine';

interface GameChallengePanelProps {
  node: MathNode;
  cognitiveDepth: CognitiveDepth;
  zenMode: boolean;
  onToggleZenMode: () => void;
  progress: NodeProgress;
  onQuestComplete: () => void;
  onArcadeComplete: (score: number, stars: 0 | 1 | 2 | 3, xpGain: number) => void;
  onTeleportNode: (nodeId: string) => void;
}

export const GameChallengePanel: React.FC<GameChallengePanelProps> = ({
  node,
  cognitiveDepth,
  zenMode,
  onToggleZenMode,
  progress,
  onQuestComplete,
  onArcadeComplete,
  onTeleportNode,
}) => {
  const [subMode, setSubMode] = useState<'quest' | 'arcade'>('quest');

  // ====== SUB-MODE A: TACTILE SIMULATION QUEST ======
  const [stageIdx, setStageIdx] = useState(0);
  const [solvedStages, setSolvedStages] = useState<Record<number, boolean>>({});
  const [showQuestHint, setShowQuestHint] = useState(cognitiveDepth === 'sprout');
  const [questFeedback, setQuestFeedback] = useState<{ ok: boolean; msg: string } | null>(null);

  const stage = node.tactileQuests[stageIdx] ?? node.tactileQuests[0];
  const [questVals, setQuestVals] = useState<Record<string, number>>(() => {
    const init: Record<string, number> = {};
    stage.controls.forEach((c) => (init[c.id] = c.initial));
    return init;
  });

  useEffect(() => {
    setStageIdx(0);
    setSolvedStages({});
    setQuestFeedback(null);
  }, [node.id]);

  useEffect(() => {
    const st = node.tactileQuests[stageIdx] ?? node.tactileQuests[0];
    const init: Record<string, number> = {};
    st.controls.forEach((c) => (init[c.id] = c.initial));
    setQuestVals(init);
    setQuestFeedback(null);
    setShowQuestHint(cognitiveDepth === 'sprout');
  }, [node, stageIdx, cognitiveDepth]);

  const currentQuestOutput = evaluateTactileQuest(stage.evaluatorKey, questVals);
  const diffFromTarget = Math.abs(currentQuestOutput - stage.targetValue);
  const closenessPct = Math.max(
    5,
    Math.min(100, Math.round(100 - (diffFromTarget / (Math.abs(stage.targetValue) + 10)) * 100))
  );

  const checkTactileQuest = () => {
    const hit = diffFromTarget <= stage.tolerance;
    if (hit) {
      soundEngine.playSuccessChord(stageIdx + 1);
      const nextSolved = { ...solvedStages, [stageIdx]: true };
      setSolvedStages(nextSolved);
      setQuestFeedback({
        ok: true,
        msg: `Target Locked! ${stage.successInsight}`,
      });
      if (Object.keys(nextSolved).length >= node.tactileQuests.length) {
        soundEngine.playMasteryFanfare();
        onQuestComplete();
      }
    } else {
      soundEngine.playWrongBuzz();
      setQuestFeedback({
        ok: false,
        msg: `Current output is ${currentQuestOutput} ${stage.unit} (Target: ${stage.targetValue} ${stage.unit}). Tune the controls closer!`,
      });
    }
  };

  // ====== SUB-MODE B: STAR-FORGE ARCADE ======
  const [tier, setTier] = useState<1 | 2 | 3>(1);
  const [arcadeActive, setArcadeActive] = useState(false);
  const [questions, setQuestions] = useState<ChallengeQuestion[]>([]);
  const [qIndex, setQIndex] = useState(0);
  const [shields, setShields] = useState(3);
  const [combo, setCombo] = useState(1);
  const [score, setScore] = useState(0);
  const [correctCount, setCorrectCount] = useState(0);
  const [timeLeft, setTimeLeft] = useState(30);
  const [selectedChoice, setSelectedChoice] = useState<number | null>(null);
  const [showVisualHint, setShowVisualHint] = useState(cognitiveDepth === 'sprout');
  const [arcadeFinished, setArcadeFinished] = useState(false);

  const startArcade = (selectedTier: 1 | 2 | 3) => {
    soundEngine.playSelectNode();
    setTier(selectedTier);
    const wave: ChallengeQuestion[] = [
      generateChallengeQuestion(node.id, selectedTier),
      generateChallengeQuestion(node.id, selectedTier),
      generateChallengeQuestion(node.id, selectedTier),
      generateChallengeQuestion(node.id, selectedTier === 1 ? 2 : selectedTier),
      generateChallengeQuestion(node.id, selectedTier === 3 ? 3 : ((selectedTier + 1) as 1 | 2 | 3)),
    ];
    setQuestions(wave);
    setQIndex(0);
    setShields(3);
    setCombo(1);
    setScore(0);
    setCorrectCount(0);
    setTimeLeft(30);
    setSelectedChoice(null);
    setShowVisualHint(cognitiveDepth === 'sprout');
    setArcadeFinished(false);
    setArcadeActive(true);
  };

  useEffect(() => {
    if (!arcadeActive || arcadeFinished || selectedChoice !== null || zenMode || cognitiveDepth === 'sprout') {
      return;
    }
    const timer = setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          soundEngine.playWrongBuzz();
          setSelectedChoice(-1); // Timeout
          setShields((s) => Math.max(0, s - 1));
          setCombo(1);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(timer);
  }, [arcadeActive, arcadeFinished, selectedChoice, zenMode, cognitiveDepth]);

  const currentQ = questions[qIndex];

  const handleAnswer = (idx: number) => {
    if (selectedChoice !== null || !currentQ) return;
    setSelectedChoice(idx);
    if (idx === currentQ.correctIndex) {
      soundEngine.playSuccessChord(combo);
      const bonus = (zenMode ? 15 : timeLeft) * 2;
      setScore((s) => s + (100 + bonus) * combo);
      setCorrectCount((c) => c + 1);
      setCombo((c) => Math.min(5, c + 1));
    } else {
      soundEngine.playWrongBuzz();
      setShields((s) => Math.max(0, s - 1));
      setCombo(1);
    }
  };

  const nextQuestion = () => {
    soundEngine.playClick();
    if (shields <= 0 || qIndex + 1 >= questions.length) {
      const earnedStars: 0 | 1 | 2 | 3 =
        correctCount >= 5 ? 3 : correctCount >= 4 ? 2 : correctCount >= 2 ? 1 : 0;
      const xpGain = 20 + correctCount * 15 + earnedStars * 20;
      if (earnedStars >= 1) soundEngine.playMasteryFanfare();
      onArcadeComplete(score, earnedStars, xpGain);
      setArcadeFinished(true);
    } else {
      setQIndex((i) => i + 1);
      setSelectedChoice(null);
      setTimeLeft(30);
      setShowVisualHint(cognitiveDepth === 'sprout');
    }
  };

  const unlocks = getUnlockEdges(node.id);

  return (
    <div className="space-y-5">
      {/* Sub-Mode Selector */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex gap-2 p-1 rounded-2xl bg-slate-900/90 border border-white/10">
          <button
            type="button"
            onClick={() => setSubMode('quest')}
            className={`px-4 py-2 rounded-xl text-xs sm:text-sm font-bold flex items-center gap-2 transition cursor-pointer ${
              subMode === 'quest'
                ? 'bg-gradient-to-r from-emerald-500/30 to-cyan-500/30 text-white border border-emerald-400/40'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            <Target className="w-4 h-4 text-emerald-300" />
            <span>Tactile Simulation Quest ({Object.keys(solvedStages).length}/{node.tactileQuests.length})</span>
          </button>
          <button
            type="button"
            onClick={() => setSubMode('arcade')}
            className={`px-4 py-2 rounded-xl text-xs sm:text-sm font-bold flex items-center gap-2 transition cursor-pointer ${
              subMode === 'arcade'
                ? 'bg-gradient-to-r from-purple-500/30 to-pink-500/30 text-white border border-purple-400/40'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            <Gamepad2 className="w-4 h-4 text-purple-300" />
            <span>Star-Forge Arcade (Best: {progress.stars}★)</span>
          </button>
        </div>

        <button
          type="button"
          onClick={onToggleZenMode}
          className={`px-3 py-1.5 rounded-xl text-xs font-medium border flex items-center gap-1.5 cursor-pointer ${
            zenMode || cognitiveDepth === 'sprout'
              ? 'bg-emerald-500/15 text-emerald-300 border-emerald-400/35'
              : 'bg-slate-900/80 text-slate-300 border-white/10'
          }`}
        >
          <Timer className="w-3.5 h-3.5" />
          <span>{zenMode || cognitiveDepth === 'sprout' ? 'Zen Mode (Untimed)' : 'Timed Mode (30s)'}</span>
        </button>
      </div>

      {subMode === 'quest' ? (
        <div className="glass-card rounded-2xl p-5 space-y-5 border border-emerald-400/20">
          {/* Stage Pills */}
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 pb-3">
            <div className="flex flex-wrap gap-2">
              {node.tactileQuests.map((st, idx) => (
                <button
                  key={st.id}
                  type="button"
                  onClick={() => setStageIdx(idx)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-semibold border flex items-center gap-1.5 cursor-pointer ${
                    idx === stageIdx
                      ? 'bg-cyan-500/25 text-white border-cyan-400/45'
                      : solvedStages[idx]
                      ? 'bg-emerald-500/15 text-emerald-300 border-emerald-400/35'
                      : 'bg-slate-900/80 text-slate-400 border-white/10'
                  }`}
                >
                  {solvedStages[idx] && <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />}
                  <span>Mission {idx + 1}</span>
                </button>
              ))}
            </div>
            {progress.questDone && (
              <span className="text-xs font-bold text-emerald-300 flex items-center gap-1">
                <Sparkles className="w-4 h-4" />
                <span>All 3 Quests Cleared!</span>
              </span>
            )}
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-center">
            <div className="lg:col-span-7 space-y-4">
              <div>
                <div className="text-[11px] font-bold uppercase tracking-wider text-emerald-300">
                  {stage.targetDescription}
                </div>
                <h3 className="text-lg font-bold text-white mt-0.5">{stage.title}</h3>
                <p className="text-sm text-slate-300 mt-1">{stage.story}</p>
              </div>

              <div className="space-y-3 bg-slate-950/80 rounded-2xl p-4 border border-white/10">
                {stage.controls.map((ctrl) => {
                  const v = questVals[ctrl.id] ?? ctrl.initial;
                  return (
                    <div key={ctrl.id} className="space-y-1">
                      <div className="flex justify-between text-xs">
                        <span className="text-slate-300 font-medium">{ctrl.label}</span>
                        <span className="font-mono font-bold text-cyan-300">
                          {v} {ctrl.unit}
                        </span>
                      </div>
                      <input
                        type="range"
                        min={ctrl.min}
                        max={ctrl.max}
                        step={ctrl.step}
                        value={v}
                        onChange={(e) =>
                          setQuestVals((prev) => ({ ...prev, [ctrl.id]: Number(e.target.value) }))
                        }
                        className="numina-slider w-full"
                      />
                    </div>
                  );
                })}
              </div>

              <div className="flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={checkTactileQuest}
                  className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-emerald-500 to-cyan-500 hover:from-emerald-400 hover:to-cyan-400 text-white font-bold text-sm shadow-lg cursor-pointer"
                >
                  Lock In &amp; Test Calibration!
                </button>
                <button
                  type="button"
                  onClick={() => setShowQuestHint((h) => !h)}
                  className="px-3.5 py-2.5 rounded-xl bg-amber-500/15 text-amber-200 border border-amber-400/30 text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
                >
                  <Lightbulb className="w-4 h-4" />
                  <span>{showQuestHint ? 'Hide Hint' : 'Conceptual Hint'}</span>
                </button>
              </div>

              {showQuestHint && (
                <div className="p-3 rounded-xl bg-amber-950/40 border border-amber-400/30 text-xs text-amber-100">
                  <strong>Hint: </strong>{stage.hint}
                </div>
              )}

              {questFeedback && (
                <div
                  className={`p-3.5 rounded-xl border text-xs font-medium ${
                    questFeedback.ok
                      ? 'bg-emerald-500/15 border-emerald-400/40 text-emerald-200'
                      : 'bg-rose-500/15 border-rose-400/40 text-rose-200'
                  }`}
                >
                  {questFeedback.msg}
                </div>
              )}
            </div>

            {/* Live Calibration Gauge */}
            <div className="lg:col-span-5 rounded-2xl bg-slate-950/90 border border-white/10 p-5 flex flex-col items-center justify-center gap-4 text-center">
              <div className="text-xs uppercase tracking-wider text-slate-400">Live Simulation Gauge</div>
              <div className="relative w-40 h-40 rounded-full border-8 border-slate-800 flex flex-col items-center justify-center shadow-inner">
                <div
                  className="absolute inset-0 rounded-full border-8 border-transparent transition-all duration-300"
                  style={{
                    borderTopColor: diffFromTarget <= stage.tolerance ? '#34d399' : '#22d3ee',
                    borderRightColor: closenessPct > 50 ? '#a855f7' : 'transparent',
                    transform: `rotate(${(closenessPct / 100) * 360}deg)`,
                  }}
                />
                <div className="text-2xl font-extrabold font-mono text-white">
                  {currentQuestOutput}
                </div>
                <div className="text-[11px] text-cyan-300">{stage.unit}</div>
              </div>
              <div className="w-full space-y-1 text-xs">
                <div className="flex justify-between text-slate-400">
                  <span>Target: {stage.targetValue} {stage.unit}</span>
                  <span className="text-cyan-300 font-mono">{closenessPct}% Aligned</span>
                </div>
                <div className="h-2 rounded-full bg-slate-800 overflow-hidden">
                  <div
                    className={`h-full transition-all duration-300 ${
                      diffFromTarget <= stage.tolerance
                        ? 'bg-emerald-400'
                        : 'bg-gradient-to-r from-cyan-400 to-purple-400'
                    }`}
                    style={{ width: `${closenessPct}%` }}
                  />
                </div>
              </div>
            </div>
          </div>
        </div>
      ) : !arcadeActive ? (
        /* Star-Forge Lobby */
        <div className="glass-card rounded-2xl p-6 text-center space-y-5 border border-purple-400/25">
          <div>
            <span className="text-xs font-bold uppercase tracking-wider text-purple-300">
              Dynamic Procedural Challenge Arena
            </span>
            <h3 className="text-xl font-bold text-white mt-1">Star-Forge Wave &amp; Boss Trial</h3>
            <p className="text-xs text-slate-300 max-w-xl mx-auto mt-1">
              Face 5 freshly generated mathematical missions with 3 Shield Crystals and Combo Multipliers. Score 4/5 for 2★ or 5/5 for 3★ Mastery!
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 max-w-2xl mx-auto">
            {[
              { t: 1 as const, name: 'Apprentice Wave', desc: 'Foundational numbers & clear real-world setups', color: 'border-emerald-400/35 hover:bg-emerald-500/15' },
              { t: 2 as const, name: 'Vanguard Wave', desc: 'Multi-step reasoning & misconception traps', color: 'border-cyan-400/35 hover:bg-cyan-500/15' },
              { t: 3 as const, name: 'Grandmaster Trial', desc: 'Deep synthesis & cross-concept mastery', color: 'border-purple-400/35 hover:bg-purple-500/15' },
            ].map((item) => (
              <button
                key={item.t}
                type="button"
                onClick={() => startArcade(item.t)}
                className={`p-4 rounded-2xl bg-slate-900/80 border text-left transition cursor-pointer ${item.color}`}
              >
                <div className="font-bold text-white text-sm">{item.name}</div>
                <p className="text-xs text-slate-400 mt-1">{item.desc}</p>
                <div className="text-xs font-semibold text-cyan-300 mt-3 flex items-center gap-1">
                  <span>Launch Wave</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </div>
              </button>
            ))}
          </div>
        </div>
      ) : arcadeFinished ? (
        /* End-of-Run Mastery Victory Panel */
        <div className="glass-card rounded-2xl p-6 text-center space-y-5 border border-amber-400/30">
          <div className="flex justify-center gap-2">
            {[1, 2, 3].map((s) => {
              const earned = correctCount >= 5 ? 3 : correctCount >= 4 ? 2 : correctCount >= 2 ? 1 : 0;
              return (
                <Star
                  key={s}
                  className={`w-10 h-10 ${
                    earned >= s ? 'fill-amber-400 text-amber-300 drop-shadow-[0_0_12px_rgba(251,191,36,0.7)]' : 'text-slate-700'
                  }`}
                />
              );
            })}
          </div>
          <div>
            <h3 className="text-2xl font-extrabold text-white">
              {correctCount >= 4 ? 'Constellation Mastery Forged!' : 'Wave Complete!'}
            </h3>
            <p className="text-sm text-slate-300 mt-1">
              Solved <strong className="text-emerald-300">{correctCount} / {questions.length}</strong> • Final Score:{' '}
              <strong className="text-cyan-300 font-mono">{score}</strong>
            </p>
          </div>

          {unlocks.length > 0 && (
            <div className="max-w-lg mx-auto p-3.5 rounded-2xl bg-cyan-500/10 border border-cyan-400/25 space-y-2">
              <div className="text-xs font-bold text-cyan-300 uppercase tracking-wider">
                Energized Downstream Horizons
              </div>
              <div className="flex flex-wrap justify-center gap-2">
                {unlocks.map((e) => {
                  const u = NODE_BY_ID[e.to];
                  if (!u) return null;
                  return (
                    <button
                      key={e.id}
                      type="button"
                      onClick={() => onTeleportNode(u.id)}
                      className="px-3 py-1.5 rounded-xl bg-slate-900/90 hover:bg-slate-800 text-xs text-cyan-200 border border-cyan-400/30 cursor-pointer flex items-center gap-1"
                    >
                      <span>{u.title}</span>
                      <ArrowRight className="w-3 h-3" />
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          <div className="flex justify-center gap-3">
            <button
              type="button"
              onClick={() => startArcade(tier)}
              className="px-4 py-2 rounded-xl bg-gradient-to-r from-cyan-500 to-purple-600 text-white text-sm font-semibold flex items-center gap-1.5 cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
              <span>Play New Procedural Wave</span>
            </button>
            <button
              type="button"
              onClick={() => setArcadeActive(false)}
              className="px-4 py-2 rounded-xl bg-slate-800 text-slate-200 text-sm font-medium cursor-pointer"
            >
              Change Tier
            </button>
          </div>
        </div>
      ) : currentQ ? (
        /* Active Question Wave */
        <div className="glass-card rounded-2xl p-5 space-y-4 border border-purple-400/25">
          {/* Arcade HUD Bar */}
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 pb-3">
            <div className="flex items-center gap-3 text-xs">
              <span className="font-bold text-cyan-300">
                Wave {qIndex + 1} / {questions.length}
              </span>
              <div className="flex items-center gap-1" title="Shield Crystals">
                {[1, 2, 3].map((s) => (
                  <Shield
                    key={s}
                    className={`w-4 h-4 ${
                      shields >= s ? 'fill-cyan-400 text-cyan-300' : 'text-slate-700'
                    }`}
                  />
                ))}
              </div>
              <span className="flex items-center gap-1 text-amber-300 font-bold">
                <Flame className="w-4 h-4" />
                {combo}× Combo
              </span>
            </div>

            <div className="flex items-center gap-3 text-xs">
              {!zenMode && cognitiveDepth !== 'sprout' && (
                <span className={`font-mono font-bold ${timeLeft <= 8 ? 'text-rose-400' : 'text-slate-300'}`}>
                  {timeLeft}s
                </span>
              )}
              <span className="font-mono font-bold text-white bg-slate-900 px-3 py-1 rounded-lg border border-white/10">
                Score: {score}
              </span>
            </div>
          </div>

          <h3 className="text-base sm:text-lg font-bold text-white leading-snug">{currentQ.prompt}</h3>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {currentQ.choices.map((choice, idx) => {
              const isPicked = selectedChoice === idx;
              const isRight = idx === currentQ.correctIndex;
              let btnStyle = 'bg-slate-900/80 hover:bg-slate-800 border-white/15 text-slate-100';
              if (selectedChoice !== null) {
                if (isRight) btnStyle = 'bg-emerald-500/20 border-emerald-400 text-emerald-100';
                else if (isPicked) btnStyle = 'bg-rose-500/20 border-rose-400 text-rose-100';
                else btnStyle = 'bg-slate-900/40 border-white/5 text-slate-500';
              }
              return (
                <button
                  key={idx}
                  type="button"
                  disabled={selectedChoice !== null}
                  onClick={() => handleAnswer(idx)}
                  className={`p-3.5 rounded-xl border text-left text-sm font-medium transition cursor-pointer ${btnStyle}`}
                >
                  {choice}
                </button>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
            <button
              type="button"
              onClick={() => setShowVisualHint((v) => !v)}
              className="px-3 py-1.5 rounded-xl bg-amber-500/15 text-amber-200 border border-amber-400/30 text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
            >
              <Lightbulb className="w-3.5 h-3.5" />
              <span>{showVisualHint ? 'Hide Visual Hint' : 'Visual Hint Lens'}</span>
            </button>

            {selectedChoice !== null && (
              <button
                type="button"
                onClick={nextQuestion}
                className="px-5 py-2 rounded-xl bg-gradient-to-r from-cyan-500 to-purple-600 text-white text-sm font-bold flex items-center gap-1.5 cursor-pointer"
              >
                <span>{shields <= 0 || qIndex + 1 >= questions.length ? 'Finish Wave' : 'Next Challenge'}</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            )}
          </div>

          {showVisualHint && (
            <div className="p-3 rounded-xl bg-amber-950/35 border border-amber-400/25 text-xs text-amber-100">
              <strong>Visual Hint: </strong>{currentQ.visualHint}
            </div>
          )}

          {selectedChoice !== null && (
            <div
              className={`p-3.5 rounded-xl border text-xs ${
                selectedChoice === currentQ.correctIndex
                  ? 'bg-emerald-950/40 border-emerald-400/35 text-emerald-100'
                  : 'bg-rose-950/40 border-rose-400/35 text-rose-100'
              }`}
            >
              <strong>
                {selectedChoice === currentQ.correctIndex
                  ? 'Correct! '
                  : selectedChoice === -1
                  ? 'Time Expired! '
                  : 'Not Quite — '}
              </strong>
              {currentQ.explanation}
            </div>
          )}
        </div>
      ) : null}
    </div>
  );
};
