"use client";

import { Suspense, useEffect, useRef } from "react";
import * as THREE from "three";
import { Canvas, useFrame } from "@react-three/fiber";
import { Environment, Lightformer, useTexture } from "@react-three/drei";
import { stage } from "./stage";

// A real basketball: pebbled leather and seams (procedurally generated once by scripts/bake-ball-texture.html),
// lit like it's under arena lights. Pointer-events stay on the DOM button around it.

function Ball({ spin, onReady }: { spin: React.RefObject<number>; onReady: () => void }) {
  const ref = useRef<THREE.Mesh>(null);
  const [map, bumpMap] = useTexture(["/textures/ball-map.jpg", "/textures/ball-bump.jpg"], ([m]) => {
    m.colorSpace = THREE.SRGBColorSpace;
    m.anisotropy = 8;
  });
  useEffect(() => {
    const r = requestAnimationFrame(() => requestAnimationFrame(onReady));
    return () => cancelAnimationFrame(r);
  }, [onReady]);
  const v = useRef(0.35);
  useFrame((_, dt) => {
    const m = ref.current!;
    // Spin speeds up on a shot, then settles back.
    v.current += ((spin.current ? 9 : 0.35) - v.current) * Math.min(1, dt * (spin.current ? 6 : 1.5));
    m.rotation.x -= dt * v.current;
    const e = 1 - Math.pow(0.03, dt);
    m.rotation.z += (-stage.pointer.x * 0.35 - m.rotation.z) * e;
    m.rotation.y += (stage.pointer.x * 0.5 + 0.3 - m.rotation.y) * e;
  });
  return (
    <mesh ref={ref} rotation={[0.4, 0.3, 0]}>
      <sphereGeometry args={[1, 96, 96]} />
      <meshPhysicalMaterial map={map} bumpMap={bumpMap} bumpScale={1.6} roughness={0.62} sheen={0.6} sheenRoughness={0.5} sheenColor="#ffb27a" clearcoat={0.15} clearcoatRoughness={0.6} />
    </mesh>
  );
}

export default function Ball3D({ spin, onReady }: { spin: React.RefObject<number>; onReady: () => void }) {
  return (
    <Canvas resize={{ offsetSize: true }} dpr={[1, 2]} camera={{ position: [0, 0, 3.3], fov: 40 }} gl={{ antialias: true, alpha: true }} style={{ pointerEvents: "none" }} aria-hidden>
      <ambientLight intensity={0.15} />
      <directionalLight position={[-2, 3, 3]} intensity={2.2} color="#fff1e0" />
      {/* Cool rim light from the far side of the arena. */}
      <directionalLight position={[3, 1, -2]} intensity={3} color="#9fd4ff" />
      <Suspense fallback={null}>
        <Ball spin={spin} onReady={onReady} />
      </Suspense>
      <Environment resolution={128} frames={1}>
        <Lightformer form="rect" intensity={3} position={[0, 4, 2]} scale={[8, 2, 1]} color="#fff4e6" />
        <Lightformer form="rect" intensity={1.5} position={[4, 0, -2]} rotation-y={-Math.PI / 2} scale={[6, 4, 1]} color="#7cc8ff" />
      </Environment>
    </Canvas>
  );
}
