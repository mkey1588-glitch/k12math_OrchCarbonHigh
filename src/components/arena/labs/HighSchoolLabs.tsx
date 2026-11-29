import React, { useEffect, useRef, useState } from 'react';
import { Lab2DKind } from '../../../types/curriculum';
import {
  INTEGRATION_MODEL,
  INTEGRATION_RULES,
  INTEGRATION_RULE_META,
  IntegrationRule,
} from '../../../data/mathModels';
import { ValidatedDiscoveryState } from '../Lab2DPanel';
import { soundEngine } from '../../../audio/soundEngine';

export const HighSchoolLabRenderer: React.FC<{
  kind: Lab2DKind;
  onDiscoveryUpdate?: (items: ValidatedDiscoveryState[]) => void;
}> = ({ kind, onDiscoveryUpdate }) => {
  switch (kind) {
    case 'quadratic-projectile':
      return <QuadraticProjectileLab />;
    case 'exponential-log-mirror':
      return <ExponentialLogMirrorLab />;
    case 'polynomial-complex-plane':
      return <PolynomialComplexPlaneLab />;
    case 'circle-radian-theorems':
      return <CircleRadianTheoremsLab />;
    case 'unit-circle-wave':
      return <UnitCircleWaveLab />;
    case 'vector-matrix-grid':
      return <VectorMatrixGridLab />;
    case 'bayes-pascal-matrix':
      return <BayesPascalMatrixLab />;
    case 'sequence-limit-microscope':
      return <SequenceLimitMicroscopeLab />;
    case 'derivative-tangent-lab':
      return <DerivativeTangentLab />;
    case 'riemann-integral-ftc':
      return <RiemannIntegralFTCLab onDiscoveryUpdate={onDiscoveryUpdate} />;
    default:
      return null;
  }
};

// 1. Quadratics Vertex & Projectile
const QuadraticProjectileLab: React.FC = () => {
  const [a, setA] = useState(-0.5);
  const [h, setH] = useState(2);
  const [k, setK] = useState(8);

  const toX = (x: number) => 180 + x * 24;
  const toY = (y: number) => 170 - y * 11;

  const pts: string[] = [];
  for (let x = -7; x <= 7; x += 0.2) {
    const y = a * (x - h) * (x - h) + k;
    pts.push(`${toX(x).toFixed(1)},${toY(y).toFixed(1)}`);
  }

  const disc = -k / a;
  const hasRoots = a !== 0 && disc >= 0;
  const r1 = hasRoots ? h - Math.sqrt(disc) : null;
  const r2 = hasRoots ? h + Math.sqrt(disc) : null;

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-center">
      <div className="lg:col-span-7 rounded-2xl bg-slate-950/85 border border-white/10 p-3">
        <svg viewBox="0 0 360 250" className="w-full h-60">
          <line x1={10} y1={170} x2={350} y2={170} stroke="#475569" strokeWidth={1.5} />
          <line x1={180} y1={10} x2={180} y2={240} stroke="#475569" strokeWidth={1.5} />
          <line x1={toX(h)} y1={10} x2={toX(h)} y2={240} stroke="#f59e0b" strokeDasharray="4 4" opacity={0.5} />
          <polyline points={pts.join(' ')} fill="none" stroke="#22d3ee" strokeWidth={3} />
          <circle cx={toX(h)} cy={toY(k)} r={6} fill="#fbbf24" stroke="#ffffff" strokeWidth={2} />
          {r1 !== null && r2 !== null && (
            <>
              <circle cx={toX(r1)} cy={170} r={5} fill="#34d399" />
              <circle cx={toX(r2)} cy={170} r={5} fill="#34d399" />
            </>
          )}
        </svg>
      </div>
      <div className="lg:col-span-5 space-y-3 text-xs">
        <div className="p-3 rounded-xl bg-slate-950 border border-white/10 font-mono text-cyan-200 font-bold">
          y = {a.toFixed(1)}(x {h >= 0 ? `− ${h}` : `+ ${Math.abs(h)}`})² {k >= 0 ? `+ ${k}` : `− ${Math.abs(k)}`}
        </div>
        <label className="block text-slate-300">
          Curvature a: <strong>{a.toFixed(1)}</strong>
          <input type="range" min={-1.5} max={1.5} step={0.1} value={a} onChange={(e) => { const v = Number(e.target.value); setA(Math.abs(v) < 0.05 ? -0.2 : v); }} className="numina-slider w-full mt-1" />
        </label>
        <label className="block text-slate-300">
          Vertex h (left/right): <strong>{h}</strong>
          <input type="range" min={-4} max={4} step={0.5} value={h} onChange={(e) => setH(Number(e.target.value))} className="numina-slider w-full mt-1" />
        </label>
        <label className="block text-slate-300">
          Vertex k (height): <strong>{k}</strong>
          <input type="range" min={-6} max={16} step={1} value={k} onChange={(e) => setK(Number(e.target.value))} className="numina-slider w-full mt-1" />
        </label>
        <div className="p-2.5 rounded-xl bg-slate-900 text-emerald-300 font-mono">
          {hasRoots
            ? `Real Roots: x₁ = ${r1!.toFixed(2)}, x₂ = ${r2!.toFixed(2)}`
            : 'No Real Roots (Δ < 0) — Complex Conjugate Roots!'}
        </div>
      </div>
    </div>
  );
};

// 2. Exponential vs Linear & Log Mirror
const ExponentialLogMirrorLab: React.FC = () => {
  const [base, setBase] = useState(2);
  const [showLog, setShowLog] = useState(true);
  const [showLinear, setShowLinear] = useState(true);

  const toX = (x: number) => 160 + x * 24;
  const toY = (y: number) => 170 - y * 20;

  const expPts: string[] = [];
  const logPts: string[] = [];
  for (let x = -4; x <= 5; x += 0.15) {
    const y = Math.pow(base, x);
    if (y <= 9 && y >= -5) expPts.push(`${toX(x).toFixed(1)},${toY(y).toFixed(1)}`);
  }
  for (let x = 0.08; x <= 7; x += 0.12) {
    const y = Math.log(x) / Math.log(base);
    if (y <= 8 && y >= -5) logPts.push(`${toX(x).toFixed(1)},${toY(y).toFixed(1)}`);
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-center">
      <div className="lg:col-span-7 rounded-2xl bg-slate-950/85 border border-white/10 p-3">
        <svg viewBox="0 0 360 250" className="w-full h-60">
          <line x1={10} y1={170} x2={350} y2={170} stroke="#475569" strokeWidth={1.5} />
          <line x1={160} y1={10} x2={160} y2={240} stroke="#475569" strokeWidth={1.5} />
          <line x1={toX(-5)} y1={toY(-5)} x2={toX(7)} y2={toY(7)} stroke="#94a3b8" strokeDasharray="4 4" opacity={0.45} />
          {showLinear && (
            <line x1={toX(-3)} y1={toY(-3)} x2={toX(7)} y2={toY(7)} stroke="#fbbf24" strokeWidth={2} opacity={0.6} />
          )}
          <polyline points={expPts.join(' ')} fill="none" stroke="#22d3ee" strokeWidth={3} />
          {showLog && <polyline points={logPts.join(' ')} fill="none" stroke="#f472b6" strokeWidth={3} />}
          <circle cx={toX(0)} cy={toY(1)} r={4.5} fill="#22d3ee" />
          {showLog && <circle cx={toX(1)} cy={toY(0)} r={4.5} fill="#f472b6" />}
        </svg>
      </div>
      <div className="lg:col-span-5 space-y-3 text-xs">
        <label className="block text-cyan-300">
          Exponential Base b: <strong>{base.toFixed(2)}</strong> ({base > 1 ? 'Growth' : 'Decay'})
          <input
            type="range"
            min={0.4}
            max={3.5}
            step={0.1}
            value={base}
            onChange={(e) => {
              const v = Number(e.target.value);
              setBase(Math.abs(v - 1) < 0.08 ? 1.2 : v);
            }}
            className="numina-slider w-full mt-1"
          />
        </label>
        <div className="flex flex-wrap gap-2">
          <button type="button" onClick={() => setShowLog((s) => !s)} className={`px-3 py-1.5 rounded-xl border cursor-pointer ${showLog ? 'bg-pink-500/20 text-pink-200 border-pink-400/35' : 'bg-slate-800 text-slate-400 border-white/10'}`}>
            {showLog ? 'Hide' : 'Show'} Inverse log_b(x)
          </button>
          <button type="button" onClick={() => setShowLinear((s) => !s)} className={`px-3 py-1.5 rounded-xl border cursor-pointer ${showLinear ? 'bg-amber-500/20 text-amber-200 border-amber-400/35' : 'bg-slate-800 text-slate-400 border-white/10'}`}>
            Mirror Line y = x
          </button>
        </div>
        <div className="p-3 rounded-xl bg-slate-900 font-mono space-y-1 text-[11px]">
          <div className="text-cyan-300">y = {base.toFixed(1)}ˣ passes through (0, 1)</div>
          <div className="text-pink-300">y = log_{base.toFixed(1)}(x) passes through (1, 0)</div>
          <div className="text-slate-400">Symmetric reflection across y = x!</div>
        </div>
      </div>
    </div>
  );
};

// 3. Polynomial Roots & Complex Rotation Plane
const PolynomialComplexPlaneLab: React.FC = () => {
  const [mode, setMode] = useState<'poly' | 'complex'>('complex');
  const [r1, setR1] = useState(-2);
  const [r2, setR2] = useState(1);
  const [mult2, setMult2] = useState<1 | 2>(2);
  const [rotSteps, setRotSteps] = useState(0);

  const angle = rotSteps * 90;
  const rad = (angle * Math.PI) / 180;
  const cx = Math.round(Math.cos(rad) * 2);
  const cy = Math.round(Math.sin(rad) * 2);

  const polyPts: string[] = [];
  for (let x = -4; x <= 4; x += 0.1) {
    const y = 0.25 * (x - r1) * Math.pow(x - r2, mult2);
    polyPts.push(`${(180 + x * 36).toFixed(1)},${(125 - y * 16).toFixed(1)}`);
  }

  return (
    <div className="space-y-4">
      <div className="flex gap-2">
        <button type="button" onClick={() => setMode('complex')} className={`px-3 py-1.5 rounded-xl text-xs font-bold cursor-pointer ${mode === 'complex' ? 'bg-purple-500/25 text-white border border-purple-400/40' : 'bg-slate-900 text-slate-400'}`}>
          Complex Plane (×i = 90° Rotation)
        </button>
        <button type="button" onClick={() => setMode('poly')} className={`px-3 py-1.5 rounded-xl text-xs font-bold cursor-pointer ${mode === 'poly' ? 'bg-cyan-500/25 text-white border border-cyan-400/40' : 'bg-slate-900 text-slate-400'}`}>
          Polynomial Root Multiplicity
        </button>
      </div>

      {mode === 'complex' ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-center">
          <svg viewBox="-120 -120 240 240" className="w-60 h-60 mx-auto rounded-2xl bg-slate-950 border border-white/10">
            <circle cx={0} cy={0} r={72} fill="none" stroke="#334155" strokeDasharray="4 4" />
            <line x1={-110} y1={0} x2={110} y2={0} stroke="#475569" />
            <line x1={0} y1={-110} x2={0} y2={110} stroke="#475569" />
            <text x={85} y={14} fill="#94a3b8" fontSize={10}>Real</text>
            <text x={6} y={-95} fill="#c084fc" fontSize={10}>Imaginary (i)</text>
            <line x1={0} y1={0} x2={cx * 36} y2={-cy * 36} stroke="#c084fc" strokeWidth={3.5} />
            <circle cx={cx * 36} cy={-cy * 36} r={6} fill="#fbbf24" />
          </svg>
          <div className="space-y-3 text-xs">
            <button
              type="button"
              onClick={() => {
                soundEngine.playSuccessChord(1);
                setRotSteps((s) => (s + 1) % 4);
              }}
              className="w-full py-2.5 px-4 rounded-xl bg-gradient-to-r from-purple-500 to-pink-500 text-white font-bold cursor-pointer"
            >
              Multiply Current Number by i (Rotate +90°!)
            </button>
            <div className="p-3 rounded-xl bg-slate-950 border border-white/10 font-mono text-sm text-amber-300">
              2 · i^{rotSteps} = {cx !== 0 ? cx : `${cy > 0 ? '+' : '−'}2i`} ({angle}° angle)
            </div>
            <p className="text-slate-400">
              Notice how multiplying by i twice lands at 180° (−2), proving i² = −1 geometrically!
            </p>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-center">
          <svg viewBox="0 0 360 250" className="w-full h-56 rounded-2xl bg-slate-950 border border-white/10">
            <line x1={10} y1={125} x2={350} y2={125} stroke="#475569" />
            <line x1={180} y1={10} x2={180} y2={240} stroke="#475569" />
            <polyline points={polyPts.join(' ')} fill="none" stroke="#22d3ee" strokeWidth={3} />
            <circle cx={180 + r1 * 36} cy={125} r={5} fill="#34d399" />
            <circle cx={180 + r2 * 36} cy={125} r={5} fill="#f472b6" />
          </svg>
          <div className="space-y-3 text-xs">
            <label className="block text-emerald-300">
              Root r₁ (Crosses): {r1}
              <input type="range" min={-3} max={0} step={0.5} value={r1} onChange={(e) => setR1(Number(e.target.value))} className="numina-slider w-full mt-1" />
            </label>
            <label className="block text-pink-300">
              Root r₂: {r2}
              <input type="range" min={0} max={3} step={0.5} value={r2} onChange={(e) => setR2(Number(e.target.value))} className="numina-slider w-full mt-1" />
            </label>
            <button
              type="button"
              onClick={() => setMult2((m) => (m === 1 ? 2 : 1))}
              className="px-3 py-1.5 rounded-xl bg-pink-500/20 text-pink-200 border border-pink-400/30 font-semibold cursor-pointer"
            >
              Root r₂ Multiplicity: {mult2} ({mult2 === 2 ? 'Bounces!' : 'Slices Through'})
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

// 4. Inscribed Angles & Radian Wrapper
const CircleRadianTheoremsLab: React.FC = () => {
  const [centralDeg, setCentralDeg] = useState(120);
  const [rimAngleDeg, setRimAngleDeg] = useState(250);

  const R = 78;
  const a1 = -centralDeg / 2;
  const a2 = centralDeg / 2;
  const pt = (deg: number) => ({
    x: Math.cos((deg * Math.PI) / 180) * R,
    y: Math.sin((deg * Math.PI) / 180) * R,
  });
  const A = pt(a1);
  const B = pt(a2);
  const P = pt(rimAngleDeg);
  const radians = (centralDeg * Math.PI) / 180;

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-center">
      <svg viewBox="-115 -115 230 230" className="w-60 h-60 mx-auto rounded-2xl bg-slate-950 border border-white/10">
        <circle cx={0} cy={0} r={R} fill="none" stroke="#475569" strokeWidth={2} />
        <line x1={0} y1={0} x2={A.x} y2={A.y} stroke="#fbbf24" strokeWidth={2} />
        <line x1={0} y1={0} x2={B.x} y2={B.y} stroke="#fbbf24" strokeWidth={2} />
        <line x1={P.x} y1={P.y} x2={A.x} y2={A.y} stroke="#22d3ee" strokeWidth={2.5} />
        <line x1={P.x} y1={P.y} x2={B.x} y2={B.y} stroke="#22d3ee" strokeWidth={2.5} />
        <circle cx={0} cy={0} r={4} fill="#fbbf24" />
        <circle cx={P.x} cy={P.y} r={5.5} fill="#22d3ee" />
        <circle cx={A.x} cy={A.y} r={4} fill="#34d399" />
        <circle cx={B.x} cy={B.y} r={4} fill="#34d399" />
      </svg>

      <div className="space-y-3 text-xs">
        <label className="block text-amber-300">
          Central Arc Angle: <strong>{centralDeg}°</strong> ({radians.toFixed(2)} rad)
          <input type="range" min={30} max={220} step={5} value={centralDeg} onChange={(e) => setCentralDeg(Number(e.target.value))} className="numina-slider w-full mt-1" />
        </label>
        <label className="block text-cyan-300">
          Slide Seat P Around Rim: <strong>{rimAngleDeg}°</strong>
          <input type="range" min={130} max={290} step={5} value={rimAngleDeg} onChange={(e) => setRimAngleDeg(Number(e.target.value))} className="numina-slider w-full mt-1" />
        </label>
        <div className="p-3 rounded-xl bg-slate-950 border border-white/10 font-mono space-y-1">
          <div className="text-amber-300">Central Angle = {centralDeg.toFixed(1)}°</div>
          <div className="text-cyan-300 font-bold">Inscribed Angle at P = {(centralDeg / 2).toFixed(1)}° (LOCKED!)</div>
          <div className="text-emerald-300">Arc Length s = {radians.toFixed(2)} × Radius</div>
        </div>
      </div>
    </div>
  );
};

// 5. Unit Circle & Sine/Cosine Wave Unroller + Audio Synth
const UnitCircleWaveLab: React.FC = () => {
  const [amp, setAmp] = useState(1.0);
  const [freq, setFreq] = useState(1);
  const [paused, setPaused] = useState(false);
  const [theta, setTheta] = useState(0.8);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    let animId = 0;
    const draw = () => {
      animId = requestAnimationFrame(draw);
      if (!paused) setTheta((t) => (t + 0.025) % (Math.PI * 2));
    };
    draw();
    return () => cancelAnimationFrame(animId);
  }, [paused]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    const cx = 95;
    const cy = 110;
    const R = 60 * amp;

    // Unit Circle
    ctx.strokeStyle = '#475569';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(cx, cy, R, 0, Math.PI * 2);
    ctx.stroke();

    const px = cx + Math.cos(theta * freq) * R;
    const py = cy - Math.sin(theta * freq) * R;

    // Axes
    ctx.beginPath();
    ctx.moveTo(20, cy); ctx.lineTo(540, cy);
    ctx.moveTo(cx, 25); ctx.lineTo(cx, 195);
    ctx.stroke();

    // Radius + projection
    ctx.strokeStyle = '#fbbf24';
    ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(px, py); ctx.stroke();

    ctx.strokeStyle = '#22d3ee';
    ctx.setLineDash([4, 4]);
    ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(195, py); ctx.stroke();
    ctx.setLineDash([]);

    // Sine Wave
    ctx.strokeStyle = '#22d3ee';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    for (let x = 0; x <= 320; x += 3) {
      const ang = (x / 320) * Math.PI * 2;
      const y = cy - Math.sin(ang * freq + theta * freq) * R;
      if (x === 0) ctx.moveTo(195 + x, y);
      else ctx.lineTo(195 + x, y);
    }
    ctx.stroke();

    ctx.fillStyle = '#fbbf24';
    ctx.beginPath(); ctx.arc(px, py, 5.5, 0, Math.PI * 2); ctx.fill();
  }, [theta, amp, freq]);

  const s = Math.sin(theta * freq);
  const c = Math.cos(theta * freq);

  return (
    <div className="space-y-3">
      <div className="rounded-2xl bg-slate-950/85 border border-white/10 p-3 overflow-x-auto">
        <canvas ref={canvasRef} width={560} height={220} className="w-full max-w-[560px] mx-auto" />
      </div>
      <div className="flex flex-wrap items-center gap-4 text-xs">
        <button type="button" onClick={() => setPaused((p) => !p)} className="px-3 py-1.5 rounded-xl bg-cyan-500/20 text-cyan-200 border border-cyan-400/35 font-semibold cursor-pointer">
          {paused ? 'Resume Spin' : 'Pause Spin'}
        </button>
        <button
          type="button"
          onClick={() => soundEngine.playTone(220 * freq * amp, 0.35)}
          className="px-3 py-1.5 rounded-xl bg-purple-500/20 text-purple-200 border border-purple-400/35 font-semibold cursor-pointer"
        >
          Play Wave Tone ({Math.round(220 * freq * amp)} Hz)
        </button>
        <label className="text-slate-300 flex items-center gap-2">
          Amp A: {amp.toFixed(1)}
          <input type="range" min={0.5} max={1.3} step={0.1} value={amp} onChange={(e) => setAmp(Number(e.target.value))} className="numina-slider w-24" />
        </label>
        <label className="text-slate-300 flex items-center gap-2">
          Freq ω: {freq}×
          <input type="range" min={1} max={4} step={1} value={freq} onChange={(e) => setFreq(Number(e.target.value))} className="numina-slider w-24" />
        </label>
        <div className="ml-auto font-mono text-emerald-300">
          sin = {s.toFixed(2)}, cos = {c.toFixed(2)} | cos²+sin² = {(c * c + s * s).toFixed(2)}
        </div>
      </div>
    </div>
  );
};

// 6. 2D Vector & Matrix Transformation Grid
const VectorMatrixGridLab: React.FC = () => {
  const [m, setM] = useState<[number, number, number, number]>([1, 0, 0, 1]);
  const [a, b, c, d] = m;
  const det = a * d - b * c;

  const transform = (x: number, y: number) => ({
    tx: 160 + (a * x + b * y) * 32,
    ty: 130 - (c * x + d * y) * 32,
  });

  const p00 = transform(0, 0);
  const p10 = transform(1, 0);
  const p11 = transform(1, 1);
  const p01 = transform(0, 1);

  return (
    <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-center">
      <div className="md:col-span-7 rounded-2xl bg-slate-950/85 border border-white/10 p-3">
        <svg viewBox="0 0 320 260" className="w-full h-60">
          <line x1={10} y1={130} x2={310} y2={130} stroke="#334155" />
          <line x1={160} y1={10} x2={160} y2={250} stroke="#334155" />
          {/* Transformed grid lines */}
          {[-2, -1, 0, 1, 2].map((g) => {
            const h1 = transform(-3, g);
            const h2 = transform(3, g);
            const v1 = transform(g, -3);
            const v2 = transform(g, 3);
            return (
              <g key={g} opacity={0.35}>
                <line x1={h1.tx} y1={h1.ty} x2={h2.tx} y2={h2.ty} stroke="#38bdf8" />
                <line x1={v1.tx} y1={v1.ty} x2={v2.tx} y2={v2.ty} stroke="#c084fc" />
              </g>
            );
          })}
          {/* Transformed Unit Square */}
          <polygon
            points={`${p00.tx},${p00.ty} ${p10.tx},${p10.ty} ${p11.tx},${p11.ty} ${p01.tx},${p01.ty}`}
            fill={det < 0 ? 'rgba(244,114,182,0.35)' : 'rgba(251,191,36,0.3)'}
            stroke="#fbbf24"
            strokeWidth={2}
          />
          {/* Basis vectors i-hat, j-hat */}
          <line x1={p00.tx} y1={p00.ty} x2={p10.tx} y2={p10.ty} stroke="#34d399" strokeWidth={3.5} />
          <line x1={p00.tx} y1={p00.ty} x2={p01.tx} y2={p01.ty} stroke="#f472b6" strokeWidth={3.5} />
        </svg>
      </div>

      <div className="md:col-span-5 space-y-3 text-xs">
        <div className="flex flex-wrap gap-1.5">
          <button type="button" onClick={() => setM([1, 0, 0, 1])} className="px-2.5 py-1 rounded bg-slate-800 text-slate-200 cursor-pointer">Identity</button>
          <button type="button" onClick={() => setM([0, -1, 1, 0])} className="px-2.5 py-1 rounded bg-cyan-500/20 text-cyan-200 cursor-pointer">Rotate 90°</button>
          <button type="button" onClick={() => setM([1, 1, 0, 1])} className="px-2.5 py-1 rounded bg-purple-500/20 text-purple-200 cursor-pointer">Shear</button>
          <button type="button" onClick={() => setM([-1, 0, 0, 1])} className="px-2.5 py-1 rounded bg-pink-500/20 text-pink-200 cursor-pointer">Mirror Flip</button>
          <button type="button" onClick={() => setM([1, 2, 0.5, 1])} className="px-2.5 py-1 rounded bg-amber-500/20 text-amber-200 cursor-pointer">Squash (det=0)</button>
        </div>

        <div className="grid grid-cols-2 gap-2">
          {[
            { label: 'a (î_x)', idx: 0 },
            { label: 'b (ĵ_x)', idx: 1 },
            { label: 'c (î_y)', idx: 2 },
            { label: 'd (ĵ_y)', idx: 3 },
          ].map(({ label, idx }) => (
            <label key={label} className="bg-slate-900 p-2 rounded-lg text-slate-300">
              {label}: <strong>{m[idx].toFixed(1)}</strong>
              <input
                type="range"
                min={-4}
                max={4}
                step={0.5}
                value={m[idx]}
                aria-label={`Matrix entry ${label}`}
                onChange={(e) => {
                  const next: [number, number, number, number] = [...m] as [number, number, number, number];
                  next[idx] = Number(e.target.value);
                  setM(next);
                }}
                className="numina-slider w-full mt-1"
              />
            </label>
          ))}
        </div>

        <div className="p-3 rounded-xl bg-slate-950 border border-white/10 font-mono text-amber-300">
          Determinant (ad − bc) = <strong>{det.toFixed(2)}</strong>
          <div className="text-[11px] text-slate-400 mt-0.5">
            {det === 0 ? 'Collapsed to 1D line!' : det < 0 ? 'Orientation mirrored inside-out!' : `Area scaled by ×${det.toFixed(1)}`}
          </div>
        </div>
      </div>
    </div>
  );
};

// 7. Bayes 1,000-Citizen Grid & Pascal Triangle
const BayesPascalMatrixLab: React.FC = () => {
  const [tab, setTab] = useState<'bayes' | 'pascal'>('bayes');
  const [prevPer100, setPrevPer100] = useState(2);
  const [accPct, setAccPct] = useState(90);

  const sick = prevPer100;
  const healthy = 100 - sick;
  const tp = Math.round(sick * (accPct / 100));
  const fp = Math.round(healthy * (1 - accPct / 100));
  const posterior = tp + fp > 0 ? (tp / (tp + fp)) * 100 : 0;

  const pascalRows = [[1], [1, 1], [1, 2, 1], [1, 3, 3, 1], [1, 4, 6, 4, 1], [1, 5, 10, 10, 5, 1], [1, 6, 15, 20, 15, 6, 1]];

  return (
    <div className="space-y-4">
      <div className="flex gap-2">
        <button type="button" onClick={() => setTab('bayes')} className={`px-3 py-1.5 rounded-xl text-xs font-bold cursor-pointer ${tab === 'bayes' ? 'bg-emerald-500/25 text-emerald-200 border border-emerald-400/40' : 'bg-slate-900 text-slate-400'}`}>
          Bayes 100-Citizen Population Grid
        </button>
        <button type="button" onClick={() => setTab('pascal')} className={`px-3 py-1.5 rounded-xl text-xs font-bold cursor-pointer ${tab === 'pascal' ? 'bg-purple-500/25 text-purple-200 border border-purple-400/40' : 'bg-slate-900 text-slate-400'}`}>
          Pascal’s Triangle (nCr)
        </button>
      </div>

      {tab === 'bayes' ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-center">
          <div className="rounded-2xl bg-slate-950/85 border border-white/10 p-4">
            <div className="grid grid-cols-10 gap-1.5 max-w-[260px] mx-auto">
              {Array.from({ length: 100 }).map((_, i) => {
                let cls = 'bg-slate-800';
                if (i < tp) cls = 'bg-emerald-400 shadow-[0_0_6px_#34d399]';
                else if (i < sick) cls = 'bg-rose-500/60';
                else if (i < sick + fp) cls = 'bg-amber-400 shadow-[0_0_6px_#fbbf24]';
                return <div key={i} className={`w-4 h-4 rounded-sm ${cls}`} />;
              })}
            </div>
            <div className="flex justify-center gap-4 text-[10px] text-slate-400 mt-3">
              <span className="text-emerald-300">■ True + ({tp})</span>
              <span className="text-amber-300">■ False + ({fp})</span>
              <span className="text-slate-500">■ True −</span>
            </div>
          </div>

          <div className="space-y-3 text-xs">
            <label className="block text-slate-300">
              Prevalence: <strong>{prevPer100}%</strong> ({prevPer100} in 100)
              <input type="range" min={1} max={30} value={prevPer100} onChange={(e) => setPrevPer100(Number(e.target.value))} className="numina-slider w-full mt-1" />
            </label>
            <label className="block text-slate-300">
              Test Accuracy: <strong>{accPct}%</strong>
              <input type="range" min={80} max={99} value={accPct} onChange={(e) => setAccPct(Number(e.target.value))} className="numina-slider w-full mt-1" />
            </label>
            <div className="p-3 rounded-xl bg-slate-950 border border-white/10 font-mono text-emerald-300">
              P(Sick | Positive) = {tp} / ({tp} + {fp}) = <strong>{posterior.toFixed(1)}%</strong>
            </div>
          </div>
        </div>
      ) : (
        <div className="rounded-2xl bg-slate-950/85 border border-white/10 p-4 flex flex-col items-center gap-2">
          {pascalRows.map((row, n) => (
            <div key={n} className="flex gap-2 items-center">
              <span className="text-[10px] font-mono text-slate-500 w-10">n={n}</span>
              {row.map((val, r) => (
                <div
                  key={r}
                  title={`${n}C${r} = ${val}`}
                  className="w-9 h-8 rounded-lg bg-purple-500/20 border border-purple-400/35 flex items-center justify-center text-xs font-mono font-bold text-purple-100"
                >
                  {val}
                </div>
              ))}
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

// 8. Zeno Infinite Series & 0/0 Limit Microscope
const SequenceLimitMicroscopeLab: React.FC = () => {
  const [steps, setSteps] = useState(5);
  const [ratio, setRatio] = useState(0.5);
  const [zoom, setZoom] = useState(1);

  let sum = 0;
  for (let i = 0; i < steps; i++) sum += Math.pow(ratio, i);
  const limit = 1 / (1 - ratio);

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
      <div className="rounded-2xl bg-slate-950/85 border border-white/10 p-4 space-y-3">
        <div className="flex items-center justify-between text-xs">
          <span className="font-bold text-cyan-300">Infinite Geometric Series Packer</span>
          <span className="font-mono text-emerald-300 font-bold">
            Sum({steps}) = {sum.toFixed(4)} → Limit = {limit.toFixed(2)}
          </span>
        </div>
        <div className="h-10 rounded-xl bg-slate-900 border border-white/15 overflow-hidden flex">
          {Array.from({ length: steps }).map((_, i) => {
            const pct = (Math.pow(ratio, i) / limit) * 100;
            return (
              <div
                key={i}
                style={{ width: `${pct}%` }}
                className="h-full border-r border-slate-950 bg-gradient-to-b from-cyan-400 to-purple-500 opacity-85"
                title={`Term ${i + 1}: ${Math.pow(ratio, i).toFixed(4)}`}
              />
            );
          })}
        </div>
        <label className="block text-xs text-slate-300">
          Terms n = {steps}
          <input type="range" min={1} max={20} value={steps} onChange={(e) => setSteps(Number(e.target.value))} className="numina-slider w-full mt-1" />
        </label>
        <label className="block text-xs text-slate-300">
          Ratio r = {ratio.toFixed(2)} (|r| &lt; 1 converges!)
          <input type="range" min={0.25} max={0.85} step={0.05} value={ratio} onChange={(e) => setRatio(Number(e.target.value))} className="numina-slider w-full mt-1" />
        </label>
      </div>

      <div className="rounded-2xl bg-slate-950/85 border border-white/10 p-4 space-y-3">
        <div className="flex items-center justify-between text-xs">
          <span className="font-bold text-pink-300">0/0 Hole Microscope at (2, 4)</span>
          <span className="font-mono text-amber-300">Zoom: {zoom}×</span>
        </div>
        <svg viewBox="0 0 260 150" className="w-full h-36 bg-slate-900 rounded-xl">
          <line x1={20} y1={130} x2={240} y2={20} stroke="#22d3ee" strokeWidth={3} />
          <circle cx={130} cy={75} r={7} fill="#0f172a" stroke="#f472b6" strokeWidth={3} />
          <text x={142} y={80} fill="#f472b6" fontSize={11} fontWeight="bold">
            Hole (2, 4) → Limit = 4!
          </text>
        </svg>
        <input type="range" min={1} max={100} value={zoom} onChange={(e) => setZoom(Number(e.target.value))} className="numina-slider w-full" />
        <p className="text-[11px] text-slate-400 font-mono">
          x = {(2 - 0.1 / zoom).toFixed(4)} ⇒ f(x) = {(4 - 0.1 / zoom).toFixed(4)}
        </p>
      </div>
    </div>
  );
};

// 9. Derivative Secant -> Tangent Lab
const DerivativeTangentLab: React.FC = () => {
  const [x0, setX0] = useState(1.0);
  const [dx, setDx] = useState(1.2);
  const [fnType, setFnType] = useState<'cubic' | 'sin'>('cubic');

  const f = (x: number) => (fnType === 'cubic' ? 0.4 * (x * x * x - 3 * x) : Math.sin(x) * 2);
  const df = (x: number) => (fnType === 'cubic' ? 0.4 * (3 * x * x - 3) : Math.cos(x) * 2);

  const y0 = f(x0);
  const x1 = x0 + dx;
  const y1 = f(x1);
  const secantSlope = (y1 - y0) / dx;
  const tangentSlope = df(x0);

  const toX = (x: number) => 180 + x * 42;
  const toY = (y: number) => 125 - y * 30;

  const curvePts: string[] = [];
  for (let x = -3.8; x <= 3.8; x += 0.1) {
    curvePts.push(`${toX(x).toFixed(1)},${toY(f(x)).toFixed(1)}`);
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-center">
      <div className="lg:col-span-7 rounded-2xl bg-slate-950/85 border border-white/10 p-3">
        <svg viewBox="0 0 360 250" className="w-full h-60">
          <line x1={10} y1={125} x2={350} y2={125} stroke="#475569" />
          <line x1={180} y1={10} x2={180} y2={240} stroke="#475569" />
          <polyline points={curvePts.join(' ')} fill="none" stroke="#22d3ee" strokeWidth={3} />
          {/* Tangent Line */}
          <line
            x1={toX(x0 - 2)}
            y1={toY(y0 - 2 * tangentSlope)}
            x2={toX(x0 + 2)}
            y2={toY(y0 + 2 * tangentSlope)}
            stroke="#34d399"
            strokeWidth={2}
            strokeDasharray="4 4"
          />
          {/* Secant Line */}
          <line
            x1={toX(x0 - 2)}
            y1={toY(y0 - 2 * secantSlope)}
            x2={toX(x1 + 1.5)}
            y2={toY(y1 + 1.5 * secantSlope)}
            stroke="#fbbf24"
            strokeWidth={2.5}
          />
          <circle cx={toX(x0)} cy={toY(y0)} r={5.5} fill="#34d399" />
          <circle cx={toX(x1)} cy={toY(y1)} r={5} fill="#fbbf24" />
        </svg>
      </div>

      <div className="lg:col-span-5 space-y-3 text-xs">
        <div className="flex gap-2">
          <button type="button" onClick={() => setFnType('cubic')} className={`px-3 py-1 rounded-lg font-bold cursor-pointer ${fnType === 'cubic' ? 'bg-cyan-500/25 text-white' : 'bg-slate-800 text-slate-400'}`}>
            Cubic 0.4(x³−3x)
          </button>
          <button type="button" onClick={() => setFnType('sin')} className={`px-3 py-1 rounded-lg font-bold cursor-pointer ${fnType === 'sin' ? 'bg-purple-500/25 text-white' : 'bg-slate-800 text-slate-400'}`}>
            Wave 2·sin(x)
          </button>
        </div>

        <label className="block text-emerald-300">
          Probe x₀: <strong>{x0.toFixed(2)}</strong>
          <input type="range" min={-2.5} max={2.5} step={0.1} value={x0} onChange={(e) => setX0(Number(e.target.value))} className="numina-slider w-full mt-1" />
        </label>
        <label className="block text-amber-300">
          Step Δx → 0: <strong>{dx.toFixed(2)}</strong>
          <input type="range" min={0.01} max={1.8} step={0.01} value={dx} onChange={(e) => setDx(Number(e.target.value))} className="numina-slider w-full mt-1" />
        </label>

        <div className="p-3 rounded-xl bg-slate-950 border border-white/10 font-mono space-y-1">
          <div className="text-amber-300">Secant Slope (Δy/Δx): {secantSlope.toFixed(3)}</div>
          <div className="text-emerald-300 font-bold">Exact Tangent f′(x₀): {tangentSlope.toFixed(3)}</div>
        </div>
      </div>
    </div>
  );
};

// 10. Riemann Sum & FTC Lab (Derived 100% from INTEGRATION_MODEL)
const RiemannIntegralFTCLab: React.FC<{
  onDiscoveryUpdate?: (items: ValidatedDiscoveryState[]) => void;
}> = ({ onDiscoveryUpdate }) => {
  const [n, setN] = useState(6);
  const [b, setB] = useState(INTEGRATION_MODEL.defaultUpper);
  const [rule, setRule] = useState<IntegrationRule>('mid');
  const [testedMethods, setTestedMethods] = useState<Record<IntegrationRule, boolean>>({
    left: false,
    mid: true,
    right: false,
    trapezoid: false,
  });
  const [latched, setLatched] = useState<[boolean, boolean, boolean]>([false, false, false]);

  const exact = INTEGRATION_MODEL.exactIntegral(b, 0);
  const approx = INTEGRATION_MODEL.approximateIntegral(b, n, rule, 0);
  const absError = Math.abs(approx - exact);
  const pctError = exact > 0 ? (absError / exact) * 100 : 0;

  const methodsExploredCount = Object.values(testedMethods).filter(Boolean).length;
  const hitExact3 = Math.abs(b - 3) < 0.01 && Math.abs(exact - 4.65) < 0.001;
  const hitAllMethodsAt3 = Math.abs(b - 3) < 0.01 && methodsExploredCount >= 4;
  const hitLeftConverge = Math.abs(b - 3) < 0.01 && rule === 'left' && n >= 40;

  useEffect(() => {
    setLatched((prev) => {
      const next: [boolean, boolean, boolean] = [
        prev[0] || hitExact3,
        prev[1] || hitAllMethodsAt3,
        prev[2] || hitLeftConverge,
      ];
      if (next[0] !== prev[0] || next[1] !== prev[1] || next[2] !== prev[2]) return next;
      return prev;
    });
  }, [hitExact3, hitAllMethodsAt3, hitLeftConverge]);

  useEffect(() => {
    if (!onDiscoveryUpdate) return;
    onDiscoveryUpdate([
      {
        done: latched[0],
        statusText: latched[0]
          ? 'Verified: ∫₀³ (0.35x² + 0.5) dx = 4.65!'
          : `Current b = ${b.toFixed(1)} → exact = ${exact.toFixed(2)}. Set b = 3.`,
      },
      {
        done: latched[1],
        statusText: latched[1]
          ? 'Verified: All 4 methods (Left, Midpoint, Right, Trapezoid) compared at b = 3!'
          : `Methods tested: ${methodsExploredCount}/4 at b = ${b.toFixed(1)}.`,
      },
      {
        done: latched[2],
        statusText: latched[2]
          ? 'Verified: Left Sum with n ≥ 40 converges tightly toward 4.65!'
          : `Select Left Sum at b = 3 with n ≥ 40 (current: ${rule}, n = ${n}).`,
      },
    ]);
  }, [onDiscoveryUpdate, latched, b, exact, methodsExploredCount, rule, n]);

  const dx = b > 0 ? b / n : 0;
  const shapes: Array<{ x0: number; x1: number; y0: number; y1: number }> = [];
  if (b > 0) {
    for (let i = 0; i < n; i++) {
      const x0 = i * dx;
      const x1 = (i + 1) * dx;
      if (rule === 'left') {
        const h = INTEGRATION_MODEL.f(x0);
        shapes.push({ x0, x1, y0: h, y1: h });
      } else if (rule === 'right') {
        const h = INTEGRATION_MODEL.f(x1);
        shapes.push({ x0, x1, y0: h, y1: h });
      } else if (rule === 'mid') {
        const h = INTEGRATION_MODEL.f((x0 + x1) / 2);
        shapes.push({ x0, x1, y0: h, y1: h });
      } else {
        shapes.push({ x0, x1, y0: INTEGRATION_MODEL.f(x0), y1: INTEGRATION_MODEL.f(x1) });
      }
    }
  }

  const toX = (x: number) => 35 + x * 72;
  const toY = (y: number) => 220 - y * 28;
  const curvePts: string[] = [];
  const ftcPts: string[] = [];
  for (let x = 0; x <= 4.1; x += 0.1) {
    curvePts.push(`${toX(x).toFixed(1)},${toY(INTEGRATION_MODEL.f(x)).toFixed(1)}`);
    ftcPts.push(`${toX(x).toFixed(1)},${toY(INTEGRATION_MODEL.exactIntegral(x, 0) * 0.6).toFixed(1)}`);
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-center">
      <div className="lg:col-span-7 rounded-2xl bg-slate-950/85 border border-white/10 p-3 space-y-2">
        <div className="flex flex-wrap items-center justify-between gap-2 px-1 text-xs">
          <span className="font-mono font-bold text-purple-300">{INTEGRATION_MODEL.formulaText}</span>
          <span className="font-mono text-emerald-300">{INTEGRATION_MODEL.antiderivativeText}</span>
        </div>
        <svg viewBox="0 0 360 250" className="w-full h-60" aria-label="Integral graph for f(x) = 0.35x squared + 0.5">
          <line x1={25} y1={220} x2={345} y2={220} stroke="#475569" />
          <line x1={35} y1={15} x2={35} y2={235} stroke="#475569" />
          {shapes.map((s, i) => (
            <polygon
              key={i}
              points={`${toX(s.x0)},${toY(0)} ${toX(s.x0)},${toY(s.y0)} ${toX(s.x1)},${toY(s.y1)} ${toX(s.x1)},${toY(0)}`}
              fill="rgba(56,189,248,0.28)"
              stroke="#38bdf8"
              strokeWidth={1}
            />
          ))}
          <polyline points={curvePts.join(' ')} fill="none" stroke="#c084fc" strokeWidth={3} />
          <polyline points={ftcPts.join(' ')} fill="none" stroke="#34d399" strokeWidth={2} strokeDasharray="4 4" />
          <circle cx={toX(b)} cy={toY(INTEGRATION_MODEL.f(b))} r={5} fill="#fbbf24" />
        </svg>
      </div>

      <div className="lg:col-span-5 space-y-3 text-xs">
        <div className="grid grid-cols-2 gap-1.5" role="group" aria-label="Integration approximation method">
          {INTEGRATION_RULES.map((r) => (
            <button
              key={r}
              type="button"
              onClick={() => {
                soundEngine.playClick();
                setRule(r);
                setTestedMethods((prev) => ({ ...prev, [r]: true }));
              }}
              className={`px-3 py-1.5 rounded-lg font-bold cursor-pointer border ${
                rule === r
                  ? 'bg-cyan-500/25 text-white border-cyan-400/50'
                  : 'bg-slate-800 text-slate-300 border-white/10 hover:text-white'
              }`}
            >
              {INTEGRATION_RULE_META[r].label}
            </button>
          ))}
        </div>

        <p className="text-[11px] text-slate-400">{INTEGRATION_RULE_META[rule].description}</p>

        <label htmlFor="int-n-slider" className="block text-cyan-300">
          Rectangles / Slices (n): <strong>{n}</strong>
          <input
            id="int-n-slider"
            type="range"
            min={INTEGRATION_MODEL.minN}
            max={INTEGRATION_MODEL.maxN}
            step={1}
            value={n}
            aria-label="Integration Partition Count n"
            aria-valuetext={`${n} slices`}
            onChange={(e) => setN(Number(e.target.value))}
            className="numina-slider w-full mt-1"
          />
        </label>

        <label htmlFor="int-b-slider" className="block text-purple-300">
          Upper Bound (b): <strong>{b.toFixed(1)}</strong>
          <input
            id="int-b-slider"
            type="range"
            min={INTEGRATION_MODEL.minB}
            max={INTEGRATION_MODEL.maxB}
            step={0.5}
            value={b}
            aria-label="Integration Upper Bound b"
            aria-valuetext={`Upper bound ${b}`}
            onChange={(e) => setB(Number(e.target.value))}
            className="numina-slider w-full mt-1"
          />
        </label>

        <div
          role="status"
          aria-live="polite"
          className="p-3 rounded-xl bg-slate-950 border border-white/10 font-mono space-y-1"
        >
          <div className="text-cyan-300">
            {INTEGRATION_RULE_META[rule].label} (n = {n}): {approx.toFixed(4)}
          </div>
          <div className="text-emerald-300 font-bold">
            Exact FTC Integral ∫₀^{b} f(x) dx = {Number(exact.toFixed(4))}
          </div>
          <div className="text-amber-300">
            Error: {absError.toFixed(4)} ({pctError.toFixed(2)}%)
          </div>
        </div>
      </div>
    </div>
  );
};
