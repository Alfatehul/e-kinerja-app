import { revalidatePath } from "next/cache";
import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import EditRealizationLogForm from "@/components/EditRealizationLogForm";

async function recomputeRealization(assignmentId: string) {
  const supabase = await createClient();
  const { data: logs } = await supabase
    .from("realization_log")
    .select("amount")
    .eq("assignment_id", assignmentId);
  const total = (logs ?? []).reduce((sum, l) => sum + Number(l.amount), 0);
  const hasRealizationData = (logs ?? []).some(
    (log) => Number(log.amount) !== 0,
  );
  const { data: assignment } = await supabase
    .from("indicator_assignments")
    .select("status")
    .eq("id", assignmentId)
    .single();
  const update: { realization: number; status?: string } = {
    realization: total,
  };
  if (assignment?.status === "Belum Diisi" || assignment?.status === "Draft") {
    update.status = hasRealizationData ? "Draft" : "Belum Diisi";
  }
  await supabase
    .from("indicator_assignments")
    .update(update)
    .eq("id", assignmentId);
}

export default async function EditLogPage({
  params,
}: {
  params: Promise<{ id: string; logId: string }>;
}) {
  const { id, logId } = await params;
  const supabase = await createClient();

  const { data: log } = await supabase
    .from("realization_log")
    .select("*")
    .eq("id", logId)
    .single();
  if (!log) notFound();

  const { data: assignment } = await supabase
    .from("indicator_assignments")
    .select("realization_unit, indicators(unit)")
    .eq("id", id)
    .single();
  const indicator = Array.isArray(assignment?.indicators)
    ? assignment.indicators[0]
    : assignment?.indicators;
  const realizationUnit =
    indicator?.unit?.trim().toUpperCase() === "KS"
      ? "Kerja Sama"
      : assignment?.realization_unit?.trim() || indicator?.unit?.trim() || "";

  async function updateLog(formData: FormData) {
    "use server";
    const supabase = await createClient();
    const realizationUnit = String(
      formData.get("realization_unit") ?? "",
    ).trim();
    if (!realizationUnit) {
      throw new Error("Satuan realisasi wajib diisi.");
    }
    const { error } = await supabase
      .from("realization_log")
      .update({
        amount: Number(formData.get("amount")),
        date: formData.get("date") as string,
      })
      .eq("id", logId);

    if (error) throw new Error(error.message);

    const { error: unitError } = await supabase
      .from("indicator_assignments")
      .update({ realization_unit: realizationUnit })
      .eq("id", id);
    if (unitError) throw new Error(unitError.message);

    await recomputeRealization(id);
    revalidatePath(`/fakultas/pengisian/${id}`);
    revalidatePath("/fakultas/pengisian");
  }

  return (
    <div className="max-w-md">
      <h1 className="font-serif text-xl font-semibold mb-4">
        Edit Entri Realisasi
      </h1>
      <EditRealizationLogForm
        action={updateLog}
        amount={log.amount}
        date={log.date}
        unit={realizationUnit}
      />
    </div>
  );
}
