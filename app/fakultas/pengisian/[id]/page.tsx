import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import {
  addRealization,
  cancelSubmission,
  deleteAnalysis,
  updateAnalysis,
  submitForVerification,
} from "../actions";
import DeleteRealizationButton from "@/components/DeleteRealizationButton";
import AnalysisSubmissionFlow from "@/components/AnalysisSubmissionFlow";
import { updateDocumentLink } from "../actions";
import DocumentLinkSection from "@/components/DocumentLinkSection";
import StatusBadge from "@/components/StatusBadge";
import SubmitButton from "@/components/SubmitButton";
import RealizationHistoryItem from "@/components/RealizationHistoryItem";
import EditLogPage from "./log/[logId]/edit/page";
import RealizationForm from "@/components/RealizationForm";

const realizationUnits = [
  "tahun",
  "orang",
  "OB",
  "OLT",
  "OH",
  "LS",
  "paket",
  "meter",
  "unit",
  "OM",
  "SKS",
  "TM",
  "buah",
  "semester",
  "prodi",
  "bulan",
  "artikel",
  "index",
  "Nilai",
  "Rp.",
  "Kerja Sama",
  "judul",
  "%",
];

function getTodayJakarta() {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Jakarta",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());
}

export default async function PengisianDetailPage({
  params,
  returnTo = "",
  modalId,
}: {
  params: Promise<{ id: string }>;
  returnTo?: string;
  modalId?: string;
}) {
  const { id } = await params;
  const supabase = await createClient();

  const { data: assignment } = await supabase
    .from("indicator_assignments")
    .select("*, indicators(*)")
    .eq("id", id)
    .single();

  if (!assignment) notFound();

  const preferredRealizationUnit =
    assignment.indicators.unit?.trim().toUpperCase() === "KS"
      ? "Kerja Sama"
      : assignment.realization_unit?.trim() ||
        assignment.indicators.unit?.trim() ||
        "";

  const { data: logs } = await supabase
    .from("realization_log")
    .select("*")
    .eq("assignment_id", id)
    .order("date", { ascending: false });

  const editable = ["Belum Diisi", "Draft", "Ditolak"].includes(
    assignment.status,
  );
  const hasRealization = (logs ?? []).some(
    (log) => Number(log.amount) !== 0,
  );
  const today = getTodayJakarta();
  const pct =
    assignment.indicators.target == null
      ? assignment.realization > 0
        ? 100
        : 0
      : assignment.indicators.target > 0
        ? Math.min(
            100,
            Math.round(
              (assignment.realization / assignment.indicators.target) * 1000,
            ) / 10,
          )
        : 0;

  async function handleAdd(formData: FormData) {
    "use server";
    await addRealization(id, formData);
  }
  async function handleLinkSave(formData: FormData) {
    "use server";
    await updateDocumentLink(
      id,
      String(formData.get("document_link") ?? ""),
    );
  }
  async function handleLinkDelete() {
    "use server";
    await updateDocumentLink(
      id,
      "",
    );
  }
  async function handleSubmit(formData: FormData) {
    "use server";
    return submitForVerification(
      id,
      String(formData.get("analysis") ?? ""),
    );
  }
  async function handleAnalysisSave(formData: FormData) {
    "use server";
    await updateAnalysis(
      id,
      String(formData.get("analysis") ?? ""),
      formData.get("return_path") as string,
      String(formData.get("modal_id") ?? "") || undefined,
    );
  }
  async function handleAnalysisDelete() {
    "use server";
    await deleteAnalysis(id);
  }
  async function handleCancelSubmission() {
    "use server";
    await cancelSubmission(id);
  }

  return (
    <div className="mx-auto flex w-full max-w-full flex-col gap-4 pb-2">
      <div className="pr-12">
        <div className="flex flex-wrap items-center gap-2">
          {assignment.indicators.quarter && (
            <span className="rounded-lg bg-[#EEF2F5] px-2.5 py-1 text-xs font-semibold text-[#557083]">
              Triwulan {assignment.indicators.quarter}
            </span>
          )}
            <StatusBadge
              status={assignment.status}
              label={assignment.status === "Diajukan" ? "Sudah Submit" : undefined}
            />
        </div>
        <h3 className="mt-2 text-lg font-bold leading-snug tracking-tight text-[#17231D] sm:text-xl">
          {assignment.indicators.name}
        </h3>
      </div>

      <div className="grid grid-cols-2 gap-2 sm:gap-3">
        <div className="min-w-0 rounded-xl border border-[#B9D7C1] bg-[#F1F8F3] p-3 sm:rounded-2xl sm:p-4">
          <p className="text-xs font-semibold text-[#64736A] sm:text-sm">Realisasi</p>
          <p className="mt-1.5 break-words text-base font-bold leading-snug text-[#0B5B35] sm:text-lg">
            {assignment.realization ?? 0}{" "}
            <span className="text-xs font-semibold text-[#527160] sm:text-sm">{preferredRealizationUnit}</span>
          </p>
        </div>
        <div className="min-w-0 rounded-xl border border-[#DCE6DF] bg-white p-3 sm:rounded-2xl sm:p-4">
          <p className="text-xs font-semibold text-[#849289] sm:text-sm">Capaian</p>
          <p className="mt-1.5 text-base font-bold leading-snug text-[#334A3C] sm:text-lg">{pct}%</p>
        </div>
      </div>

      {assignment.status === "Ditolak" && assignment.note && (
        <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          <p className="font-bold">Catatan dari Admin Biro</p>
          <p className="mt-1 leading-5">{assignment.note}</p>
        </div>
      )}

      <section className="overflow-hidden rounded-2xl border border-[#DCE6DF] bg-white">
        {editable && (
        <RealizationForm
          action={handleAdd}
          realizationCount={logs?.length ?? 0}
          tableId={`realization-management-${id}`}
        >
          <div className="border-b border-[#EDF2EE] pb-3">
            <h3 className="text-base font-bold text-[#17231D]">Tambah realisasi</h3>
            <p className="mt-1 text-sm leading-5 text-[#849289]">Masukkan jumlah, satuan, dan tanggal realisasi.</p>
          </div>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            <div>
              <label className="mb-1.5 block text-sm font-semibold text-[#334A3C]">Jumlah realisasi</label>
              <input
                name="amount"
                type="number"
                step="any"
                required
                autoFocus={
                  assignment.status === "Belum Diisi" ||
                  (assignment.status === "Draft" && logs?.length === 0)
                }
                className="form-input"
              />
            </div>
            <div>
              <label className="mb-1.5 block text-sm font-semibold text-[#334A3C]">Satuan realisasi</label>
              <select
                name="realization_unit"
                required
                defaultValue={preferredRealizationUnit}
                className="form-input"
              >
                <option value="" disabled>
                  Pilih satuan
                </option>
                {preferredRealizationUnit &&
                  !realizationUnits.includes(preferredRealizationUnit) && (
                    <option value={preferredRealizationUnit}>
                      {preferredRealizationUnit}
                    </option>
                    )}
                {realizationUnits.map((unit) => (
                  <option key={unit} value={unit}>
                    {unit}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1.5 block text-sm font-semibold text-[#334A3C]">Tanggal realisasi</label>
              <input
                name="date"
                type="date"
                defaultValue={today}
                className="form-input"
              />
            </div>
          </div>
          <SubmitButton
            label="Tambah realisasi"
            loadingLabel="Menyimpan..."
            variant="blue"
            className="self-start px-4 py-2.5"
          />
        </RealizationForm>
      )}

        <div
          id={`realization-management-${id}`}
          className={`relative min-h-[200px] ${editable ? "border-t border-[#DCE6DF]" : ""}`}
        >
        <div className="flex items-center justify-between border-b border-[#DCE6DF] bg-[#F8FBF8] px-4 py-3">
          <h3 className="text-base font-bold text-[#17231D]">Riwayat realisasi</h3>
          <span className="text-xs text-[#849289]">{logs?.length ?? 0} entri</span>
          </div>
        {logs?.length === 0 && (
          <p className="px-4 py-5 text-center text-xs text-[#849289]">Belum ada riwayat realisasi.</p>
        )}
        {logs?.map((l) => (
          <RealizationHistoryItem
            key={l.id}
            amount={l.amount}
            unit={assignment.realization_unit ?? assignment.indicators.unit ?? ""}
            date={l.date}
            editable={editable}
            deleteButton={
              editable ? (
                <DeleteRealizationButton
                  assignmentId={id}
                  logId={l.id}
                  tableId={`realization-management-${id}`}
                />
              ) : undefined
            }
          >
            <EditLogPage
              params={Promise.resolve({ id, logId: l.id })}
            />
          </RealizationHistoryItem>
        ))}
        </div>
      </section>

      {hasRealization ? (
        <AnalysisSubmissionFlow
          initialAnalysis={assignment.analysis}
          editable={editable}
          submitted={assignment.status === "Diajukan"}
          documentAvailable={Boolean(assignment.document_link?.trim())}
          returnPath={returnTo}
          modalId={modalId}
          saveAction={handleAnalysisSave}
          submitAction={handleSubmit}
          cancelAction={handleCancelSubmission}
          deleteAction={handleAnalysisDelete}
        >
          <DocumentLinkSection
            initialDocumentLink={assignment.document_link}
            saveAction={handleLinkSave}
            deleteAction={handleLinkDelete}
          />
        </AnalysisSubmissionFlow>
      ) : (
        <p className="rounded-xl border border-dashed border-red-200 bg-red-50 px-4 py-3 text-sm font-bold text-red-600">
          Tambahkan realisasi terlebih dahulu untuk mengisi analisis dan dokumen pendukung.
        </p>
      )}
    </div>
  );
}
