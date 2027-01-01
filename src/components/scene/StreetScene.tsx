"use client";

import { Canvas, useThree } from "@react-three/fiber";
import type { ThreeEvent } from "@react-three/fiber";
import { Html, OrbitControls } from "@react-three/drei";
import { useFrame } from "@react-three/fiber";
import { Component, Suspense, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import type { ComponentRef, KeyboardEvent, ReactNode, RefObject } from "react";
import * as THREE from "three";
import type { OrnamentType } from "@/lib/scene/slots";
import { additionalRopes, fullCapacityOrnaments, sampleOrnaments, sceneSlots } from "@/lib/scene/slots";
import type { PublicDecoration } from "@/lib/demo/public-street";
import { defaultStreetCustomization, type StreetCustomization } from "@/lib/scene/customization";
import type { Locale } from "@/lib/i18n";
import { messageFor } from "@/lib/i18n/messages";
import { scenePresentationForAspect } from "@/lib/scene/presentation";
import { ornamentColor, ornamentScale } from "@/lib/scene/ornament-style";
import { track } from "@/lib/analytics";

type Props = { onOrnamentClick: (slotId: string) => void; onFallback: () => void; fullCapacity: boolean; ornaments?: (PublicDecoration & { openedAt?: Date | null })[]; ornamentNames?: Record<string, string>; customization?: StreetCustomization; locale: Locale };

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
  const [fromX, fromY, fromZ] = from;
  const [toX, toY, toZ] = to;
  const geometry = useMemo(() => {
    const curve = new THREE.QuadraticBezierCurve3(
      new THREE.Vector3(fromX, fromY, fromZ),
      new THREE.Vector3((fromX + toX) / 2, (fromY + toY) / 2 - sag, (fromZ + toZ) / 2),
      new THREE.Vector3(toX, toY, toZ),
    );
    return new THREE.TubeGeometry(curve, 18, 0.018, 5, false);
  }, [fromX, fromY, fromZ, toX, toY, toZ, sag]);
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

function makeArchedDoorShape(width: number, height: number, spring: number, offsetY = 0) {
  const shape = new THREE.Shape();
  shape.moveTo(-width / 2, offsetY);
  shape.lineTo(-width / 2, spring + offsetY);
  shape.bezierCurveTo(-width / 2, height * 0.88 + offsetY, -width * 0.28, height + offsetY, 0, height + offsetY);
  shape.bezierCurveTo(width * 0.28, height + offsetY, width / 2, height * 0.88 + offsetY, width / 2, spring + offsetY);
  shape.lineTo(width / 2, offsetY);
  shape.closePath();
  return shape;
}

function Doorway({ position, z }: { position: [number, number, number]; z: number }) {
  const frameGeometry = useMemo(() => {
    const frame = makeArchedDoorShape(0.48, 0.86, 0.59);
    const opening = makeArchedDoorShape(0.37, 0.75, 0.52, 0.055);
    frame.holes.push(opening);
    return new THREE.ExtrudeGeometry(frame, { depth: 0.075, bevelEnabled: true, bevelSegments: 1, bevelSize: 0.012, bevelThickness: 0.012, curveSegments: 8 });
  }, []);
  const leafGeometry = useMemo(() => new THREE.ExtrudeGeometry(makeArchedDoorShape(0.35, 0.72, 0.5), { depth: 0.035, bevelEnabled: true, bevelSegments: 1, bevelSize: 0.008, bevelThickness: 0.008, curveSegments: 8 }), []);
  useEffect(() => () => { frameGeometry.dispose(); leafGeometry.dispose(); }, [frameGeometry, leafGeometry]);

  return <group position={position}>
    <mesh geometry={frameGeometry} position={[0, 0, z]} castShadow receiveShadow>
      <meshStandardMaterial color="#d4a878" roughness={0.91} />
    </mesh>
    <mesh geometry={leafGeometry} position={[0, 0.07, z + 0.035]} castShadow>
      <meshStandardMaterial color="#714332" roughness={0.84} />
    </mesh>
    {[ -0.075, 0.075 ].map((x) => <mesh key={x} position={[x, 0.34, z + 0.08]}>
      <boxGeometry args={[0.012, 0.48, 0.012]} />
      <meshStandardMaterial color="#9b6548" roughness={0.86} />
    </mesh>)}
    <mesh position={[0, 0.27, z + 0.082]}><boxGeometry args={[0.28, 0.018, 0.012]} /><meshStandardMaterial color="#9b6548" roughness={0.86} /></mesh>
    <mesh position={[0.105, 0.33, z + 0.092]} castShadow><sphereGeometry args={[0.025, 8, 6]} /><meshStandardMaterial color="#e8bd6d" metalness={0.28} roughness={0.48} /></mesh>
    <mesh position={[0, 0.035, z + 0.065]} receiveShadow><boxGeometry args={[0.53, 0.075, 0.19]} /><meshStandardMaterial color="#d9b78d" roughness={0.9} /></mesh>
  </group>;
}

function EgyptianHouse({ position, rotation = 0, width, height, depth, color, variant = 0, facadeStyle }: {
  position: [number, number, number]; rotation?: number; width: number; height: number; depth: number; color: string; variant?: number; facadeStyle: StreetCustomization["facadeStyle"];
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
      {facadeStyle === "rooftops" && <mesh position={[0, height + 0.34, 0]}><boxGeometry args={[width * 0.55, 0.22, depth * 0.55]} /><meshStandardMaterial color="#bb8b65" roughness={0.94} /></mesh>}
      <Doorway position={[0, 0, 0]} z={depth / 2 + 0.045} />
      {Array.from({ length: facadeStyle === "mashrabiya" ? 8 : 5 }, (_, i) => <mesh key={i} position={[-width / 2 + 0.15 + i * ((width - 0.3) / (facadeStyle === "mashrabiya" ? 7 : 4)), height - 0.08, depth / 2 + 0.105]}><boxGeometry args={[facadeStyle === "mashrabiya" ? 0.03 : 0.045, 0.32, 0.045]} /><meshStandardMaterial color="#bd895e" roughness={0.9} /></mesh>)}
    </group>
  );
}

function CrescentShape({ color = "#ebbc67" }: { color?: string }) {
  const geometry = useMemo(() => {
    const outerRadius = 0.34;
    const innerRadius = 0.3;
    const innerOffset = 0.19;
    const tipX = (outerRadius ** 2 - innerRadius ** 2 + innerOffset ** 2) / (2 * innerOffset);
    const tipY = Math.sqrt(outerRadius ** 2 - tipX ** 2);
    const outerAngle = Math.atan2(tipY, tipX);
    const innerAngle = Math.atan2(tipY, tipX - innerOffset);
    const shape = new THREE.Shape();
    shape.moveTo(tipX, tipY);
    for (let index = 1; index <= 32; index += 1) {
      const angle = outerAngle + (index / 32) * (2 * Math.PI - 2 * outerAngle);
      shape.lineTo(outerRadius * Math.cos(angle), outerRadius * Math.sin(angle));
    }
    for (let index = 1; index <= 24; index += 1) {
      const angle = -innerAngle - (index / 24) * (2 * Math.PI - 2 * innerAngle);
      shape.lineTo(innerOffset + innerRadius * Math.cos(angle), innerRadius * Math.sin(angle));
    }
    shape.closePath();
    return new THREE.ExtrudeGeometry(shape, { depth: 0.055, bevelEnabled: true, bevelSegments: 1, steps: 1, bevelSize: 0.012, bevelThickness: 0.012 });
  }, []);
  useEffect(() => () => geometry.dispose(), [geometry]);
  return <mesh geometry={geometry} rotation={[0, 0, -0.22]} castShadow><meshStandardMaterial color={color} emissive={color} emissiveIntensity={0.06} roughness={0.78} side={THREE.DoubleSide} /></mesh>;
}

function StarShape({ color = "#f2c76f" }: { color?: string }) {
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
  return <mesh geometry={geometry}><meshStandardMaterial color={color} emissive={color} emissiveIntensity={0.13} roughness={0.5} /></mesh>;
}

function Lantern({ color = "#d89b4c" }: { color?: string }) {
  return <group>
    <mesh position={[0, 0, 0]}><cylinderGeometry args={[0.095, 0.095, 0.19, 6]} /><meshStandardMaterial color={color} metalness={0.18} roughness={0.52} emissive={color} emissiveIntensity={0.12} /></mesh>
    {[-0.045, 0.045].map((x) => <mesh key={x} position={[x, 0, 0]}><boxGeometry args={[0.014, 0.17, 0.105]} /><meshStandardMaterial color="#f2d49a" metalness={0.12} roughness={0.55} /></mesh>)}
    <mesh position={[0, 0.13, 0]}><coneGeometry args={[0.09, 0.08, 6]} /><meshStandardMaterial color="#e9ba65" roughness={0.6} /></mesh>
    <mesh position={[0, -0.13, 0]} rotation={[Math.PI, 0, 0]}><coneGeometry args={[0.09, 0.08, 6]} /><meshStandardMaterial color="#e9ba65" roughness={0.6} /></mesh>
    <mesh position={[0, 0.22, 0]}><torusGeometry args={[0.048, 0.012, 5, 10, Math.PI]} /><meshStandardMaterial color="#e9ba65" roughness={0.6} /></mesh>
  </group>;
}

function Heart({ color = "#cc7162" }: { color?: string }) {
  const geometry = useMemo(() => {
    const shape = new THREE.Shape();
    shape.moveTo(0, -0.14);
    shape.bezierCurveTo(-0.3, 0.08, -0.18, 0.29, 0, 0.15);
    shape.bezierCurveTo(0.18, 0.29, 0.3, 0.08, 0, -0.14);
    return new THREE.ExtrudeGeometry(shape, { depth: 0.04, bevelEnabled: true, bevelSegments: 1, bevelSize: 0.018, bevelThickness: 0.015 });
  }, []);
  return <mesh geometry={geometry}><meshStandardMaterial color={color} roughness={0.72} /></mesh>;
}

function Drum({ color = "#477f77" }: { color?: string }) {
  return <group rotation={[0, 0, Math.PI / 2]}>
    <mesh><cylinderGeometry args={[0.11, 0.1, 0.25, 8]} /><meshStandardMaterial color={color} roughness={0.74} /></mesh>
    <mesh><cylinderGeometry args={[0.112, 0.102, 0.12, 8]} /><meshStandardMaterial color="#dfb86c" roughness={0.72} /></mesh>
    <mesh position={[0, -0.13, 0]}><cylinderGeometry args={[0.105, 0.105, 0.025, 8]} /><meshStandardMaterial color="#ebd3a5" roughness={0.75} /></mesh>
    <mesh position={[0, 0.13, 0]}><cylinderGeometry args={[0.105, 0.105, 0.025, 8]} /><meshStandardMaterial color="#ebd3a5" roughness={0.75} /></mesh>
  </group>;
}

function Bunting({ color = "#d08050" }: { color?: string }) {
  return <mesh rotation={[0, 0, Math.PI]}><coneGeometry args={[0.16, 0.25, 3]} /><meshStandardMaterial color={color} roughness={0.86} side={THREE.DoubleSide} /></mesh>;
}

function Ornament({ type, color, onClick, onPointer, onHoverChange, highlight = false }: { type: OrnamentType; color: string; onClick: (event: ThreeEvent<MouseEvent>) => void; onPointer: (event: ThreeEvent<PointerEvent>) => void; onHoverChange?: (hovered: boolean) => void; highlight?: boolean }) {
  const [hovered, setHovered] = useState(false);
  const displayColor = ornamentColor(color);
  const scale = ornamentScale(type) * (hovered ? 1.08 : 1);
  return <group scale={scale} onClick={onClick} onPointerOver={(event) => { setHovered(true); onHoverChange?.(true); onPointer(event); }} onPointerOut={(event) => { setHovered(false); onHoverChange?.(false); onPointer(event); }}>
    {highlight && <mesh position={[0, -0.02, -0.015]}><torusGeometry args={[0.19, 0.018, 5, 16]} /><meshBasicMaterial color={displayColor} transparent opacity={0.82} /></mesh>}
    <mesh position={[0, -0.015, -0.045]}><torusGeometry args={[0.205, 0.012, 5, 18]} /><meshBasicMaterial color="#f5e5c8" transparent opacity={0.72} /></mesh>
    <mesh position={[0, 0.12, 0]}><cylinderGeometry args={[0.013, 0.013, 0.22, 5]} /><meshStandardMaterial color="#83654b" roughness={0.95} /></mesh>
    <group position={[0, -0.015, 0]}>
      {type === "lantern" && <Lantern color={displayColor} />}
      {type === "crescent" && <CrescentShape color={displayColor} />}
      {type === "star" && <StarShape color={displayColor} />}
      {type === "heart" && <Heart color={displayColor} />}
      {type === "drum" && <Drum color={displayColor} />}
      {type === "bunting" && <Bunting color={displayColor} />}
    </group>
    <mesh position={[0, -0.01, 0.03]}><sphereGeometry args={[0.16, 8, 6]} /><meshBasicMaterial color={displayColor} transparent opacity={0} /></mesh>
  </group>;
}

function BuiltInLantern({ position, scale = 1 }: { position: [number, number, number]; scale?: number }) {
  const group = useRef<THREE.Group>(null);
  const [reducedMotion, setReducedMotion] = useState(true);
  useEffect(() => {
    const query = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setReducedMotion(query.matches);
    update();
    query.addEventListener("change", update);
    return () => query.removeEventListener("change", update);
  }, []);
  useFrame(({ clock }) => {
    if (!group.current || reducedMotion || document.visibilityState !== "visible") return;
    group.current.rotation.z = Math.sin(clock.elapsedTime * 0.8 + position[0]) * 0.035;
  });
  return <group ref={group} position={position} scale={scale}><Lantern /></group>;
}

function StreetPlatform() {
  return <group position={[0, -0.24, 0]}>
    <mesh receiveShadow><cylinderGeometry args={[3.45, 3.45, 0.42, 48]} /><meshStandardMaterial color="#483d39" roughness={0.96} flatShading /></mesh>
    <mesh position={[0, 0.22, 0]} receiveShadow><cylinderGeometry args={[3.32, 3.32, 0.1, 48]} /><meshStandardMaterial color="#a98563" roughness={0.95} flatShading /></mesh>
    <mesh position={[0, 0.285, 0]} receiveShadow><cylinderGeometry args={[3.24, 3.24, 0.045, 48]} /><meshStandardMaterial color="#c6a27d" roughness={1} flatShading /></mesh>
    {Array.from({ length: 10 }, (_, i) => <mesh key={i} position={[Math.cos(i * 0.63) * 2.91, 0.318, Math.sin(i * 0.63) * 2.91]} rotation={[0, -i * 0.63, 0]}><boxGeometry args={[0.31, 0.035, 0.12]} /><meshStandardMaterial color={i % 2 ? "#8e745b" : "#dbba91"} roughness={1} /></mesh>)}
  </group>;
}

type CompactDecoration = { slotId: string; type: OrnamentType; color: string; position: [number, number, number] };

function compactGeometry(type: OrnamentType): THREE.BufferGeometry {
  if (type === "lantern") return new THREE.CylinderGeometry(0.1, 0.12, 0.22, 6);
  if (type === "drum") return new THREE.CylinderGeometry(0.11, 0.11, 0.16, 7);
  if (type === "bunting") return new THREE.ConeGeometry(0.13, 0.23, 3);
  if (type === "crescent") return new THREE.RingGeometry(0.065, 0.13, 12, 1, 0.45, Math.PI * 1.55);
  const shape = new THREE.Shape();
  if (type === "star") {
    for (let index = 0; index < 10; index += 1) {
      const angle = index * Math.PI / 5 - Math.PI / 2;
      const radius = index % 2 === 0 ? 0.14 : 0.065;
      const x = Math.cos(angle) * radius;
      const y = Math.sin(angle) * radius;
      if (index === 0) shape.moveTo(x, y); else shape.lineTo(x, y);
    }
  } else {
    shape.moveTo(0, -0.12);
    shape.bezierCurveTo(-0.23, 0.02, -0.15, 0.19, 0, 0.1);
    shape.bezierCurveTo(0.15, 0.19, 0.23, 0.02, 0, -0.12);
  }
  shape.closePath();
  return new THREE.ShapeGeometry(shape);
}

function CompactOrnaments({ type, items, onSelect, onHover, onPointer }: { type: OrnamentType; items: CompactDecoration[]; onSelect: (id: string) => void; onHover: (id: string | null) => void; onPointer: (event: ThreeEvent<PointerEvent>) => void }) {
  const mesh = useRef<THREE.InstancedMesh>(null);
  const geometry = useMemo(() => compactGeometry(type), [type]);
  const material = useMemo(() => new THREE.MeshStandardMaterial({ color: "#ffffff", roughness: 0.65, side: THREE.DoubleSide }), []);
  useEffect(() => () => { geometry.dispose(); material.dispose(); }, [geometry, material]);
  useLayoutEffect(() => {
    if (!mesh.current) return;
    const matrix = new THREE.Matrix4();
    const position = new THREE.Vector3();
    const scale = new THREE.Vector3(0.96, 0.96, 0.96);
    const rotation = new THREE.Quaternion();
    if (type === "drum") rotation.setFromAxisAngle(new THREE.Vector3(0, 0, 1), Math.PI / 2);
    for (let index = 0; index < items.length; index += 1) {
      position.set(...items[index].position);
      matrix.compose(position, rotation, scale);
      mesh.current.setMatrixAt(index, matrix);
      mesh.current.setColorAt(index, new THREE.Color(ornamentColor(items[index].color)));
    }
    mesh.current.instanceMatrix.needsUpdate = true;
    if (mesh.current.instanceColor) mesh.current.instanceColor.needsUpdate = true;
    mesh.current.computeBoundingSphere();
  }, [items, type]);
  if (items.length === 0) return null;
  const itemAt = (event: ThreeEvent<PointerEvent | MouseEvent>) => event.instanceId === undefined ? undefined : items[event.instanceId];
  return <instancedMesh ref={mesh} args={[geometry, material, items.length]} dispose={null}
    onClick={(event) => { const item = itemAt(event); if (item) { event.stopPropagation(); onSelect(item.slotId); } }}
    onPointerOver={(event) => { const item = itemAt(event); if (item) onHover(item.slotId); onPointer(event); }}
    onPointerOut={(event) => { onHover(null); onPointer(event); }}
    onPointerMove={(event) => { const item = itemAt(event); if (item) onHover(item.slotId); onPointer(event); }}
  />;
}

function StreetDecor({ onSelect, onHover, hoveredSlot, ornamentNames, onPointer, fullCapacity, ornaments: ornamentsOverride }: { onSelect: (id: string) => void; onHover: (id: string | null) => void; hoveredSlot: string | null; ornamentNames?: Record<string, string>; onPointer: (event: ThreeEvent<PointerEvent>) => void; fullCapacity: boolean; ornaments?: (PublicDecoration & { openedAt?: Date | null })[] }) {
  const ornaments = useMemo(() => {
    const result = new Map<string, { type: OrnamentType; color: string; openedAt?: Date | null }>();
    for (const item of ornamentsOverride ?? (fullCapacity ? fullCapacityOrnaments : sampleOrnaments)) result.set(item.slotId, item);
    return result;
  }, [ornamentsOverride, fullCapacity]);
  const compact = useMemo(() => sceneSlots.slice(12).flatMap((slot) => {
    const item = ornaments.get(slot.id);
    return item ? [{ slotId: slot.id, type: item.type, color: item.color, position: slot.position }] : [];
  }), [ornaments]);
  const compactByType = useMemo(() => ({
    lantern: compact.filter((item) => item.type === "lantern"),
    crescent: compact.filter((item) => item.type === "crescent"),
    star: compact.filter((item) => item.type === "star"),
    bunting: compact.filter((item) => item.type === "bunting"),
    heart: compact.filter((item) => item.type === "heart"),
    drum: compact.filter((item) => item.type === "drum"),
  }), [compact]);
  const hovered = hoveredSlot ? sceneSlots.find((slot) => slot.id === hoveredSlot) : undefined;
  return <group>
    <SoftRope from={[-2.86, 1.72, 0.5]} to={[2.86, 1.72, 0.5]} sag={0.19} />
    <SoftRope from={[-2.9, 1.55, 0.82]} to={[2.9, 1.55, 0.82]} sag={0.26} />
    <SoftRope from={[-2.85, 1.84, -0.35]} to={[2.85, 1.84, -0.35]} sag={0.16} color="#66503c" />
    {additionalRopes.filter((rope) => compact.some((item) => item.slotId.startsWith(`v1-rope-${rope.id}-`))).map((rope) => <SoftRope key={rope.id} from={[-2.7, rope.y, rope.z]} to={[2.7, rope.y, rope.z]} sag={0.15} />)}
    {sceneSlots.slice(0, 12).map((slot, index) => {
      const sample = ornaments.get(slot.id);
      if (sample) return <group key={slot.id} position={slot.position} rotation={slot.rotation}>
        <Ornament type={sample.type} color={sample.color} highlight={sample.openedAt === null} onClick={(event) => { event.stopPropagation(); onSelect(slot.id); }} onPointer={onPointer} onHoverChange={(value) => onHover(value ? slot.id : null)} />
      </group>;
      if (index % 2 === 0) return <mesh key={slot.id} position={[slot.position[0], slot.position[1] - 0.01, slot.position[2]]}><coneGeometry args={[0.12, 0.18, 3]} /><meshStandardMaterial color={index % 4 ? "#c47954" : "#487f79"} roughness={0.88} side={THREE.DoubleSide} /></mesh>;
      return <mesh key={slot.id} position={[slot.position[0], slot.position[1] - 0.02, slot.position[2]]}><sphereGeometry args={[0.045, 7, 5]} /><meshStandardMaterial color="#edc16c" emissive="#ce8b38" emissiveIntensity={0.3} roughness={0.5} /></mesh>;
    })}
    {(["lantern", "crescent", "star", "bunting", "heart", "drum"] as OrnamentType[]).map((type) => <CompactOrnaments key={type} type={type} items={compactByType[type]} onSelect={onSelect} onHover={onHover} onPointer={onPointer} />)}
    {hovered && ornamentNames?.[hovered.id] && <Html position={[hovered.position[0], hovered.position[1] + 0.36, hovered.position[2]]} center style={{ pointerEvents: "none" }}><span className="ornament-name-tooltip" dir="auto">{ornamentNames[hovered.id]}</span></Html>}
    <BuiltInLantern position={[-2.2, 1.28, 0.58]} scale={0.72} />
    <BuiltInLantern position={[2.23, 1.28, 0.58]} scale={0.72} />
    <group position={[0.08, 2.35, 0.55]}>
      <mesh position={[0, 0.25, 0]}><cylinderGeometry args={[0.012, 0.012, 0.5, 5]} /><meshStandardMaterial color="#6d563f" /></mesh>
      <CrescentShape />
    </group>
    <mesh position={[-0.28, 2.08, 0.54]}><sphereGeometry args={[0.035, 7, 6]} /><meshStandardMaterial color="#f0c36b" emissive="#e2a648" emissiveIntensity={0.6} /></mesh>
  </group>;
}

function RamadanCharacter({ preset, outfitColor }: { preset: Exclude<StreetCustomization["characterPreset"], "none">; outfitColor: StreetCustomization["characterColor"] }) {
  const group = useRef<THREE.Group>(null);
  const [reducedMotion, setReducedMotion] = useState(true);
  const outfit = { gold: "#c49346", terracotta: "#aa5f45", emerald: "#477e70", blue: "#536f9a" }[outfitColor];
  useEffect(() => {
    const query = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setReducedMotion(query.matches);
    update();
    query.addEventListener("change", update);
    return () => query.removeEventListener("change", update);
  }, []);
  useFrame(({ clock }) => {
    if (group.current && !reducedMotion && document.visibilityState === "visible") group.current.rotation.y = Math.sin(clock.elapsedTime * 0.55) * 0.035;
  });
  return <group ref={group} position={[2.45, 0.37, 1.1]} scale={0.82}>
    <mesh position={[0, 0.46, 0]}><cylinderGeometry args={[0.24, 0.3, 0.68, 7]} /><meshStandardMaterial color={outfit} roughness={0.94} /></mesh>
    <mesh position={[0, 0.98, 0]}><sphereGeometry args={[0.2, 10, 8]} /><meshStandardMaterial color="#b97853" roughness={0.9} /></mesh>
    <mesh position={[0, 1.15, 0]}><coneGeometry args={[0.16, 0.2, 5]} /><meshStandardMaterial color="#75413b" roughness={0.86} /></mesh>
    <mesh position={[-0.07, 1, 0.175]}><sphereGeometry args={[0.022, 6, 5]} /><meshBasicMaterial color="#261d1b" /></mesh>
    <mesh position={[0.07, 1, 0.175]}><sphereGeometry args={[0.022, 6, 5]} /><meshBasicMaterial color="#261d1b" /></mesh>
    <mesh position={[-0.29, 0.52, 0]} rotation={[0, 0, -0.28]}><cylinderGeometry args={[0.055, 0.055, 0.38, 6]} /><meshStandardMaterial color="#b97853" /></mesh>
    <mesh position={[0.29, 0.52, 0]} rotation={[0, 0, 0.28]}><cylinderGeometry args={[0.055, 0.055, 0.38, 6]} /><meshStandardMaterial color="#b97853" /></mesh>
    {preset === "mesaharaty" && <group position={[0.38, 0.38, 0.12]} rotation={[Math.PI / 2, 0, 0]}><mesh><cylinderGeometry args={[0.12, 0.12, 0.2, 8]} /><meshStandardMaterial color="#477f77" /></mesh><mesh position={[0, 0.11, 0]}><cylinderGeometry args={[0.12, 0.12, 0.025, 8]} /><meshStandardMaterial color="#efdbb1" /></mesh></group>}
    {preset === "lantern-carrier" && <group position={[0.38, 0.8, 0.05]} scale={0.7}><Lantern /></group>}
    {preset === "storyteller" && <mesh position={[0.38, 0.62, 0.04]} rotation={[0, 0, -0.25]}><boxGeometry args={[0.2, 0.28, 0.05]} /><meshStandardMaterial color="#e8d8b6" roughness={0.9} /></mesh>}
    {preset === "neighbor" && <mesh position={[0, 0.1, 0]}><cylinderGeometry args={[0.09, 0.09, 0.2, 6]} /><meshStandardMaterial color="#45362e" /></mesh>}
  </group>;
}

function Diorama({ onSelect, onHover, hoveredSlot, ornamentNames, onPointer, fullCapacity, ornaments, customization }: { onSelect: (id: string) => void; onHover: (id: string | null) => void; hoveredSlot: string | null; ornamentNames?: Record<string, string>; onPointer: (event: ThreeEvent<PointerEvent>) => void; fullCapacity: boolean; ornaments?: (PublicDecoration & { openedAt?: Date | null })[]; customization: StreetCustomization }) {
  const houseColors = customization.buildingPalette === "terracotta" ? ["#b96d51", "#ce8964", "#a95746"] : customization.buildingPalette === "blue" ? ["#657b98", "#8593a6", "#5d7189"] : ["#c18c65", "#d4ac7b", "#b97b5e"];
  return <group>
    <StreetPlatform />
    <EgyptianHouse position={[-1.55, 0, -0.7]} width={1.35} height={2.35} depth={1.08} color={houseColors[0]} variant={0} facadeStyle={customization.facadeStyle} />
    <EgyptianHouse position={[0, 0, -0.96]} width={1.42} height={2.75} depth={1.08} color={houseColors[1]} variant={1} facadeStyle={customization.facadeStyle} />
    <EgyptianHouse position={[1.55, 0, -0.71]} width={1.35} height={2.35} depth={1.08} color={houseColors[2]} variant={2} facadeStyle={customization.facadeStyle} />
    <StreetDecor onSelect={onSelect} onHover={onHover} hoveredSlot={hoveredSlot} ornamentNames={ornamentNames} onPointer={onPointer} fullCapacity={fullCapacity} ornaments={ornaments} />
    <mesh position={[0, 0.085, -0.02]} castShadow receiveShadow><boxGeometry args={[0.84, 0.08, 0.5]} /><meshStandardMaterial color="#bda080" roughness={0.96} flatShading /></mesh>
    <mesh position={[0, 0.128, -0.02]} receiveShadow><boxGeometry args={[0.8, 0.012, 0.46]} /><meshStandardMaterial color="#d3b48e" roughness={0.95} /></mesh>
    {customization.characterPreset !== "none" && <RamadanCharacter preset={customization.characterPreset} outfitColor={customization.characterColor} />}
  </group>;
}

function SceneLighting() {
  return <>
    <ambientLight intensity={1.05} color="#c5d1f4" />
    <hemisphereLight args={["#c8d3f4", "#624e43", 0.75]} />
    <directionalLight position={[-4, 7, 5]} intensity={1.65} color="#ffe0ac" castShadow shadow-mapSize={[512, 512]} shadow-bias={-0.0004} />
    <directionalLight position={[4, 4, -4]} intensity={0.8} color="#8ca0d1" />
    <pointLight position={[0, 2.2, 1]} intensity={4.8} distance={5} color="#e3a34e" />
  </>;
}

function SceneContents({ onSelect, onHover, hoveredSlot, ornamentNames, onPointer, fullCapacity, controls, ornaments, customization }: { onSelect: (id: string) => void; onHover: (id: string | null) => void; hoveredSlot: string | null; ornamentNames?: Record<string, string>; onPointer: (event: ThreeEvent<PointerEvent>) => void; fullCapacity: boolean; controls: RefObject<ComponentRef<typeof OrbitControls> | null>; ornaments?: (PublicDecoration & { openedAt?: Date | null })[]; customization: StreetCustomization }) {
  const size = useThree((state) => state.size);
  const presentation = scenePresentationForAspect(size.width / Math.max(size.height, 1));
  return <>
    <SceneLighting />
    <group scale={presentation.scale}>
      <Diorama onSelect={onSelect} onHover={onHover} hoveredSlot={hoveredSlot} ornamentNames={ornamentNames} onPointer={onPointer} fullCapacity={fullCapacity} ornaments={ornaments} customization={customization} />
    </group>
    <OrbitControls
      ref={controls}
      makeDefault enablePan={false} enableZoom minDistance={7.2} maxDistance={12.5} enableDamping dampingFactor={0.085}
      target={[0, presentation.targetY, 0]}
      minPolarAngle={0.95} maxPolarAngle={1.4} rotateSpeed={0.72}
      minAzimuthAngle={-Infinity} maxAzimuthAngle={Infinity}
    />
  </>;
}

export function StreetScene({ onOrnamentClick, onFallback, fullCapacity, ornaments, ornamentNames, customization = defaultStreetCustomization, locale }: Props) {
  const controls = useRef<ComponentRef<typeof OrbitControls>>(null);
  const pointerStart = useRef<{ x: number; y: number } | null>(null);
  const dragged = useRef(false);
  const interactionTracked = useRef(false);
  const [hoveredSlot, setHoveredSlot] = useState<string | null>(null);
  const [pinnedSlot, setPinnedSlot] = useState<string | null>(null);

  const handlePointer = (event: ThreeEvent<PointerEvent>) => {
    if (!pointerStart.current) return;
    if (Math.hypot(event.clientX - pointerStart.current.x, event.clientY - pointerStart.current.y) > 8) {
      dragged.current = true;
      if (!interactionTracked.current) { interactionTracked.current = true; track({ name: "scene_interacted", properties: { input: "drag" } }); }
    }
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
      event.preventDefault();
      const orbit = controls.current;
      if (orbit) {
        orbit.setAzimuthalAngle(orbit.getAzimuthalAngle() + (event.key === "ArrowLeft" ? 0.35 : -0.35));
        orbit.update();
      }
      if (!interactionTracked.current) { interactionTracked.current = true; track({ name: "scene_interacted", properties: { input: "keyboard" } }); }
    } else if (event.key === "Home") {
      event.preventDefault();
      controls.current?.reset();
      controls.current?.update();
      if (!interactionTracked.current) { interactionTracked.current = true; track({ name: "scene_interacted", properties: { input: "keyboard" } }); }
    }
  };

  return <SceneErrorBoundary onError={onFallback}><div className="scene-canvas-wrap" tabIndex={0} aria-label={locale === "en" ? "Interactive street. Use left and right arrow keys to rotate; Home resets the view." : "حارة تفاعلية. استخدم السهمين يمين وشمال للدوران، و Home لإعادة العرض."} onKeyDown={handleKeyDown} onPointerDown={(event) => { pointerStart.current = { x: event.clientX, y: event.clientY }; dragged.current = false; }} onPointerMove={(event) => {
    if (pointerStart.current && Math.hypot(event.clientX - pointerStart.current.x, event.clientY - pointerStart.current.y) > 8) dragged.current = true;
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
      onPointerMissed={() => { pointerStart.current = null; setPinnedSlot(null); }}
    >
      <color attach="background" args={[customization.atmosphere === "sunset" ? "#30233a" : customization.atmosphere === "suhoor" ? "#172a39" : "#10182b"]} />
      <fog attach="fog" args={[customization.atmosphere === "sunset" ? "#30233a" : customization.atmosphere === "suhoor" ? "#172a39" : "#10182b", 11, 22]} />
      <ContextLossHandler onFallback={onFallback} />
      <Suspense fallback={<LoadingPoster locale={locale} />}>
        <SceneContents onSelect={(slotId) => { if (!dragged.current) { setPinnedSlot(slotId); onOrnamentClick(slotId); } }} onHover={setHoveredSlot} hoveredSlot={hoveredSlot ?? pinnedSlot} ornamentNames={ornamentNames} onPointer={handlePointer} fullCapacity={fullCapacity} controls={controls} ornaments={ornaments} customization={customization} />
      </Suspense>
    </Canvas>
  </div></SceneErrorBoundary>;
}
