"use client";

import { Canvas, useFrame } from "@react-three/fiber";
import { Float, Sparkles, useTexture } from "@react-three/drei";
import { Suspense, useMemo, useRef, useState } from "react";
import type { Group } from "three";
import { motion } from "framer-motion";
import { useTheme } from "@/components/ThemeProvider";

function LogoEmblem({ reducedMotion }: { reducedMotion: boolean }) {
  const group = useRef<Group>(null);
  const [hovered, setHovered] = useState(false);
  const logoTexture = useTexture("/logo uin.svg");

  useFrame((state, delta) => {
    if (!group.current) return;

    const targetX = reducedMotion ? 0 : state.pointer.y * 0.18;
    const targetY = reducedMotion ? 0 : state.pointer.x * 0.28;
    const targetScale = hovered ? 0.88 : 0.8;

    group.current.rotation.x += (targetX - group.current.rotation.x) * Math.min(1, delta * 3);
    group.current.rotation.y += (targetY - group.current.rotation.y) * Math.min(1, delta * 3);
    group.current.scale.setScalar(
      group.current.scale.x + (targetScale - group.current.scale.x) * Math.min(1, delta * 5),
    );
  });

  return (
    <group
      ref={group}
      onPointerEnter={() => setHovered(true)}
      onPointerLeave={() => setHovered(false)}
    >
      <Float
        speed={reducedMotion ? 0 : 1.25}
        rotationIntensity={reducedMotion ? 0 : 0.18}
        floatIntensity={reducedMotion ? 0 : 0.45}
      >
        <mesh position={[0, 0, 0.14]} rotation={[0, 0, 0]}>
          <planeGeometry args={[3.5, 3.5]} />
          <meshBasicMaterial
            map={logoTexture}
            transparent
            alphaTest={0.08}
            toneMapped={false}
          />
        </mesh>

        <mesh position={[1.48, -1.15, 0.25]}>
          <sphereGeometry args={[0.14, 24, 24]} />
          <meshStandardMaterial
            color="#b8c9a1"
            emissive="#86af77"
            emissiveIntensity={1.8}
            roughness={0.18}
          />
        </mesh>

        <mesh position={[-1.72, 1.25, -0.15]}>
          <sphereGeometry args={[0.09, 20, 20]} />
          <meshStandardMaterial
            color="#a8d9bd"
            emissive="#62b78a"
            emissiveIntensity={1.8}
            roughness={0.2}
          />
        </mesh>
      </Float>
    </group>
  );
}

function Scene({
  reducedMotion,
  darkMode,
}: {
  reducedMotion: boolean;
  darkMode: boolean;
}) {
  return (
    <>
      <ambientLight intensity={1.1} />
      <directionalLight position={[4, 5, 5]} intensity={2.2} color="#effff4" />
      <pointLight position={[-4, -2, 3]} intensity={12} distance={10} color="#91c8a6" />
      <pointLight position={[3, 2, 2]} intensity={8} distance={8} color="#d8bf73" />
      <Suspense fallback={null}>
        <LogoEmblem reducedMotion={reducedMotion} />
      </Suspense>
      <Sparkles
        count={reducedMotion ? (darkMode ? 48 : 18) : darkMode ? 110 : 42}
        scale={[6.5, 5.5, 4]}
        size={darkMode ? 2.2 : 1.35}
        speed={reducedMotion ? 0 : darkMode ? 0.8 : 0.22}
        color={darkMode ? "#bfdbfe" : "#99caaa"}
        opacity={darkMode ? 1 : 0.72}
      />
    </>
  );
}

export default function LoginVisual() {
  const { theme } = useTheme();
  const darkMode = theme === "dark";
  const [webGlAvailable] = useState(() => {
    if (typeof document === "undefined") return true;
    try {
      const canvas = document.createElement("canvas");
      return Boolean(
        canvas.getContext("webgl2") ||
          canvas.getContext("webgl") ||
          canvas.getContext("experimental-webgl"),
      );
    } catch {
      return false;
    }
  });
  const reducedMotion = useMemo(
    () =>
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches,
    [],
  );

  return (
    <div className="relative h-full min-h-[320px] w-full">
      <div className="absolute inset-[12%] rounded-full bg-[#86b99a]/25 blur-[70px]" />
      {webGlAvailable ? (
        <div className="absolute inset-0">
          <Canvas
            dpr={[1, 1.5]}
            gl={{ alpha: true, antialias: true, powerPreference: "high-performance" }}
            camera={{ position: [0, 0, 7], fov: 38 }}
          >
            <Scene reducedMotion={reducedMotion} darkMode={darkMode} />
          </Canvas>
        </div>
      ) : (
        <motion.div
          aria-hidden="true"
          animate={reducedMotion ? undefined : { y: [0, -8, 0] }}
          transition={{ duration: 7, repeat: Infinity, ease: "easeInOut" }}
          className="absolute left-1/2 top-[53%] h-[230px] w-[230px] -translate-x-1/2 -translate-y-1/2 bg-[url('/logo%20uin.svg')] bg-contain bg-center bg-no-repeat"
        />
      )}
    </div>
  );
}
