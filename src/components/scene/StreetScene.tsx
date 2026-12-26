"use client";

import { Canvas, useThree } from "@react-three/fiber";
import type { ThreeEvent } from "@react-three/fiber";
import { Html, OrbitControls } from "@react-three/drei";
import { Component, Suspense, useEffect, useMemo, useRef, useState } from "react";
import type { ComponentRef, ReactNode, RefObject } from "react";
import * as THREE from "three";
import type { OrnamentType } from "@/lib/scene/slots";
import { fullCapacityOrnaments, sampleOrnaments, sceneSlots } from "@/lib/scene/slots";
import type { PublicDecoration } from "@/lib/demo/public-street";
import type { Locale } from "@/lib/i18n";
import { messageFor } from "@/lib/i18n/messages";

type Props = { onOrnamentClick: (slotId: string) => void; onFallback: () => void; fullCapacity: boolean; ornaments?: PublicDecoration[]; locale: Locale };

class SceneErrorBoundary extends Component<{ onError: () => void; children: ReactNode }, { failed: boolean }> {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  componentDidCatch() {
    this.props.onError();
  }

  render() {
    return this.state.failed ? null : this.props.children;
  }
}

function LoadingPoster({ locale }: { locale: Locale }) {
  return <Html center><span className="canvas-loading">{messageFor(locale, "lighting-up-the-street-39d25c")}</span></Html>;
}

function ContextLossHandler({ onFallback }: { onFallback: () => void }) {
  const gl = useThree((state) => state.gl);
  useEffect(() => {
    const handleContextLoss = (event: Event) => {
      event.preventDefault();
      onFallback();
    };
    gl.domElement.addEventListener("webglcontextlost", handleContextLoss);
    return () => gl.domElement.removeEventListener("webglcontextlost", handleContextLoss);
  }, [gl, onFallback]);
  return null;
}

function SoftRope({ from, to, sag = 0.24, color = "#5c4434" }: { from: [number, number, number]; to: [number, number, number]; sag?: number; color?: string }) {
  const geometry = useMemo(() => {
    const curve = new THREE.QuadraticBezierCurve3(
      new THREE.Vector3(...from),
      new THREE.Vector3((from[0] + to[0]) / 2, (from[1] + to[1]) / 2 - sag, (from[2] + to[2]) / 2),
      new THREE.Vector3(...to),
    );
    return new THREE.TubeGeometry(curve, 18, 0.018, 5, false);
  }, [from, to, sag]);
  return <mesh geometry={geometry}><meshStandardMaterial color={color} roughness={0.92} /></mesh>;
}

function Window({ position, rotation = 0, lit = false, width = 0.25, height = 0.38 }: { position: [number, number, number]; rotation?: number; lit?: boolean; width?: number; height?: number }) {
  return (
    <group position={position} rotation={[0, rotation, 0]}>
      <mesh position={[0, 0, -0.018]}><boxGeometry args={[width + 0.09, height + 0.1, 0.055]} /><meshStandardMaterial color="#6d4438" roughness={0.9} /></mesh>
      <mesh position={[0, 0, 0.012]}><boxGeometry args={[width, height, 0.035]} /><meshStandardMaterial color={lit ? "#efb861" : "#273247"} emissive={lit ? "#d88637" : "#111827"} emissiveIntensity={lit ? 1.1 : 0.08} roughness={0.7} /></mesh>
      <mesh position={[0, 0, 0.039]}><boxGeometry args={[0.035, height, 0.025]} /><meshStandardMaterial color="#a96748" roughness={0.8} /></mesh>
      <mesh position={[0, 0, 0.041]}><boxGeometry args={[width, 0.03, 0.025]} /><meshStandardMaterial color="#a96748" roughness={0.8} /></mesh>
    </group>
  );
}

function Balcony({ x, y, z, width }: { x: number; y: number; z: number; width: number }) {
  return (
    <group position={[x, y, z]}>
      <mesh position={[0, -0.06, 0]}><boxGeometry args={[width, 0.08, 0.35]} /><meshStandardMaterial color="#9b654b" roughness={0.88} /></mesh>
      <mesh position={[0, 0.12, 0.12]}><boxGeometry args={[width, 0.06, 0.055]} /><meshStandardMaterial color="#d0a276" roughness={0.86} /></mesh>
      {Array.from({ length: 5 }, (_, i) => <mesh key={i} position={[-width * 0.44 + i * width * 0.22, 0.04, 0.12]}><cylinderGeometry args={[0.018, 0.018, 0.18, 5]} /><meshStandardMaterial color="#d0a276" roughness={0.86} /></mesh>)}
    </group>
  );
}

function EgyptianHouse({ position, rotation = 0, width, height, depth, color, variant = 0 }: {
  position: [number, number, number]; rotation?: number; width: number; height: number; depth: number; color: string; variant?: number;
}) {
  const floors = height > 2.3 ? 3 : 2;
  const floorHeight = height / floors;
  return (
    <group position={position} rotation={[0, rotation, 0]}>
      <mesh position={[0, height / 2, 0]} castShadow receiveShadow><boxGeometry args={[width, height, depth]} /><meshStandardMaterial color={color} roughness={0.96} flatShading /></mesh>
      {Array.from({ length: floors }, (_, floor) => {
        const y = 0.35 + floor * floorHeight;
        return <group key={floor}>
          <mesh position={[0, y, depth / 2 + 0.035]}><boxGeometry args={[width + 0.14, 0.095, 0.12]} /><meshStandardMaterial color={floor % 2 ? "#c99c70" : "#e2bf91"} roughness={0.9} /></mesh>
          <Window position={[-width * 0.27, y + 0.34, depth / 2 + 0.036]} lit={(floor + variant) % 2 === 0} width={0.23} height={0.35} />
          <Window position={[width * 0.26, y + 0.34, depth / 2 + 0.036]} lit={(floor + variant) % 3 !== 1} width={0.23} height={0.35} />
          <Window position={[width / 2 + 0.035, y + 0.34, -depth * 0.22]} rotation={Math.PI / 2} lit={(floor + variant) % 2 !== 1} width={0.22} height={0.34} />
          <Window position={[-width / 2 - 0.035, y + 0.34, depth * 0.18]} rotation={-Math.PI / 2} lit={(floor + variant) % 2 === 0} width={0.22} height={0.34} />
          {floor > 0 && (floor + variant) % 2 === 0 && <Balcony x={0} y={y + 0.27} z={depth / 2 + 0.11} width={width * 0.72} />}
        </group>;
      })}
      <mesh position={[0, height + 0.1, 0]} castShadow><boxGeometry args={[width + 0.16, 0.18, depth + 0.15]} /><meshStandardMaterial color="#e0b782" roughness={0.88} /></mesh>
      <mesh position={[0, height + 0.24, 0]}><boxGeometry args={[width * 0.8, 0.08, depth * 0.8]} /><meshStandardMaterial color="#9d6c51" roughness={0.92} /></mesh>
      {variant === 1 && <mesh position={[width * 0.26, height + 0.48, 0]}><cylinderGeometry args={[0.2, 0.25, 0.45, 7]} /><meshStandardMaterial color="#b27755" roughness={0.92} /></mesh>}
      <mesh position={[-width * 0.28, 0.43, depth / 2 + 0.04]}><boxGeometry args={[0.31, 0.72, 0.11]} /><meshStandardMaterial color="#81513f" roughness={0.92} /></mesh>
      <mesh position={[-width * 0.28, 0.63, depth / 2 + 0.104]}><circleGeometry args={[0.15, 10, 0, Math.PI]} /><meshStandardMaterial color="#81513f" roughness={0.92} /></mesh>
      {Array.from({ length: 5 }, (_, i) => <mesh key={i} position={[-width / 2 + 0.15 + i * ((width - 0.3) / 4), height - 0.08, depth / 2 + 0.105]}><boxGeometry args={[0.045, 0.32, 0.045]} /><meshStandardMaterial color="#bd895e" roughness={0.9} /></mesh>)}
    </group>
  );
}

function CrescentShape() {
  const geometry = useMemo(() => {
    const shape = new THREE.Shape();
    shape.absarc(0, 0, 0.28, -Math.PI / 2, Math.PI * 1.5, false);
    const cutout = new THREE.Path();
    cutout.absarc(0.14, 0.08, 0.23, -Math.PI / 2, Math.PI * 1.5, true);
    shape.holes.push(cutout);
    return new THREE.ExtrudeGeometry(shape, { depth: 0.07, bevelEnabled: true, bevelSegments: 1, steps: 1, bevelSize: 0.025, bevelThickness: 0.025, curveSegments: 12 });
  }, []);
  return <mesh geometry={geometry} rotation={[0, 0, -0.4]}><meshStandardMaterial color="#ebbc67" emissive="#ad7133" emissiveIntensity={0.2} roughness={0.55} /></mesh>;
}

function StarShape() {
  const geometry = useMemo(() => {
    const shape = new THREE.Shape();
    for (let i = 0; i < 10; i += 1) {
      const radius = i % 2 === 0 ? 0.15 : 0.07;
      const angle = (i * Math.PI) / 5 - Math.PI / 2;
      const x = Math.cos(angle) * radius;
      const y = Math.sin(angle) * radius;
      if (i === 0) shape.moveTo(x, y); else shape.lineTo(x, y);
    }
    shape.closePath();
    return new THREE.ExtrudeGeometry(shape, { depth: 0.045, bevelEnabled: true, bevelSegments: 1, bevelSize: 0.012, bevelThickness: 0.012 });
  }, []);
  return <mesh geometry={geometry}><meshStandardMaterial color="#f2c76f" emissive="#ad7133" emissiveIntensity={0.2} roughness={0.5} /></mesh>;
}

function Lantern() {
  return <group>
    <mesh position={[0, 0, 0]}><cylinderGeometry args={[0.095, 0.095, 0.19, 6]} /><meshStandardMaterial color="#d89b4c" metalness={0.26} roughness={0.52} emissive="#d07b34" emissiveIntensity={0.27} /></mesh>
    <mesh position={[0, 0.13, 0]}><coneGeometry args={[0.09, 0.08, 6]} /><meshStandardMaterial color="#e9ba65" roughness={0.6} /></mesh>
    <mesh position={[0, -0.13, 0]} rotation={[Math.PI, 0, 0]}><coneGeometry args={[0.09, 0.08, 6]} /><meshStandardMaterial color="#e9ba65" roughness={0.6} /></mesh>
    <mesh position={[0, 0.22, 0]}><torusGeometry args={[0.048, 0.012, 5, 10, Math.PI]} /><meshStandardMaterial color="#e9ba65" roughness={0.6} /></mesh>
  </group>;
}

function Heart() {
  const geometry = useMemo(() => {
    const shape = new THREE.Shape();
    shape.moveTo(0, -0.14);
    shape.bezierCurveTo(-0.3, 0.08, -0.18, 0.29, 0, 0.15);
    shape.bezierCurveTo(0.18, 0.29, 0.3, 0.08, 0, -0.14);
    return new THREE.ExtrudeGeometry(shape, { depth: 0.04, bevelEnabled: true, bevelSegments: 1, bevelSize: 0.018, bevelThickness: 0.015 });
  }, []);
  return <mesh geometry={geometry}><meshStandardMaterial color="#cc7162" roughness={0.72} /></mesh>;
}

function Drum() {
  return <group rotation={[0, 0, Math.PI / 2]}>
    <mesh><cylinderGeometry args={[0.11, 0.1, 0.25, 8]} /><meshStandardMaterial color="#477f77" roughness={0.74} /></mesh>
    <mesh position={[0, -0.13, 0]}><cylinderGeometry args={[0.105, 0.105, 0.025, 8]} /><meshStandardMaterial color="#ebd3a5" roughness={0.75} /></mesh>
    <mesh position={[0, 0.13, 0]}><cylinderGeometry args={[0.105, 0.105, 0.025, 8]} /><meshStandardMaterial color="#ebd3a5" roughness={0.75} /></mesh>
  </group>;
}

function Bunting() {
  return <mesh rotation={[0, 0, Math.PI]}><coneGeometry args={[0.16, 0.25, 3]} /><meshStandardMaterial color="#d08050" roughness={0.86} side={THREE.DoubleSide} /></mesh>;
}

function Ornament({ type, color, onClick, onPointer }: { type: OrnamentType; color: string; onClick: (event: ThreeEvent<MouseEvent>) => void; onPointer: (event: ThreeEvent<PointerEvent>) => void }) {
  return <group onClick={onClick} onPointerOver={onPointer} onPointerOut={onPointer}>
    <mesh position={[0, 0.12, 0]}><cylinderGeometry args={[0.013, 0.013, 0.22, 5]} /><meshStandardMaterial color="#83654b" roughness={0.95} /></mesh>
    <group position={[0, -0.015, 0]} scale={type === "bunting" ? [0.8, 0.8, 0.8] : [1, 1, 1]}>
      {type === "lantern" && <Lantern />}
      {type === "crescent" && <CrescentShape />}
      {type === "star" && <StarShape />}
      {type === "heart" && <Heart />}
      {type === "drum" && <Drum />}
      {type === "bunting" && <Bunting />}
    </group>
    <mesh position={[0, -0.01, 0.03]}><sphereGeometry args={[0.2, 8, 6]} /><meshBasicMaterial color={color} transparent opacity={0} /></mesh>
  </group>;
}

function BuiltInLantern({ position, scale = 1 }: { position: [number, number, number]; scale?: number }) {
  return <group position={position} scale={scale}><Lantern /></group>;
}

function StreetPlatform() {
  return <group position={[0, -0.24, 0]}>
    <mesh receiveShadow><cylinderGeometry args={[3.45, 3.45, 0.42, 48]} /><meshStandardMaterial color="#483d39" roughness={0.96} flatShading /></mesh>
    <mesh position={[0, 0.22, 0]} receiveShadow><cylinderGeometry args={[3.32, 3.32, 0.1, 48]} /><meshStandardMaterial color="#a98563" roughness={0.95} flatShading /></mesh>
    <mesh position={[0, 0.285, 0]} receiveShadow><cylinderGeometry args={[3.24, 3.24, 0.045, 48]} /><meshStandardMaterial color="#c6a27d" roughness={1} flatShading /></mesh>
    {Array.from({ length: 10 }, (_, i) => <mesh key={i} position={[Math.cos(i * 0.63) * 2.91, 0.318, Math.sin(i * 0.63) * 2.91]} rotation={[0, -i * 0.63, 0]}><boxGeometry args={[0.31, 0.035, 0.12]} /><meshStandardMaterial color={i % 2 ? "#8e745b" : "#dbba91"} roughness={1} /></mesh>)}
  </group>;
}

function StreetDecor({ onSelect, onPointer, fullCapacity, ornaments: ornamentsOverride }: { onSelect: (id: string) => void; onPointer: (event: ThreeEvent<PointerEvent>) => void; fullCapacity: boolean; ornaments?: PublicDecoration[] }) {
  const ornaments = new Map((ornamentsOverride ?? (fullCapacity ? fullCapacityOrnaments : sampleOrnaments)).map((item) => [item.slotId, item]));
  return <group>
    <SoftRope from={[-2.86, 1.72, 0.5]} to={[2.86, 1.72, 0.5]} sag={0.19} />
    <SoftRope from={[-2.9, 1.55, 0.82]} to={[2.9, 1.55, 0.82]} sag={0.26} />
    <SoftRope from={[-2.85, 1.84, -0.35]} to={[2.85, 1.84, -0.35]} sag={0.16} color="#66503c" />
    {sceneSlots.map((slot, index) => {
      const sample = ornaments.get(slot.id);
      if (sample) return <group key={slot.id} position={slot.position} rotation={slot.rotation}>
        <Ornament type={sample.type} color={sample.color} onClick={(event) => { event.stopPropagation(); onSelect(slot.id); }} onPointer={onPointer} />
      </group>;
      if (index % 2 === 0) return <mesh key={slot.id} position={[slot.position[0], slot.position[1] - 0.01, slot.position[2]]}><coneGeometry args={[0.12, 0.18, 3]} /><meshStandardMaterial color={index % 4 ? "#c47954" : "#487f79"} roughness={0.88} side={THREE.DoubleSide} /></mesh>;
      return <mesh key={slot.id} position={[slot.position[0], slot.position[1] - 0.02, slot.position[2]]}><sphereGeometry args={[0.045, 7, 5]} /><meshStandardMaterial color="#edc16c" emissive="#ce8b38" emissiveIntensity={0.3} roughness={0.5} /></mesh>;
    })}
    <BuiltInLantern position={[-2.2, 1.28, 0.58]} scale={0.72} />
    <BuiltInLantern position={[2.23, 1.28, 0.58]} scale={0.72} />
    <group position={[0.08, 2.35, 0.55]}>
      <mesh position={[0, 0.25, 0]}><cylinderGeometry args={[0.012, 0.012, 0.5, 5]} /><meshStandardMaterial color="#6d563f" /></mesh>
      <CrescentShape />
    </group>
    <mesh position={[-0.28, 2.08, 0.54]}><sphereGeometry args={[0.035, 7, 6]} /><meshStandardMaterial color="#f0c36b" emissive="#e2a648" emissiveIntensity={0.6} /></mesh>
  </group>;
}

function Diorama({ onSelect, onPointer, fullCapacity, ornaments }: { onSelect: (id: string) => void; onPointer: (event: ThreeEvent<PointerEvent>) => void; fullCapacity: boolean; ornaments?: PublicDecoration[] }) {
  return <group>
    <StreetPlatform />
    <EgyptianHouse position={[-1.55, 0, -0.7]} width={1.35} height={2.35} depth={1.08} color="#c18c65" variant={0} />
    <EgyptianHouse position={[0, 0, -0.96]} width={1.42} height={2.75} depth={1.08} color="#d4ac7b" variant={1} />
    <EgyptianHouse position={[1.55, 0, -0.71]} width={1.35} height={2.35} depth={1.08} color="#b97b5e" variant={2} />
    <StreetDecor onSelect={onSelect} onPointer={onPointer} fullCapacity={fullCapacity} ornaments={ornaments} />
    <mesh position={[0, 0.38, 0.25]} rotation={[-Math.PI / 2, 0, 0]}><circleGeometry args={[0.54, 32]} /><meshStandardMaterial color="#bda080" roughness={1} /></mesh>
    <mesh position={[0, 0.405, 0.2]} rotation={[-Math.PI / 2, 0, 0]}><ringGeometry args={[0.49, 0.52, 32]} /><meshStandardMaterial color="#94785f" roughness={1} /></mesh>
  </group>;
}

function SceneLighting() {
  return <>
    <ambientLight intensity={1.55} color="#c5d1f4" />
    <hemisphereLight args={["#c8d3f4", "#624e43", 1.15]} />
    <directionalLight position={[-4, 7, 5]} intensity={2.2} color="#ffe0ac" castShadow shadow-mapSize={[512, 512]} shadow-bias={-0.0004} />
    <directionalLight position={[4, 4, -4]} intensity={1.05} color="#8ca0d1" />
    <pointLight position={[0, 2.2, 1]} intensity={8} distance={5} color="#e3a34e" />
  </>;
}

function SceneContents({ onSelect, onPointer, fullCapacity, controls, ornaments }: { onSelect: (id: string) => void; onPointer: (event: ThreeEvent<PointerEvent>) => void; fullCapacity: boolean; controls: RefObject<ComponentRef<typeof OrbitControls> | null>; ornaments?: PublicDecoration[] }) {
  return <>
    <SceneLighting />
    <Diorama onSelect={onSelect} onPointer={onPointer} fullCapacity={fullCapacity} ornaments={ornaments} />
    <OrbitControls
      ref={controls}
      makeDefault enablePan={false} enableZoom={false} enableDamping dampingFactor={0.085}
      minPolarAngle={0.95} maxPolarAngle={1.4} rotateSpeed={0.72}
      minAzimuthAngle={-Infinity} maxAzimuthAngle={Infinity}
    />
  </>;
}

export function StreetScene({ onOrnamentClick, onFallback, fullCapacity, ornaments, locale }: Props) {
  const controls = useRef<ComponentRef<typeof OrbitControls>>(null);
  const pointerStart = useRef<{ x: number; y: number } | null>(null);
  const dragged = useRef(false);
  const [hint, setHint] = useState(true);

  useEffect(() => {
    const rotate = (event: Event) => {
      const custom = event as CustomEvent<number>;
      const orbit = controls.current;
      if (orbit) {
        orbit.getAzimuthalAngle();
        orbit.setAzimuthalAngle(orbit.getAzimuthalAngle() + custom.detail);
        orbit.update();
      }
      setHint(false);
    };
    const reset = () => {
      const orbit = controls.current;
      if (orbit) { orbit.reset(); orbit.update(); }
      setHint(true);
    };
    window.addEventListener("scene-rotate", rotate);
    window.addEventListener("scene-reset", reset);
    return () => { window.removeEventListener("scene-rotate", rotate); window.removeEventListener("scene-reset", reset); };
  }, []);

  const handlePointer = (event: ThreeEvent<PointerEvent>) => {
    if (!pointerStart.current) return;
    if (Math.hypot(event.clientX - pointerStart.current.x, event.clientY - pointerStart.current.y) > 8) {
      dragged.current = true;
      setHint(false);
    }
  };

  return <SceneErrorBoundary onError={onFallback}><div className="scene-canvas-wrap" onPointerDown={(event) => { pointerStart.current = { x: event.clientX, y: event.clientY }; dragged.current = false; }} onPointerMove={(event) => {
    if (pointerStart.current && Math.hypot(event.clientX - pointerStart.current.x, event.clientY - pointerStart.current.y) > 8) { dragged.current = true; setHint(false); }
  }} onPointerUp={() => { pointerStart.current = null; }} onPointerCancel={() => { pointerStart.current = null; }}>
    <Canvas
      shadows="soft"
      camera={{ position: [6.6, 5.1, 7.9], fov: 34, near: 0.1, far: 40 }}
      dpr={[1, 1.35]}
      gl={{ antialias: true, alpha: false, powerPreference: "high-performance", stencil: false, depth: true }}
      onCreated={({ camera, gl }) => {
        camera.lookAt(0, 1.05, 0);
        gl.outputColorSpace = THREE.SRGBColorSpace;
        gl.toneMapping = THREE.ACESFilmicToneMapping;
        gl.toneMappingExposure = 1.15;
      }}
      onPointerMissed={() => { pointerStart.current = null; }}
    >
      <color attach="background" args={["#10182b"]} />
      <fog attach="fog" args={["#10182b", 11, 22]} />
      <ContextLossHandler onFallback={onFallback} />
      <Suspense fallback={<LoadingPoster locale={locale} />}>
        <SceneContents onSelect={(slotId) => { if (!dragged.current) onOrnamentClick(slotId); }} onPointer={handlePointer} fullCapacity={fullCapacity} controls={controls} ornaments={ornaments} />
      </Suspense>
    </Canvas>
    <div className={`scene-stars ${hint ? "" : "scene-stars-faded"}`} aria-hidden="true">✦　 ·　　✧　 ·　　 ✧　·　 ✦</div>
  </div></SceneErrorBoundary>;
}
