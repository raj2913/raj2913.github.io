"use client";

import { Suspense, useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { MeshReflectorMaterial, SpotLight, useTexture } from "@react-three/drei";
import { Bloom, EffectComposer, Vignette } from "@react-three/postprocessing";
import { arena, SHOTS, shotForScroll, type V3 } from "./rig";
import { circuitTexture, FLOOR, linesTexture, woodTexture } from "./textures";

// Night game: one arena that the whole page scrolls through. The camera moves between a shot per section,
// the court markings rewire into circuit traces, and the ball becomes a voice orb in the voice lab.

const ORANGE = new THREE.Color("#ff5a1f");
const SIGNAL = new THREE.Color("#7cc8ff");
const WARM = new THREE.Color("#fff1e0");
const BASKET_X = 14 - 1.575;

const tmp = new THREE.Vector3();
const lerp3 = (v: THREE.Vector3, to: V3, k: number) => v.lerp(tmp.set(to[0], to[1], to[2]), k);

// Moves the camera and eases every live value toward the shot for the current scroll position.
function Director() {
  const look = useRef(new THREE.Vector3(...SHOTS.top.look));
  const cam = useRef(new THREE.Vector3(...SHOTS.top.cam));
  useFrame(({ camera, clock, size }, dt) => {
    const s = shotForScroll();
    const k = 1 - Math.pow(0.004, dt);
    const live = arena.live;
    lerp3(cam.current, s.cam, k);
    // Shots are framed for wide screens with the ball off to one side; on a portrait screen, aim nearer the ball.
    const aim = size.width < size.height ? 0.7 : 0;
    lerp3(look.current, [s.look[0] + (s.ball[0] - s.look[0]) * aim, s.look[1], s.look[2] + (s.ball[2] - s.look[2]) * aim], k);
    for (const key of ["ballSize", "lines", "circuit", "orb", "floor"] as const) live[key] += (s[key] - live[key]) * k;
    live.ball = s.ball;
    live.hue = s.hue;
    // A slow handheld drift and a little pointer parallax, so the shot is never frozen.
    const t = clock.elapsedTime;
    camera.position.set(
      cam.current.x + Math.sin(t * 0.13) * 0.12 + arena.pointer.x * 0.35,
      cam.current.y + Math.sin(t * 0.17) * 0.06 + arena.pointer.y * 0.18,
      cam.current.z,
    );
    camera.lookAt(look.current);
  });
  return null;
}

function Floor({ rich }: { rich: boolean }) {
  const wood = useMemo(() => woodTexture(), []);
  const mat = useRef<THREE.MeshStandardMaterial>(null);
  useFrame(() => {
    if (mat.current) mat.current.color.setScalar(0.25 + 0.75 * arena.live.floor);
  });
  return (
    <group>
      <mesh rotation-x={-Math.PI / 2} receiveShadow>
        <planeGeometry args={[FLOOR.w, FLOOR.h]} />
        {rich ? (
          <MeshReflectorMaterial
            ref={mat as never}
            map={wood}
            blur={[400, 120]}
            resolution={1024}
            mixBlur={1}
            mixStrength={1.4}
            mixContrast={1}
            roughness={0.62}
            metalness={0.1}
            depthScale={0.6}
            minDepthThreshold={0.4}
            maxDepthThreshold={1.3}
            mirror={0.6}
          />
        ) : (
          <meshStandardMaterial ref={mat} map={wood} roughness={0.5} metalness={0.05} />
        )}
      </mesh>
      {/* The arena floor beyond the court. */}
      <mesh rotation-x={-Math.PI / 2} position-y={-0.01}>
        <planeGeometry args={[120, 120]} />
        <meshStandardMaterial color="#060506" roughness={0.9} />
      </mesh>
    </group>
  );
}

const linesVert = /* glsl */ `
  varying vec2 vUv;
  void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`;
const linesFrag = /* glsl */ `
  uniform sampler2D uCourt; uniform sampler2D uCircuit;
  uniform float uMorph; uniform float uLit; uniform float uTime; uniform vec3 uHot;
  varying vec2 vUv;
  float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  float noise(vec2 p) {
    vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
    return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
  }
  void main() {
    float court = texture2D(uCourt, vUv).r;
    float circuit = texture2D(uCircuit, vUv).r;
    // Dissolve from one drawing to the other, with a hot edge where it's rewiring.
    float n = noise(vUv * vec2(18.0, 10.0)) * 0.7 + noise(vUv * 60.0) * 0.3;
    float edge = uMorph * 1.25 - 0.12;
    float m = smoothstep(edge - 0.08, edge, n);
    float burn = (1.0 - abs(n - edge) / 0.08) * step(0.001, uMorph) * step(uMorph, 0.999);
    float a = mix(circuit, court, m);
    // Signal pulses running along the circuit.
    float pulse = pow(fract(vUv.x * 3.0 + vUv.y * 2.0 - uTime * 0.25), 18.0) + pow(fract(-vUv.x * 2.0 + vUv.y * 3.0 - uTime * 0.18), 18.0);
    vec3 cold = vec3(0.95, 0.93, 0.9);
    vec3 col = mix(uHot * 1.6, cold, m) * (0.55 + 0.45 * uLit);
    col += uHot * pulse * circuit * (1.0 - m) * 4.0;
    col += uHot * max(burn, 0.0) * 3.0 * max(court, circuit);
    gl_FragColor = vec4(col, a * (0.25 + 0.75 * uLit));
  }`;

function Lines() {
  const uniforms = useMemo(
    () => ({
      uCourt: { value: linesTexture() },
      uCircuit: { value: circuitTexture() },
      uMorph: { value: 0 },
      uLit: { value: 0.4 },
      uTime: { value: 0 },
      uHot: { value: ORANGE.clone() },
    }),
    [],
  );
  const mat = useRef<THREE.ShaderMaterial>(null);
  useFrame((_, dt) => {
    const u = mat.current!.uniforms;
    u.uTime.value += dt;
    u.uMorph.value = arena.live.circuit;
    u.uLit.value = arena.live.lines;
    u.uHot.value.lerp(arena.live.hue === "signal" ? SIGNAL : ORANGE, 0.04);
  });
  return (
    <mesh rotation-x={-Math.PI / 2} position-y={0.004}>
      <planeGeometry args={[FLOOR.w, FLOOR.h]} />
      <shaderMaterial ref={mat} vertexShader={linesVert} fragmentShader={linesFrag} uniforms={uniforms} transparent depthWrite={false} toneMapped={false} />
    </mesh>
  );
}

function Hoop({ side }: { side: 1 | -1 }) {
  const x = side * BASKET_X;
  return (
    <group position={[x, 0, 0]}>
      {/* Stanchion */}
      <mesh position={[side * 2.7, 1.5, 0]} castShadow>
        <boxGeometry args={[0.5, 3, 0.5]} />
        <meshStandardMaterial color="#141416" roughness={0.6} metalness={0.4} />
      </mesh>
      <mesh position={[side * 1.95, 3.2, 0]}>
        <boxGeometry args={[1.6, 0.12, 0.16]} />
        <meshStandardMaterial color="#141416" roughness={0.6} metalness={0.4} />
      </mesh>
      {/* Backboard: glass with a lit border and a target square */}
      <mesh position={[side * 1.2, 3.45, 0]}>
        <boxGeometry args={[0.04, 1.05, 1.8]} />
        <meshPhysicalMaterial color="#9fb6c8" transparent opacity={0.16} roughness={0.05} metalness={0.1} />
      </mesh>
      {[
        [3.97, 1.8, 0.04],
        [2.93, 1.8, 0.04],
      ].map(([y, w, h], i) => (
        <mesh key={i} position={[side * 1.18, y, 0]}>
          <boxGeometry args={[0.02, h, w]} />
          <meshBasicMaterial color="#f4f2ed" toneMapped={false} />
        </mesh>
      ))}
      {[0.9, -0.9].map((z) => (
        <mesh key={z} position={[side * 1.18, 3.45, z]}>
          <boxGeometry args={[0.02, 1.05, 0.04]} />
          <meshBasicMaterial color="#f4f2ed" toneMapped={false} />
        </mesh>
      ))}
      {/* Rim and net */}
      <mesh position={[0, 3.05, 0]} rotation-x={Math.PI / 2}>
        <torusGeometry args={[0.23, 0.016, 12, 48]} />
        <meshStandardMaterial color="#ff5a1f" emissive="#ff5a1f" emissiveIntensity={1.4} toneMapped={false} />
      </mesh>
      <mesh position={[0, 2.82, 0]}>
        <cylinderGeometry args={[0.23, 0.14, 0.45, 16, 4, true]} />
        <meshBasicMaterial color="#f4f2ed" wireframe transparent opacity={0.55} />
      </mesh>
    </group>
  );
}

const orbVert = /* glsl */ `
  uniform float uTime; uniform float uAmp;
  varying vec3 vN; varying vec3 vView; varying float vD;
  // 3D value noise
  float h(vec3 p) { return fract(sin(dot(p, vec3(127.1, 311.7, 74.7))) * 43758.5453); }
  float n3(vec3 p) {
    vec3 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
    return mix(mix(mix(h(i), h(i + vec3(1,0,0)), f.x), mix(h(i + vec3(0,1,0)), h(i + vec3(1,1,0)), f.x), f.y),
               mix(mix(h(i + vec3(0,0,1)), h(i + vec3(1,0,1)), f.x), mix(h(i + vec3(0,1,1)), h(i + vec3(1,1,1)), f.x), f.y), f.z);
  }
  void main() {
    vec3 p = position;
    float d = n3(p * 2.2 + uTime * 0.6) * 0.65 + n3(p * 5.0 - uTime * 1.1) * 0.35;
    vD = d;
    p += normal * (d - 0.5) * uAmp;
    vec4 mv = modelViewMatrix * vec4(p, 1.0);
    vN = normalize(normalMatrix * normal);
    vView = normalize(-mv.xyz);
    gl_Position = projectionMatrix * mv;
  }`;
const orbFrag = /* glsl */ `
  uniform vec3 uA; uniform vec3 uB; uniform float uAlpha; uniform float uLevel;
  varying vec3 vN; varying vec3 vView; varying float vD;
  void main() {
    // Clamped: a dot product a hair over 1 would make pow() return NaN, and bloom smears NaN across the frame.
    float f = pow(clamp(1.0 - dot(vN, vView), 0.0, 1.0), 2.2);
    vec3 col = mix(uB * 0.35, uA, vD) * (0.35 + 0.4 * uLevel) + uA * f * (1.4 + 2.0 * uLevel);
    gl_FragColor = vec4(col, uAlpha * (0.55 + 0.45 * f));
  }`;

// The leather ball and the voice orb share a position; one fades into the other.
function Ball({ rich }: { rich: boolean }) {
  const group = useRef<THREE.Group>(null);
  const leather = useRef<THREE.Mesh>(null);
  const [map, bumpMap] = useTexture(["/textures/ball-map.jpg", "/textures/ball-bump.jpg"], ([m]) => {
    m.colorSpace = THREE.SRGBColorSpace;
    m.anisotropy = 8;
  });
  const orbU = useMemo(
    () => ({ uTime: { value: 0 }, uAmp: { value: 0.1 }, uA: { value: SIGNAL.clone() }, uB: { value: new THREE.Color("#4f7dff") }, uAlpha: { value: 0 }, uLevel: { value: 0 } }),
    [],
  );
  const orb = useRef<THREE.ShaderMaterial>(null);
  const orbMesh = useRef<THREE.Mesh>(null);
  const pos = useRef(new THREE.Vector3(...SHOTS.top.ball));
  const level = useRef(0);
  useFrame(({ clock }, dt) => {
    const live = arena.live, t = clock.elapsedTime;
    const k = 1 - Math.pow(0.01, dt);
    level.current += (arena.voice - level.current) * Math.min(1, dt * 12);
    // Rest on the floor, or (orb) hover and breathe.
    const target = tmp.set(live.ball[0], live.ball[1], live.ball[2]);
    const onFloor = live.orb < 0.5 && live.ball[1] < 0.5;
    if (onFloor) target.y = live.ballSize + Math.abs(Math.sin(t * 2.6)) * 0.0; // resting
    else target.y += Math.sin(t * 1.3) * 0.05 * live.orb;
    // A shot from the contact section: an arc into the far hoop, through the net, and a bounce.
    const since = (performance.now() - arena.shotAt) / 1000;
    if (arena.section === "contact" && since < 2.4) {
      const rim = new THREE.Vector3(-BASKET_X, 3.05, 0);
      const from = new THREE.Vector3(...live.ball);
      if (since < 1.05) {
        const u = since / 1.05;
        target.lerpVectors(from, rim, u);
        target.y += Math.sin(u * Math.PI) * 2.2 + 0.25 * u;
      } else {
        const u = Math.min(1, (since - 1.05) / 1.35);
        target.set(-BASKET_X + u * 1.2, Math.max(0.3, 3.0 - u * u * 5.5 + (u > 0.55 ? Math.sin((u - 0.55) * 7) * 0.8 * (1 - u) : 0)), u * 0.4);
      }
      pos.current.copy(target);
    } else pos.current.lerp(target, k);
    const g = group.current!;
    g.position.copy(pos.current);
    g.scale.setScalar(live.ballSize);
    const spin = arena.section === "contact" && since < 1.2 ? 9 : 0.6 + live.orb * 0.4;
    g.rotation.x -= dt * spin;
    g.rotation.y += dt * 0.25;
    (leather.current!.material as THREE.MeshPhysicalMaterial).opacity = 1 - live.orb;
    leather.current!.visible = live.orb < 0.98;
    const u = orb.current!.uniforms;
    u.uTime.value += dt * (1 + level.current * 2);
    u.uAmp.value = 0.08 + level.current * 0.45;
    u.uAlpha.value = live.orb;
    u.uLevel.value = level.current;
    orbMesh.current!.visible = live.orb > 0.01;
  });
  return (
    <group ref={group}>
      <mesh ref={leather} castShadow>
        <sphereGeometry args={[1, rich ? 96 : 48, rich ? 96 : 48]} />
        <meshPhysicalMaterial map={map} bumpMap={bumpMap} bumpScale={1.6} roughness={0.62} sheen={0.6} sheenRoughness={0.5} sheenColor="#ffb27a" clearcoat={0.15} clearcoatRoughness={0.6} transparent />
      </mesh>
      <mesh ref={orbMesh} scale={1.04} visible={false}>
        <sphereGeometry args={[1, 128, 128]} />
        <shaderMaterial ref={orb} vertexShader={orbVert} fragmentShader={orbFrag} uniforms={orbU} transparent depthWrite={false} toneMapped={false} />
      </mesh>
      <pointLight color="#7cc8ff" intensity={0} distance={6} />
    </group>
  );
}

// Rafter spots with visible light cones, aimed at the floor.
function Rafter({ position, target, color = "#fff1dd", intensity = 60, angle = 0.42 }: { position: V3; target: V3; color?: string; intensity?: number; angle?: number }) {
  const ref = useRef<THREE.SpotLight>(null);
  const { scene } = useThree();
  useEffect(() => {
    const l = ref.current!;
    l.target.position.set(...target);
    scene.add(l.target);
    return () => void scene.remove(l.target);
  }, [scene, target]);
  return (
    <SpotLight
      ref={ref}
      position={position}
      color={color}
      intensity={intensity}
      angle={angle}
      penumbra={0.6}
      distance={30}
      attenuation={14}
      anglePower={5}
      opacity={0.35}
      decay={1.2}
    />
  );
}

// The key light follows the ball, so it's always the brightest thing on the floor.
function KeyLight() {
  const ref = useRef<THREE.SpotLight>(null);
  const { scene } = useThree();
  useEffect(() => {
    scene.add(ref.current!.target);
  }, [scene]);
  useFrame(() => {
    const l = ref.current!, b = arena.live.ball;
    l.position.set(b[0] + 1.5, 9, b[2] + 2.5);
    l.target.position.set(b[0], 0, b[2]);
    l.color.lerp(arena.live.hue === "signal" ? SIGNAL : WARM, 0.03);
  });
  return <spotLight ref={ref} intensity={260} angle={0.32} penumbra={0.8} distance={24} decay={1.4} castShadow shadow-mapSize={[1024, 1024]} shadow-bias={-0.0004} />;
}

const dustVert = /* glsl */ `
  uniform float uTime; uniform float uPR;
  attribute float aRand;
  varying float vA;
  void main() {
    vec3 p = position;
    p.y = mod(p.y + uTime * (0.05 + aRand * 0.08), 9.0);
    p.x += sin(uTime * 0.2 + aRand * 20.0) * 0.4;
    vec4 mv = modelViewMatrix * vec4(p, 1.0);
    gl_Position = projectionMatrix * mv;
    gl_PointSize = (1.0 + aRand * 2.0) * uPR * (6.0 / -mv.z);
    vA = 0.25 + aRand * 0.5;
  }`;
const dustFrag = /* glsl */ `
  varying float vA;
  void main() { float d = length(gl_PointCoord - 0.5); gl_FragColor = vec4(1.0, 0.86, 0.7, smoothstep(0.5, 0.0, d) * vA); }`;

function Dust({ count }: { count: number }) {
  const [geom, uniforms] = useMemo(() => {
    let seed = 3;
    const r = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
    const pos = new Float32Array(count * 3), rnd = new Float32Array(count);
    for (let i = 0; i < count; i++) {
      pos[i * 3] = (r() - 0.5) * 32;
      pos[i * 3 + 1] = r() * 9;
      pos[i * 3 + 2] = (r() - 0.5) * 20;
      rnd[i] = r();
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    g.setAttribute("aRand", new THREE.BufferAttribute(rnd, 1));
    return [g, { uTime: { value: 0 }, uPR: { value: Math.min(window.devicePixelRatio, 2) } }];
  }, [count]);
  const mat = useRef<THREE.ShaderMaterial>(null);
  useFrame((_, dt) => void (mat.current!.uniforms.uTime.value += dt));
  return (
    <points geometry={geom}>
      <shaderMaterial ref={mat} vertexShader={dustVert} fragmentShader={dustFrag} uniforms={uniforms} transparent depthWrite={false} blending={THREE.AdditiveBlending} />
    </points>
  );
}

export default function Arena({ onReady }: { onReady: () => void }) {
  const small = window.innerWidth < 760 || matchMedia("(pointer: coarse)").matches;
  const rich = !small;
  return (
    <Canvas
      className="arena"
      shadows={rich}
      dpr={[1, rich ? 1.6 : 1.4]}
      camera={{ position: SHOTS.top.cam, fov: small ? 52 : 38, near: 0.1, far: 120 }}
      gl={{ antialias: !rich, powerPreference: "high-performance", toneMapping: THREE.ACESFilmicToneMapping, toneMappingExposure: 1.05 }}
      onCreated={({ scene }) => {
        scene.background = new THREE.Color("#050506");
        scene.fog = new THREE.FogExp2("#050506", 0.035);
      }}
      aria-hidden
    >
      <Director />
      <ambientLight intensity={0.12} />
      <hemisphereLight args={["#ffe9d6", "#120a06", 0.25]} />
      <KeyLight />
      <Rafter position={[-8, 11, -5]} target={[-9, 0, 0]} />
      <Rafter position={[8, 11, -5]} target={[9, 0, 0]} />
      <Rafter position={[0, 12, -7]} target={[0, 0, -1]} color="#ffd9b8" intensity={40} angle={0.5} />
      <Suspense fallback={null}>
        <Floor rich={rich} />
        <Lines />
        <Hoop side={-1} />
        <Hoop side={1} />
        <Ball rich={rich} />
        <Ready onReady={onReady} />
      </Suspense>
      <Dust count={rich ? 1400 : 500} />
      {rich && (
        <EffectComposer multisampling={4}>
          <Bloom luminanceThreshold={0.75} luminanceSmoothing={0.2} intensity={0.85} mipmapBlur />
          <Vignette offset={0.25} darkness={0.75} />
        </EffectComposer>
      )}
    </Canvas>
  );
}

function Ready({ onReady }: { onReady: () => void }) {
  useEffect(() => {
    const r = requestAnimationFrame(() => requestAnimationFrame(onReady));
    return () => cancelAnimationFrame(r);
  }, [onReady]);
  return null;
}
