"use client";

import { useState, type ReactNode } from "react";
import { motion, useReducedMotion } from "framer-motion";
import ConfirmSubmitButton from "@/components/ConfirmSubmitButton";
import SubmitButton from "@/components/SubmitButton";
import { useToast } from "@/components/ToastProvider";

type FormAction = (formData: FormData) => void | Promise<void>;
type SubmitAction = (formData: FormData) => void | string | Promise<void | string>;

export default function AnalysisSubmissionFlow({
  initialAnalysis,
  editable,
  submitted,
  documentAvailable,
  returnPath,
  modalId,
  saveAction,
  submitAction,
  cancelAction,
  deleteAction,
  children,
}: {
  initialAnalysis: string | null;
  editable: boolean;
  submitted: boolean;
  documentAvailable: boolean;
  returnPath?: string;
  modalId?: string;
  saveAction: FormAction;
  submitAction: SubmitAction;
  cancelAction: FormAction;
  deleteAction: FormAction;
  children: ReactNode;
}) {
  const [analysis, setAnalysis] = useState(initialAnalysis ?? "");
  const [savedAnalysis, setSavedAnalysis] = useState(initialAnalysis ?? "");
  const { success, error: showError } = useToast();
  const reduceMotion = useReducedMotion();
  const normalizedAnalysis = analysis.trim();
  const analysisSaved =
    Boolean(normalizedAnalysis) && normalizedAnalysis === savedAnalysis.trim();

  async function handleSave(formData: FormData) {
    await saveAction(formData);
    setSavedAnalysis(String(formData.get("analysis") ?? "").trim());
    success("Analisis berhasil disimpan.");
    const documentTarget = document.getElementById("document-link-target");
    documentTarget?.focus();
    documentTarget?.scrollIntoView({ behavior: "smooth", block: "center" });
  }

  async function handleDelete(formData: FormData) {
    await deleteAction(formData);
    setAnalysis("");
    setSavedAnalysis("");
    success("Analisis berhasil dihapus.");
  }

  async function handleSubmit(formData: FormData) {
    const result = await submitAction(formData);
    if (typeof result === "string") {
      showError(result);
      return;
    }

    success("Indikator berhasil di-submit.");
  }

  async function handleCancel(formData: FormData) {
    await cancelAction(formData);
    success("Submit berhasil dibatalkan.");
  }

  return (
    <>
      <motion.section
        initial={reduceMotion ? false : { opacity: 0, y: 14 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{
          duration: reduceMotion ? 0.12 : 0.38,
          ease: [0.22, 1, 0.36, 1],
        }}
        className="rounded-2xl border border-[#DCE6DF] bg-white p-4 sm:p-5"
      >
        <h3 className="mb-3 text-sm font-semibold text-[#334A3C]">Analisis</h3>
        {editable ? (
          <form action={handleSave} className="flex flex-col gap-3">
            {returnPath && (
              <input type="hidden" name="return_path" value={returnPath} />
            )}
            {modalId && (
              <input type="hidden" name="modal_id" value={modalId} />
            )}
            <textarea
              id="analysis-input"
              name="analysis"
              value={analysis}
              onChange={(event) => setAnalysis(event.target.value)}
              placeholder="Tuliskan analisis capaian indikator..."
              className="form-input min-h-28"
              required
            />
            <SubmitButton
              label="Simpan analisis"
              loadingLabel="Menyimpan..."
              variant="blue"
              className="self-start px-4 py-2.5"
            />
          </form>
        ) : (
          <p className="whitespace-pre-wrap text-sm leading-6 text-[#52645A]">
            {analysis.trim() || "Belum ada analisis."}
          </p>
        )}
        {editable && savedAnalysis.trim() && (
          <form action={handleDelete} className="mt-3">
            <ConfirmSubmitButton
              message="Analisis ini akan dihapus. Lanjutkan?"
              className="rounded-lg bg-red-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-red-700"
            >
              Hapus analisis
            </ConfirmSubmitButton>
          </form>
        )}
      </motion.section>

      {children}

      <div className="flex justify-end gap-3">
        {submitted && (
          <form action={handleCancel}>
            <SubmitButton
              label="Batalkan Submit"
              loadingLabel="Membatalkan..."
              variant="secondary"
              className="px-5 py-3"
            />
          </form>
        )}
        {editable && (
          <div className="flex flex-col items-end gap-2">
            {!documentAvailable && (
              <p className="text-xs text-red-600">
                Isi dan simpan tautan dokumen pendukung sebelum submit.
              </p>
            )}
            <form action={handleSubmit}>
              <input type="hidden" name="analysis" value={analysis} />
              <SubmitButton
                label="Submit"
                loadingLabel="Mengirim..."
                variant={analysisSaved && documentAvailable ? "blue" : "muted"}
                disabled={!analysisSaved || !documentAvailable}
                className="px-5 py-3"
              />
            </form>
          </div>
        )}
      </div>
    </>
  );
}
