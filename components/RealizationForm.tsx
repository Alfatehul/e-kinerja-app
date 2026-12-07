"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { useToast } from "@/components/ToastProvider";

type FormAction = (formData: FormData) => void | Promise<void>;

export default function RealizationForm({
  action,
  children,
  realizationCount,
}: {
  action: FormAction;
  children: ReactNode;
  realizationCount: number;
}) {
  const [successfulSubmissions, setSuccessfulSubmissions] = useState(0);
  const [realizationAdded, setRealizationAdded] = useState(false);
  const previousRealizationCount = useRef(realizationCount);
  const reduceMotion = useReducedMotion();
  const { success } = useToast();

  useEffect(() => {
    if (realizationCount < previousRealizationCount.current) {
      setRealizationAdded(false);
    }
    previousRealizationCount.current = realizationCount;
  }, [realizationCount]);

  useEffect(() => {
    if (successfulSubmissions === 0) return;

    const focusAnalysis = () => {
      const target = document.getElementById("analysis-input");
      if (!target) return false;
      target.focus();
      target.scrollIntoView({ behavior: "smooth", block: "center" });
      return true;
    };

    if (focusAnalysis()) return;

    const timer = { id: 0 };
    const observer = new MutationObserver(() => {
      if (focusAnalysis()) {
        observer.disconnect();
        window.clearTimeout(timer.id);
      }
    });
    observer.observe(document.body, { childList: true, subtree: true });

    timer.id = window.setTimeout(() => observer.disconnect(), 3000);
    return () => {
      observer.disconnect();
      window.clearTimeout(timer.id);
    };
  }, [successfulSubmissions]);

  async function handleSubmit(formData: FormData) {
    await action(formData);
    setRealizationAdded(true);
    setSuccessfulSubmissions((count) => count + 1);
    success("Realisasi berhasil ditambahkan.");
  }

  return (
    <AnimatePresence initial={false}>
      {!realizationAdded && (
        <motion.form
          key="add-realization-form"
          action={handleSubmit}
          initial={reduceMotion ? false : { opacity: 1, y: 0 }}
          exit={
            reduceMotion
              ? { opacity: 0 }
              : { opacity: 0, y: -8, height: 0, paddingTop: 0, paddingBottom: 0 }
          }
          transition={{ duration: reduceMotion ? 0.12 : 0.28, ease: "easeOut" }}
          className="flex flex-col gap-4 overflow-hidden p-4 sm:p-5"
        >
          {children}
        </motion.form>
      )}
    </AnimatePresence>
  );
}
