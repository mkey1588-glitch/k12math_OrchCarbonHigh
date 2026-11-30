import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Compass,
  FlaskConical,
  Lightbulb,
  Lock,
  RefreshCw,
} from 'lucide-react';
import { FractionTransferState } from '../../types/curriculum';
import {
  FRACTION_TRANSFER_ITEMS,
  GUIDED_UNIT_FRACTION_ITEM,
} from '../../data/mathModels';
import { soundEngine } from '../../audio/soundEngine';

export interface FractionTransferHandlers {
  state: FractionTransferState;
  onChangeStage: (stage: FractionTransferState['stage']) => void;
  onSubmitGuided: (choiceIdx: number) => { correct: boolean };
  onRequestHint: () => void;
  onSubmitTransfer: (
    choiceIdx: number
  ) =>
    | 'transfer_earned'
    | 'already_earned'
    | 'assisted_practice_recorded'
    | 'wrong_practice_recorded';
  onNextItem: () => void;
}

interface FractionTransferFlowProps {
  transfer: FractionTransferHandlers;
  children: React.ReactNode;
}

export const FractionTransferFlow: React.FC<FractionTransferFlowProps> = ({
  transfer,
  children,
}) => {
  const { state: ft } = transfer;
  const activeItem =
    FRACTION_TRANSFER_ITEMS[ft.currentItemIndex % FRACTION_TRANSFER_ITEMS.length];

  const [guidedChoice, setGuidedChoice] = useState<number | null>(null);
  const [guidedFeedback, setGuidedFeedback] = useState<{
    ok: boolean;
    msg: string;
  } | null>(null);

  const [transferChoice, setTransferChoice] = useState<number | null>(null);
  const [transferOutcome, setTransferOutcome] = useState<{
    kind:
      | 'transfer_earned'
      | 'already_earned'
      | 'assisted_practice_recorded'
      | 'wrong_practice_recorded';
    msg: string;
  } | null>(null);

  const exploreHeadingRef = useRef<HTMLHeadingElement | null>(null);
  const guidedHeadingRef = useRef<HTMLHeadingElement | null>(null);
  const transferHeadingRef = useRef<HTMLHeadingElement | null>(null);
  const prevStageRef = useRef<FractionTransferState['stage']>(ft.stage);

  useEffect(() => {
    setTransferChoice(null);
    setTransferOutcome(null);
  }, [ft.currentItemIndex]);

  useEffect(() => {
    if (prevStageRef.current !== ft.stage) {
      prevStageRef.current = ft.stage;
      if (ft.stage === 'explore') exploreHeadingRef.current?.focus();
      else if (ft.stage === 'guided') guidedHeadingRef.current?.focus();
      else if (ft.stage === 'transfer') transferHeadingRef.current?.focus();
    }
  }, [ft.stage]);

  const handleGuidedSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (guidedChoice === null) return;
    const { correct } = transfer.onSubmitGuided(guidedChoice);
    if (correct) {
      soundEngine.playSuccessChord(1);
      setGuidedFeedback({
        ok: true,
        msg: `Corrected! ${GUIDED_UNIT_FRACTION_ITEM.successText}`,
      });
    } else {
      soundEngine.playWrongBuzz();
      setGuidedFeedback({
        ok: false,
        msg: `Not quite (${GUIDED_UNIT_FRACTION_ITEM.choices[guidedChoice]}). ${GUIDED_UNIT_FRACTION_ITEM.guidanceText}`,
      });
    }
  };

  const handleTransferSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (transferChoice === null) return;
    const outcome = transfer.onSubmitTransfer(transferChoice);
    if (outcome === 'transfer_earned') {
      soundEngine.playSuccessChord(2);
      setTransferOutcome({
        kind: outcome,
        msg: `Unaided Transfer Evidence Earned! ${activeItem.successText}`,
      });
    } else if (outcome === 'already_earned') {
      soundEngine.playSuccessChord(1);
      setTransferOutcome({
        kind: outcome,
        msg: `Correct! Unaided Transfer Evidence is already recorded (1/1). ${activeItem.successText}`,
      });
    } else if (outcome === 'assisted_practice_recorded') {
      soundEngine.playClick();
      setTransferOutcome({
        kind: outcome,
        msg: `Assisted Practice Recorded! Because a hint or earlier attempt was used on this item, load a fresh transfer problem to demonstrate unaided understanding.`,
      });
    } else {
      soundEngine.playWrongBuzz();
      setTransferOutcome({
        kind: outcome,
        msg: `Assisted Practice Recorded: ${activeItem.guidanceText} Load a fresh transfer problem to try an unhinted comparison first.`,
      });
    }
  };

  return (
    <div className="space-y-4">
      {/* 3-Stage Stepper & Durable Practice/Transfer Status */}
      <div className="rounded-2xl bg-slate-950/85 border border-cyan-400/25 p-3.5 sm:p-4 space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div
            role="group"
            aria-label="Fraction learning stages"
            className="flex flex-wrap gap-2"
          >
            <button
              type="button"
              aria-pressed={ft.stage === 'explore'}
              onClick={() => {
                soundEngine.playClick();
                transfer.onChangeStage('explore');
              }}
              className={`px-3 py-1.5 rounded-xl text-xs font-semibold border flex items-center gap-1.5 cursor-pointer transition ${
                ft.stage === 'explore'
                  ? 'bg-cyan-500/25 text-white border-cyan-400/50'
                  : 'bg-slate-900/80 text-slate-300 border-white/10 hover:text-white'
              }`}
            >
              <FlaskConical className="w-3.5 h-3.5 text-cyan-300 shrink-0" />
              <span>1. Explore Fraction Lab</span>
            </button>

            <button
              type="button"
              aria-pressed={ft.stage === 'guided'}
              onClick={() => {
                soundEngine.playClick();
                transfer.onChangeStage('guided');
              }}
              className={`px-3 py-1.5 rounded-xl text-xs font-semibold border flex items-center gap-1.5 cursor-pointer transition ${
                ft.stage === 'guided'
                  ? 'bg-amber-500/25 text-white border-amber-400/50'
                  : ft.guidedCorrected
                    ? 'bg-emerald-500/15 text-emerald-200 border-emerald-400/35'
                    : 'bg-slate-900/80 text-slate-300 border-white/10 hover:text-white'
              }`}
            >
              {ft.guidedCorrected ? (
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
              ) : (
                <Compass className="w-3.5 h-3.5 text-amber-300 shrink-0" />
              )}
              <span>2. Guided Comparison</span>
            </button>

            <button
              type="button"
              disabled={!ft.guidedCorrected}
              aria-disabled={!ft.guidedCorrected}
              aria-pressed={ft.stage === 'transfer'}
              onClick={() => {
                if (!ft.guidedCorrected) return;
                soundEngine.playClick();
                transfer.onChangeStage('transfer');
              }}
              className={`px-3 py-1.5 rounded-xl text-xs font-semibold border flex items-center gap-1.5 transition ${
                !ft.guidedCorrected
                  ? 'bg-slate-900/40 text-slate-500 border-white/10 cursor-not-allowed'
                  : ft.stage === 'transfer'
                    ? 'bg-purple-500/25 text-white border-purple-400/50 cursor-pointer'
                    : ft.transferVerified
                      ? 'bg-emerald-500/15 text-emerald-200 border-emerald-400/35 cursor-pointer'
                      : 'bg-slate-900/80 text-slate-300 border-white/10 hover:text-white cursor-pointer'
              }`}
            >
              {ft.transferVerified ? (
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
              ) : !ft.guidedCorrected ? (
                <Lock className="w-3.5 h-3.5 text-slate-500 shrink-0" />
              ) : (
                <ArrowRight className="w-3.5 h-3.5 text-purple-300 shrink-0" />
              )}
              <span>3. Unaided Transfer</span>
            </button>
          </div>

          <div
            role="status"
            aria-live="polite"
            className="text-[11px] font-mono px-2.5 py-1.5 rounded-lg bg-slate-900/90 border border-white/10 text-slate-200"
          >
            Assisted Practice: <strong className="text-amber-300">{ft.assistedPracticeCount}</strong> •
            Unaided Transfer:{' '}
            <strong className={ft.transferVerified ? 'text-emerald-300' : 'text-slate-300'}>
              {ft.transferVerified ? 'Verified (1/1)' : 'Not yet earned'}
            </strong>
          </div>
        </div>
      </div>

      {/* STAGE 1: Interactive Fraction Lab Exploration */}
      {ft.stage === 'explore' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 px-1">
            <h3
              ref={exploreHeadingRef}
              tabIndex={-1}
              className="text-sm font-bold text-cyan-200 focus:outline-none"
            >
              Stage 1: Explore the Visual Fraction &amp; Decimal Models
            </h3>
            <button
              type="button"
              onClick={() => {
                soundEngine.playClick();
                transfer.onChangeStage('guided');
              }}
              className="px-3.5 py-2 rounded-xl bg-amber-500/20 hover:bg-amber-500/30 text-amber-100 border border-amber-400/40 text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
            >
              <span>Continue to Guided Comparison</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
          {children}
        </div>
      )}

      {/* STAGE 2: Guided Unit-Fraction Comparison (Interactive lab readouts unmounted) */}
      {ft.stage === 'guided' && (
        <form
          onSubmit={handleGuidedSubmit}
          className="rounded-2xl bg-slate-950/90 border border-amber-400/30 p-4 sm:p-5 space-y-4"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-amber-500/15 text-amber-200 border border-amber-400/30">
              {GUIDED_UNIT_FRACTION_ITEM.contextBadge}
            </span>
            <button
              type="button"
              onClick={() => {
                soundEngine.playClick();
                transfer.onChangeStage('explore');
              }}
              className="px-2.5 py-1 rounded-lg bg-slate-900 hover:bg-slate-800 text-slate-300 border border-white/10 text-xs flex items-center gap-1 cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Back to Explore Lab</span>
            </button>
          </div>

          <h3
            ref={guidedHeadingRef}
            tabIndex={-1}
            className="text-base font-bold text-white focus:outline-none"
          >
            Stage 2: Guided Unit-Fraction Comparison
          </h3>

          <fieldset className="space-y-3">
            <legend className="text-sm text-slate-200 leading-relaxed font-medium">
              {GUIDED_UNIT_FRACTION_ITEM.prompt}
            </legend>
            <div className="grid grid-cols-1 gap-2 pt-1">
              {GUIDED_UNIT_FRACTION_ITEM.choices.map((choiceText, idx) => {
                const selected = guidedChoice === idx;
                return (
                  <label
                    key={choiceText}
                    className={`flex items-center gap-3 p-3 rounded-xl border text-xs sm:text-sm cursor-pointer transition ${
                      selected
                        ? 'bg-amber-500/20 border-amber-400/55 text-white font-semibold'
                        : 'bg-slate-900/80 border-white/10 text-slate-200 hover:border-white/25'
                    }`}
                  >
                    <input
                      type="radio"
                      name="guided-unit-fraction"
                      value={idx}
                      checked={selected}
                      onChange={() => setGuidedChoice(idx)}
                      className="accent-amber-400 shrink-0"
                    />
                    <span>{choiceText}</span>
                  </label>
                );
              })}
            </div>
          </fieldset>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="submit"
              disabled={guidedChoice === null}
              className="px-4 py-2 rounded-xl bg-gradient-to-r from-amber-500 to-cyan-500 hover:from-amber-400 hover:to-cyan-400 disabled:opacity-50 text-white text-xs font-bold cursor-pointer disabled:cursor-not-allowed"
            >
              Check Comparison
            </button>

            {ft.guidedCorrected && (
              <button
                type="button"
                onClick={() => {
                  soundEngine.playClick();
                  transfer.onChangeStage('transfer');
                }}
                className="px-4 py-2 rounded-xl bg-purple-500/25 hover:bg-purple-500/35 text-purple-100 border border-purple-400/45 text-xs font-bold flex items-center gap-1.5 cursor-pointer"
              >
                <span>Continue to Unaided Transfer</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          {guidedFeedback && (
            <div
              role={guidedFeedback.ok ? 'status' : 'alert'}
              aria-live="polite"
              className={`p-3 rounded-xl border text-xs font-medium ${
                guidedFeedback.ok
                  ? 'bg-emerald-500/15 border-emerald-400/40 text-emerald-100'
                  : 'bg-rose-500/15 border-rose-400/40 text-rose-100'
              }`}
            >
              {guidedFeedback.msg}
            </div>
          )}

          {!guidedFeedback && ft.guidedCorrected && (
            <div
              role="status"
              className="p-3 rounded-xl border bg-emerald-500/15 border-emerald-400/40 text-emerald-100 text-xs font-medium"
            >
              Guided comparison corrected! Proceed to Stage 3 to demonstrate unaided transfer on a fresh problem.
            </div>
          )}
        </form>
      )}

      {/* STAGE 3: Unaided Fraction Transfer (Different denominators & context; zero answer leaks) */}
      {ft.stage === 'transfer' && (
        <form
          onSubmit={handleTransferSubmit}
          className="rounded-2xl bg-slate-950/90 border border-purple-400/35 p-4 sm:p-5 space-y-4"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-purple-500/15 text-purple-200 border border-purple-400/30">
              {activeItem.contextBadge}
            </span>
            <button
              type="button"
              onClick={() => {
                soundEngine.playClick();
                transfer.onChangeStage('guided');
              }}
              className="px-2.5 py-1 rounded-lg bg-slate-900 hover:bg-slate-800 text-slate-300 border border-white/10 text-xs flex items-center gap-1 cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Back to Guided Comparison</span>
            </button>
          </div>

          <h3
            ref={transferHeadingRef}
            tabIndex={-1}
            className="text-base font-bold text-white focus:outline-none"
          >
            Stage 3: Unaided Fraction Transfer
          </h3>

          <fieldset className="space-y-3">
            <legend className="text-sm text-slate-200 leading-relaxed font-medium">
              {activeItem.prompt}
            </legend>
            <div className="grid grid-cols-1 gap-2 pt-1">
              {activeItem.choices.map((choiceText, idx) => {
                const selected = transferChoice === idx;
                return (
                  <label
                    key={choiceText}
                    className={`flex items-center gap-3 p-3 rounded-xl border text-xs sm:text-sm cursor-pointer transition ${
                      selected
                        ? 'bg-purple-500/25 border-purple-400/60 text-white font-semibold'
                        : 'bg-slate-900/80 border-white/10 text-slate-200 hover:border-white/25'
                    }`}
                  >
                    <input
                      type="radio"
                      name={`transfer-item-${activeItem.id}`}
                      value={idx}
                      checked={selected}
                      onChange={() => setTransferChoice(idx)}
                      className="accent-purple-400 shrink-0"
                    />
                    <span>{choiceText}</span>
                  </label>
                );
              })}
            </div>
          </fieldset>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="submit"
              disabled={transferChoice === null}
              className="px-4 py-2 rounded-xl bg-gradient-to-r from-purple-500 to-cyan-500 hover:from-purple-400 hover:to-cyan-400 disabled:opacity-50 text-white text-xs font-bold cursor-pointer disabled:cursor-not-allowed"
            >
              Submit Transfer Answer
            </button>

            <button
              type="button"
              onClick={() => {
                soundEngine.playClick();
                transfer.onRequestHint();
              }}
              className="px-3 py-2 rounded-xl bg-amber-500/15 hover:bg-amber-500/25 text-amber-200 border border-amber-400/35 text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
            >
              <Lightbulb className="w-3.5 h-3.5" />
              <span>Optional Hint (Counts as Practice)</span>
            </button>

            {(ft.currentItemHinted ||
              ft.currentItemWrongAttempted ||
              transferOutcome !== null) && (
              <button
                type="button"
                onClick={() => {
                  soundEngine.playClick();
                  setTransferChoice(null);
                  setTransferOutcome(null);
                  transfer.onNextItem();
                  transferHeadingRef.current?.focus();
                }}
                className="px-3.5 py-2 rounded-xl bg-cyan-500/20 hover:bg-cyan-500/30 text-cyan-100 border border-cyan-400/40 text-xs font-bold flex items-center gap-1.5 cursor-pointer"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                <span>
                  {ft.transferVerified &&
                  (transferOutcome?.kind === 'transfer_earned' ||
                    transferOutcome?.kind === 'already_earned')
                    ? 'Practice Another Fresh Item'
                    : 'Load Fresh Transfer Problem'}
                </span>
              </button>
            )}
          </div>

          {ft.currentItemHinted && (
            <div
              role="note"
              className="p-3 rounded-xl bg-amber-950/45 border border-amber-400/35 text-xs text-amber-100"
            >
              <strong>Hint (Assisted Practice): </strong>
              {activeItem.guidanceText}
            </div>
          )}

          {transferOutcome && (
            <div
              role={transferOutcome.kind === 'wrong_practice_recorded' ? 'alert' : 'status'}
              aria-live="polite"
              className={`p-3 rounded-xl border text-xs font-medium ${
                transferOutcome.kind === 'transfer_earned' ||
                transferOutcome.kind === 'already_earned'
                  ? 'bg-emerald-500/15 border-emerald-400/45 text-emerald-100'
                  : transferOutcome.kind === 'assisted_practice_recorded'
                    ? 'bg-amber-500/15 border-amber-400/45 text-amber-100'
                    : 'bg-rose-500/15 border-rose-400/45 text-rose-100'
              }`}
            >
              {transferOutcome.msg}
            </div>
          )}
        </form>
      )}
    </div>
  );
};
