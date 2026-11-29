import React, { useEffect, useRef, useState, useMemo } from 'react';
import * as THREE from 'three';
import {
  Sparkles,
  Star,
  ArrowRight,
  GitBranch,
  Lock,
  Compass,
  RotateCcw,
  Link2,
} from 'lucide-react';
import { ALL_NODES, NODE_BY_ID } from '../../data/curriculumIndex';
import { REALMS, REALM_ORDER, STRANDS } from '../../data/realmsAndStrands';
import {
  DEPENDENCY_EDGES,
  getPrereqEdges,
  getUnlockEdges,
  getCrossBridgeEdges,
  getTopicAccess,
} from '../../data/dependencyEdges';
import { MathNode, NodeProgress, RealmId } from '../../types/curriculum';
import { soundEngine } from '../../audio/soundEngine';

interface ConstellationAtlas3DProps {
  selectedNodeId: string;
  onSelectNode: (nodeId: string) => void;
  onEnterArena: (nodeId: string) => void;
  onTraceLineage: (nodeId: string) => void;
  progressMap: Record<string, NodeProgress>;
  explorerMode: boolean;
}

function getNodePosition(n: MathNode): THREE.Vector3 {
  return new THREE.Vector3(
    Math.cos(n.orbitAngle) * n.orbitRadius,
    n.orbitHeight * 2.2,
    Math.sin(n.orbitAngle) * n.orbitRadius
  );
}

export const ConstellationAtlas3D: React.FC<ConstellationAtlas3DProps> = ({
  selectedNodeId,
  onSelectNode,
  onEnterArena,
  onTraceLineage,
  progressMap,
  explorerMode,
}) => {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [webglError, setWebglError] = useState<string | null>(null);
  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const [focusRealm, setFocusRealm] = useState<RealmId | 'all'>('all');

  // Mutable camera target refs driven by React state changes
  const camControlRef = useRef({
    azimuth: 0.65,
    polar: 1.05,
    distance: 42,
    target: new THREE.Vector3(0, 0, 0),
    desiredTarget: new THREE.Vector3(0, 0, 0),
    desiredDistance: 42,
  });

  const selectedRef = useRef(selectedNodeId);
  selectedRef.current = selectedNodeId;

  const hoveredRef = useRef(hoveredId);
  hoveredRef.current = hoveredId;

  const selectedNode = NODE_BY_ID[selectedNodeId] ?? ALL_NODES[0];
  const selectedProgress = progressMap[selectedNode.id] ?? {
    stars: 0,
    highScore: 0,
    learnDone: false,
    lab2dDone: false,
    studio3dDone: false,
    questDone: false,
  };
  const selectedAccess = getTopicAccess(selectedNode.id, progressMap, explorerMode, NODE_BY_ID);
  const selectedUnlocked = selectedAccess.unlocked;
  const nextActionableNode = selectedAccess.nextActionablePrereqId
    ? NODE_BY_ID[selectedAccess.nextActionablePrereqId]
    : null;
  const selectedIdx = ALL_NODES.findIndex((n) => n.id === selectedNode.id);
  const prereqs = useMemo(() => getPrereqEdges(selectedNode.id), [selectedNode.id]);
  const unlocks = useMemo(() => getUnlockEdges(selectedNode.id), [selectedNode.id]);
  const bridges = useMemo(() => getCrossBridgeEdges(selectedNode.id), [selectedNode.id]);

  // Smoothly fly camera toward selected node or realm ring
  const focusOnRealm = (realmId: RealmId | 'all') => {
    soundEngine.playClick();
    setFocusRealm(realmId);
    if (realmId === 'all') {
      camControlRef.current.desiredTarget.set(0, 0, 0);
      camControlRef.current.desiredDistance = 42;
    } else {
      const nodes = ALL_NODES.filter((n) => n.realmId === realmId);
      const avg = new THREE.Vector3();
      nodes.forEach((n) => avg.add(getNodePosition(n)));
      if (nodes.length > 0) avg.divideScalar(nodes.length);
      camControlRef.current.desiredTarget.copy(avg.multiplyScalar(0.35));
      camControlRef.current.desiredDistance = realmId === 'k2' ? 22 : realmId === 'g35' ? 28 : 36;
    }
  };

  useEffect(() => {
    const n = NODE_BY_ID[selectedNodeId];
    if (n) {
      const pos = getNodePosition(n);
      camControlRef.current.desiredTarget.copy(pos).multiplyScalar(0.55);
    }
  }, [selectedNodeId]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
    } catch {
      setWebglError('WebGL is unavailable in this browser context. Please use the 2D Dependency Map or K–12 Atlas.');
      return;
    }

    const width = container.clientWidth || 960;
    const height = container.clientHeight || 620;
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.fog = new THREE.FogExp2(0x050816, 0.0085);

    const camera = new THREE.PerspectiveCamera(50, width / height, 0.1, 300);

    // Lighting
    scene.add(new THREE.AmbientLight(0xcbd5e1, 0.85));
    const coreLight = new THREE.PointLight(0x38bdf8, 4.5, 90);
    coreLight.position.set(0, 4, 0);
    scene.add(coreLight);
    const rimLight = new THREE.DirectionalLight(0xc084fc, 1.4);
    rimLight.position.set(25, 30, 15);
    scene.add(rimLight);

    // Starfield
    const starCount = 1600;
    const starPos = new Float32Array(starCount * 3);
    const starColors = new Float32Array(starCount * 3);
    for (let i = 0; i < starCount; i++) {
      const r = 45 + Math.random() * 90;
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(2 * Math.random() - 1);
      starPos[i * 3] = r * Math.sin(phi) * Math.cos(theta);
      starPos[i * 3 + 1] = r * Math.cos(phi);
      starPos[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta);
      const tint = Math.random();
      starColors[i * 3] = tint > 0.7 ? 0.7 : 0.9;
      starColors[i * 3 + 1] = tint > 0.4 ? 0.9 : 0.75;
      starColors[i * 3 + 2] = 1.0;
    }
    const starGeo = new THREE.BufferGeometry();
    starGeo.setAttribute('position', new THREE.BufferAttribute(starPos, 3));
    starGeo.setAttribute('color', new THREE.BufferAttribute(starColors, 3));
    const starMat = new THREE.PointsMaterial({ size: 0.35, vertexColors: true, transparent: true, opacity: 0.8 });
    const stars = new THREE.Points(starGeo, starMat);
    scene.add(stars);

    // Central Luminary Core
    const coreMesh = new THREE.Mesh(
      new THREE.IcosahedronGeometry(1.7, 1),
      new THREE.MeshStandardMaterial({
        color: 0xfbbf24,
        emissive: 0xf59e0b,
        emissiveIntensity: 0.8,
        roughness: 0.2,
        metalness: 0.5,
      })
    );
    scene.add(coreMesh);
    const coreHalo = new THREE.Mesh(
      new THREE.SphereGeometry(2.6, 24, 24),
      new THREE.MeshBasicMaterial({ color: 0xfde68a, transparent: true, opacity: 0.14 })
    );
    scene.add(coreHalo);

    // 4 Orbital Realm Rings
    const ringRadii: Array<{ realm: RealmId; radius: number; color: string }> = [
      { realm: 'k2', radius: 8.5, color: REALMS.k2.accentHex },
      { realm: 'g35', radius: 13.5, color: REALMS.g35.accentHex },
      { realm: 'g68', radius: 19.0, color: REALMS.g68.accentHex },
      { realm: 'g912', radius: 24.5, color: REALMS.g912.accentHex },
    ];
    ringRadii.forEach(({ radius, color }) => {
      const ringGeo = new THREE.RingGeometry(radius - 0.06, radius + 0.06, 128);
      const ringMat = new THREE.MeshBasicMaterial({
        color,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.35,
      });
      const ring = new THREE.Mesh(ringGeo, ringMat);
      ring.rotation.x = Math.PI / 2;
      scene.add(ring);
    });

    // 24 Planet / Crystal Nodes
    const nodeMeshes: THREE.Mesh[] = [];
    const nodeMeshMap = new Map<string, { mesh: THREE.Mesh; halo: THREE.Mesh; baseScale: number }>();

    ALL_NODES.forEach((n) => {
      const pos = getNodePosition(n);
      const strandColor = STRANDS[n.strand].colorHex;
      const realmColor = REALMS[n.realmId].accentHex;
      const prog = progressMap[n.id];
      const unlocked = getTopicAccess(n.id, progressMap, explorerMode, NODE_BY_ID).unlocked;

      let geo: THREE.BufferGeometry;
      if (n.strand === 'number') geo = new THREE.SphereGeometry(0.82, 24, 24);
      else if (n.strand === 'algebra') geo = new THREE.OctahedronGeometry(0.95, 0);
      else if (n.strand === 'geometry') geo = new THREE.IcosahedronGeometry(0.92, 0);
      else if (n.strand === 'data') geo = new THREE.DodecahedronGeometry(0.88, 0);
      else geo = new THREE.TorusKnotGeometry(0.65, 0.22, 64, 12);

      const mat = new THREE.MeshStandardMaterial({
        color: unlocked ? strandColor : 0x334155,
        emissive: prog && prog.stars > 0 ? realmColor : strandColor,
        emissiveIntensity: unlocked ? (prog && prog.stars > 0 ? 0.65 : 0.32) : 0.08,
        roughness: 0.28,
        metalness: 0.45,
      });

      const mesh = new THREE.Mesh(geo, mat);
      mesh.position.copy(pos);
      mesh.userData = { nodeId: n.id };
      scene.add(mesh);
      nodeMeshes.push(mesh);

      const halo = new THREE.Mesh(
        new THREE.SphereGeometry(1.35, 18, 18),
        new THREE.MeshBasicMaterial({
          color: realmColor,
          transparent: true,
          opacity: prog && prog.stars > 0 ? 0.22 : 0.1,
        })
      );
      halo.position.copy(pos);
      scene.add(halo);

      // Mastery ring if stars >= 1
      if (prog && prog.stars > 0) {
        const satRing = new THREE.Mesh(
          new THREE.TorusGeometry(1.45, 0.045, 8, 36),
          new THREE.MeshBasicMaterial({ color: 0xfbbf24, transparent: true, opacity: 0.75 })
        );
        satRing.position.copy(pos);
        satRing.rotation.x = Math.PI / 2.6;
        scene.add(satRing);
      }

      nodeMeshMap.set(n.id, { mesh, halo, baseScale: 1 });
    });

    // Edge curves
    const edgeObjects: Array<{
      line: THREE.Line;
      edge: (typeof DEPENDENCY_EDGES)[number];
      mat: THREE.LineBasicMaterial;
    }> = [];

    DEPENDENCY_EDGES.forEach((edge) => {
      const fromNode = NODE_BY_ID[edge.from];
      const toNode = NODE_BY_ID[edge.to];
      if (!fromNode || !toNode) return;
      const p1 = getNodePosition(fromNode);
      const p2 = getNodePosition(toNode);
      const mid = p1.clone().add(p2).multiplyScalar(0.5);
      mid.y += edge.kind === 'cross_bridge' ? 3.2 : 1.1;
      const curve = new THREE.QuadraticBezierCurve3(p1, mid, p2);
      const pts = curve.getPoints(24);
      const geo = new THREE.BufferGeometry().setFromPoints(pts);
      const mat = new THREE.LineBasicMaterial({
        color: edge.kind === 'cross_bridge' ? 0xf472b6 : 0x38bdf8,
        transparent: true,
        opacity: edge.kind === 'cross_bridge' ? 0.14 : 0.22,
      });
      const line = new THREE.Line(geo, mat);
      scene.add(line);
      edgeObjects.push({ line, edge, mat });
    });

    // Raycaster & Pointer Handling
    const raycaster = new THREE.Raycaster();
    const pointerNdc = new THREE.Vector2();
    let isDragging = false;
    let downX = 0;
    let downY = 0;
    let lastX = 0;
    let lastY = 0;

    const getIntersections = (clientX: number, clientY: number) => {
      const rect = renderer.domElement.getBoundingClientRect();
      pointerNdc.x = ((clientX - rect.left) / rect.width) * 2 - 1;
      pointerNdc.y = -((clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointerNdc, camera);
      return raycaster.intersectObjects(nodeMeshes, false);
    };

    const onPointerDown = (e: PointerEvent) => {
      isDragging = true;
      downX = e.clientX;
      downY = e.clientY;
      lastX = e.clientX;
      lastY = e.clientY;
    };

    const onPointerMove = (e: PointerEvent) => {
      if (isDragging) {
        const dx = e.clientX - lastX;
        const dy = e.clientY - lastY;
        lastX = e.clientX;
        lastY = e.clientY;
        camControlRef.current.azimuth -= dx * 0.0065;
        camControlRef.current.polar = Math.max(
          0.25,
          Math.min(Math.PI / 2 - 0.05, camControlRef.current.polar - dy * 0.0055)
        );
      } else {
        const hits = getIntersections(e.clientX, e.clientY);
        const hitId = hits.length > 0 ? (hits[0].object.userData.nodeId as string) : null;
        if (hitId !== hoveredRef.current) {
          setHoveredId(hitId);
          renderer.domElement.style.cursor = hitId ? 'pointer' : 'grab';
        }
      }
    };

    const onPointerUp = (e: PointerEvent) => {
      const dist = Math.hypot(e.clientX - downX, e.clientY - downY);
      isDragging = false;
      if (dist < 6) {
        const hits = getIntersections(e.clientX, e.clientY);
        if (hits.length > 0) {
          const hitId = hits[0].object.userData.nodeId as string;
          soundEngine.playSelectNode();
          onSelectNode(hitId);
        }
      }
    };

    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      camControlRef.current.desiredDistance = Math.max(
        14,
        Math.min(62, camControlRef.current.desiredDistance + e.deltaY * 0.025)
      );
    };

    const dom = renderer.domElement;
    dom.style.cursor = 'grab';
    dom.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);
    dom.addEventListener('wheel', onWheel, { passive: false });

    const onResize = () => {
      if (!container) return;
      const w = container.clientWidth || 960;
      const h = container.clientHeight || 620;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', onResize);

    // Animation loop
    let animId = 0;
    const clock = new THREE.Clock();

    const animate = () => {
      animId = requestAnimationFrame(animate);
      const t = clock.getElapsedTime();

      stars.rotation.y = t * 0.012;
      coreMesh.rotation.y = t * 0.45;
      coreMesh.rotation.x = t * 0.25;
      coreHalo.scale.setScalar(1 + Math.sin(t * 2) * 0.06);

      const activeId = hoveredRef.current ?? selectedRef.current;

      // Update node pulsing & selection emphasis
      nodeMeshMap.forEach(({ mesh, halo }, id) => {
        mesh.rotation.y = t * 0.55;
        mesh.rotation.x = t * 0.25;
        const isSel = id === selectedRef.current;
        const isHov = id === hoveredRef.current;
        const targetScale = isSel ? 1.48 : isHov ? 1.28 : 1.0;
        mesh.scale.lerp(new THREE.Vector3(targetScale, targetScale, targetScale), 0.14);
        const haloScale = isSel ? 1.65 + Math.sin(t * 4) * 0.12 : isHov ? 1.35 : 1.0;
        halo.scale.setScalar(haloScale);
      });

      // Highlight edges connected to active node
      edgeObjects.forEach(({ edge, mat }) => {
        if (edge.to === activeId) {
          // Incoming prerequisite
          mat.color.setHex(0xfbbf24);
          mat.opacity = edge.kind === 'cross_bridge' ? 0.78 : 0.92;
        } else if (edge.from === activeId) {
          // Outgoing unlock
          mat.color.setHex(edge.kind === 'cross_bridge' ? 0xf472b6 : 0x22d3ee);
          mat.opacity = 0.88;
        } else {
          mat.color.setHex(edge.kind === 'cross_bridge' ? 0xf472b6 : 0x38bdf8);
          mat.opacity = edge.kind === 'cross_bridge' ? 0.08 : 0.16;
        }
      });

      // Smooth camera damping
      const c = camControlRef.current;
      c.target.lerp(c.desiredTarget, 0.08);
      c.distance += (c.desiredDistance - c.distance) * 0.08;
      if (!isDragging) c.azimuth += 0.0005;

      camera.position.set(
        c.target.x + c.distance * Math.sin(c.polar) * Math.cos(c.azimuth),
        c.target.y + c.distance * Math.cos(c.polar),
        c.target.z + c.distance * Math.sin(c.polar) * Math.sin(c.azimuth)
      );
      camera.lookAt(c.target);

      renderer.render(scene, camera);
    };
    animate();

    return () => {
      cancelAnimationFrame(animId);
      dom.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      dom.removeEventListener('wheel', onWheel);
      window.removeEventListener('resize', onResize);
      renderer.dispose();
    };
  }, [progressMap, explorerMode, onSelectNode]);

  const realmMeta = REALMS[selectedNode.realmId];
  const strandMeta = STRANDS[selectedNode.strand];
  const hoveredNode = hoveredId ? NODE_BY_ID[hoveredId] : null;

  return (
    <div className="relative w-full min-h-[calc(100vh-64px)] lg:h-[calc(100vh-64px)] lg:overflow-hidden cosmic-bg flex flex-col lg:block">
      {/* 3D WebGL Canvas Stage */}
      <div className="relative w-full h-[360px] sm:h-[440px] lg:h-full">
        {webglError ? (
          <div className="flex items-center justify-center h-full p-8 text-center">
            <div className="glass-panel rounded-2xl p-6 max-w-md space-y-2">
              <p className="text-amber-300 font-semibold">3D Cosmos Fallback</p>
              <p className="text-sm text-slate-300">{webglError}</p>
            </div>
          </div>
        ) : (
          <div ref={mountRef} className="w-full h-full" />
        )}

        {/* Top-left Hover Badge & Keyboard Topic Selector */}
        <div className="absolute top-3 left-3 right-3 lg:right-auto z-20 flex flex-col gap-2 pointer-events-none">
          <div className="glass-panel rounded-xl px-3 py-2 text-xs text-slate-300 flex flex-wrap items-center gap-2 pointer-events-auto max-w-full lg:max-w-xl">
            <Compass className="w-4 h-4 text-cyan-300 shrink-0" />
            <span className="hidden sm:inline">Drag to orbit • Scroll to zoom •</span>
            <div className="flex items-center gap-1.5 flex-1 min-w-[200px]">
              <button
                type="button"
                aria-label="Previous topic in Cosmos"
                onClick={() => {
                  const prev = ALL_NODES[(selectedIdx - 1 + ALL_NODES.length) % ALL_NODES.length];
                  soundEngine.playSelectNode();
                  onSelectNode(prev.id);
                }}
                className="px-2 py-1 rounded-lg bg-slate-900 hover:bg-slate-800 border border-white/10 text-xs cursor-pointer"
              >
                Prev
              </button>
              <select
                aria-label="Select topic in 3D Cosmos"
                value={selectedNode.id}
                onChange={(e) => {
                  soundEngine.playSelectNode();
                  onSelectNode(e.target.value);
                }}
                className="flex-1 min-w-0 px-2 py-1 rounded-lg bg-slate-900 border border-white/15 text-xs text-white cursor-pointer"
              >
                {ALL_NODES.map((n) => (
                  <option key={n.id} value={n.id}>
                    {n.grades}: {n.title}
                  </option>
                ))}
              </select>
              <button
                type="button"
                aria-label="Next topic in Cosmos"
                onClick={() => {
                  const next = ALL_NODES[(selectedIdx + 1) % ALL_NODES.length];
                  soundEngine.playSelectNode();
                  onSelectNode(next.id);
                }}
                className="px-2 py-1 rounded-lg bg-slate-900 hover:bg-slate-800 border border-white/10 text-xs cursor-pointer"
              >
                Next
              </button>
            </div>
          </div>

          {hoveredNode && (
            <div className="glass-panel rounded-xl px-3.5 py-2 border border-cyan-400/40 text-xs max-w-xs">
              <div className="flex items-center gap-2">
                <span className="font-bold text-white">{hoveredNode.title}</span>
                <span className="text-cyan-300 font-mono">{hoveredNode.grades}</span>
              </div>
              <p className="text-slate-400 mt-0.5">{hoveredNode.subtitle}</p>
            </div>
          )}
        </div>

        {/* Bottom-left Realm Camera Dock */}
        <div className="absolute bottom-3 left-3 right-3 lg:right-auto z-20 flex flex-wrap items-center gap-1.5 glass-panel p-2 rounded-2xl lg:max-w-xl">
          <button
            type="button"
            onClick={() => focusOnRealm('all')}
            className={`px-2.5 py-1 rounded-xl text-xs font-medium flex items-center gap-1 transition cursor-pointer ${
              focusRealm === 'all'
                ? 'bg-cyan-500/25 text-white border border-cyan-400/40'
                : 'text-slate-300 hover:text-white hover:bg-white/5'
            }`}
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>All Cosmos</span>
          </button>
          {REALM_ORDER.map((rId) => {
            const r = REALMS[rId];
            return (
              <button
                key={rId}
                type="button"
                onClick={() => focusOnRealm(rId)}
                className={`px-2.5 py-1 rounded-xl text-xs font-medium transition cursor-pointer border ${
                  focusRealm === rId
                    ? r.badgeClass
                    : 'border-transparent text-slate-300 hover:text-white hover:bg-white/5'
                }`}
              >
                {r.grades}
              </button>
            );
          })}
        </div>
      </div>

      {/* Selected Node Briefing Card (stacked below canvas on mobile, floating right on desktop) */}
      <aside className="p-3 lg:p-0 lg:absolute lg:top-4 lg:right-4 lg:bottom-4 z-20 w-full lg:w-[380px] pointer-events-none flex flex-col justify-between">
        <div className="glass-panel rounded-3xl p-5 pointer-events-auto overflow-y-auto lg:max-h-full flex flex-col gap-4 border border-white/15">
          {/* Synchronized Cosmos Status for Screen Readers / Keyboard */}
          <div className="sr-only" role="status" aria-live="polite">
            Selected 3D Constellation node: {selectedNode.title} ({selectedNode.grades}, {realmMeta.name}).{' '}
            {selectedUnlocked ? 'Unlocked.' : `Locked in Campaign Mode. Next prerequisite: ${nextActionableNode?.title ?? 'none'}.`}
          </div>
          <div>
            <div className="flex items-center justify-between gap-2 mb-2">
              <span className={`text-[11px] font-semibold px-2.5 py-0.5 rounded-full border ${realmMeta.badgeClass}`}>
                {realmMeta.name} • {selectedNode.grades}
              </span>
              <span className={`text-[11px] font-medium px-2 py-0.5 rounded-full border ${strandMeta.pillClass}`}>
                {strandMeta.shortName}
              </span>
            </div>
            <h2 className="text-lg font-bold text-white leading-snug">{selectedNode.title}</h2>
            <p className="text-xs text-cyan-200/85 mt-1">{selectedNode.subtitle}</p>
          </div>

          {/* Mastery & Dimensions Status */}
          <div className="flex items-center justify-between px-3 py-2 rounded-xl bg-slate-900/75 border border-white/10">
            <div className="flex items-center gap-1">
              {[1, 2, 3].map((idx) => (
                <Star
                  key={idx}
                  className={`w-4 h-4 ${
                    selectedProgress.stars >= idx
                      ? 'fill-amber-400 text-amber-300'
                      : 'text-slate-600'
                  }`}
                />
              ))}
              <span className="text-xs text-slate-300 ml-1.5">Mastery</span>
            </div>
            <div className="flex items-center gap-1.5 text-[11px]">
              <span className={selectedProgress.learnDone ? 'text-emerald-400' : 'text-slate-500'}>Learn</span>
              <span className="text-slate-600">•</span>
              <span className={selectedProgress.lab2dDone ? 'text-emerald-400' : 'text-slate-500'}>2D</span>
              <span className="text-slate-600">•</span>
              <span className={selectedProgress.studio3dDone ? 'text-emerald-400' : 'text-slate-500'}>3D</span>
              <span className="text-slate-600">•</span>
              <span className={selectedProgress.questDone ? 'text-emerald-400' : 'text-slate-500'}>Quest</span>
            </div>
          </div>

          <p className="text-xs text-slate-300 leading-relaxed">{selectedNode.summary}</p>

          {/* Prerequisites & Downstream Unlocks */}
          <div className="space-y-2.5 text-xs">
            <div>
              <div className="text-[11px] font-semibold uppercase tracking-wider text-amber-300 mb-1.5">
                Built Upon ({prereqs.length} {prereqs.length === 1 ? 'Root' : 'Roots'})
              </div>
              {prereqs.length === 0 ? (
                <div className="text-slate-400 italic">Foundational starting node — zero prerequisites!</div>
              ) : (
                <div className="flex flex-wrap gap-1.5">
                  {prereqs.map((e) => {
                    const pNode = NODE_BY_ID[e.from];
                    if (!pNode) return null;
                    return (
                      <button
                        key={e.id}
                        type="button"
                        onClick={() => {
                          soundEngine.playSelectNode();
                          onSelectNode(pNode.id);
                        }}
                        className="px-2 py-1 rounded-lg bg-amber-500/10 hover:bg-amber-500/20 text-amber-200 border border-amber-400/25 transition cursor-pointer text-left"
                      >
                        ← {pNode.title.split('&')[0].trim()}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            {unlocks.length > 0 && (
              <div>
                <div className="text-[11px] font-semibold uppercase tracking-wider text-cyan-300 mb-1.5">
                  Unlocks Next ({unlocks.length})
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {unlocks.map((e) => {
                    const uNode = NODE_BY_ID[e.to];
                    if (!uNode) return null;
                    return (
                      <button
                        key={e.id}
                        type="button"
                        onClick={() => {
                          soundEngine.playSelectNode();
                          onSelectNode(uNode.id);
                        }}
                        className="px-2 py-1 rounded-lg bg-cyan-500/10 hover:bg-cyan-500/20 text-cyan-200 border border-cyan-400/25 transition cursor-pointer text-left"
                      >
                        {uNode.title.split('&')[0].trim()} →
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {bridges.length > 0 && (
              <div>
                <div className="text-[11px] font-semibold uppercase tracking-wider text-pink-300 mb-1 flex items-center gap-1">
                  <Link2 className="w-3 h-3" />
                  <span>Secret K–12 Bridges ({bridges.length})</span>
                </div>
                <p className="text-[11px] text-pink-200/80 bg-pink-500/10 border border-pink-400/20 rounded-xl p-2">
                  {bridges[0].bridgeExplanation}
                </p>
              </div>
            )}
          </div>

          {/* Action Buttons */}
          <div className="flex flex-col gap-2 pt-2 border-t border-white/10">
            {selectedUnlocked ? (
              <button
                type="button"
                onClick={() => {
                  soundEngine.playMasteryFanfare();
                  onEnterArena(selectedNode.id);
                }}
                className="w-full py-2.5 px-4 rounded-xl font-semibold text-sm flex items-center justify-center gap-2 transition cursor-pointer bg-gradient-to-r from-cyan-500 to-purple-600 hover:from-cyan-400 hover:to-purple-500 text-white shadow-[0_0_24px_rgba(34,211,238,0.35)]"
              >
                <Sparkles className="w-4 h-4" />
                <span>Enter 4D Mission Arena</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            ) : (
              <div className="space-y-2">
                <div className="w-full py-2 px-3 rounded-xl bg-slate-800/90 text-amber-300 border border-amber-400/30 text-xs font-medium flex items-center justify-center gap-1.5">
                  <Lock className="w-3.5 h-3.5 shrink-0" />
                  <span>Locked in Campaign Mode</span>
                </div>
                {nextActionableNode && (
                  <button
                    type="button"
                    onClick={() => {
                      soundEngine.playSelectNode();
                      onEnterArena(nextActionableNode.id);
                    }}
                    className="w-full py-2.5 px-3 rounded-xl bg-amber-500/20 hover:bg-amber-500/30 text-amber-200 border border-amber-400/40 text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <span>Start Next Prerequisite: {nextActionableNode.title}</span>
                    <ArrowRight className="w-3.5 h-3.5 shrink-0" />
                  </button>
                )}
              </div>
            )}

            <button
              type="button"
              onClick={() => {
                soundEngine.playClick();
                onTraceLineage(selectedNode.id);
              }}
              className="w-full py-2 px-3 rounded-xl bg-slate-900/80 hover:bg-slate-800 text-slate-200 border border-white/10 text-xs font-medium flex items-center justify-center gap-1.5 transition cursor-pointer"
            >
              <GitBranch className="w-3.5 h-3.5 text-purple-300" />
              <span>Trace Full K–12 Lineage in 2D Map</span>
            </button>
          </div>
        </div>
      </aside>
    </div>
  );
};
