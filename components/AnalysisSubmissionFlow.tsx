"use client";

import { useState, type ReactNode } from "react";
import ConfirmSubmitButton from "@/components/ConfirmSubmitButton";
import SubmitButton from "@/components/SubmitButton";
import { useToast } from "@/components/ToastProvider";

type FormAction = (formData: FormData) => void | Promise<void>;

export default function AnalysisSubmissionFlow({
  initialAnalysis,
  editable,
  submitted,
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
  returnPath?: string;
  modalId?: string;
  saveAction: FormAction;
  submitAction: FormAction;
  cancelAction: FormAction;
  deleteAction: FormAction;
  children: ReactNode;
}) {
  const [analysis, setAnalysis] = useState(initialAnalysis ?? "");
  const [savedAnalysis, setSavedAnalysis] = useState(initialAnalysis ?? "");
  const { success } = useToast();
  const normalizedAnalysis = analysis.trim();
  const analysisSaved =
    Boolean(normalizedAnalysis) && normalizedAnalysis === savedAnalysis.trim();

  async function handleSave(formData: FormData) {
    await saveAction(formData);
    setSavedAnalysis(String(formData.get("analysis") ?? "").trim());
    success("Analisis berhasil disimpan.");
  }

  async function handleDelete(formData: FormData) {
    await deleteAction(formData);
    setAnalysis("");
    setSavedAnalysis("");
    success("Analisis berhasil dihapus.");
  }

  return (
    <>
      <section className="rounded-2xl border border-[#DCE6DF] bg-white p-4 sm:p-5">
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
      </section>

      {children}

      <div className="flex justify-end gap-3">
        {submitted && (
          <form action={cancelAction}>
            {returnPath && (
              <input type="hidden" name="return_path" value={returnPath} />
            )}
            {modalId && (
              <input type="hidden" name="modal_id" value={modalId} />
            )}
            <SubmitButton
              label="Batalkan Submit"
              loadingLabel="Membatalkan..."
              variant="secondary"
              className="px-5 py-3"
            />
          </form>
        )}
        {editable && (
          <form action={submitAction}>
            <input type="hidden" name="analysis" value={analysis} />
            {returnPath && (
              <input type="hidden" name="return_path" value={returnPath} />
            )}
            {modalId && (
              <input type="hidden" name="modal_id" value={modalId} />
            )}
            <SubmitButton
              label="Submit"
              loadingLabel="Mengirim..."
              variant={analysisSaved ? "blue" : "muted"}
              disabled={!analysisSaved}
              className="px-5 py-3"
            />
          </form>
        )}
      </div>
    </>
  );
}
