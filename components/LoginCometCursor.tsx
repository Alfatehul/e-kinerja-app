"use client";

import { useEffect, useRef, useState } from "react";
import { motion, useMotionValue, useReducedMotion, useSpring } from "framer-motion";
import { useTheme } from "@/components/ThemeProvider";

export default function LoginCometCursor() {
  const { theme } = useTheme();
  const prefersReducedMotion = useReducedMotion();
  const [visible, setVisible] = useState(false);
  const [tailActive, setTailActive] = useState(false);
  const idleTimer = useRef<number | null>(null);
  const x = useMotionValue(-100);
  const y = useMotionValue(-100);
  const angle = useMotionValue(0);
  const smoothX = useSpring(x, { stiffness: 420, damping: 34, mass: 0.35 });
  const smoothY = useSpring(y, { stiffness: 420, damping: 34, mass: 0.35 });
  const smoothAngle = useSpring(angle, { stiffness: 150, damping: 26, mass: 0.7 });
  const angleTarget = useRef(0);

  useEffect(() => {
    if (
      theme !== "dark" ||
      prefersReducedMotion ||
      !window.matchMedia("(pointer: fine)").matches
    ) {
      return;
    }

    let previousX: number | null = null;
    let previousY: number | null = null;

    function handlePointerMove(event: PointerEvent) {
      if (event.pointerType !== "mouse") return;
      const deltaX = previousX === null ? 0 : event.clientX - previousX;
      const deltaY = previousY === null ? 0 : event.clientY - previousY;
      const moved =
        previousX !== null &&
        previousY !== null &&
        Math.hypot(deltaX, deltaY) > 1;
      if (moved) {
        const nextAngle = (Math.atan2(deltaY, deltaX) * 180) / Math.PI;
        const shortestTurn =
          ((nextAngle - angleTarget.current + 540) % 360) - 180;
        angleTarget.current += shortestTurn;
        angle.set(angleTarget.current);
        setTailActive(true);
        if (idleTimer.current !== null) {
          window.clearTimeout(idleTimer.current);
        }
        idleTimer.current = window.setTimeout(() => {
          setTailActive(false);
          idleTimer.current = null;
        }, 180);
      }
      x.set(event.clientX);
      y.set(event.clientY);
      previousX = event.clientX;
      previousY = event.clientY;
      setVisible(true);
    }

    window.addEventListener("pointermove", handlePointerMove, { passive: true });
    return () => {
      window.removeEventListener("pointermove", handlePointerMove);
      if (idleTimer.current !== null) {
        window.clearTimeout(idleTimer.current);
        idleTimer.current = null;
      }
    };
  }, [angle, prefersReducedMotion, theme, x, y]);

  if (!visible || theme !== "dark" || prefersReducedMotion) return null;

  return (
    <motion.div
      aria-hidden="true"
      className={`login-comet${tailActive ? "" : " login-comet--idle"}`}
      style={{ x: smoothX, y: smoothY, rotate: smoothAngle }}
    >
      <span className="login-comet__tail" />
      <span className="login-comet__head" />
      <span className="login-comet__spark login-comet__spark--one" />
      <span className="login-comet__spark login-comet__spark--two" />
    </motion.div>
  );
}
