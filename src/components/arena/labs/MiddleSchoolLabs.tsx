import React, { useEffect, useRef, useState } from 'react';
import { Lab2DKind } from '../../../types/curriculum';
import { soundEngine } from '../../../audio/soundEngine';

export const MiddleSchoolLabRenderer: React.FC<{ kind: Lab2DKind }> = ({ kind }) => {
  switch (kind) {
    case 'ratio-mixer-tape':
      return <RatioMixerTapeLab />;
    case 'integer-airship-coords':
      return <IntegerAirshipCoordsLab />;
    case 'balance-scale-equation':
      return <BalanceScaleEquationLab />;
    case 'linear-systems-graph':
      return <LinearSystemsGraphLab />;
    case 'pythagoras-dissection':
      return <PythagorasDissectionLab />;
    case 'galton-plinko-board':
      return <GaltonPlinkoBoardLab />;
    default:
      return null;
  }
};

// 1. Ratio Dye Vat Mixer
const RatioMixerTapeLab: React.FC = () => {
  const [blue, setBlue] = useState(2);
  const [green, setGreen] = useState(3);
  const [scale, setScale] = useState(1);

  const totBlue = blue * scale;
  const totGreen = green * scale;
  const targetRatio = 2 / 3;
  const currentRatio = blue / green;
  const isMatch = Math.abs(currentRatio - targetRatio) < 0.02;

  const mixRgb = `rgb(${Math.round(25 + (1 - currentRatio / (1 + currentRatio)) * 30)}, ${Math.round(
    110 + (green / (blue + green)) * 120
  )}, ${Math.round(130 + (blue / (blue + green)) * 125)})`;

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="rounded-2xl bg-slate-950/85 border border-white/10 p-4 space-y-3">
          <div className="text-xs font-bold text-cyan-300">Base Packet &amp; Batch Multiplier</div>
          <label className="block text-xs text-slate-300">
            Blue Scoops per Packet: <strong className="text-sky-300">{blue}</strong>
            <input type="range" min={1} max={8} value={blue} onChange={(e) => setBlue(Number(e.target.value))} className="numina-slider w-full mt-1" />
          </label>
          <label className="block text-xs text-slate-300">
            Green Scoops per Packet: <strong className="text-emerald-300">{green}</strong>
            <input type="range" min={1} max={8} value={green} onChange={(e) => setGreen(Number(e.target.value))} className="numina-slider w-full mt-1" />
          </label>
          <label className="block text-xs text-amber-300">
            Multiply Whole Batch (×{scale}): <strong>{totBlue} Blue : {totGreen} Green</strong>
            <input type="range" min={1} max={5} value={scale} onChange={(e) => setScale(Number(e.target.value))} className="numina-slider w-full mt-1" />
          </label>
        </div>

        <div className="rounded-2xl bg-slate-950/85 border border-white/10 p-4 flex items-center justify-around gap-4">
          <div className="text-center space-y-2">
            <div className="text-[11px] text-slate-400">Target Master Teal (2:3)</div>
            <div
              className="w-24 h-24 rounded-2xl border-2 border-white/25 mx-auto shadow-lg"
              style={{ backgroundColor: 'rgb(37, 182, 180)' }}
            />
          </div>
          <div className="text-center space-y-2">
            <div className="text-[11px] text-slate-400">Your Mixture ({totBlue}:{totGreen})</div>
            <div
              className="w-24 h-24 rounded-2xl border-2 border-white/25 mx-auto shadow-lg transition-colors"
              style={{ backgroundColor: mixRgb }}
            />
            <span className={`text-xs font-bold ${isMatch ? 'text-emerald-300' : 'text-amber-300'}`}>
              {isMatch ? 'Exact 2:3 Match!' : `Ratio ${(blue / green).toFixed(2)} vs 0.67`}
            </span>
          </div>
        </div>
      </div>

      {/* Tape Diagram */}
      <div className="rounded-2xl bg-slate-950/85 border border-white/10 p-4 space-y-2">
        <div className="text-xs font-bold text-slate-300">Double Tape Diagram ({totBlue + totGreen} Total Scoops)</div>
        <div className="flex gap-1 h-7">
          {Array.from({ length: Math.min(25, totBlue) }).map((_, i) => (
            <div key={`b${i}`} className="flex-1 bg-sky-500/80 rounded border border-sky-300/40" />
          ))}
        </div>
        <div className="flex gap-1 h-7">
          {Array.from({ length: Math.min(25, totGreen) }).map((_, i) => (
            <div key={`g${i}`} className="flex-1 bg-emerald-500/80 rounded border border-emerald-300/40" />
          ))}
        </div>
      </div>
    </div>
  );
};

// 2. Integer Airship Zero-Pairs + 4-Quadrant Radar
const IntegerAirshipCoordsLab: React.FC = () => {
  const [balloons, setBalloons] = useState(4);
  const [sandbags, setSandbags] = useState(6);
  const [radarMode, setRadarMode] = useState(false);
  const [px, setPx] = useState(3);
  const [py, setPy] = useState(-2);
  const [reflect, setReflect] = useState<'none' | 'x' | 'y'>('none');

  const altitude = balloons - sandbags;
  const zeroPairs = Math.min(balloons, sandbags);

  const rx = reflect === 'y' ? -px : px;
  const ry = reflect === 'x' ? -py : py;

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div className="flex gap-1 bg-slate-900 p-1 rounded-xl border border-white/10">
          <button
            type="button"
            onClick={() => setRadarMode(false)}
            className={`px-3 py-1 rounded-lg text-xs font-bold cursor-pointer ${
              !radarMode ? 'bg-cyan-500/25 text-white' : 'text-slate-400'
            }`}
          >
            Airship Zero-Pairs
          </button>
          <button
            type="button"
            onClick={() => setRadarMode(true)}
            className={`px-3 py-1 rounded-lg text-xs font-bold cursor-pointer ${
              radarMode ? 'bg-purple-500/25 text-white' : 'text-slate-400'
            }`}
          >
            4-Quadrant Radar
          </button>
        </div>
      </div>

      {!radarMode ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="rounded-2xl bg-slate-950/85 border border-white/10 p-4 space-y-3">
            <div className="text-xs font-bold text-cyan-300">Buoyancy Controls</div>
            <div className="grid grid-cols-2 gap-2 text-xs">
              <button
                type="button"
                onClick={() => { soundEngine.playClick(); setBalloons((b) => Math.min(10, b + 1)); }}
                className="py-2 px-3 rounded-xl bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-200 border border-emerald-400/30 font-semibold cursor-pointer"
              >
                + Add Balloon (+1)
              </button>
              <button
                type="button"
                onClick={() => { soundEngine.playClick(); setSandbags((s) => Math.min(10, s + 1)); }}
                className="py-2 px-3 rounded-xl bg-amber-500/15 hover:bg-amber-500/25 text-amber-200 border border-amber-400/30 font-semibold cursor-pointer"
              >
                + Add Sandbag (−1)
              </button>
              <button
                type="button"
                onClick={() => { soundEngine.playClick(); setBalloons((b) => Math.max(0, b - 1)); }}
                className="py-2 px-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 border border-white/10 cursor-pointer"
              >
                Pop Balloon (−(+1))
              </button>
              <button
                type="button"
                onClick={() => { soundEngine.playSuccessChord(1); setSandbags((s) => Math.max(0, s - 1)); }}
                className="py-2 px-3 rounded-xl bg-purple-500/20 hover:bg-purple-500/30 text-purple-200 border border-purple-400/35 font-semibold cursor-pointer"
              >
                Cut Sandbag (−(−1)) ↑
              </button>
            </div>
            <div className="p-3 rounded-xl bg-slate-900 text-xs font-mono space-y-1">
              <div className="text-white">
                Net Altitude = (+{balloons}) + (−{sandbags}) ={' '}
                <span className={altitude >= 0 ? 'text-emerald-300 font-bold' : 'text-rose-300 font-bold'}>
                  {altitude >= 0 ? `+${altitude}` : altitude} m
                </span>
              </div>
              <div className="text-slate-400">Zero Pairs canceling: {zeroPairs} pair(s)</div>
            </div>
          </div>

          {/* Vertical Elevation Gauge */}
          <div className="rounded-2xl bg-slate-950/85 border border-white/10 p-4 flex items-center justify-center gap-6">
            <div className="relative w-12 h-56 rounded-full bg-slate-900 border border-white/15 flex flex-col justify-between py-2 items-center text-[10px] text-slate-400">
              <span>+10</span>
              <span className="text-cyan-300 font-bold">0m</span>
              <span>−10</span>
              <div
                className="absolute left-1/2 -translate-x-1/2 w-8 h-8 rounded-full bg-gradient-to-br from-cyan-400 to-purple-500 border-2 border-white flex items-center justify-center text-[10px] font-bold text-white shadow-lg transition-all duration-300"
                style={{ top: `${Math.max(6, Math.min(86, 50 - altitude * 4.2))}%`, transform: 'translate(-50%, -50%)' }}
              >
                {altitude}
              </div>
            </div>
            <div className="text-xs space-y-2 max-w-[200px]">
              <div className="font-semibold text-emerald-300">Balloons (+1): {balloons}</div>
              <div className="font-semibold text-amber-300">Sandbags (−1): {sandbags}</div>
              <p className="text-slate-400 text-[11px]">
                Click <strong>Cut Sandbag (−(−1))</strong> to watch the airship rise even though you subtracted!
              </p>
            </div>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="rounded-2xl bg-slate-950/85 border border-white/10 p-4 space-y-3">
            <label className="block text-xs text-slate-300">
              x-coordinate: <strong className="text-cyan-300">{px}</strong>
              <input type="range" min={-5} max={5} value={px} onChange={(e) => setPx(Number(e.target.value))} className="numina-slider w-full mt-1" />
            </label>
            <label className="block text-xs text-slate-300">
              y-coordinate: <strong className="text-purple-300">{py}</strong>
              <input type="range" min={-5} max={5} value={py} onChange={(e) => setPy(Number(e.target.value))} className="numina-slider w-full mt-1" />
            </label>
            <div className="flex flex-wrap gap-2 text-xs">
              {(['none', 'x', 'y'] as const).map((r) => (
                <button
                  key={r}
                  type="button"
                  onClick={() => setReflect(r)}
                  className={`px-3 py-1.5 rounded-xl border cursor-pointer ${
                    reflect === r ? 'bg-pink-500/25 text-pink-200 border-pink-400/40' : 'bg-slate-900 text-slate-400 border-white/10'
                  }`}
                >
                  {r === 'none' ? 'Original' : r === 'x' ? 'Reflect over X-axis' : 'Reflect over Y-axis'}
                </button>
              ))}
            </div>
            <div className="text-xs font-mono text-emerald-300">
              P = ({px}, {py}) {reflect !== 'none' ? `→ Reflected P′ = (${rx}, ${ry})` : ''}
            </div>
          </div>

          <svg viewBox="-120 -120 240 240" className="w-56 h-56 mx-auto rounded-2xl bg-slate-950 border border-white/10">
            <line x1={-110} y1={0} x2={110} y2={0} stroke="#475569" strokeWidth={1.5} />
            <line x1={0} y1={-110} x2={0} y2={110} stroke="#475569" strokeWidth={1.5} />
            <circle cx={px * 18} cy={-py * 18} r={6} fill="#22d3ee" />
            <text x={px * 18 + 8} y={-py * 18 - 6} fill="#22d3ee" fontSize={10}>P({px},{py})</text>
            {reflect !== 'none' && (
              <>
                <line x1={px * 18} y1={-py * 18} x2={rx * 18} y2={-ry * 18} stroke="#f472b6" strokeDasharray="3 3" />
                <circle cx={rx * 18} cy={-ry * 18} r={6} fill="#f472b6" />
                <text x={rx * 18 + 8} y={-ry * 18 + 12} fill="#f472b6" fontSize={10}>P′({rx},{ry})</text>
              </>
            )}
          </svg>
        </div>
      )}
    </div>
  );
};

// 3. Algebraic Balance Scale
const BalanceScaleEquationLab: React.FC = () => {
  const [lhsX, setLhsX] = useState(2);
  const [lhsC, setLhsC] = useState(4);
  const [rhsX, setRhsX] = useState(0);
  const [rhsC, setRhsC] = useState(12);
  const [testX, setTestX] = useState(3);

  const trueX = (rhsC - lhsC) / (lhsX - rhsX || 1);
  const leftVal = lhsX * testX + lhsC;
  const rightVal = rhsX * testX + rhsC;
  const diff = leftVal - rightVal;
  const tiltDeg = Math.max(-14, Math.min(14, -diff * 1.4));

  const resetPuzzle = (preset: 1 | 2) => {
    soundEngine.playClick();
    if (preset === 1) {
      setLhsX(2); setLhsC(4); setRhsX(0); setRhsC(12); setTestX(2);
    } else {
      setLhsX(4); setLhsC(2); setRhsX(2); setRhsC(10); setTestX(2);
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex gap-2 text-xs">
          <button type="button" onClick={() => resetPuzzle(1)} className="px-3 py-1 rounded-lg bg-slate-800 text-cyan-200 border border-white/10 cursor-pointer">
            Preset: 2x + 4 = 12
          </button>
          <button type="button" onClick={() => resetPuzzle(2)} className="px-3 py-1 rounded-lg bg-slate-800 text-purple-200 border border-white/10 cursor-pointer">
            Preset: 4x + 2 = 2x + 10
          </button>
        </div>
        <div className="text-sm font-mono font-bold text-white bg-slate-950 px-3 py-1.5 rounded-xl border border-white/10">
          {lhsX > 0 ? `${lhsX}x` : ''} {lhsC >= 0 ? `+ ${lhsC}` : `− ${Math.abs(lhsC)}`} ={' '}
          {rhsX > 0 ? `${rhsX}x + ` : ''}{rhsC}
        </div>
      </div>

      {/* Visual Tilting Beam */}
      <div className="rounded-2xl bg-slate-950/85 border border-white/10 p-6 flex flex-col items-center">
        <div
          className="w-full max-w-md h-3 rounded-full bg-gradient-to-r from-cyan-400 via-slate-300 to-purple-400 relative transition-transform duration-300"
          style={{ transform: `rotate(${tiltDeg}deg)` }}
        >
          <div className="absolute -top-12 left-4 px-3 py-1.5 rounded-xl bg-cyan-500/20 border border-cyan-400/50 text-xs font-mono text-cyan-200">
            Left: {leftVal}
          </div>
          <div className="absolute -top-12 right-4 px-3 py-1.5 rounded-xl bg-purple-500/20 border border-purple-400/50 text-xs font-mono text-purple-200">
            Right: {rightVal}
          </div>
        </div>
        <div className="w-0 h-0 border-l-[14px] border-r-[14px] border-b-[24px] border-l-transparent border-r-transparent border-b-amber-400 mt-1" />
        <div className="text-xs font-bold mt-2 text-emerald-300">
          {Math.abs(diff) < 0.01 ? `BALANCED! x = ${testX} solves the equation!` : `Tilted by ${Math.abs(diff)} — adjust Both Sides or test x!`}
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="rounded-xl bg-slate-900/75 border border-white/10 p-3 flex flex-wrap gap-2 text-xs">
          <button
            type="button"
            onClick={() => { setLhsC((c) => c - 2); setRhsC((c) => c - 2); }}
            className="px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 cursor-pointer"
          >
            −2 Both Sides
          </button>
          <button
            type="button"
            onClick={() => { setLhsC((c) => c + 2); setRhsC((c) => c + 2); }}
            className="px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 cursor-pointer"
          >
            +2 Both Sides
          </button>
          {rhsX >= 1 && (
            <button
              type="button"
              onClick={() => { setLhsX((x) => x - 1); setRhsX((x) => x - 1); }}
              className="px-2.5 py-1.5 rounded-lg bg-purple-500/20 hover:bg-purple-500/30 text-purple-200 cursor-pointer"
            >
              −1x Both Sides
            </button>
          )}
          {lhsX > 1 && rhsX === 0 && lhsX % 2 === 0 && (
            <button
              type="button"
              onClick={() => { setLhsX((x) => x / 2); setLhsC((c) => c / 2); setRhsC((c) => c / 2); }}
              className="px-2.5 py-1.5 rounded-lg bg-emerald-500/20 hover:bg-emerald-500/30 text-emerald-200 cursor-pointer"
            >
              ÷2 Both Sides
            </button>
          )}
        </div>

        <label className="rounded-xl bg-slate-900/75 border border-white/10 p-3 text-xs text-slate-300 flex flex-col justify-center">
          <span>
            Test Crate Value x = <strong className="text-amber-300">{testX}</strong> (True root: {trueX})
          </span>
          <input type="range" min={-2} max={10} step={0.5} value={testX} onChange={(e) => setTestX(Number(e.target.value))} className="numina-slider w-full mt-2" />
        </label>
      </div>
    </div>
  );
};

// 4. Linear Functions & Systems Break-Even
const LinearSystemsGraphLab: React.FC = () => {
  const [m1, setM1] = useState(2);
  const [b1, setB1] = useState(1);
  const [m2, setM2] = useState(-1);
  const [b2, setB2] = useState(7);

  const parallel = Math.abs(m1 - m2) < 0.01;
  const ix = parallel ? null : (b2 - b1) / (m1 - m2);
  const iy = ix !== null ? m1 * ix + b1 : null;

  const toSvgX = (x: number) => 180 + x * 24;
  const toSvgY = (y: number) => 150 - y * 15;

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
      <div className="lg:col-span-7 rounded-2xl bg-slate-950/85 border border-white/10 p-3">
        <svg viewBox="0 0 360 300" className="w-full h-72">
          {/* Grid */}
          {[-6, -4, -2, 2, 4, 6].map((g) => (
            <g key={g}>
              <line x1={toSvgX(g)} y1={10} x2={toSvgX(g)} y2={290} stroke="#1e293b" />
              <line x1={10} y1={toSvgY(g)} x2={350} y2={toSvgY(g)} stroke="#1e293b" />
            </g>
          ))}
          <line x1={10} y1={150} x2={350} y2={150} stroke="#475569" strokeWidth={1.5} />
          <line x1={180} y1={10} x2={180} y2={290} stroke="#475569" strokeWidth={1.5} />

          {/* Line 1 */}
          <line
            x1={toSvgX(-7)}
            y1={toSvgY(m1 * -7 + b1)}
            x2={toSvgX(7)}
            y2={toSvgY(m1 * 7 + b1)}
            stroke="#22d3ee"
            strokeWidth={3}
          />
          {/* Line 2 */}
          <line
            x1={toSvgX(-7)}
            y1={toSvgY(m2 * -7 + b2)}
            x2={toSvgX(7)}
            y2={toSvgY(m2 * 7 + b2)}
            stroke="#c084fc"
            strokeWidth={3}
          />

          {ix !== null && iy !== null && (
            <g>
              <circle cx={toSvgX(ix)} cy={toSvgY(iy)} r={6.5} fill="#fbbf24" stroke="#ffffff" strokeWidth={2} />
              <text x={toSvgX(ix) + 9} y={toSvgY(iy) - 8} fill="#fbbf24" fontSize={11} fontWeight="bold">
                ({ix.toFixed(1)}, {iy.toFixed(1)})
              </text>
            </g>
          )}
        </svg>
      </div>

      <div className="lg:col-span-5 space-y-3 text-xs">
        <div className="rounded-xl bg-slate-950/80 border border-cyan-400/25 p-3 space-y-2">
          <div className="font-bold text-cyan-300">Line A: y = {m1}x {b1 >= 0 ? `+ ${b1}` : `− ${Math.abs(b1)}`}</div>
          <label className="block text-slate-300">Slope m₁: {m1}<input type="range" min={-3} max={4} step={0.5} value={m1} onChange={(e) => setM1(Number(e.target.value))} className="numina-slider w-full" /></label>
          <label className="block text-slate-300">Intercept b₁: {b1}<input type="range" min={-5} max={8} step={1} value={b1} onChange={(e) => setB1(Number(e.target.value))} className="numina-slider w-full" /></label>
        </div>

        <div className="rounded-xl bg-slate-950/80 border border-purple-400/25 p-3 space-y-2">
          <div className="font-bold text-purple-300">Line B: y = {m2}x {b2 >= 0 ? `+ ${b2}` : `− ${Math.abs(b2)}`}</div>
          <label className="block text-slate-300">Slope m₂: {m2}<input type="range" min={-3} max={4} step={0.5} value={m2} onChange={(e) => setM2(Number(e.target.value))} className="numina-slider w-full" /></label>
          <label className="block text-slate-300">Intercept b₂: {b2}<input type="range" min={-5} max={8} step={1} value={b2} onChange={(e) => setB2(Number(e.target.value))} className="numina-slider w-full" /></label>
        </div>

        <div className="rounded-xl bg-slate-900 p-3 font-mono text-amber-300 font-bold">
          {parallel
            ? b1 === b2
              ? 'Coincident Lines (Infinite Solutions)'
              : 'Parallel Tracks (0 Intersections!)'
            : `Break-Even Intersection: (${ix!.toFixed(2)}, ${iy!.toFixed(2)})`}
        </div>
      </div>
    </div>
  );
};

// 5. Pythagoras Square Dissection Proof
const PythagorasDissectionLab: React.FC = () => {
  const [a, setA] = useState(3);
  const [b, setB] = useState(4);
  const [morph, setMorph] = useState(0); // 0 = c^2 view, 100 = a^2 + b^2 view

  const c = Math.sqrt(a * a + b * b);
  const scale = 22;
  const S = (a + b) * scale;
  const t = morph / 100;

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-center">
      <div className="rounded-2xl bg-slate-950/85 border border-white/10 p-4 flex justify-center">
        <svg viewBox={`0 0 ${S + 40} ${S + 40}`} className="w-64 h-64">
          <g transform="translate(20, 20)">
            <rect x={0} y={0} width={S} height={S} fill="#0f172a" stroke="#475569" strokeWidth={2} />
            {/* Show c^2 when t < 0.5, fade to a^2 + b^2 when t >= 0.5 */}
            <polygon
              points={`${a * scale},0 ${S},${a * scale} ${b * scale},${S} 0,${b * scale}`}
              fill={`rgba(251, 191, 36, ${0.42 * (1 - t)})`}
              stroke={`rgba(251, 191, 36, ${1 - t})`}
              strokeWidth={2}
            />
            <rect
              x={0}
              y={0}
              width={a * scale}
              height={a * scale}
              fill={`rgba(34, 211, 238, ${0.45 * t})`}
              stroke={`rgba(34, 211, 238, ${t})`}
              strokeWidth={2}
            />
            <rect
              x={a * scale}
              y={a * scale}
              width={b * scale}
              height={b * scale}
              fill={`rgba(192, 132, 252, ${0.45 * t})`}
              stroke={`rgba(192, 132, 252, ${t})`}
              strokeWidth={2}
            />
            {/* Sliding Triangle indicator */}
            <polygon
              points={`0,0 ${a * scale},0 0,${b * scale}`}
              transform={`translate(${t * b * scale}, 0)`}
              fill="rgba(16, 185, 129, 0.35)"
              stroke="#34d399"
              strokeWidth={1.5}
            />
            <text x={S / 2} y={S / 2} textAnchor="middle" fill="#ffffff" fontSize={13} fontWeight="bold">
              {t < 0.5 ? `c² = ${(c * c).toFixed(1)}` : `a²(${a * a}) + b²(${b * b}) = ${a * a + b * b}`}
            </text>
          </g>
        </svg>
      </div>

      <div className="space-y-3 text-xs">
        <label className="block text-cyan-300">
          Leg a: <strong>{a}</strong> (a² = {a * a})
          <input type="range" min={2} max={12} step={1} value={a} onChange={(e) => setA(Number(e.target.value))} className="numina-slider w-full mt-1" />
        </label>
        <label className="block text-purple-300">
          Leg b: <strong>{b}</strong> (b² = {b * b})
          <input type="range" min={2} max={12} step={1} value={b} onChange={(e) => setB(Number(e.target.value))} className="numina-slider w-full mt-1" />
        </label>
        <label className="block text-amber-300">
          Visual Proof Slide ({morph}%): <strong>c² ↔ a² + b²</strong>
          <input type="range" min={0} max={100} value={morph} onChange={(e) => setMorph(Number(e.target.value))} className="numina-slider w-full mt-1" />
        </label>
        <div className="p-3 rounded-xl bg-slate-950 border border-white/10 font-mono text-white">
          {a}² + {b}² = {a * a + b * b} ⇒ Hypotenuse c = <span className="text-amber-300 font-bold">{c.toFixed(2)}</span>
        </div>
      </div>
    </div>
  );
};

// 6. Galton Plinko Board
const GaltonPlinkoBoardLab: React.FC = () => {
  const rows = 8;
  const [bins, setBins] = useState<number[]>(() => Array(rows + 1).fill(0));
  const [pRight, setPRight] = useState(0.5);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  const dropBalls = (count: number) => {
    soundEngine.playClick();
    setBins((prev) => {
      const next = [...prev];
      for (let i = 0; i < count; i++) {
        let rightCount = 0;
        for (let r = 0; r < rows; r++) {
          if (Math.random() < pRight) rightCount++;
        }
        next[rightCount]++;
      }
      return next;
    });
  };

  const totalBalls = bins.reduce((a, b) => a + b, 0);
  const maxBin = Math.max(1, ...bins);

  // Mean bin index
  const meanBin =
    totalBalls > 0
      ? bins.reduce((acc, c, idx) => acc + c * idx, 0) / totalBalls
      : rows * pRight;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    // Draw pegs
    ctx.fillStyle = '#38bdf8';
    for (let r = 0; r < rows; r++) {
      const count = r + 1;
      for (let c = 0; c < count; c++) {
        const x = canvas.width / 2 + (c - r / 2) * 26;
        const y = 18 + r * 17;
        ctx.beginPath();
        ctx.arc(x, y, 2.8, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Draw bins
    const binW = 24;
    const startX = canvas.width / 2 - ((rows + 1) * binW) / 2;
    bins.forEach((val, idx) => {
      const h = (val / maxBin) * 95;
      const x = startX + idx * binW + 2;
      ctx.fillStyle = '#c084fc';
      ctx.fillRect(x, canvas.height - 22 - h, binW - 4, h);
      ctx.fillStyle = '#cbd5e1';
      ctx.font = '10px monospace';
      ctx.textAlign = 'center';
      ctx.fillText(String(val), x + (binW - 4) / 2, canvas.height - 8);
    });
  }, [bins, maxBin]);

  return (
    <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-center">
      <div className="md:col-span-7 rounded-2xl bg-slate-950/85 border border-white/10 p-3 flex justify-center">
        <canvas ref={canvasRef} width={340} height={270} className="w-full max-w-[340px]" />
      </div>
      <div className="md:col-span-5 space-y-3 text-xs">
        <div className="flex flex-wrap gap-2">
          <button type="button" onClick={() => dropBalls(10)} className="px-3 py-1.5 rounded-xl bg-cyan-500/20 text-cyan-200 border border-cyan-400/35 font-semibold cursor-pointer">
            Drop 10 Balls
          </button>
          <button type="button" onClick={() => dropBalls(50)} className="px-3 py-1.5 rounded-xl bg-purple-500/20 text-purple-200 border border-purple-400/35 font-semibold cursor-pointer">
            Drop 50 Balls
          </button>
          <button type="button" onClick={() => setBins(Array(rows + 1).fill(0))} className="px-3 py-1.5 rounded-xl bg-slate-800 text-slate-300 border border-white/10 cursor-pointer">
            Reset
          </button>
        </div>

        <label className="block text-slate-300">
          Peg Right-Bounce Bias (p): <strong className="text-amber-300">{(pRight * 100).toFixed(0)}%</strong>
          <input type="range" min={20} max={80} step={5} value={Math.round(pRight * 100)} onChange={(e) => setPRight(Number(e.target.value) / 100)} className="numina-slider w-full mt-1" />
        </label>

        <div className="p-3 rounded-xl bg-slate-900 border border-white/10 font-mono space-y-1">
          <div className="text-white">Total Balls: {totalBalls}</div>
          <div className="text-emerald-300">Experimental Mean Bin: {meanBin.toFixed(2)}</div>
          <div className="text-cyan-300">Theoretical Mean (n·p): {(rows * pRight).toFixed(2)}</div>
        </div>
      </div>
    </div>
  );
};
