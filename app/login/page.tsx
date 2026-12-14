"use client";

import dynamic from "next/dynamic";
import Image from "next/image";
import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  motion,
  useMotionValue,
  useReducedMotion,
  useSpring,
} from "framer-motion";
import {
  ArrowRight,
  Eye,
  EyeOff,
  LockKeyhole,
  Mail,
  ShieldCheck,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import ThemeToggle from "@/components/ThemeToggle";
import LoginCometCursor from "@/components/LoginCometCursor";

const LoginVisual = dynamic(() => import("@/components/LoginVisual"), {
  ssr: false,
  loading: () => (
    <div className="relative h-full min-h-[320px] w-full">
      <div className="absolute left-1/2 top-1/2 h-52 w-52 -translate-x-1/2 -translate-y-1/2 rounded-full border border-white/10 bg-[radial-gradient(circle_at_35%_28%,rgba(255,255,255,.5),rgba(91,196,255,.18)_24%,rgba(74,55,180,.22)_62%,rgba(6,17,53,.1)_72%)] blur-[1px]" />
    </div>
  ),
});

type Ripple = {
  id: number;
  x: number;
  y: number;
};

const LOGIN_STARS = [
  [5, 11], [12, 72], [18, 38], [24, 91], [29, 19], [34, 57],
  [39, 82], [44, 27], [49, 66], [54, 9], [59, 43], [64, 87],
  [69, 24], [74, 61], [79, 14], [84, 78], [89, 36], [95, 55],
  [8, 48], [16, 86], [27, 47], [36, 7], [47, 94], [57, 30],
  [67, 72], [77, 89], [87, 9], [92, 95], [3, 92], [51, 52],
] as const;

export default function LoginPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [ripples, setRipples] = useState<Ripple[]>([]);
  const [shakeKey, setShakeKey] = useState(0);
  const router = useRouter();
  const shouldReduceMotion = useReducedMotion();

  const buttonX = useMotionValue(0);
  const buttonY = useMotionValue(0);
  const springX = useSpring(buttonX, { stiffness: 260, damping: 18 });
  const springY = useSpring(buttonY, { stiffness: 260, damping: 18 });

  async function submitLogin(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setLoading(true);

    const supabase = createClient();
    const { data: signInData, error: signInError } =
      await supabase.auth.signInWithPassword({ email, password });

    if (signInError || !signInData.user) {
      setLoading(false);
      setError("Email atau password salah. Silakan coba lagi.");
      setShakeKey((key) => key + 1);
      return;
    }

    const { data: profile } = await supabase
      .from("profiles")
      .select("role")
      .eq("id", signInData.user.id)
      .single();

    setLoading(false);
    setSuccess(true);

    window.setTimeout(
      () => {
        router.push(
          profile?.role === "admin_biro"
            ? "/admin/dashboard"
            : "/fakultas/dashboard",
        );
        router.refresh();
      },
      shouldReduceMotion ? 100 : 650,
    );
  }

  function handleButtonMove(event: React.MouseEvent<HTMLButtonElement>) {
    if (shouldReduceMotion) return;
    const rect = event.currentTarget.getBoundingClientRect();
    buttonX.set((event.clientX - rect.left - rect.width / 2) * 0.08);
    buttonY.set((event.clientY - rect.top - rect.height / 2) * 0.12);
  }

  function resetButtonPosition() {
    buttonX.set(0);
    buttonY.set(0);
  }

  function handleButtonClick(event: React.MouseEvent<HTMLButtonElement>) {
    const rect = event.currentTarget.getBoundingClientRect();
    const rippleId = Date.now();
    setRipples((current) => [
      ...current,
      {
        id: rippleId,
        x: event.clientX - rect.left,
        y: event.clientY - rect.top,
      },
    ]);
    window.setTimeout(() => {
      setRipples((current) =>
        current.filter((ripple) => ripple.id !== rippleId),
      );
    }, 650);
  }

  const fieldMotion = shouldReduceMotion
    ? {}
    : {
        initial: { opacity: 0, y: 18 },
        animate: { opacity: 1, y: 0 },
      };

  return (
    <main className="relative isolate min-h-screen overflow-hidden bg-[#eef7f1] text-[#173229]">
      <div className="absolute right-5 top-5 z-30 sm:right-8 sm:top-8">
        <ThemeToggle />
      </div>
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_12%_12%,rgba(180,220,196,.50),transparent_28%),radial-gradient(circle_at_42%_82%,rgba(210,232,190,.34),transparent_32%),linear-gradient(135deg,#edf6f0_0%,#f8fbf9_48%,#edf5f0_100%)]" />
      <div className="login-starfield" aria-hidden="true">
        {LOGIN_STARS.map(([x, y], index) => (
          <span
            key={`${x}-${y}`}
            className="login-star"
            style={{
              left: `${x}%`,
              top: `${y}%`,
              animationDelay: `${(index % 7) * -0.8}s`,
              animationDuration: `${4 + (index % 5)}s`,
            }}
          />
        ))}
      </div>
      <LoginCometCursor />
      <motion.div
        aria-hidden="true"
        animate={
          shouldReduceMotion
            ? undefined
            : { x: [0, 18, 0], y: [0, -12, 0], scale: [1, 1.04, 1] }
        }
        transition={{ duration: 16, repeat: Infinity, ease: "easeInOut" }}
        className="absolute -left-36 top-[-18%] h-[440px] w-[440px] rounded-full border border-blue-300/5 bg-blue-500/[0.04] blur-2xl"
      />
      <motion.div
        aria-hidden="true"
        animate={
          shouldReduceMotion ? undefined : { x: [0, -24, 0], y: [0, 16, 0] }
        }
        transition={{ duration: 19, repeat: Infinity, ease: "easeInOut" }}
        className="absolute -bottom-52 -right-32 h-[520px] w-[520px] rounded-full border border-violet-300/5 bg-violet-500/[0.05] blur-3xl"
      />

      <div className="relative mx-auto grid min-h-screen w-full max-w-[1440px] lg:grid-cols-[1fr_1.08fr]">
        <section className="relative z-10 flex min-h-screen items-center px-5 py-8 sm:px-10 lg:px-[clamp(3rem,7vw,7rem)]">
          <motion.div
            initial={shouldReduceMotion ? undefined : { opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
            className="mx-auto w-full max-w-[460px]"
          >
            <motion.div
              {...fieldMotion}
              transition={{ delay: 0.08, duration: 0.55 }}
              className="mb-8 flex items-center gap-3"
            >
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl border border-[#cfe1d5] bg-white/70 p-2 shadow-[0_12px_35px_rgba(35,87,60,.12)] backdrop-blur-xl">
                <Image
                  src="/logo uin.svg"
                  alt="Logo UIN Ar-Raniry"
                  width={32}
                  height={32}
                  className="h-8 w-8 object-contain"
                />
              </div>
              <div>
                <p className="text-[15px] font-bold tracking-tight text-[#173229]">
                  E-Kinerja
                </p>
                <p className="mt-0.5 text-[10px] font-medium uppercase tracking-[0.2em] text-[#6d8879]">
                  UIN Ar-Raniry
                </p>
              </div>
            </motion.div>

            <motion.div
              {...fieldMotion}
              transition={{ delay: 0.16, duration: 0.55 }}
              className="mb-8"
            >
              <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-[#bcd6c5] bg-[#dfeee5] px-3 py-1.5 text-[11px] font-semibold uppercase tracking-[0.16em] text-[#4d735e]">
                <ShieldCheck className="h-3.5 w-3.5" />
                Portal resmi
              </div>
              <h1 className="text-[clamp(2.25rem,5vw,3.75rem)] font-semibold leading-[1.02] tracking-[-0.045em] text-[#173229]">
                Masuk ke
                <span className="block bg-gradient-to-r from-[#16875a] via-[#3aa0a2] to-[#7669a8] bg-clip-text text-transparent">
                  workspace Anda
                </span>
              </h1>
              <p className="mt-4 max-w-md text-sm leading-6 text-[#668075]">
                Gunakan akun unit kerja untuk mengelola indikator dan capaian
                kinerja.
              </p>
            </motion.div>

            <motion.form
              key={shakeKey}
              onSubmit={submitLogin}
              animate={
                error && !shouldReduceMotion
                  ? { x: [0, -5, 5, -3, 3, 0] }
                  : { x: 0 }
              }
              transition={{ duration: 0.38 }}
              className="space-y-5"
            >
              <motion.div
                {...fieldMotion}
                transition={{ delay: 0.24, duration: 0.55 }}
              >
                <label
                  htmlFor="email"
                  className="mb-2 block text-sm font-medium text-[#415e50]"
                >
                  Email
                </label>
                <div className="group relative">
                  <Mail
                    aria-hidden="true"
                    className="absolute left-4 top-1/2 h-4.5 w-4.5 -translate-y-1/2 text-[#81988b] transition-all duration-200 group-focus-within:-translate-y-[60%] group-focus-within:scale-110 group-focus-within:text-[#19845a]"
                  />
                  <input
                    id="email"
                    type="email"
                    value={email}
                    onChange={(event) => setEmail(event.target.value)}
                    required
                    autoComplete="email"
                    placeholder="kodeunit@gmail.com"
                    className="h-14 w-full rounded-2xl border border-[#ccddd2] bg-white/70 pl-12 pr-4 text-sm text-[#173229] shadow-[0_8px_24px_rgba(55,103,75,.06),inset_0_1px_0_rgba(255,255,255,.75)] backdrop-blur-xl transition-all duration-300 placeholder:text-[#98aa9f] focus:border-[#75ad8e] focus:bg-white focus:outline-none focus:ring-4 focus:ring-[#76ba9560]"
                  />
                </div>
              </motion.div>

              <motion.div
                {...fieldMotion}
                transition={{ delay: 0.32, duration: 0.55 }}
              >
                <label
                  htmlFor="password"
                  className="mb-2 block text-sm font-medium text-[#415e50]"
                >
                  Password
                </label>
                <div className="group relative">
                  <LockKeyhole
                    aria-hidden="true"
                    className="absolute left-4 top-1/2 h-4.5 w-4.5 -translate-y-1/2 text-[#81988b] transition-all duration-200 group-focus-within:-translate-y-[60%] group-focus-within:scale-110 group-focus-within:text-[#19845a]"
                  />
                  <input
                    id="password"
                    type={showPassword ? "text" : "password"}
                    value={password}
                    onChange={(event) => setPassword(event.target.value)}
                    required
                    autoComplete="current-password"
                    placeholder="Masukkan password"
                    className="h-14 w-full rounded-2xl border border-[#ccddd2] bg-white/70 pl-12 pr-12 text-sm text-[#173229] shadow-[0_8px_24px_rgba(55,103,75,.06),inset_0_1px_0_rgba(255,255,255,.75)] backdrop-blur-xl transition-all duration-300 placeholder:text-[#98aa9f] focus:border-[#75ad8e] focus:bg-white focus:outline-none focus:ring-4 focus:ring-[#76ba9560]"
                  />
                  <button
                    type="button"
                    aria-label={
                      showPassword
                        ? "Sembunyikan password"
                        : "Tampilkan password"
                    }
                    onClick={() => setShowPassword((visible) => !visible)}
                    className="absolute right-3 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-xl text-[#81988b] transition hover:bg-[#e7f0ea] hover:text-[#19845a]"
                  >
                    <motion.span
                      key={showPassword ? "hidden" : "shown"}
                      initial={
                        shouldReduceMotion
                          ? undefined
                          : { opacity: 0, scale: 0.7, rotate: -20 }
                      }
                      animate={{ opacity: 1, scale: 1, rotate: 0 }}
                    >
                      {showPassword ? (
                        <EyeOff className="h-[18px] w-[18px]" />
                      ) : (
                        <Eye className="h-[18px] w-[18px]" />
                      )}
                    </motion.span>
                  </button>
                </div>
              </motion.div>

              {error && (
                <motion.div
                  initial={{ opacity: 0, y: -4 }}
                  animate={{ opacity: 1, y: 0 }}
                  role="alert"
                  className="rounded-xl border border-red-400/20 bg-red-400/[0.08] px-4 py-3 text-sm text-red-200"
                >
                  {error}
                </motion.div>
              )}

              <motion.div
                {...fieldMotion}
                transition={{ delay: 0.4, duration: 0.55 }}
              >
                <motion.button
                  type="submit"
                  disabled={loading || success}
                  onMouseMove={handleButtonMove}
                  onMouseLeave={resetButtonPosition}
                  onClick={handleButtonClick}
                  style={{ x: springX, y: springY }}
                  whileHover={
                    shouldReduceMotion ? undefined : { scale: 1.015, y: -2 }
                  }
                  whileTap={
                    shouldReduceMotion ? undefined : { scale: 0.985, y: 1 }
                  }
                  className="group relative h-14 w-full overflow-hidden rounded-2xl border border-cyan-200/20 bg-gradient-to-r from-[#174b92] via-[#315eb5] to-[#6750ba] px-5 text-sm font-bold text-white shadow-[0_16px_40px_rgba(54,91,190,.28),inset_0_1px_0_rgba(255,255,255,.20)] disabled:cursor-not-allowed"
                >
                  {ripples.map((ripple) => (
                    <motion.span
                      key={ripple.id}
                      initial={{
                        width: 12,
                        height: 12,
                        opacity: 0.35,
                        scale: 1,
                      }}
                      animate={{
                        width: 260,
                        height: 260,
                        opacity: 0,
                        scale: 1,
                      }}
                      transition={{ duration: 0.62, ease: "easeOut" }}
                      className="pointer-events-none absolute -translate-x-1/2 -translate-y-1/2 rounded-full bg-white"
                      style={{ left: ripple.x, top: ripple.y }}
                    />
                  ))}
                  <span className="relative z-10 flex items-center justify-center gap-2">
                    {success ? (
                      <>
                        <motion.span
                          initial={{ scale: 0, rotate: -30 }}
                          animate={{ scale: 1, rotate: 0 }}
                          className="flex h-6 w-6 items-center justify-center rounded-full bg-white/15"
                        >
                          <svg
                            viewBox="0 0 20 20"
                            className="h-4 w-4"
                            fill="none"
                            aria-hidden="true"
                          >
                            <motion.path
                              d="m4 10 4 4 8-8"
                              stroke="currentColor"
                              strokeWidth="2"
                              strokeLinecap="round"
                              strokeLinejoin="round"
                              initial={{
                                pathLength: shouldReduceMotion ? 1 : 0,
                              }}
                              animate={{ pathLength: 1 }}
                              transition={{ duration: 0.4, ease: "easeOut" }}
                            />
                          </svg>
                        </motion.span>
                        Berhasil login
                      </>
                    ) : loading ? (
                      <>
                        <span className="flex items-center gap-1">
                          {[0, 1, 2].map((dot) => (
                            <motion.span
                              key={dot}
                              animate={
                                shouldReduceMotion
                                  ? undefined
                                  : { y: [0, -5, 0], opacity: [0.45, 1, 0.45] }
                              }
                              transition={{
                                duration: 0.8,
                                repeat: Infinity,
                                delay: dot * 0.13,
                              }}
                              className="h-1.5 w-1.5 rounded-full bg-white"
                            />
                          ))}
                        </span>
                        Memproses masuk
                      </>
                    ) : (
                      <>
                        Masuk ke dashboard
                        <ArrowRight className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-1" />
                      </>
                    )}
                  </span>
                </motion.button>
              </motion.div>
            </motion.form>

            <motion.p
              {...fieldMotion}
              transition={{ delay: 0.48, duration: 0.55 }}
              className="mt-8 text-center text-[11px] text-[#81988b]"
            >
              Sistem e-Kinerja UIN Ar-Raniry Banda Aceh
            </motion.p>
          </motion.div>
        </section>

        <motion.section
          initial={shouldReduceMotion ? undefined : { opacity: 0, x: 40 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 1, delay: 0.12, ease: [0.22, 1, 0.36, 1] }}
          className="relative hidden min-h-screen items-center overflow-hidden bg-[#dfeee5] text-[#173229] lg:flex"
          aria-label="Visualisasi 3D E-Kinerja"
        >
          <div className="absolute left-8 top-1/2 h-[72%] w-px -translate-y-1/2 bg-gradient-to-b from-transparent via-white/[0.12] to-transparent" />
          <div className="absolute left-7 top-[17%] h-2 w-2 rounded-full bg-cyan-300/70 shadow-[0_0_18px_rgba(103,232,249,.8)]" />
          <LoginVisual />
          <div className="absolute bottom-10 left-10 right-10 flex items-end justify-between">
            <div>
              <p className="text-[10px] font-semibold uppercase tracking-[0.24em] text-[#668075]">
                Performance intelligence
              </p>
              <p className="mt-2 max-w-xs text-sm leading-6 text-[#668075]">
                Capaian, analisis, dan laporan dalam satu ekosistem.
              </p>
            </div>
            <div className="flex items-center gap-2 rounded-full border border-[#c3d7ca] bg-white/55 px-3 py-2 text-[10px] text-[#668075] backdrop-blur-xl">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 shadow-[0_0_10px_rgba(52,211,153,.8)]" />
              Sistem aktif
            </div>
          </div>
        </motion.section>
      </div>

      {success && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="absolute inset-0 z-50 flex items-center justify-center bg-[#eef7f1]/70 backdrop-blur-md"
        >
          <div className="flex flex-col items-center gap-5">
            <motion.div
              initial={shouldReduceMotion ? undefined : { scale: 0.86, y: 10 }}
              animate={{ scale: 1, y: 0 }}
              className="flex h-20 w-20 items-center justify-center rounded-full border border-[#a9cfb5] bg-gradient-to-br from-white/90 to-[#dcefe2] shadow-[0_0_70px_rgba(91,163,115,.28)]"
            >
              <svg
                viewBox="0 0 40 40"
                className="h-10 w-10 text-[#238553]"
                fill="none"
                aria-hidden="true"
              >
                <motion.path
                  d="m9 20 7 7 15-15"
                  stroke="currentColor"
                  strokeWidth="3"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  initial={{ pathLength: shouldReduceMotion ? 1 : 0 }}
                  animate={{ pathLength: 1 }}
                  transition={{ duration: 0.55, delay: 0.12, ease: "easeOut" }}
                />
              </svg>
            </motion.div>
            <motion.p
              initial={shouldReduceMotion ? undefined : { opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.2, duration: 0.35 }}
              className="text-lg font-semibold tracking-wide text-[#28583b]"
            >
              Berhasil login
            </motion.p>
          </div>
        </motion.div>
      )}
    </main>
  );
}
