import React, { useEffect, useRef, useState } from 'react';
import { Lab2DKind } from '../../../types/curriculum';
import { soundEngine } from '../../../audio/soundEngine';

export const ElementaryLabRenderer: React.FC<{ kind: Lab2DKind }> = ({ kind }) => {
  switch (kind) {
    case 'place-value-bundler':
      return <PlaceValueBundlerLab />;
    case 'number-bond-jump':
      return <NumberBondJumpLab />;
    case 'shape-measurement-workbench':
      return <ShapeMeasurementLab />;
    case 'skip-count-bar-graph':
      return <SkipCountBarGraphLab />;
    case 'array-distributive':
      return <ArrayDistributiveLab />;
    case 'fraction-pizza-bars':
      return <FractionPizzaBarsLab />;
    case 'perimeter-area-explorer':
      return <PerimeterAreaExplorerLab />;
    case 'prime-factor-gears':
      return <PrimeFactorGearsLab />;
    default:
      return null;
  }
};

// 1. K2 Place Value Bundler
const PlaceValueBundlerLab: React.FC = () => {
  const [total, setTotal] = useState(28);
  const hundreds = Math.floor(total / 100);
  const tens = Math.floor((total % 100) / 10);
  const ones = total % 10;

  const adjust = (delta: number) => {
    soundEngine.playClick();
    setTotal((t) => Math.max(0, Math.min(299, t + delta)));
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2">
          {[-10, -1, +1, +5, +10, +50].map((d) => (
            <button
              key={d}
              type="button"
              onClick={() => adjust(d)}
              className="px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-bold text-cyan-200 border border-white/10 cursor-pointer"
            >
              {d > 0 ? `+${d}` : d} Berry
            </button>
          ))}
        </div>
        <div className="text-xl font-extrabold font-mono text-white bg-slate-950/80 px-4 py-1.5 rounded-xl border border-emerald-400/30">
          {total} = <span className="text-purple-300">{hundreds * 100}</span> +{' '}
          <span className="text-cyan-300">{tens * 10}</span> +{' '}
          <span className="text-amber-300">{ones}</span>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {/* Hundreds Crates */}
        <div className="rounded-2xl bg-slate-950/80 border border-purple-400/30 p-4 min-h-[180px]">
          <div className="text-xs font-bold text-purple-300 mb-2">
            100-Crates ({hundreds})
          </div>
          <div className="flex flex-wrap gap-2">
            {Array.from({ length: hundreds }).map((_, i) => (
              <div
                key={i}
                className="w-16 h-16 rounded-lg bg-purple-500/25 border-2 border-purple-400 grid grid-cols-5 grid-rows-5 gap-0.5 p-1 shadow-[0_0_15px_rgba(168,85,247,0.3)]"
              >
                {Array.from({ length: 25 }).map((__, j) => (
                  <div key={j} className="bg-purple-300/80 rounded-[1px]" />
                ))}
              </div>
            ))}
            {hundreds === 0 && <span className="text-xs text-slate-600 italic">Reach 100 to snap 10 rods into a Crate!</span>}
          </div>
        </div>

        {/* Tens Rods */}
        <div className="rounded-2xl bg-slate-950/80 border border-cyan-400/30 p-4 min-h-[180px]">
          <div className="text-xs font-bold text-cyan-300 mb-2">
            10-Bundles ({tens})
          </div>
          <div className="flex flex-wrap gap-2 items-end">
            {Array.from({ length: tens }).map((_, i) => (
              <div
                key={i}
                className="w-4 h-24 rounded bg-cyan-500/30 border border-cyan-400 flex flex-col justify-between p-0.5 shadow-[0_0_10px_rgba(34,211,238,0.25)]"
              >
                {Array.from({ length: 10 }).map((__, j) => (
                  <div key={j} className="w-full h-1.5 rounded-full bg-cyan-300" />
                ))}
              </div>
            ))}
            {tens === 0 && <span className="text-xs text-slate-600 italic">0 ten-bundles (placeholder 0!)</span>}
          </div>
        </div>

        {/* Loose Ones */}
        <div className="rounded-2xl bg-slate-950/80 border border-amber-400/30 p-4 min-h-[180px]">
          <div className="text-xs font-bold text-amber-300 mb-2">
            Loose Starberries ({ones})
          </div>
          <div className="flex flex-wrap gap-2">
            {Array.from({ length: ones }).map((_, i) => (
              <div
                key={i}
                className="w-6 h-6 rounded-full bg-gradient-to-br from-amber-300 to-orange-500 shadow-[0_0_10px_rgba(251,191,36,0.5)] border border-amber-100/50"
              />
            ))}
            {ones === 0 && <span className="text-xs text-slate-600 italic">All berries bundled cleanly!</span>}
          </div>
        </div>
      </div>
    </div>
  );
};

// 2. K2 Make-10 Frog Number Bond Hopper
const NumberBondJumpLab: React.FC = () => {
  const [start, setStart] = useState(8);
  const [jump, setJump] = useState(7);
  const [op, setOp] = useState<'add' | 'sub'>('add');
  const [progress, setProgress] = useState(1);

  useEffect(() => {
    let raf = 0;
    let p = 0;
    const tick = () => {
      p = Math.min(1, p + 0.025);
      setProgress(p);
      if (p < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [start, jump, op]);

  const result = op === 'add' ? start + jump : Math.max(0, start - jump);
  const bridge10 = op === 'add' ? (start < 10 && result > 10 ? 10 : null) : start > 10 && result < 10 ? 10 : null;
  const maxNum = 22;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-4">
        <div className="flex gap-1 bg-slate-900 p-1 rounded-xl border border-white/10">
          <button
            type="button"
            onClick={() => setOp('add')}
            className={`px-3 py-1 rounded-lg text-xs font-bold cursor-pointer ${
              op === 'add' ? 'bg-emerald-500/25 text-emerald-200' : 'text-slate-400'
            }`}
          >
            Addition (+)
          </button>
          <button
            type="button"
            onClick={() => setOp('sub')}
            className={`px-3 py-1 rounded-lg text-xs font-bold cursor-pointer ${
              op === 'sub' ? 'bg-rose-500/25 text-rose-200' : 'text-slate-400'
            }`}
          >
            Subtraction (−)
          </button>
        </div>

        <label className="text-xs text-slate-300 flex items-center gap-2">
          Start: <strong className="text-cyan-300">{start}</strong>
          <input
            type="range"
            min={op === 'add' ? 3 : 11}
            max={op === 'add' ? 12 : 18}
            value={start}
            onChange={(e) => setStart(Number(e.target.value))}
            className="numina-slider w-28"
          />
        </label>

        <label className="text-xs text-slate-300 flex items-center gap-2">
          Jump: <strong className="text-amber-300">{jump}</strong>
          <input
            type="range"
            min={1}
            max={9}
            value={jump}
            onChange={(e) => setJump(Number(e.target.value))}
            className="numina-slider w-28"
          />
        </label>

        <div className="ml-auto font-mono text-base font-bold text-white bg-slate-950 px-3 py-1.5 rounded-xl border border-cyan-400/30">
          {start} {op === 'add' ? '+' : '−'} {jump} = <span className="text-emerald-300">{result}</span>
        </div>
      </div>

      {/* SVG Number Line with Make-10 Arcs */}
      <div className="rounded-2xl bg-slate-950/85 border border-white/10 p-4">
        <svg viewBox="0 0 880 180" className="w-full h-44">
          <line x1={30} y1={130} x2={850} y2={130} stroke="#334155" strokeWidth={3} />
          {Array.from({ length: maxNum + 1 }).map((_, i) => {
            const x = 35 + (i / maxNum) * 810;
            const isTen = i === 10 || i === 20;
            return (
              <g key={i}>
                <circle
                  cx={x}
                  cy={130}
                  r={isTen ? 13 : 8}
                  fill={i === result ? '#10b981' : isTen ? '#f59e0b33' : '#0f172a'}
                  stroke={isTen ? '#fbbf24' : i === start ? '#22d3ee' : '#475569'}
                  strokeWidth={isTen || i === start ? 2.5 : 1.5}
                />
                <text
                  x={x}
                  y={160}
                  textAnchor="middle"
                  fill={isTen ? '#fbbf24' : '#94a3b8'}
                  fontSize={isTen ? 13 : 11}
                  fontWeight={isTen ? 'bold' : 'normal'}
                >
                  {i}
                </text>
              </g>
            );
          })}

          {(() => {
            const sx = 35 + (start / maxNum) * 810;
            const rx = 35 + (result / maxNum) * 810;
            if (bridge10 !== null) {
              const bx = 35 + (bridge10 / maxNum) * 810;
              const p1 = Math.min(1, progress * 2);
              const p2 = Math.max(0, (progress - 0.5) * 2);
              const curX = p1 < 1 ? sx + (bx - sx) * p1 : bx + (rx - bx) * p2;
              const curY =
                p1 < 1
                  ? 130 - Math.sin(p1 * Math.PI) * 65
                  : 130 - Math.sin(p2 * Math.PI) * 55;
              return (
                <>
                  <path
                    d={`M ${sx} 122 Q ${(sx + bx) / 2} 35 ${bx} 122`}
                    fill="none"
                    stroke="#fbbf24"
                    strokeWidth={3}
                    strokeDasharray="6 4"
                  />
                  <text x={(sx + bx) / 2} y={55} textAnchor="middle" fill="#fbbf24" fontSize={12} fontWeight="bold">
                    {op === 'add' ? `+${10 - start}` : `−${start - 10}`} (to 10!)
                  </text>
                  <path
                    d={`M ${bx} 122 Q ${(bx + rx) / 2} 45 ${rx} 122`}
                    fill="none"
                    stroke="#34d399"
                    strokeWidth={3}
                  />
                  <text x={(bx + rx) / 2} y={62} textAnchor="middle" fill="#34d399" fontSize={12} fontWeight="bold">
                    {op === 'add' ? `+${result - 10}` : `−${10 - result}`}
                  </text>
                  <circle cx={curX} cy={curY} r={10} fill="#22d3ee" stroke="#ffffff" strokeWidth={2} />
                </>
              );
            }
            const curX = sx + (rx - sx) * progress;
            const curY = 130 - Math.sin(progress * Math.PI) * 60;
            return (
              <>
                <path
                  d={`M ${sx} 122 Q ${(sx + rx) / 2} 40 ${rx} 122`}
                  fill="none"
                  stroke="#34d399"
                  strokeWidth={3}
                />
                <circle cx={curX} cy={curY} r={10} fill="#22d3ee" stroke="#ffffff" strokeWidth={2} />
              </>
            );
          })()}
        </svg>
        <div className="text-xs text-center text-slate-300 mt-1">
          {bridge10 !== null
            ? op === 'add'
              ? `Make-10 Bridge: ${jump} splits into (${10 - start} + ${result - 10}), hitting 10 first → ${result}!`
              : `Back-to-10 Bridge: Subtract ${start - 10} to hit 10, then subtract ${10 - result} more → ${result}!`
            : `Single direct hop of ${jump} lands on ${result}.`}
        </div>
      </div>
    </div>
  );
};

// 3. K2 Shapes & Broken Ruler Workbench
const ShapeMeasurementLab: React.FC = () => {
  const [sides, setSides] = useState(4);
  const [angleDeg, setAngleDeg] = useState(0);
  const [startTick, setStartTick] = useState(2);
  const [endTick, setEndTick] = useState(8);

  const pts = Array.from({ length: sides }).map((_, i) => {
    const a = ((i / sides) * Math.PI * 2) + (angleDeg * Math.PI) / 180 - Math.PI / 4;
    return `${120 + Math.cos(a) * 65},${110 + Math.sin(a) * 65}`;
  }).join(' ');

  const shapeNames: Record<number, string> = {
    3: 'Triangle (3 sides, 3 vertices)',
    4: 'Square (4 equal sides, 4 right angles)',
    5: 'Pentagon (5 sides, 5 vertices)',
    6: 'Hexagon (6 sides, 6 vertices)',
  };

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
      <div className="rounded-2xl bg-slate-950/85 border border-white/10 p-4 space-y-3">
        <div className="flex items-center justify-between">
          <span className="text-xs font-bold text-cyan-300">Rotation Invariance Tester</span>
          <div className="flex gap-1">
            {[3, 4, 5, 6].map((s) => (
              <button
                key={s}
                type="button"
                onClick={() => setSides(s)}
                className={`px-2 py-1 rounded text-xs font-bold cursor-pointer ${
                  sides === s ? 'bg-cyan-500/30 text-white' : 'bg-slate-800 text-slate-400'
                }`}
              >
                {s}-gon
              </button>
            ))}
          </div>
        </div>
        <svg viewBox="0 0 240 210" className="w-full h-44">
          <polygon
            points={pts}
            fill="rgba(56,189,248,0.22)"
            stroke="#38bdf8"
            strokeWidth={3}
          />
        </svg>
        <label className="text-xs text-slate-300 flex items-center justify-between gap-2">
          <span>Tilt Angle: {angleDeg}°</span>
          <input
            type="range"
            min={0}
            max={180}
            value={angleDeg}
            onChange={(e) => setAngleDeg(Number(e.target.value))}
            className="numina-slider w-40"
          />
        </label>
        <p className="text-xs text-emerald-300 font-medium">{shapeNames[sides]} — still identical at {angleDeg}°!</p>
      </div>

      <div className="rounded-2xl bg-slate-950/85 border border-white/10 p-4 space-y-4">
        <div className="text-xs font-bold text-amber-300">Broken Ruler Measurement Bench</div>
        <svg viewBox="0 0 380 130" className="w-full h-32">
          {/* Plank */}
          <rect
            x={25 + startTick * 27}
            y={20}
            width={Math.max(0, endTick - startTick) * 27}
            height={30}
            rx={6}
            fill="#f59e0b"
            fillOpacity={0.8}
            stroke="#fef3c7"
            strokeWidth={2}
          />
          <text
            x={25 + ((startTick + endTick) / 2) * 27}
            y={40}
            textAnchor="middle"
            fill="#0f172a"
            fontSize={12}
            fontWeight="bold"
          >
            {Math.max(0, endTick - startTick)} in
          </text>

          {/* Ruler */}
          <rect x={15} y={64} width={350} height={42} rx={4} fill="#1e293b" stroke="#475569" />
          {Array.from({ length: 13 }).map((_, i) => {
            const x = 25 + i * 27;
            return (
              <g key={i}>
                <line x1={x} y1={64} x2={x} y2={82} stroke="#94a3b8" strokeWidth={2} />
                <text x={x} y={98} textAnchor="middle" fill="#cbd5e1" fontSize={11}>
                  {i}
                </text>
              </g>
            );
          })}
        </svg>
        <div className="space-y-2 text-xs">
          <label className="flex items-center justify-between gap-2 text-slate-300">
            <span>Start Tick: {startTick}</span>
            <input
              type="range"
              min={0}
              max={6}
              value={startTick}
              onChange={(e) => {
                const v = Number(e.target.value);
                setStartTick(v);
                if (endTick <= v) setEndTick(v + 1);
              }}
              className="numina-slider w-40"
            />
          </label>
          <label className="flex items-center justify-between gap-2 text-slate-300">
            <span>End Tick: {endTick}</span>
            <input
              type="range"
              min={startTick + 1}
              max={12}
              value={endTick}
              onChange={(e) => setEndTick(Number(e.target.value))}
              className="numina-slider w-40"
            />
          </label>
        </div>
        <div className="text-xs font-mono text-cyan-300">
          Length = {endTick} − {startTick} = {endTick - startTick} inches
        </div>
      </div>
    </div>
  );
};

// 4. K2 Skip Counting & Bar Graph
const SkipCountBarGraphLab: React.FC = () => {
  const [stepBy, setStepBy] = useState<2 | 5 | 10>(5);
  const [groups, setGroups] = useState(4);
  const [bars, setBars] = useState({ Vanilla: 8, Berry: 14, Mint: 10 });
  const [keyScale, setKeyScale] = useState<1 | 2>(1);

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
      <div className="rounded-2xl bg-slate-950/85 border border-white/10 p-4 space-y-3">
        <div className="flex items-center justify-between">
          <span className="text-xs font-bold text-amber-300">Lantern Skip-Counter</span>
          <div className="flex gap-1">
            {([2, 5, 10] as const).map((s) => (
              <button
                key={s}
                type="button"
                onClick={() => setStepBy(s)}
                className={`px-2.5 py-1 rounded text-xs font-bold cursor-pointer ${
                  stepBy === s ? 'bg-amber-500/30 text-amber-200' : 'bg-slate-800 text-slate-400'
                }`}
              >
                By {s}s
              </button>
            ))}
          </div>
        </div>

        <label className="text-xs text-slate-300 flex items-center justify-between gap-2">
          <span>Equal Ropes: {groups}</span>
          <input
            type="range"
            min={1}
            max={8}
            value={groups}
            onChange={(e) => setGroups(Number(e.target.value))}
            className="numina-slider w-44"
          />
        </label>

        <div className="flex flex-wrap gap-2 py-2">
          {Array.from({ length: groups }).map((_, gIdx) => (
            <div key={gIdx} className="p-2 rounded-xl bg-slate-900 border border-amber-400/25 flex flex-col items-center gap-1">
              <div className="flex gap-1 flex-wrap max-w-[70px] justify-center">
                {Array.from({ length: stepBy }).map((__, i) => (
                  <span key={i} className="w-2.5 h-2.5 rounded-full bg-amber-400 shadow-[0_0_6px_#fbbf24]" />
                ))}
              </div>
              <span className="text-[11px] font-mono font-bold text-amber-300">
                {(gIdx + 1) * stepBy}
              </span>
            </div>
          ))}
        </div>
        <div className="text-xs font-mono text-emerald-300">
          Total = {groups} groups of {stepBy} = {groups * stepBy} lanterns!
        </div>
      </div>

      <div className="rounded-2xl bg-slate-950/85 border border-white/10 p-4 space-y-3">
        <div className="flex items-center justify-between">
          <span className="text-xs font-bold text-pink-300">Festival Bar &amp; Picture Graph</span>
          <button
            type="button"
            onClick={() => setKeyScale((k) => (k === 1 ? 2 : 1))}
            className="px-2.5 py-1 rounded bg-pink-500/20 text-pink-200 border border-pink-400/30 text-xs cursor-pointer"
          >
            Key: 1 ★ = {keyScale} vote{keyScale > 1 ? 's' : ''}
          </button>
        </div>

        {(['Vanilla', 'Berry', 'Mint'] as const).map((flavor) => {
          const v = bars[flavor];
          const stars = v / keyScale;
          return (
            <div key={flavor} className="space-y-1">
              <div className="flex items-center justify-between text-xs">
                <span className="text-slate-200 font-medium">{flavor}</span>
                <span className="font-mono text-cyan-300">
                  {v} votes ({stars} ★)
                </span>
              </div>
              <div className="flex items-center gap-2">
                <input
                  type="range"
                  min={2}
                  max={20}
                  step={2}
                  value={v}
                  onChange={(e) =>
                    setBars((prev) => ({ ...prev, [flavor]: Number(e.target.value) }))
                  }
                  className="numina-slider w-28"
                />
                <div className="flex-1 h-5 rounded-lg bg-slate-900 overflow-hidden flex items-center px-2 gap-1">
                  <div
                    className="h-3 rounded bg-gradient-to-r from-cyan-400 to-pink-400 transition-all"
                    style={{ width: `${(v / 20) * 100}%` }}
                  />
                </div>
              </div>
            </div>
          );
        })}
        <div className="text-xs text-slate-400 pt-1">
          Lead gap (Berry − Vanilla) = <strong className="text-white">{bars.Berry - bars.Vanilla}</strong> votes
        </div>
      </div>
    </div>
  );
};

// 5. G3-5 Distributive Array Slicer
const ArrayDistributiveLab: React.FC = () => {
  const [rows, setRows] = useState(7);
  const [cols, setCols] = useState(8);
  const [splitCol, setSplitCol] = useState(5);

  const safeSplit = Math.min(splitCol, cols - 1);
  const leftCols = safeSplit;
  const rightCols = cols - safeSplit;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-4 text-xs">
        <label className="text-slate-300 flex items-center gap-2">
          Rows (a): <strong className="text-white">{rows}</strong>
          <input type="range" min={2} max={12} value={rows} onChange={(e) => setRows(Number(e.target.value))} className="numina-slider w-24" />
        </label>
        <label className="text-slate-300 flex items-center gap-2">
          Columns (b+c): <strong className="text-white">{cols}</strong>
          <input
            type="range"
            min={3}
            max={14}
            value={cols}
            onChange={(e) => {
              const v = Number(e.target.value);
              setCols(v);
              if (splitCol >= v) setSplitCol(v - 1);
            }}
            className="numina-slider w-24"
          />
        </label>
        <label className="text-amber-300 flex items-center gap-2">
          Slice at Col: <strong>{safeSplit}</strong>
          <input type="range" min={1} max={cols - 1} value={safeSplit} onChange={(e) => setSplitCol(Number(e.target.value))} className="numina-slider w-24" />
        </label>
      </div>

      <div className="rounded-2xl bg-slate-950/85 border border-white/10 p-4 flex flex-col items-center gap-4">
        <div className="flex items-start gap-3 overflow-x-auto max-w-full p-2">
          {/* Left Patio */}
          <div className="flex flex-col items-center gap-1.5">
            <div
              className="grid gap-1 p-2 rounded-xl bg-cyan-500/15 border border-cyan-400/40"
              style={{ gridTemplateColumns: `repeat(${leftCols}, 20px)` }}
            >
              {Array.from({ length: rows * leftCols }).map((_, i) => (
                <div key={i} className="w-5 h-5 rounded bg-cyan-400/80" />
              ))}
            </div>
            <span className="text-xs font-mono text-cyan-300 font-bold">
              {rows} × {leftCols} = {rows * leftCols}
            </span>
          </div>

          <div className="self-center text-xl font-bold text-amber-300">+</div>

          {/* Right Patio */}
          <div className="flex flex-col items-center gap-1.5">
            <div
              className="grid gap-1 p-2 rounded-xl bg-purple-500/15 border border-purple-400/40"
              style={{ gridTemplateColumns: `repeat(${rightCols}, 20px)` }}
            >
              {Array.from({ length: rows * rightCols }).map((_, i) => (
                <div key={i} className="w-5 h-5 rounded bg-purple-400/80" />
              ))}
            </div>
            <span className="text-xs font-mono text-purple-300 font-bold">
              {rows} × {rightCols} = {rows * rightCols}
            </span>
          </div>
        </div>

        <div className="text-sm font-mono font-bold text-white bg-slate-900 px-4 py-2 rounded-xl border border-white/10">
          {rows} × ({leftCols} + {rightCols}) = ({rows}×{leftCols}) + ({rows}×{rightCols}) ={' '}
          <span className="text-emerald-300">{rows * cols}</span>
        </div>
      </div>
    </div>
  );
};

// 6. G3-5 Fractions & Common Denominator Bars
const FractionPizzaBarsLab: React.FC = () => {
  const [n1, setN1] = useState(1);
  const [d1, setD1] = useState(3);
  const [n2, setN2] = useState(1);
  const [d2, setD2] = useState(4);

  const lcm = (d1 * d2) / (function g(a: number, b: number): number { return b === 0 ? a : g(b, a % b); }(d1, d2));
  const eq1 = n1 * (lcm / d1);
  const eq2 = n2 * (lcm / d2);
  const sumNum = eq1 + eq2;

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="rounded-xl bg-slate-950/80 border border-cyan-400/25 p-3 space-y-2">
          <div className="flex justify-between text-xs font-bold text-cyan-300">
            <span>Fraction A: {n1}/{d1}</span>
            <span>= {eq1}/{lcm}</span>
          </div>
          <div className="flex gap-3 text-xs">
            <label className="flex-1">Num: <input type="range" min={1} max={d1} value={n1} onChange={(e) => setN1(Number(e.target.value))} className="numina-slider w-full" /></label>
            <label className="flex-1">Den: <input type="range" min={2} max={8} value={d1} onChange={(e) => { const v = Number(e.target.value); setD1(v); if (n1 > v) setN1(v); }} className="numina-slider w-full" /></label>
          </div>
          <div className="h-8 flex rounded-lg overflow-hidden border border-white/15">
            {Array.from({ length: d1 }).map((_, i) => (
              <div key={i} className={`flex-1 border-r border-slate-950 ${i < n1 ? 'bg-cyan-400/80' : 'bg-slate-800'}`} />
            ))}
          </div>
        </div>

        <div className="rounded-xl bg-slate-950/80 border border-purple-400/25 p-3 space-y-2">
          <div className="flex justify-between text-xs font-bold text-purple-300">
            <span>Fraction B: {n2}/{d2}</span>
            <span>= {eq2}/{lcm}</span>
          </div>
          <div className="flex gap-3 text-xs">
            <label className="flex-1">Num: <input type="range" min={1} max={d2} value={n2} onChange={(e) => setN2(Number(e.target.value))} className="numina-slider w-full" /></label>
            <label className="flex-1">Den: <input type="range" min={2} max={8} value={d2} onChange={(e) => { const v = Number(e.target.value); setD2(v); if (n2 > v) setN2(v); }} className="numina-slider w-full" /></label>
          </div>
          <div className="h-8 flex rounded-lg overflow-hidden border border-white/15">
            {Array.from({ length: d2 }).map((_, i) => (
              <div key={i} className={`flex-1 border-r border-slate-950 ${i < n2 ? 'bg-purple-400/80' : 'bg-slate-800'}`} />
            ))}
          </div>
        </div>
      </div>

      {/* Subdivided Common Denominator Bar */}
      <div className="rounded-2xl bg-slate-950/85 border border-emerald-400/30 p-4 space-y-2">
        <div className="flex items-center justify-between text-xs">
          <span className="font-bold text-emerald-300">
            Subdivided into Identical {lcm}ths (Common Unit)
          </span>
          <span className="font-mono text-sm font-bold text-white">
            {n1}/{d1} + {n2}/{d2} = {sumNum}/{lcm} ({(sumNum / lcm).toFixed(3)})
          </span>
        </div>
        <div className="h-10 flex rounded-xl overflow-hidden border border-white/15">
          {Array.from({ length: Math.max(lcm, sumNum) }).map((_, i) => (
            <div
              key={i}
              className={`flex-1 border-r border-slate-950 ${
                i < eq1 ? 'bg-cyan-400/85' : i < sumNum ? 'bg-purple-400/85' : 'bg-slate-800'
              }`}
            />
          ))}
        </div>
      </div>
    </div>
  );
};

// 7. G3-5 Perimeter vs Area + Protractor
const PerimeterAreaExplorerLab: React.FC = () => {
  const [w, setW] = useState(6);
  const [h, setH] = useState(4);
  const [triangleMode, setTriangleMode] = useState(false);
  const [angle, setAngle] = useState(60);

  const area = triangleMode ? (w * h) / 2 : w * h;
  const perim = 2 * (w + h);

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
      <div className="rounded-2xl bg-slate-950/85 border border-white/10 p-4 space-y-3">
        <div className="flex items-center justify-between">
          <span className="text-xs font-bold text-cyan-300">1D Rope vs. 2D Floor Tiles</span>
          <button
            type="button"
            onClick={() => setTriangleMode((m) => !m)}
            className="px-2.5 py-1 rounded-lg bg-purple-500/20 text-purple-200 border border-purple-400/30 text-xs cursor-pointer"
          >
            {triangleMode ? 'Triangle Half-Box ON' : 'Rectangle Mode'}
          </button>
        </div>

        <svg viewBox="0 0 320 210" className="w-full h-44">
          {Array.from({ length: h }).map((_, r) =>
            Array.from({ length: w }).map((__, c) => (
              <rect
                key={`${r}-${c}`}
                x={30 + c * 24}
                y={20 + r * 24}
                width={23}
                height={23}
                fill={triangleMode ? 'rgba(148,163,184,0.12)' : 'rgba(34,211,238,0.28)'}
                stroke="#334155"
              />
            ))
          )}
          {triangleMode ? (
            <polygon
              points={`30,${20 + h * 24} ${30 + w * 24},${20 + h * 24} ${30 + w * 12},20`}
              fill="rgba(168,85,247,0.45)"
              stroke="#c084fc"
              strokeWidth={3}
            />
          ) : (
            <rect
              x={30}
              y={20}
              width={w * 24}
              height={h * 24}
              fill="none"
              stroke="#fbbf24"
              strokeWidth={3}
            />
          )}
        </svg>

        <div className="flex gap-3 text-xs">
          <label className="flex-1 text-slate-300">
            Width: {w}
            <input type="range" min={2} max={10} value={w} onChange={(e) => setW(Number(e.target.value))} className="numina-slider w-full" />
          </label>
          <label className="flex-1 text-slate-300">
            Height: {h}
            <input type="range" min={2} max={7} value={h} onChange={(e) => setH(Number(e.target.value))} className="numina-slider w-full" />
          </label>
        </div>
        <div className="flex justify-between text-xs font-mono">
          <span className="text-amber-300">Box Perimeter: {perim} units</span>
          <span className="text-emerald-300 font-bold">Area: {area} sq units</span>
        </div>
      </div>

      <div className="rounded-2xl bg-slate-950/85 border border-white/10 p-4 space-y-3">
        <div className="text-xs font-bold text-amber-300">
          Angle Protractor ({angle}° —{' '}
          {angle < 90 ? 'Acute' : angle === 90 ? 'Right (90°)' : angle === 180 ? 'Straight' : 'Obtuse'})
        </div>
        <svg viewBox="0 0 260 160" className="w-full h-44">
          <path d="M 40 130 A 90 90 0 0 1 220 130" fill="rgba(56,189,248,0.08)" stroke="#475569" strokeWidth={2} />
          <line x1={130} y1={130} x2={220} y2={130} stroke="#94a3b8" strokeWidth={3} />
          <line
            x1={130}
            y1={130}
            x2={130 + Math.cos((angle * Math.PI) / 180) * 90}
            y2={130 - Math.sin((angle * Math.PI) / 180) * 90}
            stroke="#fbbf24"
            strokeWidth={3.5}
          />
          <circle cx={130} cy={130} r={5} fill="#22d3ee" />
        </svg>
        <input
          type="range"
          min={10}
          max={180}
          step={5}
          value={angle}
          onChange={(e) => setAngle(Number(e.target.value))}
          className="numina-slider w-full"
        />
      </div>
    </div>
  );
};

// 8. G3-5 Prime Factor Gears
const PrimeFactorGearsLab: React.FC = () => {
  const [num, setNum] = useState(12);
  const [gearA, setGearA] = useState(4);
  const [gearB, setGearB] = useState(6);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  const factors: Array<[number, number]> = [];
  for (let i = 1; i * i <= num; i++) {
    if (num % i === 0) factors.push([i, num / i]);
  }
  const isPrime = num > 1 && factors.length === 1;

  // Prime factorization
  const primes: number[] = [];
  let rem = num;
  for (let d = 2; d <= rem; d++) {
    while (rem % d === 0) {
      primes.push(d);
      rem /= d;
    }
  }

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    let animId = 0;
    let t = 0;
    const draw = () => {
      animId = requestAnimationFrame(draw);
      t += 0.025;
      ctx.clearRect(0, 0, canvas.width, canvas.height);

      const drawGear = (cx: number, cy: number, teeth: number, rot: number, color: string) => {
        const r = 24 + teeth * 2.2;
        ctx.save();
        ctx.translate(cx, cy);
        ctx.rotate(rot);
        ctx.strokeStyle = color;
        ctx.fillStyle = `${color}22`;
        ctx.lineWidth = 2;
        ctx.beginPath();
        for (let i = 0; i < teeth * 2; i++) {
          const a = (i / (teeth * 2)) * Math.PI * 2;
          const rad = i % 2 === 0 ? r + 6 : r - 3;
          if (i === 0) ctx.moveTo(Math.cos(a) * rad, Math.sin(a) * rad);
          else ctx.lineTo(Math.cos(a) * rad, Math.sin(a) * rad);
        }
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#fff';
        ctx.font = 'bold 13px sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(`${teeth}T`, 0, 0);
        ctx.restore();
      };

      drawGear(95, 85, gearA, t * (6 / gearA), '#22d3ee');
      drawGear(225, 85, gearB, -t * (6 / gearB), '#c084fc');
    };
    draw();
    return () => cancelAnimationFrame(animId);
  }, [gearA, gearB]);

  const g = (function gcd(a: number, b: number): number { return b === 0 ? a : gcd(b, a % b); }(gearA, gearB));
  const lcm = (gearA * gearB) / g;

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
      <div className="rounded-2xl bg-slate-950/85 border border-white/10 p-4 space-y-3">
        <div className="flex items-center justify-between">
          <span className="text-xs font-bold text-emerald-300">Prime vs. Composite Rectangles</span>
          <span
            className={`text-xs font-bold px-2.5 py-0.5 rounded-full ${
              isPrime ? 'bg-amber-500/20 text-amber-300' : 'bg-cyan-500/20 text-cyan-300'
            }`}
          >
            {num} is {isPrime ? 'PRIME (Only 1×p!)' : `COMPOSITE (${factors.length} shapes)`}
          </span>
        </div>

        <input
          type="range"
          min={2}
          max={36}
          value={num}
          onChange={(e) => setNum(Number(e.target.value))}
          className="numina-slider w-full"
        />

        <div className="flex flex-wrap gap-2">
          {factors.map(([r, c]) => (
            <div key={`${r}x${c}`} className="px-3 py-1.5 rounded-xl bg-slate-900 border border-white/10 text-xs font-mono text-white">
              {r} × {c}
            </div>
          ))}
        </div>

        <div className="text-xs font-mono text-purple-300">
          Prime DNA Atoms: {primes.join(' × ')}
        </div>
      </div>

      <div className="rounded-2xl bg-slate-950/85 border border-white/10 p-4 space-y-3">
        <div className="flex items-center justify-between text-xs">
          <span className="font-bold text-cyan-300">Synchronized LCM Gears</span>
          <span className="font-mono text-amber-300 font-bold">
            LCM = {lcm} | GCD = {g}
          </span>
        </div>
        <canvas ref={canvasRef} width={320} height={165} className="w-full max-w-[320px] mx-auto" />
        <div className="flex gap-3 text-xs">
          <label className="flex-1 text-cyan-300">
            Gear A: {gearA}T
            <input type="range" min={3} max={12} value={gearA} onChange={(e) => setGearA(Number(e.target.value))} className="numina-slider w-full" />
          </label>
          <label className="flex-1 text-purple-300">
            Gear B: {gearB}T
            <input type="range" min={3} max={12} value={gearB} onChange={(e) => setGearB(Number(e.target.value))} className="numina-slider w-full" />
          </label>
        </div>
      </div>
    </div>
  );
};
