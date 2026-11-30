import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import {
  Box,
  CheckCircle2,
  RotateCcw,
  Eye,
  Play,
  Pause,
  Layers,
  ChevronLeft,
  ChevronRight,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { MathNode, Scene3DKind } from '../../types/curriculum';
import { INTEGRATION_MODEL, describe3DSceneState } from '../../data/mathModels';
import { soundEngine } from '../../audio/soundEngine';

interface Math3DStudioProps {
  node: MathNode;
  isDone: boolean;
  onMarkDone: () => void;
}

interface ParamSliderDef {
  id: string;
  label: string;
  min: number;
  max: number;
  step: number;
  defaultVal: number;
}

function getSlidersForScene(kind: Scene3DKind, defaults?: Record<string, number>): ParamSliderDef[] {
  switch (kind) {
    case 'base10-blocks':
      return [{ id: 'value', label: 'Base-10 Number', min: 1, max: 245, step: 1, defaultVal: defaults?.value ?? 146 }];
    case 'polyhedra-volume':
      return [
        { id: 'l', label: 'Length (L)', min: 1, max: 6, step: 1, defaultVal: defaults?.l ?? 4 },
        { id: 'w', label: 'Width (W)', min: 1, max: 5, step: 1, defaultVal: defaults?.w ?? 3 },
        { id: 'h', label: 'Height (H)', min: 1, max: 5, step: 1, defaultVal: defaults?.h ?? 3 },
      ];
    case 'fraction-cake-3d':
      return [
        { id: 'num', label: 'Shaded Wedges', min: 1, max: 12, step: 1, defaultVal: defaults?.num ?? 3 },
        { id: 'den', label: 'Total Slices', min: 2, max: 12, step: 1, defaultVal: defaults?.den ?? 8 },
      ];
    case 'algebra-tiles-3d':
      return [
        { id: 'a', label: 'x-rod length', min: 2, max: 5, step: 0.5, defaultVal: defaults?.a ?? 3.5 },
        { id: 'b', label: 'Count of x²', min: 1, max: 3, step: 1, defaultVal: defaults?.b ?? 2 },
      ];
    case 'terrain-coords-3d':
      return [
        { id: 'x', label: 'X Coord', min: -4, max: 4, step: 1, defaultVal: defaults?.x ?? 3 },
        { id: 'y', label: 'Y Elevation', min: -4, max: 4, step: 1, defaultVal: defaults?.y ?? 2 },
        { id: 'z', label: 'Z Depth', min: -4, max: 4, step: 1, defaultVal: defaults?.z ?? 2 },
      ];
    case 'pythagoras-3d-prisms':
      return [
        { id: 'a', label: 'Leg a', min: 2, max: 5, step: 1, defaultVal: defaults?.a ?? 3 },
        { id: 'b', label: 'Leg b', min: 2, max: 5, step: 1, defaultVal: defaults?.b ?? 4 },
      ];
    case 'galton-3d-bell':
      return [
        { id: 'p', label: 'Right Bias p (%)', min: 25, max: 75, step: 5, defaultVal: defaults?.p ?? 50 },
        { id: 'n', label: 'Trials (n)', min: 6, max: 14, step: 2, defaultVal: defaults?.n ?? 10 },
      ];
    case 'conic-sections-3d':
      return [
        { id: 'tilt', label: 'Plane Tilt (°)', min: 0, max: 80, step: 5, defaultVal: defaults?.tilt ?? 25 },
        { id: 'offset', label: 'Plane Height', min: -2, max: 2.5, step: 0.1, defaultVal: defaults?.offset ?? 1.2 },
      ];
    case 'phasor-helix-3d':
      return [
        { id: 'freq', label: 'Helix Frequency (ω)', min: 1, max: 4, step: 0.5, defaultVal: defaults?.freq ?? 2 },
        { id: 'amp', label: 'Radius (A)', min: 0.8, max: 2.5, step: 0.1, defaultVal: defaults?.amp ?? 1.5 },
      ];
    case 'matrix-cube-3d':
      return [
        { id: 'preset', label: 'Transform (0=Scale,1=Shear,2=Rot,3=Flat)', min: 0, max: 3, step: 1, defaultVal: defaults?.preset ?? 0 },
        { id: 't', label: 'Morph t (%)', min: 0, max: 100, step: 5, defaultVal: defaults?.t ?? 100 },
      ];
    case 'calculus-3d-surface-revolution':
    default:
      return [
        { id: 'mode', label: 'Mode (0=Solid of Rev, 1=Gradient Bowl)', min: 0, max: 1, step: 1, defaultVal: defaults?.mode ?? 0 },
        { id: 'slices', label: 'Disk Slices', min: 4, max: 28, step: 2, defaultVal: defaults?.slices ?? 16 },
        { id: 'sweep', label: '3D Sweep (°)', min: 20, max: 360, step: 10, defaultVal: defaults?.sweep ?? 280 },
      ];
  }
}

export const Math3DStudio: React.FC<Math3DStudioProps> = ({ node, isDone, onMarkDone }) => {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [webglError, setWebglError] = useState<string | null>(null);
  const [viewMode, setViewMode] = useState<'3d' | '2d-schematic'>('3d');
  const [autoRotate, setAutoRotate] = useState(true);
  const [wireframe, setWireframe] = useState(false);
  const [explode, setExplode] = useState(0);

  const sliderDefs = getSlidersForScene(node.studio3d.kind, node.studio3d.defaultParams);
  const [params, setParams] = useState<Record<string, number>>(() => {
    const map: Record<string, number> = {};
    sliderDefs.forEach((s) => (map[s.id] = s.defaultVal));
    return map;
  });

  useEffect(() => {
    const defs = getSlidersForScene(node.studio3d.kind, node.studio3d.defaultParams);
    const map: Record<string, number> = {};
    defs.forEach((s) => (map[s.id] = s.defaultVal));
    setParams(map);
    setExplode(0);
    setWebglError(null);
  }, [node.id, node.studio3d.kind, node.studio3d.defaultParams]);

  const camRef = useRef({ azimuth: 0.75, polar: 0.95, distance: 12 });
  const [camHud, setCamHud] = useState({ azDeg: 43, dist: 12 });
  const autoRotRef = useRef(autoRotate);
  autoRotRef.current = autoRotate;

  const sceneStateText = describe3DSceneState(node.studio3d.kind, params, explode);

  const nudgeCamera = (dAz: number, dPol: number, dDist: number) => {
    camRef.current.azimuth += dAz;
    camRef.current.polar = Math.max(0.2, Math.min(Math.PI - 0.2, camRef.current.polar + dPol));
    camRef.current.distance = Math.max(5, Math.min(24, camRef.current.distance + dDist));
    setCamHud({
      azDeg: Math.round(((camRef.current.azimuth * 180) / Math.PI) % 360),
      dist: Number(camRef.current.distance.toFixed(1)),
    });
  };

  useEffect(() => {
    if (viewMode !== '3d') return;
    const container = mountRef.current;
    if (!container) return;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    } catch {
      setWebglError('WebGL unavailable — switched automatically to accessible 2D Schematic View.');
      setViewMode('2d-schematic');
      return;
    }

    const w = container.clientWidth || 720;
    const h = container.clientHeight || 420;
    renderer.setSize(w, h);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(45, w / h, 0.1, 200);

    scene.add(new THREE.AmbientLight(0xdbeafe, 0.85));
    const keyLight = new THREE.DirectionalLight(0x38bdf8, 1.5);
    keyLight.position.set(8, 12, 10);
    scene.add(keyLight);
    const rimLight = new THREE.DirectionalLight(0xc084fc, 1.1);
    rimLight.position.set(-8, 6, -10);
    scene.add(rimLight);

    const grid = new THREE.GridHelper(14, 14, 0x334155, 0x1e293b);
    grid.position.y = -2.2;
    scene.add(grid);

    const rootGroup = new THREE.Group();
    scene.add(rootGroup);

    const kind = node.studio3d.kind;
    const exp = explode / 100;

    const makeMat = (color: number, opacity = 0.9) =>
      new THREE.MeshStandardMaterial({
        color,
        wireframe,
        transparent: opacity < 1,
        opacity,
        roughness: 0.3,
        metalness: 0.25,
        side: THREE.DoubleSide,
      });

    if (kind === 'base10-blocks') {
      const val = Math.round(params.value ?? 146);
      const hundreds = Math.floor(val / 100);
      const tens = Math.floor((val % 100) / 10);
      const ones = val % 10;
      for (let i = 0; i < hundreds; i++) {
        const m = new THREE.Mesh(new THREE.BoxGeometry(2.2, 2.2, 0.3), makeMat(0xa855f7));
        m.position.set(-3.2 - exp * 0.8, 0, -i * (0.5 + exp * 0.6));
        rootGroup.add(m);
      }
      for (let i = 0; i < tens; i++) {
        const m = new THREE.Mesh(new THREE.BoxGeometry(0.28, 2.2, 0.28), makeMat(0x22d3ee));
        m.position.set(-0.8 + i * (0.38 + exp * 0.15), 0, 0);
        rootGroup.add(m);
      }
      for (let i = 0; i < ones; i++) {
        const m = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.28, 0.28), makeMat(0xfbbf24));
        m.position.set(3.2 + (i % 3) * 0.42, -0.9 + Math.floor(i / 3) * (0.4 + exp * 0.25), 0);
        rootGroup.add(m);
      }
    } else if (kind === 'polyhedra-volume') {
      const L = Math.round(params.l ?? 4);
      const W = Math.round(params.w ?? 3);
      const H = Math.round(params.h ?? 3);
      const gap = 0.06 + exp * 0.28;
      const step = 0.65 + gap;
      for (let x = 0; x < L; x++) {
        for (let y = 0; y < H; y++) {
          for (let z = 0; z < W; z++) {
            const color = y % 2 === 0 ? 0x22d3ee : 0xa855f7;
            const cube = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.6, 0.6), makeMat(color, 0.88));
            cube.position.set(
              (x - (L - 1) / 2) * step,
              (y - (H - 1) / 2) * step,
              (z - (W - 1) / 2) * step
            );
            rootGroup.add(cube);
          }
        }
      }
    } else if (kind === 'fraction-cake-3d') {
      const den = Math.max(2, Math.round(params.den ?? 8));
      const num = Math.min(den, Math.round(params.num ?? 3));
      const sliceAngle = (Math.PI * 2) / den;
      for (let i = 0; i < den; i++) {
        const startA = i * sliceAngle;
        const geo = new THREE.CylinderGeometry(2.5, 2.5, 1.2, 24, 1, false, startA + 0.03, sliceAngle - 0.06);
        const shaded = i < num;
        const m = new THREE.Mesh(geo, makeMat(shaded ? 0x22d3ee : 0x334155, shaded ? 0.92 : 0.45));
        const midA = startA + sliceAngle / 2;
        const push = (shaded ? 0.15 : 0) + exp * 0.9;
        m.position.set(Math.sin(midA) * push, 0, Math.cos(midA) * push);
        rootGroup.add(m);
      }
    } else if (kind === 'algebra-tiles-3d') {
      const a = params.a ?? 3.5;
      const b = Math.round(params.b ?? 2);
      for (let i = 0; i < b; i++) {
        const sq = new THREE.Mesh(new THREE.BoxGeometry(a, 0.25, a), makeMat(0xa855f7));
        sq.position.set(-2.4 + i * (a * 0.55 + exp), -1 + i * 0.4, 0);
        rootGroup.add(sq);
      }
      const xRod = new THREE.Mesh(new THREE.BoxGeometry(a, 0.25, 0.65), makeMat(0x22d3ee));
      xRod.position.set(2.2, -0.5 + exp, 0.8);
      rootGroup.add(xRod);
      const unit = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.65, 0.65), makeMat(0xfbbf24));
      unit.position.set(2.8, -0.5, -1.2 - exp);
      rootGroup.add(unit);
    } else if (kind === 'terrain-coords-3d') {
      const x = params.x ?? 3;
      const y = params.y ?? 2;
      const z = params.z ?? 2;
      const plane = new THREE.Mesh(new THREE.PlaneGeometry(9, 9), makeMat(0x0ea5e9, 0.18));
      plane.rotation.x = -Math.PI / 2;
      rootGroup.add(plane);
      const pt = new THREE.Mesh(new THREE.SphereGeometry(0.45, 24, 24), makeMat(0xfbbf24));
      pt.position.set(x * 0.8, y * 0.8, z * 0.8);
      rootGroup.add(pt);
      const lineGeo = new THREE.BufferGeometry().setFromPoints([
        new THREE.Vector3(0, 0, 0),
        pt.position.clone(),
      ]);
      rootGroup.add(new THREE.Line(lineGeo, new THREE.LineBasicMaterial({ color: 0x34d399 })));
      rootGroup.add(new THREE.AxesHelper(4.2));
    } else if (kind === 'pythagoras-3d-prisms') {
      const a = params.a ?? 3;
      const b = params.b ?? 4;
      const c = Math.sqrt(a * a + b * b);
      const scale = 0.55;
      const boxA = new THREE.Mesh(new THREE.BoxGeometry(a * scale, 0.4, a * scale), makeMat(0x22d3ee, 0.85));
      boxA.position.set(-a * scale * 0.6 - exp, 0, 0);
      rootGroup.add(boxA);
      const boxB = new THREE.Mesh(new THREE.BoxGeometry(b * scale, 0.4, b * scale), makeMat(0xa855f7, 0.85));
      boxB.position.set(0, 0, b * scale * 0.6 + exp);
      rootGroup.add(boxB);
      const boxC = new THREE.Mesh(new THREE.BoxGeometry(c * scale, 0.45, c * scale), makeMat(0xfbbf24, 0.85));
      boxC.position.set(1.8 + exp, 0.8, -1.2);
      boxC.rotation.y = Math.atan2(a, b);
      rootGroup.add(boxC);
    } else if (kind === 'galton-3d-bell') {
      const p = (params.p ?? 50) / 100;
      const n = Math.round(params.n ?? 10);
      const comb = (nn: number, kk: number) => {
        let res = 1;
        for (let i = 1; i <= kk; i++) res = (res * (nn - kk + i)) / i;
        return res;
      };
      for (let k = 0; k <= n; k++) {
        const prob = comb(n, k) * Math.pow(p, k) * Math.pow(1 - p, n - k);
        const hBar = Math.max(0.15, prob * 18);
        const bar = new THREE.Mesh(new THREE.BoxGeometry(0.45, hBar, 0.9), makeMat(0xc084fc));
        bar.position.set((k - n / 2) * (0.58 + exp * 0.2), hBar / 2 - 1.5, 0);
        rootGroup.add(bar);
      }
    } else if (kind === 'conic-sections-3d') {
      const tilt = ((params.tilt ?? 25) * Math.PI) / 180;
      const offset = params.offset ?? 1.2;
      const topCone = new THREE.Mesh(new THREE.ConeGeometry(2.6, 3.2, 48, 1, true), makeMat(0x38bdf8, 0.35));
      topCone.position.y = 1.6;
      topCone.rotation.x = Math.PI;
      rootGroup.add(topCone);
      const botCone = new THREE.Mesh(new THREE.ConeGeometry(2.6, 3.2, 48, 1, true), makeMat(0xa855f7, 0.35));
      botCone.position.y = -1.6;
      rootGroup.add(botCone);
      const slicer = new THREE.Mesh(new THREE.PlaneGeometry(7, 7), makeMat(0xfbbf24, 0.45));
      slicer.position.y = offset;
      slicer.rotation.x = Math.PI / 2 - tilt;
      rootGroup.add(slicer);
    } else if (kind === 'phasor-helix-3d') {
      const freq = params.freq ?? 2;
      const amp = params.amp ?? 1.5;
      const pts: THREE.Vector3[] = [];
      const sinPts: THREE.Vector3[] = [];
      const cosPts: THREE.Vector3[] = [];
      for (let i = 0; i <= 140; i++) {
        const z = -3.5 + (i / 140) * 7;
        const ang = (i / 140) * Math.PI * 2 * freq;
        const x = Math.cos(ang) * amp;
        const y = Math.sin(ang) * amp;
        pts.push(new THREE.Vector3(x, y, z));
        sinPts.push(new THREE.Vector3(-3.2, y, z));
        cosPts.push(new THREE.Vector3(x, -2.1, z));
      }
      rootGroup.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), new THREE.LineBasicMaterial({ color: 0xfbbf24 })));
      rootGroup.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(sinPts), new THREE.LineBasicMaterial({ color: 0x22d3ee })));
      rootGroup.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(cosPts), new THREE.LineBasicMaterial({ color: 0xf472b6 })));
    } else if (kind === 'matrix-cube-3d') {
      const preset = Math.round(params.preset ?? 0);
      const t = (params.t ?? 100) / 100;
      const mat4 = new THREE.Matrix4();
      if (preset === 0) {
        mat4.makeScale(1 + 0.9 * t, 1 - 0.3 * t, 1 + 0.4 * t);
      } else if (preset === 1) {
        mat4.set(1, 0.9 * t, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1);
      } else if (preset === 2) {
        mat4.makeRotationY((Math.PI / 3) * t);
      } else {
        mat4.makeScale(1, Math.max(0.04, 1 - 0.96 * t), 1);
      }
      const cube = new THREE.Mesh(new THREE.BoxGeometry(2.6, 2.6, 2.6), makeMat(0x22d3ee, 0.65));
      cube.applyMatrix4(mat4);
      rootGroup.add(cube);
      rootGroup.add(new THREE.AxesHelper(3.5));
    } else {
      // calculus-3d-surface-revolution derived from shared INTEGRATION_MODEL.f(x)
      const mode = Math.round(params.mode ?? 0);
      const slices = Math.round(params.slices ?? 16);
      const sweepRad = ((params.sweep ?? 280) * Math.PI) / 180;
      if (mode === 0) {
        for (let i = 0; i < slices; i++) {
          const x = ((i + 0.5) / slices) * 3.0;
          const dx = 3.0 / slices;
          const r = INTEGRATION_MODEL.f(x) * 0.7;
          const disk = new THREE.Mesh(
            new THREE.CylinderGeometry(r, r, dx * 0.92, 32, 1, false, 0, sweepRad),
            makeMat(i % 2 === 0 ? 0x22d3ee : 0xa855f7, 0.85)
          );
          disk.rotation.z = -Math.PI / 2;
          disk.position.x = x - 1.5 + exp * (i - slices / 2) * 0.08;
          rootGroup.add(disk);
        }
      } else {
        const bowl = new THREE.Mesh(
          new THREE.SphereGeometry(2.6, 24, 16, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2),
          makeMat(0x38bdf8, 0.6)
        );
        bowl.position.y = 0.8;
        rootGroup.add(bowl);
        const ball = new THREE.Mesh(new THREE.SphereGeometry(0.32, 16, 16), makeMat(0xfbbf24));
        ball.position.set(1.2, -1.2, 0.5);
        rootGroup.add(ball);
      }
    }

    let dragging = false;
    let lx = 0;
    let ly = 0;
    const dom = renderer.domElement;
    dom.style.cursor = 'grab';

    const onDown = (e: PointerEvent) => {
      dragging = true;
      lx = e.clientX;
      ly = e.clientY;
    };
    const onMove = (e: PointerEvent) => {
      if (!dragging) return;
      const dx = e.clientX - lx;
      const dy = e.clientY - ly;
      lx = e.clientX;
      ly = e.clientY;
      camRef.current.azimuth -= dx * 0.008;
      camRef.current.polar = Math.max(0.2, Math.min(Math.PI - 0.2, camRef.current.polar - dy * 0.008));
    };
    const onUp = () => {
      dragging = false;
    };
    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      camRef.current.distance = Math.max(5, Math.min(24, camRef.current.distance + e.deltaY * 0.015));
    };

    dom.addEventListener('pointerdown', onDown);
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    dom.addEventListener('wheel', onWheel, { passive: false });

    let animId = 0;
    const animate = () => {
      animId = requestAnimationFrame(animate);
      if (autoRotRef.current && !dragging) {
        camRef.current.azimuth += 0.006;
      }
      const { azimuth, polar, distance } = camRef.current;
      camera.position.set(
        distance * Math.sin(polar) * Math.cos(azimuth),
        distance * Math.cos(polar),
        distance * Math.sin(polar) * Math.sin(azimuth)
      );
      camera.lookAt(0, 0, 0);
      renderer.render(scene, camera);
    };
    animate();

    const onResize = () => {
      if (!container) return;
      const nw = container.clientWidth || 720;
      const nh = container.clientHeight || 420;
      camera.aspect = nw / nh;
      camera.updateProjectionMatrix();
      renderer.setSize(nw, nh);
    };
    window.addEventListener('resize', onResize);

    return () => {
      cancelAnimationFrame(animId);
      dom.removeEventListener('pointerdown', onDown);
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      dom.removeEventListener('wheel', onWheel);
      window.removeEventListener('resize', onResize);
      renderer.dispose();
    };
  }, [node.studio3d.kind, params, wireframe, explode, viewMode]);

  const handleViewportKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowLeft') { e.preventDefault(); nudgeCamera(-0.2, 0, 0); }
    else if (e.key === 'ArrowRight') { e.preventDefault(); nudgeCamera(0.2, 0, 0); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); nudgeCamera(0, -0.15, 0); }
    else if (e.key === 'ArrowDown') { e.preventDefault(); nudgeCamera(0, 0.15, 0); }
    else if (e.key === '+' || e.key === '=') { e.preventDefault(); nudgeCamera(0, 0, -1.2); }
    else if (e.key === '-') { e.preventDefault(); nudgeCamera(0, 0, 1.2); }
    else if (e.key === '0') {
      e.preventDefault();
      camRef.current = { azimuth: 0.75, polar: 0.95, distance: 12 };
      setExplode(0);
      setCamHud({ azDeg: 43, dist: 12 });
    }
  };

  // Accessible 2D Schematic fallback/equivalent path reflecting exact live params
  const renderSchematic2D = () => {
    const kind = node.studio3d.kind;
    if (kind === 'base10-blocks') {
      const val = Math.round(params.value ?? 146);
      const h = Math.floor(val / 100);
      const t = Math.floor((val % 100) / 10);
      const o = val % 10;
      return (
        <svg viewBox="0 0 420 220" className="w-full h-72" aria-label={`2D Base-10 Schematic for ${val}`}>
          <text x={20} y={24} fill="#c084fc" fontSize={12} fontWeight="bold">Hundreds: {h}</text>
          {Array.from({ length: h }).map((_, i) => (
            <rect key={`h${i}`} x={20 + i * 52} y={36} width={44} height={44} rx={4} fill="rgba(168,85,247,0.35)" stroke="#c084fc" strokeWidth={2} />
          ))}
          <text x={165} y={24} fill="#22d3ee" fontSize={12} fontWeight="bold">Tens: {t}</text>
          {Array.from({ length: t }).map((_, i) => (
            <rect key={`t${i}`} x={165 + i * 14} y={36} width={10} height={80} rx={2} fill="rgba(34,211,238,0.55)" stroke="#22d3ee" />
          ))}
          <text x={310} y={24} fill="#fbbf24" fontSize={12} fontWeight="bold">Ones: {o}</text>
          {Array.from({ length: o }).map((_, i) => (
            <rect key={`o${i}`} x={310 + (i % 3) * 20} y={36 + Math.floor(i / 3) * 20} width={14} height={14} rx={3} fill="#fbbf24" />
          ))}
        </svg>
      );
    }
    if (kind === 'fraction-cake-3d') {
      const den = Math.max(2, Math.round(params.den ?? 8));
      const num = Math.min(den, Math.round(params.num ?? 3));
      return (
        <svg viewBox="-110 -110 220 220" className="w-full h-72" aria-label={`2D Fraction Schematic ${num}/${den}`}>
          <circle cx={0} cy={0} r={80} fill="#0f172a" stroke="#475569" strokeWidth={2} />
          {Array.from({ length: den }).map((_, i) => {
            const a0 = (i / den) * Math.PI * 2 - Math.PI / 2;
            const a1 = ((i + 1) / den) * Math.PI * 2 - Math.PI / 2;
            const dPath = `M 0 0 L ${(Math.cos(a0) * 80).toFixed(1)} ${(Math.sin(a0) * 80).toFixed(1)} A 80 80 0 ${
              a1 - a0 > Math.PI ? 1 : 0
            } 1 ${(Math.cos(a1) * 80).toFixed(1)} ${(Math.sin(a1) * 80).toFixed(1)} Z`;
            return <path key={i} d={dPath} fill={i < num ? '#22d3ee' : '#1e293b'} stroke="#020617" strokeWidth={2} />;
          })}
        </svg>
      );
    }
    if (kind === 'calculus-3d-surface-revolution') {
      const slices = Math.round(params.slices ?? 16);
      const sweep = Math.round(params.sweep ?? 280);
      const exactVol = INTEGRATION_MODEL.exactSolidVolume(3, sweep);
      const dx = 3 / slices;
      return (
        <svg
          viewBox="0 0 380 220"
          className="w-full h-72"
          aria-label={`2D Solid of Revolution profile schematic: ${slices} slices swept ${sweep}°, exact volume ${exactVol.toFixed(2)}`}
        >
          <text x={190} y={24} fill="#22d3ee" fontSize={12} fontWeight="bold" textAnchor="middle">
            θ = {sweep}° ({sweep}/360) • V({sweep}°) = {exactVol.toFixed(2)}
          </text>
          <line x1={30} y1={115} x2={350} y2={115} stroke="#475569" strokeWidth={1.5} />
          {Array.from({ length: slices }).map((_, i) => {
            const x = (i + 0.5) * dx;
            const r = INTEGRATION_MODEL.f(x) * 20;
            return (
              <rect
                key={i}
                x={40 + i * (280 / slices)}
                y={115 - r}
                width={Math.max(2, 280 / slices - 2)}
                height={r * 2}
                fill={i % 2 === 0 ? 'rgba(34,211,238,0.45)' : 'rgba(168,85,247,0.45)'}
                stroke="#e2e8f0"
                strokeWidth={0.75}
              />
            );
          })}
        </svg>
      );
    }
    return (
      <div className="p-8 text-center space-y-3">
        <div className="text-sm font-bold text-cyan-300">{sceneStateText.headline}</div>
        <p className="text-xs text-slate-300">{sceneStateText.details}</p>
        <p className="text-xs font-mono text-emerald-300">{sceneStateText.mathSummary}</p>
      </div>
    );
  };

  return (
    <div className="space-y-4">
      <div className="glass-card rounded-2xl p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 border border-cyan-400/20">
        <div>
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-cyan-300">
            <Box className="w-4 h-4" />
            <span>3D WebGL Spatial Studio</span>
          </div>
          <h2 className="text-lg font-bold text-white mt-0.5">{node.studio3d.title}</h2>
          <p className="text-xs text-slate-300 mt-1">{node.studio3d.instructions}</p>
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
          <span>{isDone ? '3D Exploration Recorded (+15 XP)' : 'Record 3D Exploration (+15 XP)'}</span>
        </button>
      </div>

      {/* Synchronized Live Mathematical State Readout */}
      <div
        role="status"
        aria-live="polite"
        className="rounded-2xl bg-slate-950/90 border border-emerald-400/30 px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs"
      >
        <div>
          <span className="text-[10px] uppercase tracking-wider text-emerald-300 font-bold block">
            Synchronized Mathematical State
          </span>
          <span className="text-sm font-bold text-white">{sceneStateText.headline}</span>
          <span className="text-slate-300 ml-2">{sceneStateText.details}</span>
        </div>
        <div className="font-mono text-cyan-300 font-semibold">{sceneStateText.mathSummary}</div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <div
          tabIndex={0}
          onKeyDown={handleViewportKeyDown}
          aria-label={`Interactive 3D viewport: ${sceneStateText.headline}. Use arrow keys to orbit, plus or minus to zoom, 0 to reset.`}
          className="lg:col-span-8 rounded-2xl bg-slate-950/90 border border-white/10 overflow-hidden relative min-h-[360px]"
        >
          {viewMode === '2d-schematic' || webglError ? (
            <div className="p-4 flex flex-col items-center justify-center min-h-[360px]">
              {webglError && <p className="text-xs text-amber-300 mb-2">{webglError}</p>}
              {renderSchematic2D()}
            </div>
          ) : (
            <div ref={mountRef} className="w-full h-[360px] sm:h-[420px]" />
          )}

          <div className="absolute bottom-3 left-3 right-3 flex flex-wrap items-center justify-between gap-2 pointer-events-none">
            <div className="text-[11px] text-slate-300 bg-slate-900/85 px-2.5 py-1 rounded-lg border border-white/10">
              {viewMode === '3d'
                ? `Drag or Arrow keys to orbit (${camHud.azDeg}°) • Scroll / +/- to zoom (${camHud.dist})`
                : 'Accessible 2D Schematic Projection (synchronized with sliders)'}
            </div>
          </div>
        </div>

        <div className="lg:col-span-4 glass-card rounded-2xl p-4 space-y-4">
          {/* Representation Toggle & Camera Buttons */}
          <div className="flex flex-wrap gap-1.5">
            <button
              type="button"
              onClick={() => {
                soundEngine.playClick();
                setViewMode((v) => (v === '3d' ? '2d-schematic' : '3d'));
              }}
              className="px-3 py-1.5 rounded-xl text-xs font-semibold flex items-center gap-1.5 bg-indigo-500/20 text-indigo-200 border border-indigo-400/35 cursor-pointer"
            >
              <Layers className="w-3.5 h-3.5" />
              <span>{viewMode === '3d' ? 'Switch to 2D Schematic' : 'Switch to 3D WebGL'}</span>
            </button>
            <button
              type="button"
              onClick={() => setAutoRotate((a) => !a)}
              className={`px-3 py-1.5 rounded-xl text-xs font-semibold flex items-center gap-1.5 border cursor-pointer ${
                autoRotate ? 'bg-cyan-500/20 text-cyan-200 border-cyan-400/35' : 'bg-slate-900 text-slate-400 border-white/10'
              }`}
            >
              {autoRotate ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
              <span>Auto-Orbit</span>
            </button>
            <button
              type="button"
              onClick={() => setWireframe((w) => !w)}
              className={`px-3 py-1.5 rounded-xl text-xs font-semibold flex items-center gap-1.5 border cursor-pointer ${
                wireframe ? 'bg-purple-500/20 text-purple-200 border-purple-400/35' : 'bg-slate-900 text-slate-400 border-white/10'
              }`}
            >
              <Eye className="w-3.5 h-3.5" />
              <span>Wireframe</span>
            </button>
          </div>

          {/* Keyboard-friendly Camera Controls */}
          <div className="flex flex-wrap items-center gap-1.5">
            <button type="button" aria-label="Orbit Left" onClick={() => nudgeCamera(-0.35, 0, 0)} className="p-2 rounded-lg bg-slate-900 hover:bg-slate-800 border border-white/10 text-slate-200 cursor-pointer"><ChevronLeft className="w-3.5 h-3.5" /></button>
            <button type="button" aria-label="Orbit Right" onClick={() => nudgeCamera(0.35, 0, 0)} className="p-2 rounded-lg bg-slate-900 hover:bg-slate-800 border border-white/10 text-slate-200 cursor-pointer"><ChevronRight className="w-3.5 h-3.5" /></button>
            <button type="button" aria-label="Zoom In" onClick={() => nudgeCamera(0, 0, -1.5)} className="p-2 rounded-lg bg-slate-900 hover:bg-slate-800 border border-white/10 text-slate-200 cursor-pointer"><ZoomIn className="w-3.5 h-3.5" /></button>
            <button type="button" aria-label="Zoom Out" onClick={() => nudgeCamera(0, 0, 1.5)} className="p-2 rounded-lg bg-slate-900 hover:bg-slate-800 border border-white/10 text-slate-200 cursor-pointer"><ZoomOut className="w-3.5 h-3.5" /></button>
            <button
              type="button"
              aria-label="Reset 3D Camera"
              onClick={() => {
                camRef.current = { azimuth: 0.75, polar: 0.95, distance: 12 };
                setExplode(0);
                setCamHud({ azDeg: 43, dist: 12 });
              }}
              className="px-2.5 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1 bg-slate-900 text-slate-300 border border-white/10 hover:text-white cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Reset</span>
            </button>
          </div>

          <div className="space-y-3 pt-2 border-t border-white/10">
            <label htmlFor="studio3d-explode" className="block text-xs text-amber-300">
              Explode / Separate Parts: <strong>{explode}%</strong>
              <input
                id="studio3d-explode"
                type="range"
                min={0}
                max={100}
                value={explode}
                aria-label="Explode or separate 3D parts"
                onChange={(e) => setExplode(Number(e.target.value))}
                className="numina-slider w-full mt-1"
              />
            </label>

            {sliderDefs.map((def) => {
              const v = params[def.id] ?? def.defaultVal;
              const isAngle = def.id === 'sweep' || def.id === 'tilt';
              const displayVal = isAngle ? `${v}°` : `${v}`;
              return (
                <label key={def.id} htmlFor={`studio3d-${def.id}`} className="block text-xs text-slate-200">
                  {def.label}: <strong className="text-cyan-300 font-mono">{displayVal}</strong>
                  <input
                    id={`studio3d-${def.id}`}
                    type="range"
                    min={def.min}
                    max={def.max}
                    step={def.step}
                    value={v}
                    aria-label={def.label}
                    aria-valuemin={def.min}
                    aria-valuemax={def.max}
                    aria-valuenow={v}
                    aria-valuetext={displayVal}
                    onChange={(e) => {
                      const nextVal = Number(e.target.value);
                      setParams((prev) => {
                        const updated = { ...prev, [def.id]: nextVal };
                        if (node.studio3d.kind === 'fraction-cake-3d' && def.id === 'den') {
                          if ((updated.num ?? 1) > nextVal) updated.num = nextVal;
                        }
                        if (node.studio3d.kind === 'fraction-cake-3d' && def.id === 'num') {
                          const maxD = updated.den ?? 8;
                          if (nextVal > maxD) updated.num = maxD;
                        }
                        return updated;
                      });
                    }}
                    className="numina-slider w-full mt-1"
                  />
                </label>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};
