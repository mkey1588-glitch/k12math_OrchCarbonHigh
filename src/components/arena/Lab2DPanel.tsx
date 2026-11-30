import React, { useCallback, useState } from 'react';
import { CheckCircle2, Sparkles, FlaskConical } from 'lucide-react';
import { MathNode } from '../../types/curriculum';
import { ElementaryLabRenderer } from './labs/ElementaryLabs';
import { MiddleSchoolLabRenderer } from './labs/MiddleSchoolLabs';
import { HighSchoolLabRenderer } from './labs/HighSchoolLabs';
import { soundEngine } from '../../audio/soundEngine';
import {
  FractionTransferFlow,
  FractionTransferHandlers,
} from './FractionTransferFlow';

export interface ValidatedDiscoveryState {
  done: boolean;
  statusText: string;
}

interface Lab2DPanelProps {
  node: MathNode;
  isDone: boolean;
  onMarkDone: () => void;
  fractionTransfer?: FractionTransferHandlers;
}

export const Lab2DPanel: React.FC<Lab2DPanelProps> = ({
  node,
  isDone,
  onMarkDone,
  fractionTransfer,
}) => {
  const [checkedPrompts, setCheckedPrompts] = useState<Record<number, boolean>>({});
  const [validatedPrompts, setValidatedPrompts] = useState<ValidatedDiscoveryState[] | null>(null);

  const handleDiscoveryUpdate = useCallback((items: ValidatedDiscoveryState[]) => {
    setValidatedPrompts(items);
  }, []);

  const togglePrompt = (idx: number) => {
    if (validatedPrompts) return; // Input-validated labs require real control states
    soundEngine.playClick();
    setCheckedPrompts((prev) => ({ ...prev, [idx]: !prev[idx] }));
  };

  const interactiveLabAndDiscovery = (
    <div className="space-y-5">
      {/* Main Interactive Lab Canvas/SVG */}
      <div className="glass-card rounded-2xl p-4 sm:p-5">
        <ElementaryLabRenderer kind={node.lab2d.kind} onDiscoveryUpdate={handleDiscoveryUpdate} />
        <MiddleSchoolLabRenderer kind={node.lab2d.kind} />
        <HighSchoolLabRenderer kind={node.lab2d.kind} onDiscoveryUpdate={handleDiscoveryUpdate} />
      </div>

      {/* Guided Discovery Prompts */}
      <div className="glass-card rounded-2xl p-4 border border-white/10 space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-cyan-300">
            <Sparkles className="w-3.5 h-3.5" />
            <span>
              {validatedPrompts
                ? 'Input-Validated Guided Discovery Experiments'
                : 'Guided Discovery Experiments (Click to check off!)'}
            </span>
          </div>
          {validatedPrompts && (
            <span className="text-[11px] font-mono text-emerald-300" role="status" aria-live="polite">
              {validatedPrompts.filter((v) => v.done).length}/{node.lab2d.discoveryPrompts.length} Verified by Inputs
            </span>
          )}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5">
          {node.lab2d.discoveryPrompts.map((prompt, idx) => {
            const validated = validatedPrompts?.[idx];
            const checked = validated ? validated.done : !!checkedPrompts[idx];

            if (validated) {
              return (
                <div
                  key={idx}
                  data-testid={`discovery-item-${idx}`}
                  data-verified={validated.done ? 'true' : 'false'}
                  className={`p-3 rounded-xl text-left text-xs border transition flex items-start gap-2 ${
                    validated.done
                      ? 'bg-emerald-500/15 border-emerald-400/45 text-emerald-100'
                      : 'bg-slate-900/75 border-white/10 text-slate-300'
                  }`}
                >
                  <CheckCircle2
                    className={`w-4 h-4 shrink-0 mt-0.5 ${
                      validated.done ? 'text-emerald-400' : 'text-slate-600'
                    }`}
                  />
                  <div className="space-y-1">
                    <div>{prompt}</div>
                    <div
                      className={`text-[11px] font-semibold ${
                        validated.done ? 'text-emerald-300' : 'text-amber-300/90'
                      }`}
                    >
                      {validated.statusText}
                    </div>
                  </div>
                </div>
              );
            }

            return (
              <button
                key={idx}
                type="button"
                onClick={() => togglePrompt(idx)}
                className={`p-3 rounded-xl text-left text-xs border transition cursor-pointer flex items-start gap-2 ${
                  checked
                    ? 'bg-emerald-500/15 border-emerald-400/40 text-emerald-100'
                    : 'bg-slate-900/75 border-white/10 text-slate-300 hover:border-white/25'
                }`}
              >
                <CheckCircle2
                  className={`w-4 h-4 shrink-0 mt-0.5 ${
                    checked ? 'text-emerald-400' : 'text-slate-600'
                  }`}
                />
                <span>{prompt}</span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );

  return (
    <div className="space-y-5">
      <div className="glass-card rounded-2xl p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 border border-amber-400/20">
        <div>
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-amber-300">
            <FlaskConical className="w-4 h-4" />
            <span>2D Interactive Animation Laboratory</span>
          </div>
          <h2 className="text-lg font-bold text-white mt-0.5">{node.lab2d.title}</h2>
          <p className="text-xs text-slate-300 mt-1">{node.lab2d.instructions}</p>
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
              : 'bg-amber-500/20 hover:bg-amber-500/30 text-amber-200 border-amber-400/40'
          }`}
        >
          <CheckCircle2 className="w-4 h-4" />
          <span>{isDone ? 'Lab Exploration Recorded (+15 XP)' : 'Record Lab Exploration (+15 XP)'}</span>
        </button>
      </div>

      {fractionTransfer ? (
        <FractionTransferFlow transfer={fractionTransfer}>
          {interactiveLabAndDiscovery}
        </FractionTransferFlow>
      ) : (
        interactiveLabAndDiscovery
      )}
    </div>
  );
};
