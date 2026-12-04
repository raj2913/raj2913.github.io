"use client";

import { useMemo, useRef } from "react";
import * as THREE from "three";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { Environment, Float, Lightformer } from "@react-three/drei";
import { stage, THEMES } from "./stage";

// One persistent 3D world behind the whole page: arena dust that parts around the cursor, and a few
// polished objects (two hoop rings, a lattice, a knot) that drift to a new arrangement and colour per section.

// Objects don't float at fixed screen spots, where they'd land on copy. Each section marks the empty part of
// its layout with [data-orbit] boxes (desktop only); the objects settle into those boxes at different depths,
// and scroll away with them. With no box on screen they shrink away.
type Preset = { ox: number; oy: number; size: number; z: number };
const SOLO: Preset[] = [
  { ox: 0.12, oy: -0.02, size: 0.85, z: -2 },
  { ox: -0.3, oy: 0.3, size: 0.4, z: -3.5 },
  { ox: 0.36, oy: 0.36, size: 0.2, z: -1.2 },
  { ox: -0.3, oy: -0.32, size: 0.3, z: -3 },
];
const PAIR: Preset[] = [
  { ox: 0, oy: 0, size: 0.8, z: -2 },
  { ox: 0, oy: 0, size: 0.8, z: -2.5 },
  { ox: 0.34, oy: 0.36, size: 0.28, z: -1.2 },
  { ox: -0.34, oy: -0.34, size: 0.3, z: -3 },
];

const orbits = { section: "", els: [] as HTMLElement[] };
function orbitBoxes() {
  if (orbits.section !== stage.section) {
    orbits.section = stage.section;
    orbits.els = Array.from(document.querySelectorAll<HTMLElement>(`#${stage.section} [data-orbit]`));
  }
  return orbits.els.map((el) => el.getBoundingClientRect()).filter((r) => r.width > 0);
}

const vert = /* glsl */ `
  uniform float uTime; uniform vec2 uMouse; uniform float uScroll; uniform float uPR;
  attribute float aRand;
  varying float vRand; varying float vDepth;
  void main() {
    vec3 p = position;
    float t = uTime * 0.1;
    p.x += sin(t + p.y * 0.35 + aRand * 6.2831) * 0.7;
    p.y += cos(t * 1.3 + p.x * 0.22 + aRand * 3.0) * 0.5;
    p.z += sin(t * 0.8 + p.x * 0.15) * 0.6;
    // Scrolling lifts the dust at different rates, so depth reads.
    p.y += mod(uScroll * (0.6 + aRand * 1.2) + 8.0, 16.0) - 8.0;
    vec2 d = p.xy - uMouse;
    float f = max(0.0, 2.2 - length(d));
    p.xy += normalize(d + 0.0001) * f * f * 0.24;
    vec4 mv = modelViewMatrix * vec4(p, 1.0);
    gl_Position = projectionMatrix * mv;
    gl_PointSize = (1.1 + aRand * 2.4) * uPR * (9.0 / -mv.z);
    vRand = aRand; vDepth = clamp((-mv.z - 3.0) / 14.0, 0.0, 1.0);
  }`;
const frag = /* glsl */ `
  uniform vec3 uA; uniform vec3 uB;
  varying float vRand; varying float vDepth;
  void main() {
    float d = length(gl_PointCoord - 0.5);
    float a = smoothstep(0.5, 0.0, d);
    gl_FragColor = vec4(mix(uA, uB, vRand), a * (0.6 - vDepth * 0.45));
  }`;

// Seeded, so the field is the same on every render.
function rng(seed: number) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function Dust({ count }: { count: number }) {
  const mat = useRef<THREE.ShaderMaterial>(null);
  const { viewport } = useThree();
  const [geom, uniforms] = useMemo(() => {
    const random = rng(23);
    const pos = new Float32Array(count * 3);
    const rnd = new Float32Array(count);
    for (let i = 0; i < count; i++) {
      pos[i * 3] = (random() - 0.5) * 26;
      pos[i * 3 + 1] = (random() - 0.5) * 16;
      pos[i * 3 + 2] = -random() * 14 + 2;
      rnd[i] = random();
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    g.setAttribute("aRand", new THREE.BufferAttribute(rnd, 1));
    const t = THEMES.top;
    return [
      g,
      {
        uTime: { value: 0 },
        uMouse: { value: new THREE.Vector2(99, 99) },
        uScroll: { value: 0 },
        uPR: { value: Math.min(window.devicePixelRatio, 2) },
        uA: { value: new THREE.Color(t.a) },
        uB: { value: new THREE.Color(t.b) },
      },
    ];
  }, [count]);
  const ta = useMemo(() => new THREE.Color(), []);
  const tb = useMemo(() => new THREE.Color(), []);
  const target = useMemo(() => new THREE.Vector2(), []);
  useFrame((_, dt) => {
    const u = mat.current!.uniforms;
    const t = THEMES[stage.section];
    u.uTime.value += dt;
    u.uMouse.value.lerp(target.set((stage.pointer.x * viewport.width) / 2, (stage.pointer.y * viewport.height) / 2), 0.08);
    u.uScroll.value += ((window.scrollY / window.innerHeight) * 1.1 - u.uScroll.value) * 0.06;
    u.uA.value.lerp(ta.set(t.a), 0.03);
    u.uB.value.lerp(tb.set(t.b), 0.03);
  });
  return (
    <points geometry={geom}>
      <shaderMaterial ref={mat} vertexShader={vert} fragmentShader={frag} uniforms={uniforms} transparent depthWrite={false} blending={THREE.AdditiveBlending} />
    </points>
  );
}

function Piece({ index, children }: { index: number; children: React.ReactNode }) {
  const ref = useRef<THREE.Mesh>(null);
  const tint = useMemo(() => new THREE.Color(), []);
  const v = useMemo(() => new THREE.Vector3(), []);
  useFrame(({ camera }, dt) => {
    const m = ref.current!;
    const t = THEMES[stage.section];
    const e = 1 - Math.pow(0.03, dt); // frame-rate independent ease
    const boxes = orbitBoxes();
    let k = 0;
    if (boxes.length) {
      const box = boxes[index % boxes.length];
      const p = (boxes.length > 1 ? PAIR : SOLO)[index];
      const sx = box.left + box.width * (0.5 + p.ox), sy = box.top + box.height * (0.5 + p.oy);
      // Unproject the screen point onto the plane at this object's depth.
      v.set((sx / window.innerWidth) * 2 - 1, -(sy / window.innerHeight) * 2 + 1, 0.5).unproject(camera).sub(camera.position).normalize();
      const dist = (p.z - camera.position.z) / v.z;
      v.multiplyScalar(dist).add(camera.position);
      m.position.x += (v.x - m.position.x) * e;
      m.position.y += (v.y - m.position.y) * e;
      m.position.z += (p.z - m.position.z) * e;
      const perPx = (2 * dist * Math.tan(((camera as THREE.PerspectiveCamera).fov * Math.PI) / 360)) / window.innerHeight;
      k = (Math.min(box.width, box.height) * p.size * perPx) / 2;
    }
    m.scale.setScalar(m.scale.x + (k - m.scale.x) * e);
    m.visible = m.scale.x > 0.005;
    m.rotation.x += dt * (0.08 + index * 0.03);
    m.rotation.y += dt * (0.11 + index * 0.02);
    const mat = m.material as THREE.MeshPhysicalMaterial;
    mat.color.lerp(tint.set(index % 2 ? t.b : t.a), 0.04);
  });
  return (
    <Float speed={1.2} rotationIntensity={0.4} floatIntensity={0.25}>
      <mesh ref={ref} position={[0, 0, -12]} scale={0}>
        {children}
        <meshPhysicalMaterial
          color="#ff5a1f"
          metalness={0.75}
          roughness={0.16}
          clearcoat={1}
          clearcoatRoughness={0.08}
          iridescence={1}
          iridescenceIOR={1.45}
          iridescenceThicknessRange={[120, 680]}
          envMapIntensity={1.6}
          flatShading={index === 2}
        />
      </mesh>
    </Float>
  );
}

function Rig() {
  useFrame(({ camera }, dt) => {
    const e = 1 - Math.pow(0.02, dt);
    camera.position.x += (stage.pointer.x * 0.5 - camera.position.x) * e;
    camera.position.y += (stage.pointer.y * 0.3 - camera.position.y) * e;
    camera.lookAt(0, 0, -2);
  });
  return null;
}

function Lights() {
  const a = useRef<THREE.PointLight>(null);
  const b = useRef<THREE.PointLight>(null);
  const ca = useMemo(() => new THREE.Color(), []);
  const cb = useMemo(() => new THREE.Color(), []);
  useFrame(() => {
    const t = THEMES[stage.section];
    a.current!.color.lerp(ca.set(t.a), 0.03);
    b.current!.color.lerp(cb.set(t.b), 0.03);
  });
  return (
    <>
      <ambientLight intensity={0.25} />
      <pointLight ref={a} position={[6, 4, 4]} intensity={60} distance={30} />
      <pointLight ref={b} position={[-6, -3, 2]} intensity={40} distance={30} />
    </>
  );
}

export default function World({ still }: { still: boolean }) {
  const small = window.innerWidth < 760 || matchMedia("(pointer: coarse)").matches;
  return (
    <Canvas
      className="world"
      dpr={[1, small ? 1.5 : 1.75]}
      camera={{ position: [0, 0, 8], fov: 45 }}
      gl={{ antialias: true, alpha: true, powerPreference: "high-performance" }}
      frameloop={still ? "demand" : "always"}
      aria-hidden
    >
      <Rig />
      <Lights />
      <Dust count={small ? 1200 : 3200} />
      {!small && (
        <>
          <Piece index={0}><torusGeometry args={[1, 0.07, 24, 140]} /></Piece>
          <Piece index={1}><torusGeometry args={[1, 0.05, 20, 120]} /></Piece>
          <Piece index={2}><icosahedronGeometry args={[1, 0]} /></Piece>
          <Piece index={3}><torusKnotGeometry args={[0.62, 0.2, 160, 24]} /></Piece>
        </>
      )}
      <Environment resolution={256} frames={1}>
        <color attach="background" args={["#0a0b0d"]} />
        <Lightformer form="rect" intensity={5} position={[0, 5, -4]} scale={[14, 3, 1]} color="#fff4e6" />
        <Lightformer form="rect" intensity={4} position={[-7, 1, 2]} rotation-y={Math.PI / 2} scale={[10, 4, 1]} color="#7cc8ff" />
        <Lightformer form="rect" intensity={4} position={[7, -1, 2]} rotation-y={-Math.PI / 2} scale={[10, 4, 1]} color="#ff9a5c" />
        <Lightformer form="rect" intensity={2.5} position={[0, -6, 1]} rotation-x={-Math.PI / 2} scale={[12, 4, 1]} color="#ffc48a" />
        <Lightformer form="ring" intensity={3} position={[3, 2, 7]} scale={3} color="#ffffff" />
      </Environment>
    </Canvas>
  );
}
