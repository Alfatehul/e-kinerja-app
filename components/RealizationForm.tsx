"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { createPortal } from "react-dom";
import { useToast } from "@/components/ToastProvider";
import LoadingSpinner from "@/components/LoadingSpinner";

type FormAction = (formData: FormData) => void | Promise<void>;

export default function RealizationForm({
  action,
  children,
  realizationCount,
  tableId,
}: {
  action: FormAction;
  children: ReactNode;
  realizationCount: number;
  tableId: string;
}) {
  const [successfulSubmissions, setSuccessfulSubmissions] = useState(0);
  const [realizationAdded, setRealizationAdded] = useState(false);
  const [waitingForAnalysis, setWaitingForAnalysis] = useState(false);
  const [deletingRealization, setDeletingRealization] = useState(false);
  const previousRealizationCount = useRef(realizationCount);
  const loadingStartedAt = useRef(0);
  const reduceMotion = useReducedMotion();
  const { success, error: showError } = useToast();
  const [tableElement, setTableElement] = useState<HTMLElement | null>(null);

  useEffect(() => {
    function handleTableLoading(event: Event) {
      const { tableId: loadingTableId, loading } = (
        event as CustomEvent<{ tableId: string; loading: boolean }>
      ).detail;
      if (loadingTableId === tableId) setDeletingRealization(loading);
    }

    window.addEventListener("realization-table-loading", handleTableLoading);
    return () =>
      window.removeEventListener(
        "realization-table-loading",
        handleTableLoading,
      );
  }, [tableId]);

  useEffect(() => {
    if (realizationCount < previousRealizationCount.current) {
      setRealizationAdded(false);
      setWaitingForAnalysis(false);
    }
    previousRealizationCount.current = realizationCount;
  }, [realizationCount]);

  useEffect(() => {
    if (successfulSubmissions === 0) return;

    const timers = { hide: 0, timeout: 0 };

    const focusAnalysis = () => {
      const target = document.getElementById("analysis-input");
      if (!target) return false;
      target.scrollIntoView({ behavior: "instant", block: "center" });
      target.focus({ preventScroll: true });
      window.clearTimeout(timers.timeout);

      const minimumLoadingTime = 600;
      const remaining =
        minimumLoadingTime - (Date.now() - loadingStartedAt.current);
      timers.hide = window.setTimeout(
        () => setWaitingForAnalysis(false),
        Math.max(0, remaining),
      );
      return true;
    };

    if (focusAnalysis()) {
      return () => window.clearTimeout(timers.hide);
    }

    const observer = new MutationObserver(() => {
      if (focusAnalysis()) {
        observer.disconnect();
      }
    });
    observer.observe(document.body, { childList: true, subtree: true });

    timers.timeout = window.setTimeout(() => {
      observer.disconnect();
      setWaitingForAnalysis(false);
      showError("Form analisis belum dapat dimuat. Silakan coba lagi.");
    }, 5000);
    return () => {
      observer.disconnect();
      window.clearTimeout(timers.hide);
      window.clearTimeout(timers.timeout);
    };
  }, [showError, successfulSubmissions]);

  async function handleSubmit(formData: FormData) {
    await action(formData);
    loadingStartedAt.current = Date.now();
    setTableElement(document.getElementById(tableId));
    setRealizationAdded(true);
    setWaitingForAnalysis(true);
    setSuccessfulSubmissions((count) => count + 1);
    success("Realisasi berhasil ditambahkan.");
  }

  return (
    <>
      <AnimatePresence initial={false}>
        {!realizationAdded && (
          <motion.form
            key="add-realization-form"
            action={handleSubmit}
            initial={reduceMotion ? false : { opacity: 1, y: 0 }}
            exit={
              reduceMotion
                ? { opacity: 0 }
                : {
                    opacity: 0,
                    y: -8,
                    height: 0,
                    paddingTop: 0,
                    paddingBottom: 0,
                  }
            }
            transition={{ duration: reduceMotion ? 0.12 : 0.28, ease: "easeOut" }}
            className="flex flex-col gap-4 overflow-hidden p-4 sm:p-5"
          >
            {children}
          </motion.form>
        )}
      </AnimatePresence>
      {((realizationAdded && waitingForAnalysis) || deletingRealization) &&
        tableElement &&
        createPortal(
        <motion.div
          key="analysis-loading"
          initial={reduceMotion ? false : { opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0 }}
          className="absolute inset-0 z-10 flex flex-col items-center justify-center gap-3 bg-white/90 text-sm font-bold text-red-600 backdrop-blur-[2px]"
          role="status"
          aria-live="polite"
        >
          <LoadingSpinner size="sm" color="current" />
          <span>
            {deletingRealization
              ? "Menghapus riwayat realisasi..."
              : "Memuat formulir analisis..."}
          </span>
        </motion.div>,
        tableElement,
      )}
    </>
  );
}
