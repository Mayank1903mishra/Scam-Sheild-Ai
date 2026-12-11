import { useEffect, useMemo, useRef } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import { Float, RoundedBox } from "@react-three/drei";
import * as THREE from "three";

export type Mood = "idle" | "thinking" | "alarmed" | "relieved";

type MoodSpec = {
  body: string;
  accent: string;
  eye: string;
  bounce: number;
  shake: number;
  tilt: number;
  glow: number;
};

const PALETTE = {
  dark: {
    idle: { body: "#3f5570", accent: "#d7ff64", eye: "#eaffb4" },
    thinking: { body: "#42467f", accent: "#b693ff", eye: "#e2d6ff" },
    alarmed: { body: "#632f3a", accent: "#ff725e", eye: "#ffd6cf" },
    relieved: { body: "#2d5c46", accent: "#8bf7c7", eye: "#d9fff0" },
  },
  light: {
    idle: { body: "#d5e0ec", accent: "#8fb21a", eye: "#556b00" },
    thinking: { body: "#d9d2f2", accent: "#7a55d6", eye: "#4a2f96" },
    alarmed: { body: "#f6d2ca", accent: "#d8452b", eye: "#8f2113" },
    relieved: { body: "#cdeee0", accent: "#159a6c", eye: "#0a6b49" },
  },
};

const MOOD: Record<Mood, MoodSpec> = {
  idle: { body: "#3f5570", accent: "#d7ff64", eye: "#eaffb4", bounce: 0.07, shake: 0, tilt: 0.02, glow: 1.8 },
  thinking: { body: "#42467f", accent: "#b693ff", eye: "#e2d6ff", bounce: 0.05, shake: 0, tilt: 0.16, glow: 2.2 },
  alarmed: { body: "#632f3a", accent: "#ff725e", eye: "#ffd6cf", bounce: 0.02, shake: 0.045, tilt: -0.1, glow: 3.0 },
  relieved: { body: "#2d5c46", accent: "#8bf7c7", eye: "#d9fff0", bounce: 0.15, shake: 0, tilt: 0.04, glow: 2.5 },
};

function usePointer() {
  const pointer = useRef({ x: 0, y: 0 });
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    if (!window.matchMedia("(pointer: fine)").matches) return;
    const onMove = (event: PointerEvent) => {
      pointer.current.x = (event.clientX / window.innerWidth) * 2 - 1;
      pointer.current.y = (event.clientY / window.innerHeight) * 2 - 1;
    };
    window.addEventListener("pointermove", onMove, { passive: true });
    return () => window.removeEventListener("pointermove", onMove);
  }, []);
  return pointer;
}

function ShieldGeometry() {
  return useMemo(() => {
    const shape = new THREE.Shape();
    shape.moveTo(0, 0.5);
    shape.lineTo(0.42, 0.34);
    shape.lineTo(0.42, -0.02);
    shape.quadraticCurveTo(0.42, -0.36, 0, -0.52);
    shape.quadraticCurveTo(-0.42, -0.36, -0.42, -0.02);
    shape.lineTo(-0.42, 0.34);
    shape.closePath();
    const geo = new THREE.ExtrudeGeometry(shape, {
      depth: 0.08,
      bevelEnabled: true,
      bevelSize: 0.03,
      bevelThickness: 0.03,
      bevelSegments: 2,
    });
    geo.center();
    return geo;
  }, []);
}

const COLOR = {
  body: new THREE.Color("#1b2532"),
  accent: new THREE.Color("#d7ff64"),
  eye: new THREE.Color("#e8ffab"),
};

function Buddy({ mood, light }: { mood: Mood; light: boolean }) {
  const spec = MOOD[mood];
  const tint = PALETTE[light ? "light" : "dark"][mood];
  const group = useRef<THREE.Group>(null);
  const head = useRef<THREE.Group>(null);
  const eyeL = useRef<THREE.Mesh>(null);
  const eyeR = useRef<THREE.Mesh>(null);
  const mouth = useRef<THREE.Mesh>(null);
  const armL = useRef<THREE.Mesh>(null);
  const armR = useRef<THREE.Mesh>(null);
  const halo = useRef<THREE.Mesh>(null);
  const orb = useRef<THREE.Mesh>(null);
  const glow = useRef<THREE.PointLight>(null);
  const blink = useRef({ next: 2.4, closing: 0 });
  const pointer = usePointer();
  const shield = ShieldGeometry();

  const bodyMat = useRef<THREE.MeshStandardMaterial>(null);
  const accMat = useRef<THREE.MeshStandardMaterial>(null);
  const eyeMat = useRef<THREE.MeshStandardMaterial>(null);
  const headMat = useRef<THREE.MeshStandardMaterial>(null);
  const armMat = useRef<THREE.MeshStandardMaterial>(null);
  const armMatR = useRef<THREE.MeshStandardMaterial>(null);
  const eyeMatR = useRef<THREE.MeshStandardMaterial>(null);
  const orbMat = useRef<THREE.MeshStandardMaterial>(null);
  const haloMat = useRef<THREE.MeshBasicMaterial>(null);

  const target = useRef({
    body: new THREE.Color(tint.body),
    accent: new THREE.Color(tint.accent),
    eye: new THREE.Color(tint.eye),
  });
  const current = useRef({
    body: new THREE.Color(tint.body),
    accent: new THREE.Color(tint.accent),
    eye: new THREE.Color(tint.eye),
  });

  useEffect(() => {
    target.current.body.set(tint.body);
    target.current.accent.set(tint.accent);
    target.current.eye.set(tint.eye);
  }, [tint]);

  useFrame((state, rawDelta) => {
    const delta = Math.min(rawDelta, 0.05);
    const t = state.clock.elapsedTime;
    const ease = 1 - Math.pow(0.001, delta);

    current.current.body.lerp(target.current.body, ease);
    current.current.accent.lerp(target.current.accent, ease);
    current.current.eye.lerp(target.current.eye, ease);

    if (bodyMat.current) {
      bodyMat.current.color.copy(current.current.body);
      bodyMat.current.emissive.copy(current.current.accent);
      bodyMat.current.emissiveIntensity = 0.06;
    }
    if (headMat.current) {
      headMat.current.color.copy(current.current.body);
      headMat.current.emissive.copy(current.current.accent);
      headMat.current.emissiveIntensity = 0.05;
    }
    if (armMat.current) {
      armMat.current.color.copy(current.current.body);
      armMat.current.emissive.copy(current.current.accent);
      armMat.current.emissiveIntensity = 0.04;
    }
    if (armMatR.current) {
      armMatR.current.color.copy(current.current.body);
      armMatR.current.emissive.copy(current.current.accent);
      armMatR.current.emissiveIntensity = 0.04;
    }
    if (accMat.current) {
      accMat.current.color.copy(current.current.accent);
      accMat.current.emissive.copy(current.current.accent);
      accMat.current.emissiveIntensity = 1.3;
    }
    for (const mat of [eyeMat.current, eyeMatR.current]) {
      if (!mat) continue;
      mat.color.copy(current.current.eye);
      mat.emissive.copy(current.current.eye);
    }
    if (orbMat.current) {
      orbMat.current.color.copy(current.current.accent);
      orbMat.current.emissive.copy(current.current.accent);
      orbMat.current.emissiveIntensity = spec.glow;
    }
    if (haloMat.current) {
      haloMat.current.color.copy(current.current.accent);
      haloMat.current.opacity = 0.14 + Math.sin(t * 1.8) * 0.05;
    }

    if (group.current) {
      const bob = Math.sin(t * (spec.bounce > 0.12 ? 3.6 : 1.5)) * spec.bounce;
      group.current.position.y = -0.2 + bob;
      group.current.rotation.z = Math.sin(t * 0.7) * 0.02 + spec.tilt * 0.3;
      group.current.rotation.y = THREE.MathUtils.damp(group.current.rotation.y, pointer.current.x * 0.3, 4, delta);
      group.current.position.x = spec.shake * Math.sin(t * 42);
    }
    if (head.current) {
      head.current.rotation.y = THREE.MathUtils.damp(head.current.rotation.y, pointer.current.x * 0.45, 5, delta);
      head.current.rotation.x = THREE.MathUtils.damp(head.current.rotation.x, pointer.current.y * 0.26 + spec.tilt * 0.2, 5, delta);
      head.current.rotation.z = THREE.MathUtils.damp(head.current.rotation.z, -spec.tilt * 0.5, 5, delta);
    }
    if (halo.current) halo.current.rotation.z = t * (mood === "thinking" ? 1.4 : 0.3);
    if (orb.current) orb.current.position.y = 0.72 + Math.sin(t * 2.4) * 0.04;

    // Blink, then widen on alarm / squint on relief.
    const blinking = blink.current;
    blinking.next -= delta;
    if (blinking.next <= 0 && blinking.closing <= 0) {
      blinking.closing = 0.16;
      blinking.next = 2.6 + Math.random() * 4;
    }
    let openness = 1;
    if (blinking.closing > 0) {
      blinking.closing -= delta;
      openness = Math.max(0.08, Math.abs(blinking.closing / 0.16 - 0.5) * 2);
    }
    const stretch = mood === "alarmed" ? 1.3 : mood === "relieved" ? 0.6 : 1;
    for (const eye of [eyeL.current, eyeR.current]) {
      if (eye) eye.scale.y = openness * stretch;
    }
    if (mouth.current) {
      mouth.current.rotation.z = mood === "alarmed" ? 0 : Math.PI;
      mouth.current.scale.setScalar(mood === "relieved" ? 1.25 : mood === "alarmed" ? 0.82 : 1);
    }
    const lift = mood === "relieved" ? 1.05 : mood === "alarmed" ? 0.5 : 0;
    if (armL.current) armL.current.rotation.z = 0.55 + lift + Math.sin(t * 2) * 0.05;
    if (armR.current) armR.current.rotation.z = -0.55 - lift - Math.sin(t * 2 + 1) * 0.05;
    if (glow.current) glow.current.intensity = spec.glow * 1.5;
  });

  return (
    <group ref={group} position={[0, -0.2, 0]} scale={1.02}>
      <RoundedBox args={[1.02, 0.94, 0.76]} radius={0.32} smoothness={3}>
        <meshStandardMaterial ref={bodyMat} color={COLOR.body} roughness={0.52} metalness={0.35} />
      </RoundedBox>
      <mesh geometry={shield} position={[0, 0.02, 0.42]} scale={0.5}>
        <meshStandardMaterial ref={accMat} color={COLOR.accent} emissive={COLOR.accent} emissiveIntensity={0.55} roughness={0.4} metalness={0.2} />
      </mesh>

      <mesh ref={armL} position={[-0.62, 0.05, 0.05]} rotation={[0, 0, 0.55]}>
        <capsuleGeometry args={[0.1, 0.32, 4, 10]} />
        <meshStandardMaterial ref={armMat} color={COLOR.body} roughness={0.55} metalness={0.3} />
      </mesh>
      <mesh ref={armR} position={[0.62, 0.05, 0.05]} rotation={[0, 0, -0.55]}>
        <capsuleGeometry args={[0.1, 0.32, 4, 10]} />
        <meshStandardMaterial ref={armMatR} color={COLOR.body} roughness={0.55} metalness={0.3} />
      </mesh>

      <mesh ref={halo} position={[0, 0.26, -0.58]} rotation={[0.24, 0, 0]}>
        <torusGeometry args={[0.84, 0.01, 6, 48]} />
        <meshBasicMaterial ref={haloMat} color={COLOR.accent} transparent opacity={0.18} />
      </mesh>

      <group ref={head} position={[0, 0.92, 0]}>
        <RoundedBox args={[1.14, 0.96, 0.88]} radius={0.4} smoothness={3}>
          <meshStandardMaterial ref={headMat} color={COLOR.body} roughness={0.46} metalness={0.38} />
        </RoundedBox>
        <RoundedBox args={[0.92, 0.54, 0.1]} radius={0.24} smoothness={2} position={[0, 0.02, 0.44]}>
          <meshStandardMaterial color="#05080d" roughness={0.18} metalness={0.7} />
        </RoundedBox>
        <mesh ref={eyeL} position={[-0.19, 0.04, 0.5]}>
          <sphereGeometry args={[0.082, 16, 16]} />
          <meshStandardMaterial ref={eyeMat} color={COLOR.eye} emissive={COLOR.eye} emissiveIntensity={1.7} />
        </mesh>
        <mesh ref={eyeR} position={[0.19, 0.04, 0.5]}>
          <sphereGeometry args={[0.082, 16, 16]} />
          <meshStandardMaterial ref={eyeMatR} color={COLOR.eye} emissive={COLOR.eye} emissiveIntensity={1.7} />
        </mesh>
        <mesh ref={mouth} position={[0, -0.15, 0.49]}>
          <torusGeometry args={[0.07, 0.015, 6, 18, Math.PI]} />
          <meshStandardMaterial color={COLOR.accent} emissive={COLOR.accent} emissiveIntensity={1.1} />
        </mesh>
        <mesh position={[0, 0.56, 0]}>
          <cylinderGeometry args={[0.013, 0.013, 0.2, 6]} />
          <meshStandardMaterial color={COLOR.body} roughness={0.5} metalness={0.5} />
        </mesh>
        <mesh ref={orb} position={[0, 0.7, 0]}>
          <sphereGeometry args={[0.055, 14, 14]} />
          <meshStandardMaterial ref={orbMat} color={COLOR.accent} emissive={COLOR.accent} emissiveIntensity={1.4} />
        </mesh>
      </group>

      <pointLight ref={glow} position={[0, 0.3, 1.4]} distance={6} intensity={2} color={COLOR.accent} />
    </group>
  );
}

/** Lazily imported: the only WebGL surface in the whole product. */
export default function BuddyScene({ mood, active = true, light = false }: { mood: Mood; active?: boolean; light?: boolean }) {
  return (
    <Canvas
      dpr={[1, 1.5]}
      camera={{ position: [0, 0.74, 4.5], fov: 34 }}
      gl={{ antialias: true, alpha: true, powerPreference: "high-performance", preserveDrawingBuffer: true }}
      style={{ pointerEvents: "none" }}
      frameloop={active ? "always" : "never"}
      aria-hidden="true"
    >
      <hemisphereLight intensity={light ? 1.8 : 1.3} color="#ffffff" groundColor={light ? "#c4cfdb" : "#141c26"} />
      <directionalLight position={[2.6, 4, 3]} intensity={light ? 1.8 : 2.9} />
      <directionalLight position={[-3.2, 1.6, -2]} intensity={light ? 0.9 : 1.3} color="#9fb6ff" />
      <directionalLight position={[0, -1.2, -3.2]} intensity={0.8} color="#d7ff64" />
      <Float speed={1.4} rotationIntensity={0.06} floatIntensity={0.2}>
        <Buddy mood={mood} light={light} />
      </Float>
    </Canvas>
  );
}
